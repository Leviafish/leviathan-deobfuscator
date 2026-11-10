'use strict';
// AST pass — secret-hook guards + fold/clean reusing core/analysis + lua-parser/lua-gen.
// Best-effort: any parse/gen failure returns the original source untouched (caller falls back).
// Correctness rules:
//  - never rename/ move a user local across scopes (guards use only the injected secret + checker)
//  - never touch metamethod/table keys, labels/goto, or vararg forwarding
//  - guard is a pure check (no side effects); if secret/checker missing it is skipped

const parser = require('../lua-parser');
const gen = require('../lua-gen');
const analysis = require('../analysis');
const { genObfuscatedIdentifier } = require('./transforms');

function isFunctionLike(node) {
  return node && ['FunctionExpression', 'LocalFunctionDeclaration', 'FunctionDeclaration'].includes(node.type);
}

function makeGuardStatement(ctx) {
  // AST-safe nodes only: IfStatement with BinaryExpression ~= + WhileStatement(true) trap
  // Also call checker: as ExpressionStatement CallExpression
  const secretCheck = {
    type: 'IfStatement',
    clauses: [{
      condition: {
        type: 'BinaryExpression',
        operator: '~=',
        left: { type: 'Identifier', name: ctx.secretName },
        right: { type: 'NumericLiteral', value: ctx.secretValue, raw: String(ctx.secretValue) },
      },
      body: [{
        type: 'WhileStatement',
        condition: { type: 'BooleanLiteral', value: true },
        body: [],
      }],
    }],
    elseBody: null,
  };
  const checkerCall = {
    type: 'ExpressionStatement',
    expression: {
      type: 'CallExpression',
      base: { type: 'Identifier', name: ctx.checkerName },
      arguments: [],
    },
  };
  return [secretCheck, checkerCall];
}

function insertGuards(chunk, ctx, stats) {
  // walk copies parents; we mutate fn.body (array) in place.
  analysis.walk(chunk, (node) => {
    if (isFunctionLike(node) && Array.isArray(node.body)) {
      // skip empty or already-guarded bodies
      if (node.body.length === 0) return;
      const first = node.body[0];
      if (first && first.__leviGuard) return;
      const guards = makeGuardStatement(ctx).map((g) => { g.__leviGuard = true; return g; });
      node.body = guards.concat(node.body);
      stats.guards++;
    }
  });
}

function astTransform(source, rng, opts, ctx) {
  const stats = { folded: 0, removed: 0, simplified: 0, guards: 0, ok: false, note: null };
  try {
    const ast = parser.parse(source);
    if (opts.constantFolding) {
      try { stats.folded = analysis.foldConstants(ast); } catch {}
    }
    if (opts.deadCode) {
      try { stats.removed = analysis.removeDeadCode(ast); } catch {}
    }
    try { stats.simplified = analysis.simplifyExpressions(ast); } catch {}
    if (opts.astSecretHook && ctx) insertGuards(ast, ctx, stats);
    stats.ok = true;
    return { code: gen.generate(ast), stats };
  } catch (e) {
    stats.note = 'ast pass skipped: ' + String(e && e.message || e).slice(0, 120);
    return { code: source, stats };
  }
}

module.exports = { astTransform, makeGuardStatement, insertGuards, isFunctionLike };
