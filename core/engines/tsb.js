'use strict';

const { beautify } = require('../beautify');
const { buildOpcodeReport } = require('../vmmap');

function luaUnescape(v) {
  return v
    .replace(/\\(\d{1,3})/g, (_, d) => String.fromCharCode(parseInt(d, 10) & 0xff))
    .replace(/\\x([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, '\t')
    .replace(/\\r/g, '\r')
    .replace(/\\["'\\]/g, (m) => m.slice(1));
}

function decodeTsb(cipher, key) {
  const out = Buffer.alloc(cipher.length);
  for (let i = 0; i < cipher.length; i++) {
    out[i] = cipher[i] ^ ((key + i * 7) & 255);
  }
  return out;
}

function collectEscapedStrings(src) {
  const out = [];
  let i = 0;
  const n = src.length;
  while (i < n && out.length < 5000) {
    if (src.charCodeAt(i) === 34) {
      let j = i + 1;
      let esc = false;
      while (j < n && j - i < 2000000) {
        const c = src.charCodeAt(j);
        if (esc) {
          esc = false;
        } else if (c === 92) {
          esc = true;
        } else if (c === 34) {
          break;
        } else if (c === 10) {
          break;
        }
        j++;
      }
      if (src.charCodeAt(j) === 34) {
        out.push({ raw: src.slice(i + 1, j), start: i, end: j });
        i = j + 1;
        continue;
      }
    }
    i++;
  }
  return out;
}

function printableRatio(buf) {
  if (!buf.length) return 0;
  let good = 0;
  const sample = buf.length > 4096 ? buf.length / 8 : buf.length;
  for (let i = 0; i < buf.length; i += Math.max(1, Math.floor(buf.length / sample))) {
    const c = buf[i];
    if ((c >= 32 && c < 127) || c === 10 || c === 9 || c === 13) good++;
  }
  return good / Math.max(1, Math.floor(sample));
}

function decodeLxmCalls(src) {
  const results = [];
  const strings = collectEscapedStrings(src);
  const re = /lxm\s*\(\s*"\s*/gi;
  let m;
  while ((m = re.exec(src)) && results.length < 2000) {
    const strStart = m.index + m[0].length - 1;
    const str = strings.find((s) => s.start === strStart);
    if (!str) continue;
    const tail = src.slice(str.end + 1, Math.min(src.length, str.end + 64));
    const km = /^\s*,\s*([0-9]+\.?[0-9]*)\s*\)/.exec(tail);
    if (!km) continue;
    const key = Math.floor(parseFloat(km[1])) & 255;
    const cipher = luaUnescape(str.raw);
    const buf = Buffer.from(cipher, 'latin1');
    const plain = decodeTsb(buf, key);
    results.push({ key, size: buf.length, plain, at: m.index });
  }
  return results;
}

function extractPrintable(buf, minLen = 4) {
  const out = [];
  let cur = '';
  for (let i = 0; i < buf.length; i++) {
    const c = buf[i];
    if ((c >= 32 && c < 127) || c === 9) {
      cur += String.fromCharCode(c);
    } else {
      if (cur.length >= minLen) out.push(cur);
      cur = '';
    }
  }
  if (cur.length >= minLen) out.push(cur);
  return out;
}

function vmStructure(src) {
  const info = {};
  info.bufferOps = (src.match(/buffer\.(create|readstring|readu8|writeu8|writestring|readi8|readu16|readi32|readf32)/g) || []).length;
  info.bxorCalls = (src.match(/bit32\.bxor/g) || []).length;
  info.bandCalls = (src.match(/bit32\.band/g) || []).length;
  info.dispatchLoops = (src.match(/while\s+(?:true|0x0|1\.)\s+do/g) || []).length;
  info.decimalLits = (src.match(/\d+\.(\s|,|\))/g) || []).length;
  info.getfenv = /getfenv\s*\(\s*0\.?\s*\)/.test(src) ? 1 : 0;
  const fnMatches = src.match(/local\s+function\s+[\w$]+/g) || [];
  info.functions = fnMatches.length;
  return info;
}

function findEmbeddedLua(blobs) {
  for (const b of blobs) {
    const txt = b.plain.toString('latin1');
    if (txt.length < 200) continue;
    const stripped = txt.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '');
    if (!/\b(local|function)\b/.test(stripped)) continue;
    if (!/\bend\b/.test(stripped)) continue;
    const printable = (stripped.match(/[\x20-\x7e\n]/g) || []).length / stripped.length;
    if (printable < 0.9) continue;
    return { txt: stripped, key: b.key, size: b.size };
  }
  return null;
}

async function run(source, opts, onProgress) {
  const src = String(source || '');
  onProgress && onProgress({ stage: 'tsb', note: 'scanning lxm XOR decoders', pct: 30 });
  const blobs = decodeLxmCalls(src);
  const vm = vmStructure(src);
  let vmMap = null;
  try {
    vmMap = buildOpcodeReport(src);
  } catch {}
  const lines = [];
  lines.push(`TSB / buffer-VM extraction report`);
  lines.push(`lxm blobs decoded : ${blobs.length} (formula: plain[i] = cipher[i] XOR ((key + i*7) & 255))`);
  lines.push(`VM structure      : ${vm.functions} functions, ${vm.dispatchLoops} dispatch loop(s), ${vm.bufferOps} buffer ops, ${vm.bxorCalls} bxor, ${vm.bandCalls} band, ${vm.decimalLits} decimal-suffixed literals`);
  if (vmMap) lines.push(`opcode map        : ${vmMap.handlers.length} handler(s), ${vmMap.stateConsts.length} state constants extracted`);

  const allStrings = new Set();
  let printableBlobs = 0;
  for (const b of blobs) {
    const strs = extractPrintable(b.plain);
    if (printableRatio(b.plain) > 0.6) printableBlobs++;
    for (const s of strs) {
      if (s.length >= 4 && allStrings.size < 3000) allStrings.add(s);
    }
  }
  if (blobs.length) {
    const total = blobs.reduce((a, b) => a + b.size, 0);
    lines.push(`decoded bytes     : ${total} across ${blobs.length} blob(s), ${printableBlobs} mostly-printable`);
  }
  onProgress && onProgress({ stage: 'tsb', note: 'recovering constants from decoded blobs', pct: 65 });

  const strs = [...allStrings];
  lines.push(`strings recovered : ${strs.length}`);

  if (blobs.length === 0 && strs.length === 0 && !/TSB/i.test(src.slice(0, 2048))) {
    return { ok: false, rejected: true, error: 'no TSB/buffer-VM structures found (no lxm blobs, no string pool)' };
  }

  const embedded = findEmbeddedLua(blobs);
  if (embedded) {
    onProgress && onProgress({ stage: 'tsb', note: 'embedded Lua payload recovered from decoded blob', pct: 95 });
    return {
      ok: true,
      output: embedded.txt,
      log: [...lines, `embedded Lua payload : FOUND in blob (key=${embedded.key}, ${embedded.size} bytes) — returned as the deobfuscated source`],
      stats: { blobs: blobs.length, strings: strs.length, embeddedPayload: true, note: 'the VM pack embeds a plain Lua payload — recovered in full' },
      artifacts: [{ name: 'strings.txt', content: strs.join('\n') }],
    };
  }

  const artifacts = [
    { name: 'tsb_report.txt', content: lines.join('\n') },
    { name: 'tsb_decoded_blobs.bin', content: Buffer.from(blobs.map((b) => b.plain).join('\n--BLOB--\n'), 'binary').toString('binary') },
  ];
  if (vmMap && vmMap.handlers.length) artifacts.push({ name: 'opcode_map.txt', content: vmMap.report });
  if (strs.length) artifacts.push({ name: 'strings.txt', content: strs.join('\n') });

  const output = beautify(src.length > 400000 ? src.slice(0, 400000) : src);
  onProgress && onProgress({ stage: 'tsb', note: 'done', pct: 95 });
  return {
    ok: true,
    partial: true,
    output,
    log: lines,
    stats: { blobs: blobs.length, strings: strs.length, note: 'buffer-VM family: constants + structure recovered statically. Full devirtualization needs the per-build opcode map — run the emulator engine alongside for dynamic recovery.' },
    artifacts,
  };
}

module.exports = { run, decodeTsb, decodeLxmCalls, label: 'TSB / buffer-VM (static)', id: 'tsb' };
