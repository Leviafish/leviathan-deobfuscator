'use strict';

const { URL } = require('url');
const net = require('net');
const dns = require('dns').promises;

const MAX_BYTES = 8 * 1024 * 1024;
const TIMEOUT_MS = 30000;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) OmniDeobf/2.0';

async function resolveHost(hostname) {
  if (net.isIP(hostname)) return [hostname];
  const res = await dns.lookup(hostname, { all: true });
  return res.map((r) => r.address);
}

async function hostAllowed(hostname) {
  if (!hostname) return false;
  let addrs;
  try {
    addrs = await resolveHost(hostname);
  } catch {
    return false;
  }
  for (const a of addrs) {
    const ip = net.isIPv4(a) || net.isIPv6(a) ? a : null;
    if (!ip) return false;
    if (isPrivateIp(ip)) return false;
  }
  return true;
}

function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const p = ip.split('.').map(Number);
    if (p[0] === 10 || p[0] === 127 || p[0] === 0) return true;
    if (p[0] === 172 && p[1] >= 16 && p[1] <= 31) return true;
    if (p[0] === 192 && p[1] === 168) return true;
    if (p[0] === 169 && p[1] === 254) return true;
    if (p[0] >= 224) return true;
    return false;
  }
  const v6 = ip.toLowerCase();
  if (v6 === '::1' || v6 === '::' || v6.startsWith('fc') || v6.startsWith('fd') || v6.startsWith('fe80')) return true;
  return false;
}

function normalizeUrl(raw) {
  let u = String(raw || '').trim().replace(/^[<]+|[>]+$/g, '');
  if (!u) return null;
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  try {
    return new URL(u);
  } catch {
    return null;
  }
}

function rawVariants(url) {
  const out = [url];
  const h = url.hostname.toLowerCase();
  try {
    if (h === 'pastebin.com') {
      const id = url.pathname.split('/')[1];
      if (id && id !== 'raw') out.push(new URL('https://pastebin.com/raw/' + id));
    } else if (h === 'github.com') {
      const parts = url.pathname.split('/').filter(Boolean);
      if (parts.length >= 5 && parts[2] === 'blob') {
        out.push(new URL(`https://raw.githubusercontent.com/${parts[0]}/${parts[1]}/${parts.slice(4).join('/')}`));
      }
    } else if (h === 'gitlab.com') {
      const parts = url.pathname.split('/').filter(Boolean);
      if (parts.length >= 5 && parts[2] === 'blob') {
        out.push(new URL(`https://gitlab.com/${parts[0]}/${parts[1]}/raw/${parts[3]}/${parts.slice(4).join('/')}`));
      }
    } else if (h === 'gist.github.com') {
      const m = /\/([0-9a-f]{20,})/.exec(url.pathname);
      if (m) out.push(new URL(`https://gist.githubusercontent.com/raw/${m[1]}`));
    } else if (h === 'discord.com' || h === 'discordapp.com' || h === 'cdn.discordapp.com') {
      out.push(url);
    } else if (h === 'hastebin.com' || h === 'sourceb.in') {
      const id = url.pathname.split('/').filter(Boolean).pop();
      if (id) out.push(new URL(`https://${h}/raw/${id}`));
    }
  } catch {}
  return out;
}

