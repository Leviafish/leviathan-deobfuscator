const fs = require('fs');
const src = fs.readFileSync('D:/Ommi-Deobfuscator/dev_executor_full.txt', 'utf8');
const lines = src.split('\n');
const leaves = [];
const stack = [];
let cur = [];
let braceDepth = 0;

function condRange(cond, lo, hi) {
  let m;
  if ((m = cond.match(/^not \(w >= (-?\d+)\)$/))) {
    const n = +m[1];
    return { yes: [lo, Math.min(n - 1, hi)], no: [Math.max(n, lo), hi] };
  }
  if ((m = cond.match(/^w < (-?\d+)$/))) {
    const n = +m[1];
    return { yes: [lo, Math.min(n - 1, hi)], no: [Math.max(n, lo), hi] };
  }
  if ((m = cond.match(/^w == (-?\d+)$/))) {
    const n = +m[1];
    return { yes: [n, n], no: [lo, hi] };
  }
  if ((m = cond.match(/^w ~= (-?\d+)$/))) {
    const n = +m[1];
    return { yes: [lo, hi], no: [n, n] };
  }
  return null;
}

function flushLeaf() {
  if (!cur.length) return;
  let lo = 0, hi = 255, ok = true;
  const conds = [];
  for (const p of stack) {
    if (p.other) continue;
    const r = condRange(p.cond, 0, 255);
    if (!r) { ok = false; conds.push('?' + p.cond); continue; }
    const side = p.taken ? r.yes : r.no;
    lo = Math.max(lo, side[0]);
    hi = Math.min(hi, side[1]);
    conds.push((p.taken ? '' : '!') + p.cond);
  }
  const stmts = cur.map(s => s.trim()).filter(s => s);
  leaves.push({ lo, hi, ok, conds: conds.join(' && '), stmts });
  cur = [];
}

for (let i = 0; i < lines.length; i++) {
  const raw = lines[i];
  let t = raw.trim();
  if (!t) continue;
  let m;
  if ((m = t.match(/^(if|elseif) (.*) then(.*)$/))) {
    flushLeaf();
    if (m[1] === 'elseif') {
      stack.pop();
    }
    const isW = condRange(m[2], 0, 255) !== null;
    stack.push({ cond: m[2], taken: true, other: !isW });
    t = m[3];
    if (!t) continue;
  }
  if (t === 'else') {
    flushLeaf();
    const top = stack[stack.length - 1];
    if (top) {
      stack.pop();
      stack.push({ cond: top.cond, taken: false, other: top.other });
    }
    continue;
  }
  if (/^end\b/.test(t)) {
    flushLeaf();
    stack.pop();
    t = t.replace(/^end\b/, '').trim();
    if (!t) continue;
  }
  if (/^until /.test(t) || t === 'until') {
    flushLeaf();
    stack.pop();
    t = t.replace(/^until\b/, '').trim();
    if (!t) continue;
  }
  if (/^(while|for|repeat)\b/.test(t) || t === 'do') {
    flushLeaf();
    stack.push({ cond: t, taken: true, other: true });
    t = '';
    if (/^(while|for)\b.*\bdo$/.test(t)) t = '';
    continue;
  }
  if (/function\s*\(/.test(t)) {
    flushLeaf();
    stack.push({ cond: 'FN', taken: true, other: true });
  }
  const opens = (t.match(/{/g) || []).length;
  const closes = (t.match(/}/g) || []).length;
  if (braceDepth > 0 || opens > closes) {
    braceDepth += opens - closes;
    continue;
  }
  if (t) cur.push(t);
}
flushLeaf();

const out = [];
for (const lf of leaves) {
  if (!lf.ok || lf.lo > lf.hi) {
    out.push('UNRESOLVED  |  ' + lf.conds);
  } else {
    out.push('OP ' + lf.lo + (lf.hi !== lf.lo ? '..' + lf.hi : '') + '  |  ' + lf.conds);
  }
  const clean = lf.stmts.filter(s => !/u\[12\]\[|^J == |^J ~= |^J > |^J < |^J = |^J \+=|^J -=|^continue$/.test(s));
  for (const s of clean.slice(0, 12)) out.push('    ' + s);
}
fs.writeFileSync('D:/Ommi-Deobfuscator/dev_exec_leaves.txt', out.join('\n'));
const resolved = leaves.filter(l => l.ok && l.lo <= l.hi).length;
console.log('leaves: ' + leaves.length + ' resolved: ' + resolved);
