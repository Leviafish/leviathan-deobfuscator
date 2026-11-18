'use strict';

const { URL } = require('url');
const net = require('net');
const dns = require('dns').promises;

const MAX_BYTES = 8 * 1024 * 1024;
const ATTEMPT_TIMEOUT_MS = 10 * 1000;
const TOTAL_BUDGET_MS = 20 * 1000;
const DNS_TTL_MS = 60 * 1000;
const DNS_CACHE_MAX = 256;
const SOURCE_CACHE_TTL_MS = 60 * 1000;
const SOURCE_CACHE_MAX = 50;
const TOTAL_BUDGET_ERROR = `total fetch budget exhausted (${TOTAL_BUDGET_MS / 1000}s)`;

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) OmniDeobf/2.0';
const UAS = ['Roblox/WinInet', UA];

// Only successful ALLOWED hostname decisions are cached. DNS failures are never
// cached as "allowed" (or as a permanent denial).
const dnsAllowCache = new Map();
const dnsLookups = new Map();

// Successful getSource results only. In-flight requests are shared as well, so
// concurrent callers do not start the same download multiple times.
const sourceCache = new Map();
const sourceInflight = new Map();

// Block private, internal, link-local, loopback, multicast and reserved ranges.
const blockedAddresses = new net.BlockList();
for (const [network, prefix] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
]) {
  blockedAddresses.addSubnet(network, prefix, 'ipv4');
}
for (const [network, prefix] of [
  ['::', 128],
  ['::1', 128],
  ['64:ff9b:1::', 48],
  ['100::', 64],
  ['2001:db8::', 32],
  ['fc00::', 7],
  ['fe80::', 10],
  ['fec0::', 10],
  ['ff00::', 8],
]) {
  blockedAddresses.addSubnet(network, prefix, 'ipv6');
}

function bareHostname(hostname) {
  const value = String(hostname || '').trim().toLowerCase();
  return value.startsWith('[') && value.endsWith(']') ? value.slice(1, -1) : value;
}

function parseIPv6Bytes(ip) {
  let text = String(ip || '').toLowerCase().split('%')[0];
  if (!net.isIPv6(text)) return null;

  // Convert a trailing dotted-quad into two hextets.
  if (text.includes('.')) {
    const cut = text.lastIndexOf(':');
    const v4 = text.slice(cut + 1).split('.').map(Number);
    if (v4.length !== 4 || v4.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
    const high = ((v4[0] << 8) | v4[1]).toString(16);
    const low = ((v4[2] << 8) | v4[3]).toString(16);
    text = text.slice(0, cut + 1) + high + ':' + low;
  }

  const halves = text.split('::');
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(':') : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const groups = [];
  if (halves.length === 1) {
    if (left.length !== 8) return null;
    groups.push(...left);
  } else {
    const missing = 8 - left.length - right.length;
    if (missing < 1) return null;
    groups.push(...left, ...Array(missing).fill('0'), ...right);
  }

  const bytes = [];
  for (const group of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(group)) return null;
    const n = parseInt(group, 16);
    bytes.push((n >>> 8) & 0xff, n & 0xff);
  }
  return bytes;
}

function bytesEqual(bytes, prefix, offset = 0) {
  for (let i = 0; i < prefix.length; i++) {
    if (bytes[offset + i] !== prefix[i]) return false;
  }
  return true;
}

function embeddedIPv4(bytes) {
  if (!bytes) return null;

  // IPv4-mapped (::ffff:a.b.c.d) and IPv4-compatible (::a.b.c.d).
  const zero10 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  const zero12 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  if (bytesEqual(bytes, zero10) && bytes[10] === 0xff && bytes[11] === 0xff) {
    return bytes.slice(12).join('.');
  }
  if (bytesEqual(bytes, zero12)) {
    return bytes.slice(12).join('.');
  }

  // Well-known NAT64 prefix (64:ff9b::/96).
  if (bytesEqual(bytes, [0x00, 0x64, 0xff, 0x9b, 0, 0, 0, 0, 0, 0, 0, 0])) {
    return bytes.slice(12).join('.');
  }

  // 6to4 (2002::/16) carries the IPv4 address in the next four bytes.
  if (bytes[0] === 0x20 && bytes[1] === 0x02) {
    return bytes.slice(2, 6).join('.');
  }
  return null;
}

