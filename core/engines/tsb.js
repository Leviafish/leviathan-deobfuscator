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

// Custom base64 decoder for TSB variant with LPHABET alphabet
function decodeCustomBase64(str, alphabet) {
  if (!alphabet || alphabet.length !== 64) return null;
  const decodeMap = new Uint8Array(256);
  for (let i = 0; i < 64; i++) {
    decodeMap[alphabet.charCodeAt(i)] = i;
  }
  let out = '';
  let buffer = 0;
  let bits = 0;
  for (let i = 0; i < str.length; i++) {
    const v = decodeMap[str.charCodeAt(i)];
    if (v === 0 && str[i] !== alphabet[0]) continue; // skip invalid
    buffer = (buffer << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out += String.fromCharCode((buffer >> bits) & 0xFF);
    }
  }
  return out;
}

function extractCustomBase64Table(src) {
  // Look for: __ALPHABET = "..." (64-char custom base64 alphabet)
  const alphabetMatch = /(\w+)\s*=\s*"([A-Za-z0-9+\/=]{64})"/.exec(src);
  if (!alphabetMatch) return null;
  const alphabet = alphabetMatch[2];
  // Search the ENTIRE source for large strings (the table is often BEFORE the alphabet)
  const strings = [];
  let i = 0;
  while (i < src.length && strings.length < 200) {
    if (src.charCodeAt(i) === 34) { // "
      let j = i + 1;
      let esc = false;
      while (j < src.length && j - i < 200000) {
        const c = src.charCodeAt(j);
        if (esc) { esc = false; }
        else if (c === 92) { esc = true; }
        else if (c === 34) { break; }
        else if (c === 10) { break; }
        j++;
      }
      if (src.charCodeAt(j) === 34) {
        const raw = src.slice(i + 1, j);
        if (raw.length > 500) { // Only large strings
          strings.push({ raw, start: i, end: j });
        }
        i = j + 1;
        continue;
      }
    }
    i++;
  }
  // Filter: keep only strings that use characters from the alphabet (likely encoded)
  const validStrings = strings.filter(s => {
    const sample = s.raw.slice(0, Math.min(200, s.raw.length));
    let valid = 0;
    for (let k = 0; k < sample.length; k++) {
      const idx = alphabet.indexOf(sample[k]);
      if (idx >= 0) valid++;
    }
    return valid / sample.length > 0.8; // 80% of chars in alphabet
  });
  return { alphabet, strings: validStrings };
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

  // Try custom base64 string table (TSB variant with LPHABET)
  let customDecoded = null;
  if (blobs.length === 0) {
    onProgress && onProgress({ stage: 'tsb', note: 'scanning custom base64 string table (LPHABET)', pct: 40 });
    const customTable = extractCustomBase64Table(src);
    if (customTable && customTable.strings.length > 0) {
      lines.push(`custom base64 table: FOUND (alphabet=${customTable.alphabet}, ${customTable.strings.length} large strings)`);
      const decodedStrings = [];
      for (const s of customTable.strings) {
        const decoded = decodeCustomBase64(s.raw, customTable.alphabet);
        if (decoded) {
          decodedStrings.push(decoded);
          const printable = extractPrintable(Buffer.from(decoded, 'latin1'));
          for (const p of printable) {
            if (p.length >= 4 && allStrings.size < 3000) allStrings.add(p);
          }
        }
      }
      lines.push(`custom base64 decoded: ${decodedStrings.length} strings`);
      // Try to find embedded Lua in concatenated decoded data
      const concat = decodedStrings.join('');
      if (concat.length > 200) {
        const stripped = concat.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '');
        if (/\b(local|function)\b/.test(stripped) && /\bend\b/.test(stripped)) {
          const printableRatio = (stripped.match(/[\x20-\x7e\n]/g) || []).length / stripped.length;
          if (printableRatio > 0.7) {
            customDecoded = stripped;
            lines.push(`embedded Lua payload: FOUND in custom base64 table (${customDecoded.length} bytes)`);
          }
        }
      }
    }
  }

  onProgress && onProgress({ stage: 'tsb', note: 'recovering constants from decoded blobs', pct: 65 });

  const strs = [...allStrings];
  lines.push(`strings recovered : ${strs.length}`);

  if (blobs.length === 0 && strs.length === 0 && !/TSB/i.test(src.slice(0, 2048)) && !customDecoded) {
    return { ok: false, rejected: true, error: 'no TSB/buffer-VM structures found (no lxm blobs, no string pool, no custom base64 table)' };
  }

  if (customDecoded) {
    onProgress && onProgress({ stage: 'tsb', note: 'embedded Lua payload recovered from custom base64 table', pct: 95 });
    return {
      ok: true,
      output: customDecoded,
      log: [...lines, `embedded Lua payload : FOUND in custom base64 table — returned as the deobfuscated source`],
      stats: { blobs: blobs.length, strings: strs.length, embeddedPayload: true, customBase64: true, note: 'TSB variant: custom base64 string table decoded, embedded Lua payload recovered' },
      artifacts: [{ name: 'strings.txt', content: strs.join('\n') }],
    };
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
