'use strict';

const MAX_SCAN = 512 * 1024;
const RUN_CAP = 64;

function condense(src) {
  let out = '';
  let i = 0;
  const n = src.length;
  const stats = { maxAlnumRun: 0, longBase36: 0, longB64: 0 };
  while (i < n) {
    const code = src.charCodeAt(i);
    const isAlnum = (code >= 48 && code <= 57) || (code >= 65 && code <= 90) || (code >= 97 && code <= 122) || code === 43 || code === 47 || code === 61;
    if (isAlnum) {
      let j = i;
      while (j < n) {
        const k = src.charCodeAt(j);
        if (!((k >= 48 && k <= 57) || (k >= 65 && k <= 90) || (k >= 97 && k <= 122) || k === 43 || k === 47 || k === 61)) break;
        j++;
      }
      const len = j - i;
      if (len > stats.maxAlnumRun) stats.maxAlnumRun = len;
      if (len >= 512 && /^[0-9A-Z]+$/.test(src.slice(i, i + 4096))) {
        const allUpper = /^[0-9A-Z]*$/.test(src.slice(i, j > i + 4096 ? i + 4096 : j));
        if (allUpper) stats.longBase36++;
        else stats.longB64++;
      }
      out += src.slice(i, Math.min(j, i + RUN_CAP));
      if (len > RUN_CAP) out += '\u0000run';
      i = j;
      continue;
    }
    out += src[i];
    i++;
  }
  return { text: out, stats };
}

function slice(src) {
  return src.length > MAX_SCAN ? src.slice(0, MAX_SCAN) : src;
}

function hits(re, src, limit = 3) {
  const out = [];
  const r = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
  let m;
  while ((m = r.exec(src)) && out.length < limit) out.push(m[0].length > 48 ? m[0].slice(0, 48) + '\u2026' : m[0]);
  return out;
}

function countVmDispatch(src) {
  const loops = (src.match(/while\s+(true|0x0|1)\s+do/g) || []).length;
  const numIdx = (src.match(/\[\d{4,6}\]/g) || []).length;
  const opIf = (src.match(/if\s+\w+\s*[=~]=\s*\d+\s*then/g) || []).length;
  return loops * 40 + Math.min(numIdx, 2000) / 40 + Math.min(opIf, 2000) / 60;
}