function isPrivateIp(ip) {
  const value = bareHostname(ip);
  if (net.isIPv4(value)) return blockedAddresses.check(value, 'ipv4');
  if (!net.isIPv6(value)) return false;
  if (blockedAddresses.check(value, 'ipv6')) return true;
  const embedded = embeddedIPv4(parseIPv6Bytes(value));
  return embedded ? isPrivateIp(embedded) : false;
}

function putBounded(map, key, value, maxEntries) {
  if (map.has(key)) map.delete(key);
  map.set(key, value);
  while (map.size > maxEntries) {
    const oldest = map.keys().next().value;
    if (oldest === undefined) break;
    map.delete(oldest);
  }
}

function waitWithSignal(promise, signal) {
  if (!signal) return promise;
  if (signal.aborted) return Promise.resolve(false);
  return new Promise((resolve, reject) => {
    const cleanup = () => signal.removeEventListener('abort', onAbort);
    const onAbort = () => {
      cleanup();
      resolve(false);
    };
    signal.addEventListener('abort', onAbort, { once: true });
    Promise.resolve(promise).then(
      (value) => {
        cleanup();
        resolve(value);
      },
      (err) => {
        cleanup();
        reject(err);
      }
    );
  });
}

async function resolveHost(hostname) {
  const value = bareHostname(hostname);
  if (net.isIP(value)) return [value];
  const res = await dns.lookup(value, { all: true });
  return res.map((r) => r.address);
}

async function hostAllowed(hostname, signal) {
  if (!hostname) return false;
  if (signal && signal.aborted) return false;

  const key = bareHostname(hostname);
  if (!key) return false;

  const cached = dnsAllowCache.get(key);
  if (cached) {
    if (cached.expires > Date.now()) {
      // Refresh insertion order so the size cap behaves like a small LRU.
      dnsAllowCache.delete(key);
      dnsAllowCache.set(key, cached);
      return true;
    }
    dnsAllowCache.delete(key);
  }

  let pending = dnsLookups.get(key);
  if (!pending) {
    pending = (async () => {
      let addrs;
      try {
        addrs = await resolveHost(key);
      } catch {
        return false; // A failed lookup is never cached as an allowed decision.
      }
      if (!addrs.length) return false;
      for (const address of addrs) {
        if (!net.isIP(address) || isPrivateIp(address)) return false;
      }
      putBounded(dnsAllowCache, key, { allowed: true, expires: Date.now() + DNS_TTL_MS }, DNS_CACHE_MAX);
      return true;
    })();
    dnsLookups.set(key, pending);
    pending.then(
      () => {
        if (dnsLookups.get(key) === pending) dnsLookups.delete(key);
      },
      () => {
        if (dnsLookups.get(key) === pending) dnsLookups.delete(key);
      }
    );
  }

  return waitWithSignal(pending, signal);
}

function normalizeUrl(raw) {
  let u = String(raw || '').trim().replace(/^[<]+|[>]+$/g, '');
  if (!u) return null;
  if (/^(?:javascript|data|file|ftp|gopher|mailto):/i.test(u)) return null;
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  try {
    const parsed = new URL(u);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed;
  } catch {
    return null;
  }
}

