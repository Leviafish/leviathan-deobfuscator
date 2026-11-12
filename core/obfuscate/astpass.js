'use strict';
// astpass.js — the AST transformation stage.
//
// THE ARCHITECTURE (Phase 7)
//
// The stage used to be four hardcoded calls in one function. That is not a
// hook system: there was no registration point, no lifecycle, no node
// targeting, and — worst of all — no error isolation. One throwing pass
// aborted the whole stage and the build silently fell back to the UNPROTECTED
// source.
//
// What is here now:
//
//   * a REGISTRY: `registerHook({ name, stage, nodeTypes, apply })`
//   * a LIFECYCLE: every hook runs in registration order, inside one stage
//   * NODE TARGETING: a hook can declare the node types it cares about; the
//     walker then only calls it for those
//   * ERROR ISOLATION: a hook that throws is skipped and recorded as an
//     event; the other hooks still run and the build still gets protected
//   * a CONTEXT: hooks receive the traversal context (scope depth, the
//     secret context, the options)
//
// The four original passes are now ordinary hooks — the behaviour is
// unchanged, but they are ordered, isolated and diagnosable.
//
// THE TERMS (Phase 2 of the audit — keep them apart):
//
//   AST VISITOR   — a traversal utility (mapAst). It walks; it does not
//                   change anything by itself.
//   AST PASS      — a transformation applied to a whole tree (folding,
//                   dead code removal, blending).
//   AST HOOK      — a registered, ordered, isolated unit of work with a
//                   declared node type and a failure boundary.
//   RUNTIME HOOK  — something that runs during execution (a debug hook).
//   METAMETHOD HOOK — Luau's __index/__call/__namecall… language feature.
//   SECURITY MECHANISM — a protection that enforces something.
//
// This file only deals with the first three.

const parser = require('../lua-parser');
const gen = require('../lua-gen');
const analysis = require('../analysis');
const events = require('./events');

// ---------------------------------------------------------------------------
// mapAst — the visitor
// ---------------------------------------------------------------------------
// Walk the whole AST (statements + expressions), allow replacement.
// visit(node) may return a replacement node (not visited again) or null to
// drop it.
function mapAst(node, visit) {
  if (Array.isArray(node)) {
    const out = [];
    for (const item of node) {
      const v = mapAst(item, visit);
      if (v === null) continue;
      out.push(v);
    }
    return out;
  }
  if (!node || typeof node !== 'object') return node;
  if (typeof node.type === 'string') {
    const rep = visit(node);
    if (rep !== undefined && rep !== null) return rep;
  }
  for (const key of Object.keys(node)) {
    if (key === 'type') continue;
    const v = node[key];
    if (Array.isArray(v)) node[key] = mapAst(v, visit);
    else if (v && typeof v === 'object') node[key] = mapAst(v, visit);
  }
  return node;
}

function isFunctionLike(node) {
  return node && ['FunctionExpression', 'LocalFunctionDeclaration', 'FunctionDeclaration'].includes(node.type);
}

// ---------------------------------------------------------------------------
// The hook registry
// ---------------------------------------------------------------------------
//
// A hook is:
//   { name, stage, nodeTypes?: string[], apply(node, ctx): node|undefined|null }
//
//   stage      — the lifecycle phase the hook belongs to. Hooks run in
//                registration order WITHIN a stage, and stages run in the
//                order given by STAGE_ORDER. That is the whole ordering
//                contract: no ambiguity, no implicit interleaving.
//   nodeTypes  — the node types the hook wants to see. When omitted, the
//                hook sees every node.
//   apply      — returns a replacement node, undefined (keep the node) or
//                null (drop the node).

const STAGE_ORDER = ['fold', 'cleanup', 'blend'];

const registry = [];

function registerHook(hook) {
  if (!hook || typeof hook.apply !== 'function') throw new Error('ast hook: apply must be a function');
  const entry = {
    name: String(hook.name || ('hook' + registry.length)),
    stage: STAGE_ORDER.includes(hook.stage) ? hook.stage : 'cleanup',
    nodeTypes: Array.isArray(hook.nodeTypes) && hook.nodeTypes.length ? new Set(hook.nodeTypes) : null,
    apply: hook.apply,
  };
  registry.push(entry);
  return entry;
}

