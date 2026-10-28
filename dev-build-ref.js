'use strict';
const fs = require('fs');
const ORIG = 'C:/Users/maiye/Downloads/source_deobfuscated/phosphor/source_nokey_fixed.lua';
const REF = 'C:/Users/maiye/Downloads/source_deobfuscated/refined/source.deobfuscated.deobfuscated.lua';
const OUT = 'C:/Users/maiye/Downloads/source_deobfuscated/refined/source_instr2.lua';
const orig = fs.readFileSync(ORIG, 'utf8');
let ref = fs.readFileSync(REF, 'utf8');
function unescapeLua(s) {
  const out = [];
  let i = 0;
  const map = { n: '\n', t: '\t', r: '\r', a: '\x07', b: '\b', f: '\f', v: '\v', '\\': '\\', '"': '"', "'": "'" };
  while (i < s.length) {
    const c = s[i];
    if (c !== '\\') { out.push(c); i++; continue; }
    const n = s[i + 1];
    if (n === undefined) break;
    if (n === 'z') { i += 2; while (i < s.length && /\s/.test(s[i])) i++; continue; }
    if (n >= '0' && n <= '9') {
      let d = '', k = i + 1;
      while (k < s.length && d.length < 3 && s[k] >= '0' && s[k] <= '9') { d += s[k]; k++; }
      out.push(String.fromCharCode(parseInt(d, 10) & 255)); i = k; continue;
    }
    out.push(map[n] !== undefined ? map[n] : n); i += 2;
  }
  return out.join('');
}
let open = null, oi = -1;
for (const cand of ['[==[LPH?', '[=[LPH?', '[[LPH?']) {
  const k = orig.indexOf(cand);
  if (k >= 0) { oi = k; open = cand.slice(0, cand.length - 4); break; }
}
if (oi < 0) { console.log('ABORT: no orig blob bracket'); process.exit(1); }
const close = open.replace(/\[/g, ']');
const cs = orig.indexOf(close, oi + open.length);
const blob = orig.slice(oi + open.length, cs);
console.log('orig blob len ' + blob.length + ' head ' + JSON.stringify(blob.slice(0, 16)));
if (blob.length !== 504214) { console.log('ABORT: blob len mismatch'); process.exit(1); }
const hIdx = ref.indexOf('LPH?o`-4pohY7');
if (hIdx < 1) { console.log('ABORT: ref blob head not found'); process.exit(1); }
const q = ref[hIdx - 1];
let scan = hIdx;
while (scan < ref.length) { if (ref[scan] === '\\') { scan += 2; continue; } if (ref[scan] === q) break; scan++; }
console.log('ref lit q=' + JSON.stringify(q) + ' rawlen ' + (scan - hIdx));
let esc = '';
for (let i = 0; i < blob.length; i++) {
  const c = blob[i];
  if (c === '\\') esc += '\\\\';
  else if (c === q) esc += '\\' + q;
  else esc += c;
}
if (unescapeLua(esc) !== blob) { console.log('ABORT: escape roundtrip failed'); process.exit(1); }
ref = ref.slice(0, hIdx - 1) + q + esc + q + ref.slice(scan + 1);
console.log('blob spliced, ref len ' + ref.length);
const lines = ref.split('\n');
let li = -1;
for (let i = 0; i < 5300 && i < lines.length; i++) {
  if (/^\s*\[l\]\s*=\s*function\(M\)\s*$/.test(lines[i])) { li = i; break; }
}
if (li < 0) { console.log('ABORT: no [l] launcher line'); process.exit(1); }
const ind = lines[li].match(/^\s*/)[0];
let ej = -1;
for (let j = li + 1; j < lines.length; j++) {
  if (lines[j] === ind + 'end;') { ej = j; break; }
}
if (ej < 0) { console.log('ABORT: no launcher end;'); process.exit(1); }
const NEUTER_L = true;
if (NEUTER_L) {
  lines.splice(li, ej - li + 1, ind + '[l] = function(M) return (function(...) end) end;');
  console.log('neutered [l] launcher (was lines ' + (li + 1) + '..' + (ej + 1) + ')');
} else {
  console.log('keeping [l] launcher intact');
}
let fails = 0;
function injectRange(name, anchor, addition, mode, lo, hi, allowMulti) {
  let done = 0;
  const L0 = lo === undefined ? 0 : lo;
  const L1 = hi === undefined ? lines.length - 1 : hi;
  for (let i = L0; i <= L1; i++) {
    if (lines[i].indexOf(anchor) >= 0) {
      lines[i] = mode === 'before' ? addition + '\n' + lines[i] : lines[i] + addition;
      done++;
    }
  }
  const tag = done === 1 ? 'OK  ' : done === 0 ? 'FAIL' : 'MULT';
  console.log(tag + ' [' + name + '] hits=' + done);
  if (done === 0 || (done > 1 && !allowMulti)) fails++;
  return done;
}
const ar = (v, nm) => ' ; __AR = __AR or { } ; __AR.n = (__AR.n or 0) + 1 ; __AR[' + v + '] = __AR.n ; __AR.i' + nm + ' = __AR.n ; print("@NEWARR@", __AR.n, "' + nm + '")';
injectRange('A6c', 'c = Y[2](U)', ar('c', 'A6c'), 'append');
injectRange('A6r', 'r = Y[2](U)', ar('r', 'A6r'), 'append');
injectRange('A6G', 'G = Y[2](U)', ar('G', 'A6G'), 'append');
injectRange('o6b', 'b = r[2](z)', ar('b', 'o6b'), 'append');
injectRange('FpW', 'W = U[2](G)', ar('W', 'FpW'), 'append');
injectRange('Fpz', 'z = U[2](G)', ar('z', 'Fpz'), 'append');
injectRange('Xpr', 'r = W[2](z)', ar('r', 'Xpr'), 'append');
injectRange('G6REG', 'W[5] = z[48]()', ' ; __AR = __AR or { } ; __AR.n = (__AR.n or 0) + 1 ; __AR[W[5]] = __AR.n ; print("@G6REG@", __AR.n, type(W[5]))', 'append');
injectRange('POOL', 'W[52] = W[2](_)', ar('W[52]', 'PATCH52'), 'append');
injectRange('PT', '(G[30][b])[G[30][b + 1]] = (r[G[30][b + 2]])', ' ; print("@PT@", tostring(__AR and __AR[G[30][b]] or -1), G[30][b + 1], G[30][b + 2], tostring(r[G[30][b + 2]]))', 'append');
injectRange('ZCALL', 'return z[58](l, z[15])', 'print("@ZCALL@", type(l), type(z and z[15]))', 'before');
let exLo, exHi;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].indexOf('u[58] = (function(_, Y)') >= 0) { exLo = Math.max(0, i - 2); exHi = i + 1700; break; }
}
if (exLo === undefined) { console.log('ABORT: executor def not found'); process.exit(1); }
console.log('executor range ' + (exLo + 1) + '..' + (exHi + 1));
injectRange('EXEC', 'local F, T, A, X, a, m, J, Q, s, Z = u[2](B), 0, (u[35]()), 1', ' ; __EXECC = (__EXECC or 0) + 1 ; if __EXECC < 20000 or __EXECC % 4096 == 0 then local __vn = select("#", ...) ; local __v1, __v2 = ... ; print("@EXEC@", tostring(__AR and _ and __AR[_[2]] or "?"), tostring(B), tostring(_), __vn, tostring(__v1), tostring(__v2)) ; if __YSEEN == nil then __YSEEN = { } end ; local __yk = tostring(Y) ; if not __YSEEN[__yk] then __YSEEN[__yk] = true ; for yi = 0, 300 do local ye = Y[yi] ; if type(ye) == "table" then print("@YIMP@", yi, tostring(ye[1]), tostring(ye[2]), tostring(ye[3])) end end end end', 'append', exLo, exHi);
injectRange('EX', 'local w = (t[L])', ' ; __EX = (__EX or 0) + 1 ; if __OMNI_TICK then __OMNI_TICK() end ; __EXL = __EXL or { } ; local __ak = __AR and _ and __AR[_[2]] ; local __lk = tostring(__ak) .. ":" .. L ; __EXL[__lk] = (__EXL[__lk] or 0) + 1 ; if __EX < 60000 then print("@EX@", L, w, x[L], R[L], c[L], D[L], e[L], I[L]) end', 'append', exLo, exHi, true);
const dump = [
  'do',
  'local __v',
  'print("@PDUMP@", tostring(U[4]), tostring(U[5]), tostring(U))',
  'for k = 1, 11 do',
  '__v = U[k]',
  'if type(__v) == "table" then',
  'print("@PU@", k, "t", tostring(__AR and __AR[__v] or "?"), tostring(#__v))',
  'for m2 = 0, 8192 do if __v[m2] ~= nil then print("@PUE@", k, m2, type(__v[m2]), tostring(__v[m2])) end end',
  'else',
  'print("@PU@", k, type(__v), tostring(__v))',
  'end',
  'end',
  'if type(z[52]) == "table" then',
  'for k = 0, 1300 do __v = z[52][k] if __v ~= nil then print("@PL@", k, type(__v), tostring(__v)) end end',
  'else',
  'print("@PL@", "z52", type(z[52]))',
  'end',
  'local __zc = 0',
  'for k = 0, 1200 do __v = z[k] if __v ~= nil then __zc = __zc + 1 if __zc < 240 then print("@ZS@", k, type(__v), tostring(__v)) end end end',
  'print("@PDUMPE@", __zc)',
  'end'
].join('\n');
injectRange('PDUMP', 'return (b:xp(U))', dump, 'before');
const TICK = 'if __OMNI_TICK then __OMNI_TICK() end';
const ctorStart = lines.findIndex((l) => l.indexOf('_G.SlugID') >= 0);
if (ctorStart < 0) { console.log('ABORT: no SlugID anchor for tick region'); process.exit(1); }
let tickCount = 0;
for (let i = ctorStart; i < lines.length; i++) {
  const tr = lines[i].trim();
  const ind2 = lines[i].match(/^\s*/)[0];
  if (/^until false\s*;?\s*$/.test(tr)) {
    lines[i] = ind2 + TICK + '\n' + lines[i];
    tickCount++;
  } else if (/^while true do\s*$/.test(tr)) {
    lines[i] = lines[i] + '\n' + ind2 + '    ' + TICK;
    tickCount++;
  }
}
console.log('tick injections: ' + tickCount);
if (tickCount < 1) { console.log('ABORT: no tick injection points'); process.exit(1); }
console.log('fails=' + fails);
if (fails > 0) { console.log('ABORT: injection failures'); process.exit(1); }
fs.writeFileSync(OUT, lines.join('\n'));
console.log('written ' + OUT + ' len ' + lines.join('\n').length + ' lines ' + lines.length);