function looksLikeLua(text) {
  if (/^\uFEFF?--\[\[[\s\S]{0,2000}\]\]/.test(text)) return true;
  return /(^|\n)\s*(local\s+function|function\s|local\s+\w+\s*=|return\s*\(?\s*function|--\s*\[\[|\w+\s*=\s*\{\s*$)/.test(text.slice(0, 4000)) && !/^\s*</.test(text);
}

function extractFromHtml(html) {
  const scripts = [];
  const re = /<pre[^>]*>([\s\S]*?)<\/pre>|<code[^>]*>([\s\S]*?)<\/code>/gi;
  let m;
  while ((m = re.exec(html)) && scripts.length < 5) {
    const body = (m[1] || m[2] || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '');
    const decoded = body
      .replace(/>/g, '>')
      .replace(/</g, '<')
      .replace(/&/g, '&')
      .replace(/"/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(+d));
    if (looksLikeLua(decoded)) scripts.push(decoded.trim());
  }
  const inline = /(?:loadstring|load)\s*\(\s*game\s*:\s*(?:HttpGet|GetService[^\)]*\)\s*:\s*HttpGet)?\s*\(?\s*["']([^"']{10,300})["']/gi;
  const urls = [];
  while ((m = inline.exec(html)) && urls.length < 10) urls.push(m[1]);
  return { scripts, urls };
}

const UAS = ['Roblox/WinInet', UA];

const STUB_RE = /your executor is not supported|create a ticket|unsupported executor|executor not supported/i;

function isStub(text) {
  if (!text) return true;
  return STUB_RE.test(text.slice(0, 2000));
}

function luarmorStubInfo(text) {
  const bs = /_bsdata0\s*=\s*\{.*?\}\s*;?/.exec(text);
  if (!bs) return null;
  let moduleId = null;
  const m1 = /["']([0-9a-f]{8,}-sephal)["']/.exec(text);
  if (m1) moduleId = m1[1];
  if (!moduleId) {
    const m2 = /local\s+\w+\s*,\s*\w+\s*,?\s*\w*\s*=\s*"[^"]*"\s*,\s*"([^"]+)"/.exec(text);
    if (m2) moduleId = m2[1];
  }
  const m3 = /game\s*:\s*HttpGet\s*\(\s*"([^"]+)"/.exec(text);
  return {
    bsLine: bs[0].replace(/^\s+/, ''),
    moduleId,
    initUrl: m3 ? m3[1] : null,
  };
}

function luarmorParseInit(text) {
  const bm = /superflow_bytecode\s*=\s*\{.*?\}/.exec(text);
  if (!bm) return null;
  const blob = bm[0];
  const rest = text.slice(bm.index + blob.length);
  const cm = /return\s+setmetatable\s*\(\s*\{/.exec(rest);
  if (!cm) return null;
  let chunk = rest.slice(cm.index);
  chunk = chunk.replace(/:TK\(\)\s*\([^;]*\)\s*;?\s*$/, ':TK()(__MODULE_ID__);');
  chunk = chunk.replace(/:TK\(\)\s*;?\s*$/, ':TK()(__MODULE_ID__);');
  if (!/\s*;\s*$/.test(chunk)) chunk = chunk.replace(/\s+$/, '') + ';';
  return { blob, chunk: chunk.replace(/\s+$/, '') };
}

function luarmorPrime(stubInfo, initText, scriptKey) {
  const init = luarmorParseInit(initText);
  if (!init || !stubInfo.moduleId) return null;
  const key = scriptKey || 'A1B2C3D4E5F6A7B8C9D0E1F2A3B4C5D6';
  const chunk = init.chunk.replace('__MODULE_ID__', '"' + stubInfo.moduleId + '"');
  return 'script_key="' + key + '";\n'
    + stubInfo.bsLine + '\n'
    + init.blob + '\n'
    + 'ldrupd8m=[========[' + initText + ']========];\n'
    + chunk + '\n';
}

async function fetchOnce(url, redirectsLeft, ua) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      redirect: 'manual',
      headers: { 'User-Agent': ua || UA, Accept: '*/*' },
      signal: ctrl.signal,
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
      if (redirectsLeft <= 0) return { error: 'too many redirects' };
      const next = normalizeUrl(res.headers.get('location'));
      if (!next) return { error: 'bad redirect' };
      if (!(await hostAllowed(next.hostname))) return { error: 'redirect to private address refused' };
      return fetchOnce(next, redirectsLeft - 1, ua);
    }
    if (!res.ok) return { error: `HTTP ${res.status}` };
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX_BYTES) return { error: 'file too large (max 8 MB)' };
    return { body: buf, finalUrl: url, status: res.status, contentType: res.headers.get('content-type') || '' };
  } catch (e) {
    return { error: /abort/i.test(e.message) ? 'fetch timed out' : 'fetch failed: ' + e.message };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchBest(url, redirectsLeft) {
  let best = null;
  for (const ua of UAS) {
    const r = await fetchOnce(url, redirectsLeft, ua);
    if (r.error) {
      if (!best || best.error) best = r;
      continue;
    }
    const text = r.body.toString('utf8').replace(/^\uFEFF/, '');
    if (!isStub(text) && text.length > 100) return { ...r, text };
    if (!best || !best.text || (best.text && best.text.length < text.length)) best = { ...r, text };
  }
  return best || { error: 'fetch failed' };
}

async function getSource(rawUrl) {
  const url = normalizeUrl(rawUrl);
  if (!url) return { error: 'not a valid URL' };
  if (!(await hostAllowed(url.hostname))) return { error: 'private/internal addresses are refused' };

  const variants = rawVariants(url);
  let lastError = 'fetch failed';
  for (const v of variants) {
    const r = await fetchBest(v, 5);
    if (r.error) {
      lastError = r.error;
      continue;
    }
    let text = r.text;
    if (/_bsdata0\s*=\s*\{/.test(text) && /luarmor/i.test(text)) {
      const info = luarmorStubInfo(text);
      if (info && info.initUrl) {
        const nu = normalizeUrl(info.initUrl);
        if (nu && (await hostAllowed(nu.hostname))) {
          const ri = await fetchBest(nu, 5);
          if (!ri.error && ri.text) {
            const primed = luarmorPrime(info, ri.text);
            if (primed) {
              return {
                source: primed,
                url: v.href,
                kind: 'luarmor',
                note: 'Luarmor v4 loader primed into a Luraph v15 chunk — luraph15 can devirtualize it',
              };
            }
          }
        }
      }
    }
    const kind = /text\/html/i.test(r.contentType) || /^\s*<(!doctype|html)/i.test(text) ? 'html' : 'raw';
    if (kind === 'html') {
      const { scripts, urls } = extractFromHtml(text);
      if (scripts.length > 0) {
        return { source: scripts[0], url: v.href, kind, note: `extracted Lua from HTML (${scripts.length} candidate block(s) found)` };
      }
      for (const u of urls.slice(0, 3)) {
        const nu = normalizeUrl(u);
        if (!nu || !(await hostAllowed(nu.hostname))) continue;
        const r2 = await fetchBest(nu, 5);
        if (!r2.error && r2.text) {
          const t2 = r2.text;
          if (looksLikeLua(t2)) {
            return { source: t2, url: nu.href, kind: 'raw', note: 'followed embedded loadstring URL from page' };
          }
        }
      }
      lastError = 'page is HTML with no extractable Lua (or it needs human verification)';
      continue;
    }
    if (looksLikeLua(text) || /\.(lua|luau|txt)$/i.test(v.pathname)) {
      return { source: text, url: v.href, kind: 'raw' };
    }
    if (/<[^>]+>/.test(text.slice(0, 400))) {
      const { scripts } = extractFromHtml(text);
      if (scripts.length) return { source: scripts[0], url: v.href, kind: 'html' };
    }
    return { source: text, url: v.href, kind: 'raw', note: 'content did not obviously look like Lua — returning as-is' };
  }
  return { error: lastError };
}

module.exports = { getSource, normalizeUrl, looksLikeLua, luarmorStubInfo, luarmorParseInit, luarmorPrime, fmtBytes: null };