function rawVariants(url) {
  const out = [];
  const seen = new Set();
  const add = (candidate) => {
    const href = candidate.href;
    if (seen.has(href)) return;
    seen.add(href);
    out.push(candidate);
  };

  add(url);
  const h = url.hostname.toLowerCase();
  try {
    if (h === 'pastebin.com') {
      const id = url.pathname.split('/')[1];
      if (id && id !== 'raw') add(new URL('https://pastebin.com/raw/' + id));
    } else if (h === 'github.com') {
      const parts = url.pathname.split('/').filter(Boolean);
      if (parts.length >= 5 && parts[2] === 'blob') {
        add(new URL(`https://raw.githubusercontent.com/${parts[0]}/${parts[1]}/${parts.slice(4).join('/')}`));
      }
    } else if (h === 'gitlab.com') {
      const parts = url.pathname.split('/').filter(Boolean);
      if (parts.length >= 5 && parts[2] === 'blob') {
        add(new URL(`https://gitlab.com/${parts[0]}/${parts[1]}/raw/${parts[3]}/${parts.slice(4).join('/')}`));
      }
    } else if (h === 'gist.github.com') {
      const m = /\/([0-9a-f]{20,})/.exec(url.pathname);
      if (m) add(new URL(`https://gist.githubusercontent.com/raw/${m[1]}`));
    } else if (h === 'hastebin.com' || h === 'sourceb.in') {
      const id = url.pathname.split('/').filter(Boolean).pop();
      if (id) add(new URL(`https://${h}/raw/${id}`));
    } else if (h === 'vxezestudio.online' || h === 'vxezestudio.com') {
      // Vxeze Studio protected script
      const m = /\/api\/scripts\/([^/]+)/.exec(url.pathname);
      if (m) {
        const scriptId = m[1];
        add(new URL(`https://${h}/api/scripts/${scriptId}/stream/init?deliveryRetry=1`));
        add(new URL(`https://${h}/api/scripts/${scriptId}/stream/init`));
      }
    } else if (h === 'vss.pandauth.com') {
      // Pandauth.com key system - the page returns a Lua script that fetches executor info
      // We need to execute the Lua or extract the key from the page
      add(new URL(url.origin + '/api/key/verify'));
    }
  } catch {}
  return out;
}

