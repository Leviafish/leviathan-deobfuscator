'use strict';
// astpass.js — secret blending + fold/clean, reusing core/analysis + lua-parser/lua-gen.
//
// The "AST secret hook" is *implicit*: instead of adding a visible
// `if secret ~= x then while true do end end` guard to every function (which any
// deobfuscator strips with one regex), the per-build secret is woven into the
// numeric literals of the code itself. The script then only computes the right
// values while the secret is intact — removing the protection line changes every
// blended constant and the script breaks instead of running cleanly.
//
// Best-effort: any parse/gen failure returns the original source untouched.

const parser = require('../lua-parser');
const gen = require('../lua-gen');
const analysis = require('../analysis');

// mapAst — walk the whole AST (statements + expressions), allow replacement.
// visit(node) may return a replacement node (not visited again) or null to drop it.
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

// --------------------------------------------------------------------- blending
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

// deterministic pick (uses the seeded rng when provided)
function rngPick(p) {
  return Math.random() < p;
}

function astTransform(source, rng, opts, ctx) {
  const stats = { folded: 0, removed: 0, simplified: 0, blended: 0, ok: false, note: null };
  try {
    const ast = parser.parse(source);
    // constant folding / dead code / simplification happen on the SAME parse —
    // parsing the file a second time was the biggest cost on large scripts
    if (opts.constantFolding) {
      try { stats.folded = analysis.foldConstants(ast); } catch {}
    }
    if (opts.deadCode) {
      try { stats.removed = analysis.removeDeadCode(ast); } catch {}
    }
    try { stats.simplified = analysis.simplifyExpressions(ast); } catch {}
    if (opts.astSecretHook && ctx) {
      const b = blendConstants(ast, ctx, { perScope: opts.blendPerScope || 1, extraRate: opts.blendExtraRate, rng });
      stats.blended = b.blended;
      stats.blendScopes = b.scopes;
    }
    stats.ok = true;
    return { code: gen.generate(ast), stats };
  } catch (e) {
    stats.note = 'ast pass skipped: ' + String(e && e.message || e).slice(0, 120);
    return { code: source, stats };
  }
}

module.exports = { astTransform, blendConstants, blendNode, mapAst, collectLiteralsWithScopes, isFunctionLike };
