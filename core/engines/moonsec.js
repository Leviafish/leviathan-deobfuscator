'use strict';

const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { makeWorkspace, writeIn, cleanup } = require('../workspace');
const { beautify } = require('../beautify');

const LUA = path.join(__dirname, '..', '..', 'vendor', 'moonsec', 'bin', process.platform === 'win32' ? 'lua5.1.exe' : 'lua5.1');
const MOON = path.join(__dirname, '..', '..', 'vendor', 'moonsec', 'moon.exe');
const DECOM = path.join(__dirname, '..', '..', 'vendor', 'moonsec', 'decom.lua');
const DOTNET_DLL = path.join(__dirname, '..', '..', 'vendor', 'moonsec', 'dotnet', 'MoonsecDeobfuscator.dll');

const URL_RE = /(?:https?:\/\/|discord\.gg\/|discord\.com\/api\/webhooks\/|webhook)[^\s"')\]]{4,200}/gi;

function luaUnescape(v) {
  return v
    .replace(/\\(\d{1,3})/g, (_, d) => String.fromCharCode(parseInt(d, 10) & 0xff))
    .replace(/\\x([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, '\t')
    .replace(/\\"/g, '"')
    .replace(/\\'/g, "'");
}

function collectStrings(src) {
  const raw = [];
  const n = src.length;
  let i = 0;
  while (i < n && raw.length < 20000) {
    const c = src.charCodeAt(i);
    if (c === 34 || c === 39) {
      let j = i + 1;
      let esc = false;
      while (j < n && j - i < 401) {
        const k = src.charCodeAt(j);
        if (esc) {
          esc = false;
          j++;
          continue;
        }
        if (k === 92) {
          esc = true;
          j++;
          continue;
        }
        if (k === c) break;
        if (k === 10) break;
        j++;
      }
      if (j - i >= 6 && j - i <= 401 && src.charCodeAt(j) === c) raw.push(luaUnescape(src.slice(i + 1, j)));
      i = j + 1;
      continue;
    }
    if (c === 91 && src[i + 1] === '[') {
      const m = /^\[(=*)\[/.exec(src.slice(i, i + 32));
      if (m) {
        const close = ']' + m[1] + ']';
        const j = src.indexOf(close, i + m[0].length);
        const body = j === -1 ? src.slice(i + m[0].length, i + m[0].length + 2000) : src.slice(i + m[0].length, j);
        if (body.length >= 3 && body.length <= 2000) raw.push(body);
        i = j === -1 ? n : j + close.length;
        continue;
      }
    }
    i++;
  }
  return raw;
}

function classify(strings) {
  const urls = new Set();
  const remotes = new Set();
  const services = new Set();
  const interesting = new Set();
  for (const s of strings) {
    if (URL_RE.test(s)) urls.add(s.match(URL_RE)[0]);
    URL_RE.lastIndex = 0;
    if (/^(FireServer|InvokeServer|fire_server|invoke_server|Fire|Invoke)$/.test(s)) remotes.add(s);
    if (/^(Players|ReplicatedStorage|RunService|TweenService|HttpService|CoreGui|UserInputService|Workspace|Lighting|SoundService|StarterGui|VirtualUser|VirtualInputManager|RequestService|AnalyticsService)$/.test(s)) services.add(s);
    if (/\b(key|token|hwid|whitelist|premium|auth|license|loadstring|getgenv|webhook)\b/i.test(s) && s.length < 300) interesting.add(s);
  }
  return {
    urls: [...urls].slice(0, 100),
    remotes: [...remotes].slice(0, 60),
    services: [...services].slice(0, 40),
    interesting: [...interesting].slice(0, 120),
  };
}

function exec(bin, args, timeoutMs) {
  return new Promise((resolve) => {
    const proc = spawn(bin, args, { windowsHide: true });
    let out = '';
    let err = '';
    const timer = setTimeout(() => proc.kill('SIGKILL'), timeoutMs);
    proc.stdout.on('data', (d) => (out = (out + d).slice(-128 * 1024)));
    proc.stderr.on('data', (d) => (err = (err + d).slice(-64 * 1024)));
    proc.on('error', (e) => {
      clearTimeout(timer);
      resolve({ code: -1, out, err: String(e.message) });
    });
    proc.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code: code == null ? -1 : code, out, err });
    });
  });
}

function isMoonsecSource(src) {
  return /moonsec/i.test(src.slice(0, 4096)) || /_MoonSec|MoonSecV3|v3 :=/i.test(src);
}

async function devirtualize(source, timeoutMs, onProgress) {
  const ws = makeWorkspace('msdv_');
  try {
    const inp = writeIn(ws, 'input.lua', source);
    const luac = path.join(ws, 'out.luac');
    let r;
    if (process.platform === 'win32' && fs.existsSync(MOON)) {
      onProgress && onProgress({ stage: 'moonsec', note: 'devirtualizing V3 bytecode (moon)', pct: 45 });
      r = await exec(MOON, ['-dev', '-i', inp, '-o', luac], timeoutMs);
    } else if (fs.existsSync(DOTNET_DLL)) {
      onProgress && onProgress({ stage: 'moonsec', note: 'devirtualizing V3 bytecode (dotnet)', pct: 45 });
      r = await exec('dotnet', [DOTNET_DLL, '-dev', '-i', inp, '-o', luac], timeoutMs);
    } else {
      return { skipped: true, why: process.platform === 'win32' ? 'moon.exe missing' : 'dotnet runtime or MoonsecDeobfuscator.dll missing' };
    }
    if (r.code !== 0 || !fs.existsSync(luac)) {
      return { skipped: true, why: (r.err || r.out || 'devirt failed').split(/\r?\n/).filter(Boolean).slice(-2).join(' | ').slice(0, 200) };
    }
    onProgress && onProgress({ stage: 'moonsec', note: 'decompiling bytecode', pct: 70 });
    const dec = path.join(ws, 'decompiled.lua');
    const r2 = await exec(LUA, [DECOM, luac, dec], timeoutMs);
    let output = null;
    try {
      if (fs.existsSync(dec)) output = fs.readFileSync(dec, 'utf8');
    } catch {}
    if (!output) return { skipped: true, why: 'bytecode decompile produced no output' };
    return { output };
  } finally {
    cleanup(ws);
  }
}

async function run(source, opts, onProgress) {
  const src = String(source || '');
  const timeoutMs = (opts && opts.timeoutMs) || 300000;
  const isMoon = isMoonsecSource(src);

  if (isMoon || (opts && opts.engine === 'moonsec')) {
    const dv = await devirtualize(src, timeoutMs, onProgress);
    if (dv.output) {
      onProgress && onProgress({ stage: 'moonsec', note: 'devirtualized', pct: 95 });
      return {
        ok: true,
        output: dv.output,
        log: ['MoonSec V3 devirtualized → Lua5.1 bytecode → decompiled'],
        stats: { mode: 'devirt', note: 'full V3 devirtualization' },
      };
    }
    if (!isMoon) {
      onProgress && onProgress({ stage: 'moonsec', note: 'devirt unavailable and no MoonSec markers — rejected', pct: 50 });
      return { ok: false, rejected: true, error: 'no MoonSec markers in the source and moon.exe could not lift it (' + (dv.why || 'failed') + ')' };
    }
    onProgress && onProgress({ stage: 'moonsec', note: 'devirt unavailable (' + (dv.why || 'failed') + ') — extraction level', pct: 55 });
  } else {
    return { ok: false, rejected: true, error: 'no MoonSec markers in the source' };
  }

  onProgress && onProgress({ stage: 'moonsec', note: 'extracting constant pool + strings', pct: 60 });
  const strings = collectStrings(src);
  const cls = classify(strings);
  const uniq = [...new Set(strings)].filter((s) => s.length >= 4);
  const lines = [];
  lines.push(`MoonSec extraction report`);
  lines.push(`strings recovered : ${uniq.length}`);
  if (cls.services.length) lines.push(`services referenced: ${cls.services.join(', ')}`);
  if (cls.remotes.length) lines.push(`remote calls       : ${cls.remotes.join(', ')}`);
  if (cls.urls.length) lines.push(`endpoints/webhooks : ${cls.urls.length}`);

  onProgress && onProgress({ stage: 'moonsec', note: 'building extraction output', pct: 85 });
  const output = beautify(src.length > 400000 ? src.slice(0, 400000) : src);
  return {
    ok: true,
    partial: true,
    output,
    log: lines,
    stats: { strings: uniq.length, note: 'extraction level (devirt unavailable on this host — needs moon.exe on windows or dotnet + MoonsecDeobfuscator.dll)' },
    artifacts: [{ name: 'strings.txt', content: uniq.join('\n') }],
  };
}

module.exports = { run, label: 'MoonSec V3', id: 'moonsec' };