function looksLikeLua(text) {
  const source = String(text || '');
  // Fast path for the overwhelmingly common case: source starts like Lua.
  if (/^\uFEFF?\s*(?:local\b|function\b|return\b|if\b|for\b|while\b|repeat\b|do\b|require\s*\(|print\s*\(|--(?:\s|\[))/i.test(source)) {
    return true;
  }
  if (/^\uFEFF?--\[\[[\s\S]{0,2000}\]\]/.test(source)) return true;
  return /(^|\n)\s*(local\s+function|function\s|local\s+\w+\s*=|return\s*\(?\s*function|--\s*\[\[|\w+\s*=\s*\{\s*$)/.test(source.slice(0, 4000)) && !/^\s*</.test(source);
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
      .replace(/\u0026#39;/g, "'")
      .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(+d));
    if (looksLikeLua(decoded)) scripts.push(decoded.trim());
  }
  const inline = /(?:loadstring|load)\s*\(\s*game\s*:\s*(?:HttpGet|GetService[^\)]*\)\s*:\s*HttpGet)?\s*\(?\s*["']([^"']{10,300})["']/gi;
  const urls = [];
  while ((m = inline.exec(html)) && urls.length < 10) urls.push(m[1]);
  return { scripts, urls };
}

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

function abortError(signal) {
  const reason = signal && signal.reason;
  if (reason && reason.code === 'FETCH_ATTEMPT_TIMEOUT') return `fetch timed out after ${ATTEMPT_TIMEOUT_MS / 1000}s`;
  if (reason && reason.code === 'FETCH_TOTAL_BUDGET') return TOTAL_BUDGET_ERROR;
  return 'fetch cancelled';
}

async function cancelResponseBody(res) {
  try {
    if (res.body && !res.body.locked) await res.body.cancel();
  } catch {}
}

async function readLimitedBody(res) {
  const advertised = Number(res.headers.get('content-length'));
  if (Number.isFinite(advertised) && advertised > MAX_BYTES) {
    await cancelResponseBody(res);
    return { error: 'file too large (max 8 MB)' };
  }

  if (!res.body) {
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX_BYTES) return { error: 'file too large (max 8 MB)' };
    return { body: buf };
  }

  const reader = res.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      const chunk = Buffer.from(part.value);
      total += chunk.length;
      if (total > MAX_BYTES) {
        try {
          await reader.cancel();
        } catch {}
        return { error: 'file too large (max 8 MB)' };
      }
      chunks.push(chunk);
    }
  } finally {
    try {
      reader.releaseLock();
    } catch {}
  }
  return { body: Buffer.concat(chunks, total) };
}

async function fetchOnce(url, redirectsLeft, ua, signal) {
  let current = url;
  try {
    while (true) {
      if (signal.aborted) return { error: abortError(signal) };

      // Node 18+ fetch (undici) transparently decompresses gzip/br/deflate
      // responses. Do not set Accept-Encoding or Content-Encoding here: doing
      // so would disable/replace that automatic decompression behavior.
      const res = await fetch(current, {
        redirect: 'manual',
        headers: { 'User-Agent': ua || UA, Accept: '*/*' },
        signal,
      });

      if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
        await cancelResponseBody(res);
        if (redirectsLeft <= 0) return { error: 'too many redirects' };
        const location = res.headers.get('location');
        let next;
        try {
          next = normalizeUrl(new URL(location, current).href);
        } catch {
          return { error: 'bad redirect' };
        }
        if (!next) return { error: 'bad redirect' };
        if (signal.aborted) return { error: abortError(signal) };
        if (!(await hostAllowed(next.hostname, signal))) {
          return { error: signal.aborted ? abortError(signal) : 'redirect to private address refused' };
        }
        current = next;
        redirectsLeft -= 1;
        continue;
      }

      if (!res.ok) {
        await cancelResponseBody(res);
        return { error: `HTTP ${res.status}` };
      }

      const read = await readLimitedBody(res);
      if (read.error) return read;
      return {
        body: read.body,
        finalUrl: current.href,
        status: res.status,
        contentType: res.headers.get('content-type') || '',
      };
    }
  } catch (e) {
    if (signal.aborted) return { error: abortError(signal) };
    return { error: 'fetch failed: ' + String((e && e.message) || e) };
  }
}

async function fetchBestParallel(variants, globalSignal) {
  if (!variants.length) return { error: 'private/internal addresses are refused' };

  const checks = await Promise.all(variants.map((variant) => hostAllowed(variant.hostname, globalSignal)));
  if (globalSignal && globalSignal.aborted) return { error: TOTAL_BUDGET_ERROR };
  const allowed = variants.filter((_, index) => checks[index]);
  if (!allowed.length) return { error: 'private/internal addresses are refused' };

  const attempts = [];
  const controllers = [];
  let order = 0;
  for (const variant of allowed) {
    for (const ua of UAS) {
      const controller = new AbortController();
      controllers.push(controller);
      const timer = setTimeout(() => {
        controller.abort({ code: 'FETCH_ATTEMPT_TIMEOUT' });
      }, ATTEMPT_TIMEOUT_MS);
      const attemptOrder = order++;
      const promise = fetchOnce(variant, 5, ua, controller.signal)
        .then((result) => ({ ...result, order: attemptOrder, variant, ua }))
        .catch((error) => ({ error: 'fetch failed: ' + String((error && error.message) || error), order: attemptOrder, variant, ua }))
        .finally(() => clearTimeout(timer));
      attempts.push({ controller, promise, order: attemptOrder });
    }
  }

  const onGlobalAbort = () => {
    for (const controller of controllers) {
      if (!controller.signal.aborted) controller.abort({ code: 'FETCH_TOTAL_BUDGET' });
    }
  };
  if (globalSignal) {
    if (globalSignal.aborted) onGlobalAbort();
    else globalSignal.addEventListener('abort', onGlobalAbort, { once: true });
  }

  const allPromise = Promise.all(attempts.map((attempt) => attempt.promise));
  allPromise.then(
    () => {
      if (globalSignal) globalSignal.removeEventListener('abort', onGlobalAbort);
    },
    () => {
      if (globalSignal) globalSignal.removeEventListener('abort', onGlobalAbort);
    }
  );

  let winner = null;
  const winnerPromise = new Promise((resolve) => {
    for (const attempt of attempts) {
      attempt.promise.then((result) => {
        if (winner || result.error || !result.body) return;
        const text = result.body.toString('utf8').replace(/^\uFEFF/, '');
        result.text = text;
        // A real (non-stub) response is the short-circuit win.
        if (!isStub(text) && text.length > 100) {
          winner = result;
          for (const other of attempts) {
            if (other !== attempt && !other.controller.signal.aborted) {
              other.controller.abort({ code: 'FETCH_CANCELLED' });
            }
          }
          resolve(result);
        }
      });
    }
  });

  const fallbackPromise = allPromise.then((results) => {
    if (globalSignal && globalSignal.aborted) return { error: TOTAL_BUDGET_ERROR };
    const bodies = results
      .filter((result) => !result.error && result.body)
      .map((result) => {
        const text = result.body.toString('utf8').replace(/^\uFEFF/, '');
        return { ...result, text };
      })
      .sort((a, b) => (b.text.length - a.text.length) || (a.order - b.order));
    if (bodies.length) return bodies[0];
    const errors = results.filter((result) => result.error).sort((a, b) => a.order - b.order);
    return errors[0] || { error: 'fetch failed' };
  });

  return Promise.race([winnerPromise, fallbackPromise]);
}

async function getSourceUncached(url, signal) {
  if (signal.aborted) return { error: TOTAL_BUDGET_ERROR };
  if (!(await hostAllowed(url.hostname, signal))) {
    return { error: signal.aborted ? TOTAL_BUDGET_ERROR : 'private/internal addresses are refused' };
  }

  const variants = rawVariants(url);
  const best = await fetchBestParallel(variants, signal);
  if (best.error) return best;
  if (signal.aborted) return { error: TOTAL_BUDGET_ERROR };

  let text = best.text;
  
  // Handle vxezestudio.online protected scripts
  if (url.hostname === 'vxezestudio.online' || url.hostname === 'vxezestudio.com') {
    const scriptIdMatch = /\/api\/scripts\/([^/]+)/.exec(url.pathname);
    if (scriptIdMatch) {
      const scriptId = scriptIdMatch[1];
      // Try to get the protected payload via the delivery protocol
      // This would require a session/token - the script itself contains the protocol
      // For now, return the loader as-is with a note
      return { 
        source: text, 
        url: best.variant.href, 
        kind: 'vxeze-loader',
        note: 'Vxeze protected loader - requires session/token for payload delivery. Run through vxeze engine for full deobfuscation.'
      };
    }
  }

  // Handle pandauth.com / vss.pandauth.com key system
  if (url.hostname === 'vss.pandauth.com' || url.hostname === 'pandauth.com') {
    // The page returns a Lua script that fetches executor info and calls the pandauth API
    // We need to extract the key URL and parameters from the script
    const keyMatch = /\/api\/key\/verify/.test(text) || /\/api\/scripts\//.test(text);
    if (keyMatch || /identifyexecutor|getexecutorname/.test(text)) {
      // Try to extract the key/token from the page or script
      // The script typically does: game:HttpGet("https://vss.pandauth.com/api/key/verify?exec=...&plat=...")
      const keyUrlMatch = /https?:\/\/vss\.pandauth\.com\/api\/key\/verify[^"'\s]+/i.exec(text);
      if (keyUrlMatch) {
        const keyUrl = normalizeUrl(keyUrlMatch[0]);
        if (keyUrl && (await hostAllowed(keyUrl.hostname, signal))) {
          const ri = await fetchBestParallel([keyUrl], signal);
          if (!ri.error && ri.text) {
            return { source: ri.text, url: keyUrl.href, kind: 'pandauth-key', note: 'Pandauth key verification response' };
          }
        }
      }
      // If we can't extract the key URL, try the base API
      const apiUrl = new URL('https://vss.pandauth.com/api/key/verify');
      apiUrl.searchParams.set('exec', 'omni');
      apiUrl.searchParams.set('plat', 'windows');
      if (await hostAllowed(apiUrl.hostname, signal)) {
        const ri = await fetchBestParallel([apiUrl], signal);
        if (!ri.error && ri.text) {
          return { source: ri.text, url: apiUrl.href, kind: 'pandauth-key', note: 'Pandauth key verification response' };
        }
      }
    }
    const { scripts, urls } = extractFromHtml(text);
    if (scripts.length > 0) {
      return { source: scripts[0], url: best.variant.href, kind, note: `extracted Lua from HTML (${scripts.length} candidate block(s) found)` };
    }
    for (const u of urls.slice(0, 3)) {
      const nu = normalizeUrl(u);
      if (!nu || !(await hostAllowed(nu.hostname, signal))) continue;
      const r2 = await fetchBestParallel([nu], signal);
      if (!r2.error && r2.text && looksLikeLua(r2.text)) {
        return { source: r2.text, url: nu.href, kind: 'raw', note: 'followed embedded loadstring URL from page' };
      }
    }
    return { error: 'page is HTML with no extractable Lua (or it needs human verification)' };
  }

  if (looksLikeLua(text) || /\.(lua|luau|txt)$/i.test(best.variant.pathname)) {
    return { source: text, url: best.variant.href, kind: 'raw' };
  }
  if (/<[^>]+>/.test(text.slice(0, 400))) {
    const { scripts } = extractFromHtml(text);
    if (scripts.length) return { source: scripts[0], url: best.variant.href, kind: 'html' };
  }
  return { source: text, url: best.variant.href, kind: 'raw', note: 'content did not obviously look like Lua — returning as-is' };
}

function sourceCacheKey(url) {
  const key = new URL(url.href);
  key.hash = '';
  return key.href;
}

function cloneResult(result) {
  return result && typeof result === 'object' ? { ...result } : result;
}

async function runWithBudget(work) {
  const controller = new AbortController();
  let timer = null;
  const budgetPromise = new Promise((resolve) => {
    timer = setTimeout(() => {
      controller.abort({ code: 'FETCH_TOTAL_BUDGET' });
      resolve({ error: TOTAL_BUDGET_ERROR });
    }, TOTAL_BUDGET_MS);
  });
  const workPromise = Promise.resolve()
    .then(() => work(controller.signal))
    .catch((error) => ({ error: 'fetch failed: ' + String((error && error.message) || error) }));
  const result = await Promise.race([workPromise, budgetPromise]);
  if (timer) clearTimeout(timer);
  if (controller.signal.aborted && (!result || result.error !== TOTAL_BUDGET_ERROR)) {
    return { error: TOTAL_BUDGET_ERROR };
  }
  return result;
}

async function getSource(rawUrl) {
  const url = normalizeUrl(rawUrl);
  if (!url) return { error: 'not a valid URL' };

  const key = sourceCacheKey(url);
  const cached = sourceCache.get(key);
  if (cached) {
    if (cached.expires > Date.now()) return cloneResult(cached.value);
    sourceCache.delete(key);
  }

  const existing = sourceInflight.get(key);
  if (existing) return cloneResult(await existing);

  const promise = runWithBudget((signal) => getSourceUncached(url, signal));
  sourceInflight.set(key, promise);
  let result;
  try {
    result = await promise;
  } catch (error) {
    result = { error: 'fetch failed: ' + String((error && error.message) || error) };
  }
  if (sourceInflight.get(key) === promise) sourceInflight.delete(key);
  if (result && !result.error && typeof result.source === 'string') {
    putBounded(sourceCache, key, { value: cloneResult(result), expires: Date.now() + SOURCE_CACHE_TTL_MS }, SOURCE_CACHE_MAX);
  }
  return cloneResult(result);
}

module.exports = {
  getSource,
  normalizeUrl,
  looksLikeLua,
  luarmorStubInfo,
  luarmorParseInit,
  luarmorPrime,
  fmtBytes: null,
  isPrivateIp,
  hostAllowed,
  MAX_BYTES,
  ATTEMPT_TIMEOUT_MS,
  TOTAL_BUDGET_MS,
};