function structuralVmScore(src) {
  let s = countVmDispatch(src);
  if (/function\s+\w+\(/.test(src)) s += 5;
  const packed = (src.match(/string\.char|bit32|\.bxor|table\.concat/g) || []).length;
  s += Math.min(packed, 200) / 10;
  return s;
}

const SIGNATURES = [
  {
    engine: 'luraph15',
    label: 'Luraph v15/v14 (trace devirtualizer)',
    weight: 0.98,
    test(src, st) {
      const header = /protected using Luraph Obfuscator v(\d+)(?:\.(\d+))?/i.exec(src.slice(0, 500));
      if (header) {
        const major = header[1];
        if (major === '15' || major === '14') {
          return { confidence: 0.98, hits: ['luraph v' + major + ' header -> trace devirtualizer'] };
        }
      }
      if (/LPH_(CRASH|ENCSTR|ENCFUNC)\b/.test(src) && /return\s*setmetatable\s*\(\s*\{/.test(src)) {
        return { confidence: 0.85, hits: ['LPH markers + VM chunk shape'] };
      }
      return null;
    },
  },
  {
    engine: 'luraph',
    label: 'Luraph v15/v14',
    weight: 0.95,
    test(src, st) {
      const h = [
        ...hits(/\bLPH_(CRASH|ENCSTR|ENCFUNC|JIT|NO_VIRTUALIZE|INCSTR|SRCINCSTR|ENCNUM)\b/g, src, 6),
        ...hits(/lura\.ph/g, src, 2),
        ...hits(/protected using Luraph Obfuscator v?\d[\w.]*/gi, src, 2),
      ];
      const definitive = /protected using Luraph Obfuscator/i.test(src) && (/return\s*setmetatable\s*\(\s*\{/.test(src) || /\bLPH_\w+/.test(src));
      if (h.length > 0) return { confidence: definitive ? 1 : Math.min(1, 0.65 + h.length * 0.08), hits: definitive ? [...h, 'watermark+layout fingerprint'] : h };
      const vm = structuralVmScore(src);
      if (vm > 120 && /\bLPH\b|luraph/i.test(src)) return { confidence: 0.55, hits: ['structural+keyword'] };
      return null;
    },
  },
  {
    engine: 'prometheus',
    label: 'Prometheus',
    weight: 0.9,
    test(src, st) {
      const h = [
        ...hits(/Prometheus|prometheus\.github\.io/g, src, 3),
        ...hits(/v\d+\s*=\s*\{\s*"[A-Za-z0-9+/=]{4,}"/g, src, 2),
        ...hits(/local\s+\w+\s*=\s*\{\s*"[A-Za-z0-9+/=]{6,}"/g, src, 2),
        ...hits(/local\s+\w+\s*=\s*\{\s*"(?:\\\d{3}){8,}"/g, src, 2),
      ];
      const vm = countVmDispatch(src);
      const b64str = /"(?:\\\d{3}){8,}"|"[A-Za-z0-9+/]{12,}={1,2}"/.test(src);
      const tableHead = /return\s*\(?\s*function\s*\(\s*\.\.\.\s*\)\s*local\s+\w+\s*=\s*\{/.test(src);
      if (h.length > 0) return { confidence: Math.min(1, 0.7 + h.length * 0.06), hits: h };
      if (tableHead && b64str) return { confidence: 0.75, hits: ['prometheus-family wrapper: string table + b64/escaped constants'] };
      if (vm > 150 && st.longB64 > 0) return { confidence: 0.5, hits: ['vm+b64table'] };
      return null;
    },
  },
  {
    engine: 'moonsec',
    label: 'MoonSec V3',
    weight: 0.9,
    test(src, st) {
      const h = [...hits(/[\w_]*[Mm]oon[Ss]ec[\w_]*/g, src, 5), ...hits(/_MoonSec[\w_]*/g, src, 3)];
      if (h.length > 0) return { confidence: Math.min(1, 0.6 + h.length * 0.07), hits: h };
      const vm = countVmDispatch(src);
      if (vm > 150 && /MSEC|moon[_ ]?sec/i.test(src)) return { confidence: 0.5, hits: ['vm+keyword'] };
      return null;
    },
  },
  {
    engine: 'f77',
    label: '77fuscator',
    weight: 0.95,
    test(src, st) {
      const h = hits(/77FUS\|[0-9A-Z]{8,}/g, src, 2);
      if (h.length > 0) return { confidence: 0.98, hits: ['77FUS| blob'] };
      if (st.longBase36 > 0 && /decompress|lzw|char\b/i.test(src)) return { confidence: 0.6, hits: ['long-base36'] };
      return null;
    },
  },
  {
    engine: 'luaobfuscator',
    label: 'LuaObfuscator.com',
    weight: 0.95,
    test(src, st) {
      const h = [...hits(/LuaObfuscator\.com/g, src, 2), ...hits(/Much Love,?\s*Ferib/g, src, 2)];
      if (h.length > 0) return { confidence: 0.97, hits: h };
      const boot = /local\s+\w+\s*=\s*\{\s*(\d+\s*,\s*){8,}\d+\s*\}/.test(src);
      const xor = /bxor|bit32\.bxor|string\.char/.test(src);
      if (boot && xor) return { confidence: 0.55, hits: ['bootstrap+xor'] };
      return null;
    },
  },
  {
    engine: 'moonveil',
    label: 'Moonveil',
    weight: 0.85,
    test(src, st) {
      const h = hits(/[\w_]*[Mm]oon[Vv]eil[\w_]*/g, src, 4);
      if (h.length > 0) return { confidence: Math.min(1, 0.7 + h.length * 0.06), hits: h };
      return null;
    },
  },
  {
    engine: 'sourcelua',
    label: 'Source.lua / Kryptic VM',
    weight: 0.93,
    test(src, st) {
      const h = [
        ...hits(/_G\.SlugID|PandaKrypticCfg|Kryptic Loader|pandauth\.com/g, src, 3),
        ...hits(/0[xX][0-9a-fA-F]{1,5}_[0-9a-fA-F]+|0[bB][01]{2,}_[01]+/g, src, 3),
        ...hits(/\\z\s*\r?\n|\\u\{[0-9a-fA-F]{1,6}\}/g, src, 3),
        ...hits(/repeat\s+if\s+\w+\s*[=~]=\s*-?0[xXbB]/g, src, 3),
      ];
      const vmHandlers = (src.match(/\w+=function\(/g) || []).length;
      const spinLoops = (src.match(/until\s+false/g) || []).length;
      if (h.length > 0) return { confidence: Math.min(1, 0.68 + h.length * 0.09), hits: h };
      if (vmHandlers >= 12 && spinLoops >= 3) return { confidence: 0.62, hits: ['state-machine VM: ' + vmHandlers + ' handlers, ' + spinLoops + ' spin loops'] };
      return null;
    },
  },
  {
    engine: 'tsb',
    label: 'TSB / buffer-VM',
    weight: 0.92,
    test(src, st) {
      const h = hits(/\bTSB\b/g, src, 3);
      const bufOps = (src.match(/buffer\.(create|readstring|readu8|writeu8)/g) || []).length;
      const bxor = /bit32\.bxor/.test(src);
      const decimals = (src.match(/\d+\.(?=\s|,|\))/g) || []).length;
      const getfenv0 = /getfenv\s*\(\s*0\.?\s*\)/.test(src);
      if (bufOps >= 3 && bxor && (getfenv0 || decimals > 40)) {
        return { confidence: Math.min(0.97, 0.7 + bufOps * 0.02 + (h.length ? 0.1 : 0)), hits: h.length ? h : ['buffer-VM+bxor+decimals'] };
      }
      if (bufOps >= 6 && bxor) return { confidence: 0.6, hits: ['buffer-VM+bxor'] };
      return null;
    },
  },
  {
    engine: 'ironveil',
    label: 'Ironveil v1',
    weight: 0.95,
    test(src, st) {
      const h = hits(/Obfuscated using ironveil|ironveil v\d|discord\.gg\/qKyZKDWZRQ/gi, src, 3);
      if (h.length > 0) return { confidence: 0.98, hits: h };
      return null;
    },
  },
  {
    engine: 'clyde',
    label: 'Clyde Protection',
    weight: 0.95,
    test(src, st) {
      const h = hits(/clyde[\w_-]*protection|Clyde Protection|made by clyde|clyde\.gg/gi, src, 3);
      if (h.length > 0) return { confidence: 0.9, hits: h };
      return null;
    },
  },
  {
    engine: 'goofyscator',
    label: 'Goofyfuscator v10',
    weight: 0.95,
    test(src, st) {
      const h = hits(/goofyfuscator|goofyscator|GoofyfuscatorV10|goofy[-_ ]?review/gi, src, 3);
      if (h.length > 0) return { confidence: 0.9, hits: h };
      return null;
    },
  },
  {
    engine: 'luast',
    label: 'LUAST v1.0.1',
    weight: 0.95,
    test(src, st) {
      const h = hits(/LUAST|luast|Ouroboros raw/gi, src, 3);
      if (h.length > 0) return { confidence: 0.9, hits: h };
      return null;
    },
  },
  {
    engine: 'hercules',
    label: 'Hercules VM/bytecode',
    weight: 0.95,
    test(src) {
      const h = hits(/Obfuscated by Hercules|WrapState\s*\(\s*BcToState\s*\(/gi, src, 3);
      if (h.length > 0) return { confidence: 0.92, hits: h };
      if (/local\s+\w+\s*,\s*\w+\s*,\s*\w+\s*=\s*"[0-9a-fA-F]{200,}"\s*,\s*\d+\s*,\s*\{\}[\s\S]{0,400}\(\s*b\s*-\s*\w+\s*\+\s*256\s*\)\s*%\s*256/.test(src)) {
        return { confidence: 0.88, hits: ['hex-shift Lua5.4 bytecode payload'] };
      }
      return null;
    },
  },
  {
    engine: 'ironbrew2',
    label: 'IronBrew2 / AztupBrew',
    weight: 0.95,
    test(src) {
      const h = hits(/return table\.concat\([_\-a-zA-Z0-9]+\)|return [_\-a-zA-Z0-9]+\(true, ?\{\}, ?[_\-a-zA-Z0-9]+\(\)\)\(\)|bit and bit\.bxor or function\([_\-a-zA-Z0-9]+, ?[_\-a-zA-Z0-9]+\)/g, src, 3);
      if (h.length > 0) return { confidence: 0.92, hits: h };
      return null;
    },
  },
  {
    engine: 'moonsecv2',
    label: 'MoonSec V2',
    weight: 0.95,
    test(src) {
      const h = hits(/\.\.:::MoonSec:::\.\./g, src, 3);
      if (h.length > 0) return { confidence: 0.95, hits: h };
      return null;
    },
  },
  {
    engine: 'leviathan',
    label: 'Leviathan (JS obfuscator)',
    weight: 0.95,
    test(src, st) {
      const h = hits(/-- This file was generated by[^\n]{0,40}/g, src, 3);
      // bytecode-VM build: the program is compiled to bytecode and interpreted
      // by an embedded VM — there is no source text in the file at all
      const fp = require('./obfuscate/fingerprint');
      if (fp.isBytecodeVm(src)) {
        return { confidence: 0.99, hits: [...h, 'bytecode VM (compiled image, no source text)'], vm: 'bytecode' };
      }
      if (fp.isProgramVm(src)) {
        return { confidence: 0.97, hits: [...h, 'program VM (encrypted blob, loadstring)'], vm: 'program' };
      }
      if (fp.isPooledStringVm(src)) {
        return { confidence: 0.97, hits: [...h, 'pooled string VM'] };
      }
      // legacy banner builds (the header is opt-in now, but old files still exist)
      if (h.length > 0) return { confidence: 0.85, hits: h };
      return null;
    },
  },
  {
    engine: 'vxeze',
    label: 'Vxeze Studio (protected stream loader)',
    weight: 0.97,
    test(src, st) {
      const markers = [];
      if (/--\s*Vxeze stream transport v1\b/i.test(src)) markers.push('Vxeze stream transport v1 header');
      if (/string\.char\(69,36,59,94,91,33,45,121,38,58,66,77,103,79,114,35,117,112,64,83,119,99,105,46,62,82,70,84,90,57,122,40,86,110,75,53,106,43,49,81,88,116,113,76,100,71,54,37,124,67,44,48,61,96,52,89,73,80,63,123,51,41,65,50,47,102,111,118,85,107,109,42,126,97,101,60,68,55,125,104,108,95,115,74,120\)/.test(src)) {
        markers.push('base85 alphabet (85 chars)');
      }
      if (/local\s+_o__II___0Oll\s*=\s*"[^"]*"/.test(src)) markers.push('base85 payload literal');
      if (/ij__i_Ij______j/.test(src)) markers.push('base85 decoder symbol');
      if (markers.length >= 2) return { confidence: 0.97, hits: markers };
      if (markers.length === 1 && /l_1__1I1/.test(src)) return { confidence: 0.8, hits: markers };
      return null;
    },
  },
  {
    engine: 'generic',
    label: 'Generic / PSU / gsub / Luarmor loaders',
    weight: 0.7,
    test(src, st) {
      const luarmorHits = [
        /luarmor\.net|Luarmor/i,
        /\bluraph_runtime1\s*\(/,
        /GetTutorialState\(\s*"nil\s+nil\s+/,
        /getfenv\(\)\s*\[\s*tbl\w+\s*\]\s*=/,
        /writefile\(\s*"luarmor-error-log\.txt"/,
        /[a-z]{1,3}\d-roblox-auth\.luarmor\.net/,
        /ce_like_loadstring_fn/,
        /Kick\(\s*"\[Luarmor\]/,
      ].filter((r) => r.test(src)).length;
      if (luarmorHits >= 2) return { confidence: 0.92, hits: ['luarmor auth-gated loader (' + luarmorHits + ' signatures)'] };
      const h = [
        ...hits(/gsub\.?Obfuscator|Federal#\d+/g, src, 2),
        ...hits(/_PSU_|Text_PSU|execute:game|PSU_\d/g, src, 2),
        ...hits(/[\w_]*[Ll]ua[rR]mor[\w_]*/g, src, 2),
      ];
      if (h.length > 0) return { confidence: 0.75, hits: h };
      return null;
    },
  },
];

function detect(source) {
  const raw = String(source || '');
  if (!raw.trim()) return { engine: null, confidence: 0, candidates: [], hits: [] };
  const src = slice(raw);
  const { text, stats } = condense(src);
  const found = [];
  for (const sig of SIGNATURES) {
    try {
      const r = sig.test(text, stats);
      if (r) found.push({ engine: sig.engine, label: sig.label, confidence: Math.min(1, r.confidence * sig.weight + sig.weight * 0.05), hits: r.hits });
    } catch {}
  }
  found.sort((a, b) => b.confidence - a.confidence);
  const top = found[0];
  return {
    engine: top ? top.engine : null,
    confidence: top ? top.confidence : 0,
    candidates: found,
    hits: top ? top.hits : [],
  };
}

const LOADER_RE = /\b(?:local\s+)?(?:URL|url|LINK|link|SCRIPT_URL|scriptUrl)\s*=\s*["'](https?:\/\/[^"']{8,300})["']/g;

function extractLoaderUrls(src) {
  const urls = new Set();
  let m;
  const re1 = new RegExp(LOADER_RE.source, 'g');
  while ((m = re1.exec(src)) && urls.size < 8) urls.add(m[1]);
  const re2 = /(?:HttpGet|http\.get|request|http_request|syn\.request|game:service\(\s*["']HttpService["']\s*\)\s*:\s*GetAsync)\s*\(\s*["'](https?:\/\/[^"']{8,300})["']/gi;
  while ((m = re2.exec(src)) && urls.size < 12) urls.add(m[1]);
  return [...urls];
}

function isLoader(src) {
  const hasFetch = /HttpGet|http\.get|HttpService\s*:\s*GetAsync|http_request|syn\.request/i.test(src);
  const hasLoad = /loadstring|load\s*\(/.test(src);
  const hasWrite = /writefile|print|log/i.test(src);
  const urls = extractLoaderUrls(src);
  return urls.length > 0 && hasFetch && (hasLoad || hasWrite);
}

module.exports = { detect, extractLoaderUrls, isLoader, structuralVmScore };
