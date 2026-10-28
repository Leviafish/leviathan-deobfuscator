'use strict';
const fs = require('fs');

const tracePath = process.argv[2] || 'C:/Users/maiye/Downloads/source_deobfuscated/refined/run1/diag2_trace.log';
const outPath = process.argv[3] || 'D:/Ommi-Deobfuscator/dev_ref_crunch.json';

function decodeP(line) {
  try {
    return Buffer.from(line.slice(3), 'hex').toString('utf8');
  } catch (e) {
    return null;
  }
}

const state = {
  arrays: [],
  g6reg: [],
  patches: [],
  execs: [],
  dispatch: [],
  lHistogram: {},
  pdumps: [],
  pool: [],
  zslots: [],
  exl: [],
  yimp: [],
  arlen: [],
  raw: {},
  counts: {},
  err: null,
  endLine: null,
  cntLines: [],
};

let curPdump = null;
const W = (s) => s.split(/\s+/);

function handleDecoded(s) {
  if (s.startsWith('@NEWARR@')) {
    const p = W(s);
    state.arrays.push({ id: Number(p[1]), name: p[2] });
  } else if (s.startsWith('@G6REG@')) {
    const p = W(s);
    state.g6reg.push({ id: Number(p[1]), type: p[2] });
  } else if (s.startsWith('@PT@')) {
    const p = W(s);
    state.patches.push({ arr: Number(p[1]), s1: Number(p[2]), s2: Number(p[3]), val: p[4] });
  } else if (s.startsWith('@EXEC@')) {
    const p = W(s);
    state.execs.push({ arr: p[1], B: p[2], proto: p[3] || null, vn: p[4] || null, v1: p[5] || null, v2: p[6] || null });
  } else if (s.startsWith('@EXL@')) {
    const p = W(s);
    state.exl.push({ key: p[1], count: Number(p[2]) });
  } else if (s.startsWith('@YIMP@')) {
    const p = W(s);
    state.yimp.push({ i: Number(p[1]), t1: p[2], t2: p[3], t3: p.slice(4).join(' ') });
  } else if (s.startsWith('@ARLEN@')) {
    const p = W(s);
    state.arlen.push({ id: Number(p[1]), len: p[2] });
  } else if (s.startsWith('@EX@')) {
    const p = W(s);
    const rec = { L: Number(p[1]), w: p[2], x: p[3], R: p[4], c: p[5], D: p[6], e: p[7], I: p[8] };
    state.dispatch.push(rec);
    state.lHistogram[p[1]] = (state.lHistogram[p[1]] || 0) + 1;
  } else if (s.startsWith('@PDUMP@')) {
    const p = W(s);
    curPdump = { u4: p[1], u5: p[2], proto: p[3] || null, slots: {}, z52count: 0, zcount: 0 };
    state.pdumps.push(curPdump);
  } else if (s.startsWith('@PU@')) {
    if (!curPdump) return;
    const p = W(s);
    curPdump.slots[p[1]] = { kind: p[2], info: p[3], len: p[4] };
  } else if (s.startsWith('@PUE@')) {
    if (!curPdump) return;
    const p = W(s);
    const k = p[1];
    if (!curPdump.slots[k]) curPdump.slots[k] = { kind: '?', elems: {} };
    if (!curPdump.slots[k].elems) curPdump.slots[k].elems = {};
    curPdump.slots[k].elems[p[2]] = { type: p[3], val: p.slice(4).join(' ') };
  } else if (s.startsWith('@PL@')) {
    const p = W(s);
    state.pool.push({ k: Number(p[1]), type: p[2], val: p.slice(3).join(' ') });
  } else if (s.startsWith('@ZS@')) {
    const p = W(s);
    state.zslots.push({ k: Number(p[1]), type: p[2], val: p.slice(3).join(' ') });
  } else if (s.startsWith('@PDUMPE@')) {
    if (curPdump) curPdump.zcount = Number(W(s)[1]);
    curPdump = null;
  } else if (s.startsWith('@ERR@')) {
    state.err = s;
  }
}

function scan(text) {
  const lines = text.split('\n');
  for (let line of lines) {
    line = line.replace(/\r$/, '');
    if (!line) continue;
    if (line.startsWith('@P@')) {
      const s = decodeP(line);
      if (s) handleDecoded(s);
      continue;
    }
    if (line.startsWith('@')) {
      const a = line.indexOf('@', 1);
      const key = a > 0 ? line.slice(0, a + 1) : line.slice(0, 6);
      state.counts[key] = (state.counts[key] || 0) + 1;
      if (key === '@CNT@') state.cntLines.push(line);
      if (key === '@END@') state.endLine = line;
    }
  }
}

const SIZE_CAP = 400 * 1024 * 1024;
const st = fs.statSync(tracePath);
if (st.size <= SIZE_CAP) {
  scan(fs.readFileSync(tracePath, 'utf8'));
} else {
  const fd = fs.openSync(tracePath, 'r');
  const head = Buffer.alloc(200 * 1024 * 1024);
  const n1 = fs.readSync(fd, head, 0, head.length, 0);
  const tail = Buffer.alloc(150 * 1024 * 1024);
  const n2 = fs.readSync(fd, tail, 0, tail.length, st.size - tail.length);
  fs.closeSync(fd);
  scan(head.slice(0, n1).toString('utf8') + '\n@OMNI_MID@\n' + tail.slice(0, n2).toString('utf8'));
}

const summary = {
  traceFile: tracePath,
  arrays: state.arrays.length,
  arrayNames: state.arrays.reduce((m, a) => { m[a.name] = (m[a.name] || 0) + 1; return m; }, {}),
  g6reg: state.g6reg.length,
  patches: state.patches.length,
  execs: state.execs.length,
  execTop: (() => {
    const m = {};
    for (const e of state.execs) m[e.arr + '|' + e.B] = (m[e.arr + '|' + e.B] || 0) + 1;
    return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 12);
  })(),
  dispatch: state.dispatch.length,
  lTop: Object.entries(state.lHistogram).sort((a, b) => b[1] - a[1]).slice(0, 15),
  pdumps: state.pdumps.length,
  pool: state.pool.length,
  poolStrings: state.pool.filter((p) => p.type === 'string').length,
  zslots: state.zslots.length,
  exl: state.exl.length,
  yimp: state.yimp.length,
  arlen: state.arlen.length,
  rawCounts: Object.entries(state.counts).sort((a, b) => b[1] - a[1]).slice(0, 20),
  err: state.err,
  endLine: state.endLine,
  cntTail: state.cntLines.slice(-3),
};

fs.writeFileSync(outPath, JSON.stringify({
  summary,
  arrays: state.arrays,
  g6reg: state.g6reg,
  patches: state.patches,
  pdumps: state.pdumps,
  pool: state.pool,
  zslots: state.zslots,
  execs: state.execs.slice(0, 50000),
  dispatch: state.dispatch.slice(0, 200000),
  exl: state.exl,
  yimp: state.yimp,
  arlen: state.arlen,
}, null, 1));
console.log(JSON.stringify(summary, null, 1));
