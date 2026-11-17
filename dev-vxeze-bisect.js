'use strict';
// dev-vxeze-bisect.js -- find where the Vxeze chunk silently stops.
//
// The patched sample prints a stage marker and then produces NO further output
// and NO error. A silent stop means the chunk executed a top-level `return`
// (or the process exited), so the marker immediately BEFORE that point is the
// last one printed.
//
// Method: `local` and `return` are statement-only keywords, so `print("M")`
// can be injected in front of every occurrence without changing the grammar
// (unlike `if`/`do`, which also start expressions and loop headers).
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const SRC = path.resolve(__dirname, 'samples', 'vxeze-init.lua');
const OUT = path.resolve(__dirname, 'out', 'vxeze-bisect.lua');
const LUAU = path.resolve(__dirname, 'vendor', 'luraph', 'bin', 'luau.exe');
const GOOD_SEED = 295932;

const PRELUDE = `
if type(task) ~= "table" then
  task = {
    wait = function(_t) return 0 end,
    spawn = function(f, ...) return f(...) end,
    defer = function(f, ...) return f(...) end,
    delay = function(_t, f, ...) return f(...) end,
  }
end
if type(tick) ~= "function" then tick = function() return os.clock() * 1000 end end
if type(time) ~= "function" then time = function() return os.clock() end end
if type(wait) ~= "function" then wait = function(_t) return 0 end end
if type(spawn) ~= "function" then spawn = function(f, ...) return f(...) end end
if type(delay) ~= "function" then delay = function(_t, f, ...) return f(...) end end
if type(typeof) ~= "function" then typeof = function(v) return type(v) end end
if type(game) ~= "table" then
  game = {
    PlaceId = 0,
    Name = "vxeze-analysis",
    GetService = function(_self, _name)
      return {
        HttpGet = function() return "" end,
        GetAsync = function() return "" end,
        RequestAsync = function() return { Success = true, Body = "" } end,
        Connect = function() return { Disconnect = function() end } end,
        IsConnected = function() return false end,
        GetPlayers = function() return {} end,
      }
    end,
  }
end
`;

function scanKeywords(s) {
  const out = [];
  let i = 0;
  const n = s.length;
  let quote = null;
  let longEq = -1;
  while (i < n) {
    const c = s[i];
    if (quote) {
      if (c === '\\') { i += 2; continue; }
      if (c === quote) quote = null;
      i++;
      continue;
    }
    if (longEq >= 0) {
      const close = ']' + '='.repeat(longEq) + ']';
      if (s.startsWith(close, i)) { i += close.length; longEq = -1; continue; }
      i++;
      continue;
    }
    if (c === '-' && s[i + 1] === '-') {
      if (s[i + 2] === '[') {
        const m = /^\[(=*)\[/.exec(s.slice(i + 2, i + 14));
        if (m) {
          const close = ']' + m[1] + ']';
          const j = s.indexOf(close, i + 2);
          if (j >= 0) { i = j + close.length; continue; }
        }
      }
      while (i < n && s[i] !== '\n') i++;
      continue;
    }
    if (c === '"' || c === "'") { quote = c; i++; continue; }
    if (c === '[') {
      const m = /^\[(=*)\[/.exec(s.slice(i, i + 14));
      if (m) { longEq = m[1].length; i += m[0].length; continue; }
    }
    if (/[A-Za-z_]/.test(c)) {
      let j = i;
      while (j < n && /[A-Za-z0-9_]/.test(s[j])) j++;
      const word = s.slice(i, j);
      if (word === 'local' || word === 'return') out.push({ kw: word, pos: i });
      i = j;
      continue;
    }
    i++;
  }
  return out;
}

function build() {
  const src = fs.readFileSync(SRC, 'utf8');
  let body = src.split('\n').slice(1).join('\n');
  const head = src.slice(0, src.indexOf(body));

  // --- seed neutralisation (writes go to a scratch var, reads see the seed) ---
  body = body.replace(/l_1__1I1\s*=(?!=)/g, '_seedraw=');
  const defRe = /local(\s+)_seedraw=(\(math\.max\(10,14\)\+math\.min\(7,3\)\))/;
  if (!defRe.test(body)) throw new Error('seed definition not found');
  body = body.replace(defRe, (m, ws, expr) => 'local' + ws + '_seedraw=' + expr + ' local l_1__1I1=' + GOOD_SEED);

  // --- marker injection ---
  const spots = scanKeywords(body);
  let out = '';
  let last = 0;
  let idx = 0;
  const map = [];
  for (const sp of spots) {
    out += body.slice(last, sp.pos);
    idx++;
    out += 'print("__OMNI_M' + idx + '@' + sp.pos + '") ';
    map.push({ idx, pos: sp.pos, kw: sp.kw, ctx: body.slice(sp.pos, sp.pos + 90).replace(/\s+/g, ' ') });
    last = sp.pos;
  }
  out += body.slice(last);
  const patched = head + PRELUDE + out;
  fs.writeFileSync(OUT, patched, 'utf8');
  return { count: idx, map, patched };
}

if (require.main === module) {
  const r = build();
  console.log('markers injected: ' + r.count);
  console.log('written -> ' + OUT);
  const res = cp.spawnSync(LUAU, [OUT], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 120000 });
  const stdout = res.stdout || '';
  const stderr = res.stderr || '';
  fs.writeFileSync(path.resolve(__dirname, 'out', 'vxeze-bisect.out.txt'), stdout, 'utf8');
  const lines = stdout.split(/\r?\n/).filter((l) => l.startsWith('__OMNI_M'));
  console.log('stdout markers: ' + lines.length + ' / ' + r.count);
  console.log('stderr: ' + (stderr.trim() ? stderr.trim().split(/\r?\n/)[0] : '(none)'));
  console.log('exit code: ' + res.status + (res.error ? ' (' + res.error.message + ')' : ''));
  console.log('');
  const lastLine = lines[lines.length - 1];
  console.log('LAST MARKER: ' + (lastLine || '(none)'));
  if (lastLine) {
    const m = /__OMNI_M(\d+)@(\d+)/.exec(lastLine);
    if (m) {
      const hit = r.map.find((x) => x.idx === Number(m[1]));
      console.log('  keyword : ' + hit.kw);
      console.log('  offset  : ' + hit.pos);
      console.log('  context : ' + hit.ctx);
      console.log('');
      console.log('--- 900 chars of source after that point ---');
      const raw = fs.readFileSync(SRC, 'utf8');
      const b2 = raw.split('\n').slice(1).join('\n');
      console.log(b2.slice(hit.pos, hit.pos + 900).replace(/\t/g, ' -> '));
    }
  }
  console.log('');
  console.log('--- last 5 markers printed ---');
  for (const l of lines.slice(-5)) {
    const m = /__OMNI_M(\d+)@(\d+)/.exec(l);
    const hit = r.map.find((x) => x.idx === Number(m[1]));
    console.log('  ' + l + '  ' + hit.kw + '  ' + hit.ctx.slice(0, 80));
  }
}
module.exports = { build, scanKeywords };
