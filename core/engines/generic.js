'use strict';

const { runInWorker } = require('../worker');

const URL_RE = /(?:https?:\/\/|discord\.gg\/|discord\.com\/api\/webhooks\/)[^\s"')\]]{4,200}/gi;

function collectStrings(src) {
  const out = [];
  const re = /(["'])((?:\\.|(?!\1)[^\\\n]){4,400})\1/g;
  let m;
  while ((m = re.exec(src)) && out.length < 2000) out.push(m[2]);
  return out;
}

async function run(source, opts, onProgress) {
  onProgress && onProgress({ stage: 'generic', note: 'pre-processing with cleaner', pct: 10 });
  const { cleanCode } = require('../cleaner');
  const preProcessed = await cleanCode(source, { useAI: false });
  
  onProgress && onProgress({ stage: 'generic', note: 'unwrapping loaders + beautify', pct: 40 });
  const src = String(preProcessed || '');
  const strings = collectStrings(src);
  const urls = [...new Set((src.match(URL_RE) || []).map((s) => s.slice(0, 200)))].slice(0, 80);
  const notes = [];
  if (/gsub\.?Obfuscator|Federal#\d+/i.test(src)) notes.push('gsub.Obfuscator loader detected — the payload is still VM/compile-protected, unpacker recovers structure + strings');
  if (/_PSU_|Text_PSU|execute:game/i.test(src)) notes.push('PSU-style protection markers found');
  if (/lua[rR]mor/i.test(src)) notes.push('Luarmor loader markers found');
  if (/loadstring|compile/i.test(src)) notes.push('loadstring/compile chains present');
  try {
    const r = await runInWorker('beautify', { source: src.length > 600000 ? src.slice(0, 600000) : src }, 120000);
    const normalizedIn = (s) => String(s || '').replace(/\s+/g, ' ').trim();
    const alreadyClean = notes.length === 0 && normalizedIn(src.slice(0, 600000)) === normalizedIn(r.output) && ((src.match(/\n/g) || []).length > 10 || src.length < 2048);
    if (alreadyClean) {
      return { ok: false, rejected: true, error: 'input is already clean code — no protection detected, nothing to deobfuscate' };
    }
    onProgress && onProgress({ stage: 'generic', note: 'done', pct: 95 });
    return {
      ok: true,
      partial: true,
      output: r.output,
      log: notes.length ? notes : ['generic engine: no known loader markers — produced restructured source + string dump'],
      stats: { strings: strings.length, urls: urls.length },
      artifacts: [
        { name: 'strings.txt', content: [...new Set(strings)].join('\n') },
        ...(urls.length ? [{ name: 'endpoints.txt', content: urls.join('\n') }] : []),
      ],
    };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

module.exports = { run, label: 'Generic / PSU / gsub / Luarmor', id: 'generic' };
