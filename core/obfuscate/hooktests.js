'use strict';
// hooktests.js — unit tests for the AST hook registry.
//
// These are not differential tests (those live in regression.js). They check
// the HOOK ARCHITECTURE itself: registration, lifecycle, node targeting,
// ordering and error isolation.

const ap = require('./astpass');
const ev = require('./events');
const { syntaxCheck } = require('../syntaxcheck');

const tests = [];
function test(name, fn) { tests.push({ name, fn }); }

test('the built-in hooks are registered and listed', async () => {
  ap.registerBuiltins();
  const hooks = ap.listHooks();
  if (hooks.length < 4) throw new Error('expected the four built-in hooks, got ' + hooks.length);
  const names = hooks.map((h) => h.name);
  for (const n of ['fold-constants', 'remove-dead-code', 'simplify-expressions', 'blend-secret']) {
    if (!names.includes(n)) throw new Error('missing hook ' + n);
  }
  for (const h of hooks) {
    if (!ap.STAGE_ORDER.includes(h.stage)) throw new Error('hook ' + h.name + ' has an unknown stage ' + h.stage);
  }
});

test('a node-targeted hook only sees its declared node types', async () => {
  ap.clearHooks();
  const seen = [];
  ap.registerHook({
    name: 'numbers-only', stage: 'cleanup', nodeTypes: ['NumericLiteral'],
    apply(node) { seen.push(node.type); return undefined; },
  });
  const col = ev.createCollector(16);
  ap.astTransform('local x = 1 + 2\nprint("a string", x, true)\n', null, {}, null, col);
  if (seen.length === 0) throw new Error('the targeted hook never ran');
  if (seen.some((t) => t !== 'NumericLiteral')) throw new Error('the targeted hook saw a foreign node type');
  ap.registerBuiltins();
});

test('a throwing hook is isolated: the other hooks still run', async () => {
  ap.clearHooks();
  let survivorRan = false;
  ap.registerHook({ name: 'boom', stage: 'blend', apply() { throw new Error('deliberate failure'); } });
  ap.registerHook({
    name: 'survivor', stage: 'blend',
    apply(node, ctx) { if (node.type === 'Chunk') survivorRan = true; return undefined; },
  });
  const col = ev.createCollector(16);
  const r = ap.astTransform('print(1)\n', null, {}, null, col);
  if (!r.stats.ok) throw new Error('the stage failed because of one hook');
  if (!survivorRan) throw new Error('the hook after the failing one never ran');
  if (!r.stats.hookFailures) throw new Error('the failure was not counted');
  const ev1 = col.events.find((e) => e.code === 'hook-failed');
  if (!ev1) throw new Error('the failure was not recorded as an event');
  if (ev1.category !== 'ast') throw new Error('the event has the wrong category: ' + ev1.category);
  ap.registerBuiltins();
});

test('the stages run in the declared order', async () => {
  ap.clearHooks();
  const order = [];
  ap.registerHook({ name: 's-blend', stage: 'blend', apply(n) { if (n.type === 'Chunk') order.push('blend'); } });
  ap.registerHook({ name: 's-cleanup', stage: 'cleanup', apply(n) { if (n.type === 'Chunk') order.push('cleanup'); } });
  ap.registerHook({ name: 's-fold', stage: 'fold', apply(n) { if (n.type === 'Chunk') order.push('fold'); } });
  const col = ev.createCollector(16);
  ap.astTransform('print(1)\n', null, {}, null, col);
  const want = ap.STAGE_ORDER.filter((s) => order.includes(s));
  if (order.join(',') !== want.join(',')) throw new Error('stage order was ' + order.join(',') + ', expected ' + want.join(','));
  ap.registerBuiltins();
});

test('hooks inside a stage run in registration order', async () => {
  ap.clearHooks();
  const order = [];
  ap.registerHook({ name: 'first', stage: 'cleanup', apply(n) { if (n.type === 'Chunk') order.push('first'); } });
  ap.registerHook({ name: 'second', stage: 'cleanup', apply(n) { if (n.type === 'Chunk') order.push('second'); } });
  const col = ev.createCollector(16);
  ap.astTransform('print(1)\n', null, {}, null, col);
  if (order.join(',') !== 'first,second') throw new Error('hook order was ' + order.join(','));
  ap.registerBuiltins();
});

test('the transformed tree is still valid Luau', async () => {
  ap.registerBuiltins();
  const col = ev.createCollector(16);
  const src = 'local a = 1 + 2\nlocal function f(x) return x * 2 end\nprint(f(a))\n';
  const r = ap.astTransform(src, null, { blendPerScope: 1 }, { secretName: 'S', secretValue: 12345 }, col);
  if (!r.stats.ok) throw new Error('the stage failed');
  const sc = await syntaxCheck(r.code, 10000);
  if (sc && !sc.ok) throw new Error('the transformed source does not parse: ' + sc.error);
});

test('the diagnostics never carry source text', async () => {
  const detail = ev.sanitize('unexpected token "MY_SECRET_KEY" ...context: "local MY_SECRET_KEY = 1"');
  if (detail.includes('MY_SECRET_KEY')) throw new Error('the sanitizer leaked the source: ' + detail);
  if (detail.length > ev.MAX_DETAIL + 1) throw new Error('the detail was not truncated');
});

async function runHookTests() {
  const results = [];
  for (const t of tests) {
    try {
      await t.fn();
      results.push({ name: t.name, ok: true });
    } catch (e) {
      results.push({ name: t.name, ok: false, error: String((e && e.message) || e) });
    }
  }
  const failed = results.filter((r) => !r.ok);
  return { ok: failed.length === 0, total: results.length, passed: results.length - failed.length, failed: failed.length, results };
}

module.exports = { runHookTests, tests };