function clearHooks() {
  registry.length = 0;
}

function listHooks() {
  return registry.map((h) => ({ name: h.name, stage: h.stage, nodeTypes: h.nodeTypes ? Array.from(h.nodeTypes) : null }));
}

// Run one hook over the tree.
//
// The hook is isolated: a throw is caught, recorded as an event and the walk
// continues with the next hook. A hook that fails must not be able to take
// the protection of the whole build down with it.
function runHook(hook, ast, ctx, collector) {
  let touched = 0;
  let failures = 0;
  const visit = (node) => {
    if (hook.nodeTypes && !hook.nodeTypes.has(node.type)) return undefined;
    let rep;
    try {
      rep = hook.apply(node, ctx);
    } catch (e) {
      failures++;
      if (collector) collector.add(events.CATEGORY.AST, 'hook-failed', hook.name + ': ' + ((e && e.message) || e));
      return undefined;   // keep the node, keep going
    }
    if (rep !== undefined) touched++;
    return rep;
  };
  mapAst(ast, visit);
  return { touched, failures };
}

// ---------------------------------------------------------------------------
// blending
// ---------------------------------------------------------------------------
function collectLiteralsWithScopes(ast) {
  const all = [];
  const byScope = new Map();
  const scopeStack = [];

  const visit = (node) => {
    if (node.type === 'NumericLiteral') {
      all.push(node);
      const scope = scopeStack[scopeStack.length - 1] || ast;
      if (!byScope.has(scope)) byScope.set(scope, []);
      byScope.get(scope).push(node);
    }
    const isFn = isFunctionLike(node);
    if (isFn) scopeStack.push(node);
    for (const key of Object.keys(node)) {
      if (key === 'type') continue;
      const v = node[key];
      if (Array.isArray(v)) {
        for (const x of v) if (x && typeof x === 'object' && typeof x.type === 'string') visit(x);
      } else if (v && typeof v === 'object' && typeof v.type === 'string') visit(v);
    }
    if (isFn) scopeStack.pop();
  };
  visit(ast);
  return { all, byScope };
}

function blendNode(lit, secretName, secretValue) {
  const value = lit.value;
  const k = secretValue - value;
  // two shapes so the pattern is not trivially uniform
  if (k >= 0) {
    return {
      type: 'BinaryExpression',
      operator: '-',
      left: { type: 'Identifier', name: secretName },
      right: { type: 'NumericLiteral', value: k, raw: String(k) },
    };
  }
  const d = value - secretValue;
  return {
    type: 'BinaryExpression',
    operator: '+',
    left: { type: 'Identifier', name: secretName },
    right: { type: 'NumericLiteral', value: d, raw: String(d) },
  };
}

// Blend the secret into numeric literals. Every function that owns at least one
// literal gets one blended, plus a share of the rest.
function blendConstants(ast, ctx, opts = {}) {
  const stats = { blended: 0, scopes: 0 };
  if (!ctx || !ctx.secretName) return stats;
  const secretName = ctx.secretName;
  const secretValue = ctx.secretValue;
  const perScope = Math.max(1, Number(opts.perScope) || 1);
  const extraRate = Math.max(0, Math.min(1, opts.extraRate === undefined ? 0.25 : opts.extraRate));
  const rnd = opts.rng && typeof opts.rng.random === 'function' ? opts.rng.random : Math.random;

  const { all, byScope } = collectLiteralsWithScopes(ast);
  if (!all.length) return stats;

  const chosen = new Set();
  for (const [, lits] of byScope) {
    let picked = 0;
    const usable = lits.filter((l) => l.value !== 0 && l.value !== 1);
    // a scope that only has 0/1 literals still gets one blend (0/1 are the
    // most valuable constants to hide)
    const source = usable.length ? usable : lits;
    for (const lit of source) {
      if (picked >= perScope) break;
      chosen.add(lit);
      picked++;
    }
    if (picked > 0) stats.scopes++;
  }
  // a share of the remaining literals
  for (const lit of all) {
    if (chosen.has(lit)) continue;
    if (lit.value === 0 || lit.value === 1) continue;
    if (rnd() < extraRate) chosen.add(lit);
  }

  const set = new Set(chosen);
  mapAst(ast, (node) => {
    if (node.type !== 'NumericLiteral') return undefined;
    if (!set.has(node)) return undefined;
    stats.blended++;
    return blendNode(node, secretName, secretValue);
  });
  return stats;
}

