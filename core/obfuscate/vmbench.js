'use strict';
// vmbench.js — the bytecode-VM performance benchmark.
//
// A perf claim that cannot be re-run is a rumour. This measures the VM the
// same way every time:
//
//   * the same source for the original and the build
//   * the same runner (the vendored luau)
//   * the timing taken INSIDE the script with os.clock(), so the process
//     spawn is excluded
//   * three runs, and the MEDIAN is reported
//
// The numbers are the honest cost of an interpreter written in Luau: the
// operand stack and the local slots are Lua tables, so every push, pop and
// local access is a table operation.
//
//   node cli-obfuscate.js --vmbench

const { obfuscate } = require('./index');
const { runLuau } = require('./runner');

const WORKLOADS = [
  {
    name: 'loop-5m',
    source: 'local t0=os.clock()\nlocal s=0\nfor i=1,5000000 do s=s+i end\nprint(s, os.clock()-t0)\n',
  },
  {
    name: 'call-1m',
    source: 'local t0=os.clock()\nlocal function f(a,b) return a+b end\nlocal s=0\nfor i=1,1000000 do s=f(s,i) end\nprint(s, os.clock()-t0)\n',
  },
  {
    name: 'locals-1m',
    source: 'local t0=os.clock()\nlocal s=0\nfor i=1,1000000 do local x=i local y=x+1 s=s+y end\nprint(s, os.clock()-t0)\n',
  },
  {
    name: 'table-200k',
    source: 'local t0=os.clock()\nlocal t={}\nfor i=1,200000 do t[i]=i*2 end\nprint(#t, os.clock()-t0)\n',
  },
  {
    name: 'string-100k',
    source: 'local t0=os.clock()\nlocal s=""\nfor i=1,100000 do s=s.."x" end\nprint(#s, os.clock()-t0)\n',
  },
];

function median(values) {
  const s = values.slice().sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

async function runVmBench(opts = {}) {
  const preset = opts.preset || 'maximum';
  const seed = opts.seed === undefined ? 42 : opts.seed;
  const runs = Math.max(1, Number(opts.runs) || 3);
  const rows = [];
  for (const w of WORKLOADS) {
    const built = obfuscate(w.source, { preset, seed });
    if (!built.ok) {
      rows.push({ name: w.name, ok: false, error: built.error });
      continue;
    }
    const vmTimes = [];
    const nativeTimes = [];
    for (let i = 0; i < runs; i++) {
      const native = await runLuau(w.source, 120000);
      const vm = await runLuau(built.output, 120000);
      nativeTimes.push(parseFloat(String(native.stdout).split('\t').pop()) * 1000);
      vmTimes.push(parseFloat(String(vm.stdout).split('\t').pop()) * 1000);
    }
    const nativeMs = median(nativeTimes);
    const vmMs = median(vmTimes);
    rows.push({
      name: w.name, ok: true,
      nativeMs: +nativeMs.toFixed(1),
      vmMs: +vmMs.toFixed(1),
      ratio: +(vmMs / nativeMs).toFixed(1),
      runs: vmTimes.map((t) => Math.round(t)),
    });
  }
  return { preset, seed, runs, rows };
}

module.exports = { runVmBench, WORKLOADS };
