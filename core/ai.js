'use strict';

const API = 'https://integrate.api.nvidia.com/v1';
const KEY = process.env.NVIDIA_API_KEY || '';
const MODEL = process.env.NVIDIA_MODEL || 'nvidia/nemotron-3.5-lightning-30b-a3b';
const HEAVY_MODEL = process.env.NVIDIA_HEAVY_MODEL || 'deepseek-ai/deepseek-v4.1-flash';

function available() {
  return !!KEY;
}

async function chat(messages, { model = MODEL, maxTokens = 3000, temperature = 0.2, timeoutMs = 180000, retries = 2 } = {}) {
  if (!KEY) throw new Error('NVIDIA_API_KEY not set in .env');
  const timeout = Math.max(1000, Math.min(10 * 60 * 1000, Number(timeoutMs) || 180000));
  const maxAttempts = Math.max(0, Math.min(3, Number.isFinite(Number(retries)) ? Math.floor(Number(retries)) : 2));
  let lastErr = null;
  for (let attempt = 0; attempt <= maxAttempts; attempt++) {
    try {
      return await chatOnce(messages, { model, maxTokens, temperature, timeoutMs: timeout });
    } catch (e) {
      lastErr = e;
      const retriable = /\b429\b|\b5\d\d\b|timeout|abort|ECONN|ETIMEDOUT|fetch failed|network/i.test(String(e && e.message));
      if (!retriable || attempt === maxAttempts) throw e;
      await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
      console.error('[ai] transient failure (' + String(e.message).slice(0, 80) + ') — retry ' + (attempt + 1) + '/' + retries);
    }
  }
  throw lastErr;
}

async function chatOnce(messages, { model, maxTokens, temperature, timeoutMs }) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(API + '/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + KEY },
      body: JSON.stringify({ model, messages, max_tokens: maxTokens, temperature }),
      signal: ctrl.signal,
    });
    const j = await res.json().catch(() => null);
    if (!res.ok || !j || !j.choices || !j.choices[0]) {
      throw new Error('NIM ' + res.status + ': ' + (j && j.detail ? String(j.detail).slice(0, 120) : 'bad response'));
    }
    const content = (j.choices[0].message.content || '').trim();
    if (!content) throw new Error('NIM returned empty content');
    return stripMarkdown(content);
  } finally {
    clearTimeout(timer);
  }
}

function stripMarkdown(text) {
  let t = String(text || '').trim();
  const fence = /^```(?:lua|luau|lang-lua)?\s*\n([\s\S]*?)\n?```$/.exec(t);
  if (fence) return fence[1];
  return t.replace(/^```(?:lua|luau)?\s*\n/, '').replace(/\n```\s*$/, '');
}

const CLEAN_SYSTEM = 'You are a Lua deobfuscation assistant. Rewrite the given obfuscated or machine-generated Lua/Luau code into clean, readable, human-style code. Rename obfuscated identifiers (v1, f2, w3...) to meaningful names based on how they are used. Expand one-letter names. Keep behavior IDENTICAL. Preserve all strings, URLs, numbers and logic exactly. Return ONLY the final Lua code with no markdown fences and no commentary.';

async function aiCleanCode(code, { heavy = false } = {}) {
  const capped = code.length > 90000 ? code.slice(0, 90000) : code;
  const out = await chat(
    [
      { role: 'system', content: CLEAN_SYSTEM },
      { role: 'user', content: capped },
    ],
    { model: heavy ? HEAVY_MODEL : MODEL, maxTokens: 6000, temperature: 0.15, timeoutMs: 120000 }
  );
  if (!out || out.length < 16) throw new Error('AI returned nothing usable');
  return out;
}

function splitChunks(code, maxLines) {
  const lines = code.split('\n');
  const chunks = [];
  let cur = [];
  let depth = 0;
  for (const line of lines) {
    cur.push(line);
    const t = line.trim();
    if (/^(function|local\s+function|for|while|if|do)\b/.test(t) || /\b(function)\s*\(/.test(t)) depth++;
    if (/^end\b|^end\)|^end\s*[,)]?/.test(t) || /\bend[\),;]?\s*$/.test(t)) depth = Math.max(0, depth - 1);
    if (cur.length >= maxLines && depth <= 0) {
      chunks.push(cur.join('\n'));
      cur = [];
    }
  }
  if (cur.length) chunks.push(cur.join('\n'));
  return chunks.filter((c) => c.trim());
}

async function aiCleanCodeChunked(code, { heavy = false, maxChunks = 6 } = {}) {
  if (code.length <= 24000) return aiCleanCode(code, { heavy });
  const chunkLimit = Math.max(1, Math.min(12, Number.isFinite(Number(maxChunks)) ? Math.floor(Number(maxChunks)) : 6));
  const chunks = splitChunks(code, 400).slice(0, chunkLimit);
  const out = [];
  for (let i = 0; i < chunks.length; i++) {
    const cont = i > 0 ? chunks[i - 1].split('\n').slice(-6).join('\n') : '';
    const sys = CLEAN_SYSTEM + ' This is part ' + (i + 1) + '/' + chunks.length + ' of a larger script — keep top-level names stable and return ONLY this part cleaned.';
    const user = cont
      ? 'Context: the previous part ended with:\n' + cont + '\n\nContinue the same style. Clean this part:\n' + chunks[i]
      : chunks[i];
    const part = await chat(
      [
        { role: 'system', content: sys },
        { role: 'user', content: user },
      ],
      { model: heavy ? HEAVY_MODEL : MODEL, maxTokens: 6000, temperature: 0.15, timeoutMs: 120000 }
    );
    out.push(part);
  }
  return out.join('\n\n');
}

const AIDEOBF_SYSTEM = 'You are a reverse-engineering assistant for Roblox Lua. You are given deobfuscated or partially recovered code (a behavior trace, extracted constants, or partial source) from an obfuscated script. Reconstruct the most likely ORIGINAL source code: infer real variable names, rebuild control flow, group related calls, and keep every string, URL, remote call and constant EXACTLY as given. After the code, add a short "-- Analysis:" comment block summarizing what the script does (services used, remotes fired, URLs contacted, UI built). Return ONLY code (with that trailing comment).';

async function aiDeobfuscate(recovered, { heavy = true } = {}) {
  const capped = recovered.length > 90000 ? recovered.slice(0, 90000) : recovered;
  const out = await chat(
    [
      { role: 'system', content: AIDEOBF_SYSTEM },
      { role: 'user', content: capped },
    ],
    { model: heavy ? HEAVY_MODEL : MODEL, maxTokens: 8000, temperature: 0.2, timeoutMs: 150000 }
  );
  if (!out || out.length < 16) throw new Error('AI returned nothing usable');
  return out;
}

module.exports = { available, chat, aiCleanCode, aiCleanCodeChunked, aiDeobfuscate, MODEL, HEAVY_MODEL };