// ---------------------------------------------------------------------------
// The built-in hooks (the original passes, unchanged in behaviour)
// ---------------------------------------------------------------------------

// constant folding — a whole-tree pass, not a node hook
function foldHook(ast, ctx) {
  const stats = analysis.foldConstants(ast);
  ctx.stats.folded = stats || 0;
}

// dead code removal — a whole-tree pass
function deadCodeHook(ast, ctx) {
  const stats = analysis.removeDeadCode(ast);
  ctx.stats.deadRemoved = stats || 0;
}

// expression simplification — a whole-tree pass
function simplifyHook(ast, ctx) {
  analysis.simplifyExpressions(ast);
}

// the secret blending — a whole-tree pass: it first computes the scope
// structure (which function owns which literal) and then blends.
function blendHook(ast, ctx) {
  if (!ctx.secretContext) return;   // the AST secret hook is off
  const stats = blendConstants(ast, ctx.secretContext, {
    perScope: ctx.opts.blendPerScope || 1,
    extraRate: ctx.opts.blendExtraRate,
    rng: ctx.rng,
  });
  ctx.stats.blended = stats.blended || 0;
  ctx.stats.blendScopes = stats.scopes || 0;
}

// The default hook set. registerBuiltins() installs it; the registry can be
// cleared and rebuilt (that is what the tests do).
function registerBuiltins() {
  clearHooks();
  registerHook({ name: 'fold-constants', stage: 'fold', apply: (node, ctx) => { if (node.type === 'Chunk') foldHook(node, ctx); return undefined; } });
  registerHook({ name: 'remove-dead-code', stage: 'cleanup', apply: (node, ctx) => { if (node.type === 'Chunk') deadCodeHook(node, ctx); return undefined; } });
  registerHook({ name: 'simplify-expressions', stage: 'cleanup', apply: (node, ctx) => { if (node.type === 'Chunk') simplifyHook(node, ctx); return undefined; } });
  registerHook({ name: 'blend-secret', stage: 'blend', apply: (node, ctx) => { if (node.type === 'Chunk') blendHook(node, ctx); return undefined; } });
}

// ---------------------------------------------------------------------------
// The stage
// ---------------------------------------------------------------------------
//
// astTransform parses once and runs the registered hooks in stage order.
// A failure in the PARSE or in the GENERATE step is fatal for this stage
// (the caller falls back to the unprotected source and records an event);
// a failure in an individual HOOK is isolated.

function astTransform(source, rng, opts, secretContext, collector) {
  const stats = { folded: 0, removed: 0, simplified: 0, blended: 0, ok: false, note: null, hooks: 0, hookFailures: 0 };
  try {
    const ast = parser.parse(source);
    if (!registry.length) registerBuiltins();
    const ctx = {
      opts: opts || {},
      rng,
      secretContext: secretContext || null,
      stats,
    };
    // stage order is fixed; within a stage the hooks run in registration order
    for (const stage of STAGE_ORDER) {
      const hooks = registry.filter((h) => h.stage === stage);
      for (const hook of hooks) {
        stats.hooks++;
        try {
          const r = runHook(hook, ast, ctx, collector);
          stats.hookFailures += r.failures;
        } catch (e) {
          stats.hookFailures++;
          if (collector) collector.add(events.CATEGORY.AST, 'hook-failed', hook.name + ': ' + ((e && e.message) || e));
        }
      }
    }
    // the blending hook needs the whole tree (it decides which literals to
    // blend per scope), so it is registered as a whole-tree hook like the
    // other passes
    stats.ok = true;
    return { code: gen.generate(ast), stats };
  } catch (e) {
    stats.note = 'ast pass skipped: ' + String((e && e.message) || e).slice(0, 120);
    if (collector) collector.add(events.CATEGORY.PARSER, 'ast-stage-failed', e && e.message);
    return { code: source, stats };
  }
}

registerBuiltins();

module.exports = {
  astTransform, blendConstants, blendNode, mapAst, collectLiteralsWithScopes, isFunctionLike,
  registerHook, clearHooks, listHooks, runHook, registerBuiltins,
  STAGE_ORDER,
};
