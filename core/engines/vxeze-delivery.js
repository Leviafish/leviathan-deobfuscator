'use strict';

// core/engines/vxeze-delivery.js -- recovers the payload a Vxeze protected
// loader fetches at runtime.
//
// A Vxeze script is a loader: the bytecode VM in the sample only implements
// the delivery protocol, and the real script lives on the Vxeze Hub server.
// The protocol was recovered from the sample's own code:
//
//   GET <base>/presence?session=<sid>&token=<tok>&_=<t>          -> 204
//   GET <base>/stream/verify?session=<sid>&a=<answer>            -> "VERIFIED"
//   GET <base>/stream/verify2?s=<sid>                            -> "OK"
//   GET <base>/stream/chunk/<n>?session=<sid>&p=<page>&t=<token>
//       &placeId=<id>&jobId=<id>&m=<manifest>                    -> "<token>|<data>"
//
// The chunk responses are chained: the text before the "|" of one response is
// the "t" parameter of the next request.  The text after the "|" is the chunk
// data, which the sample decodes with its base64 helper before concatenating
// the pieces and checking the result against the manifest digest.
//
// This module reproduces that flow.  It never trusts the sample's decode
// helper: the manifest digest is the oracle.  Each chunk's data is tried in
// every plausible encoding and the combination whose SHA-256 matches the
// manifest is the payload.
//
// Everything is bounded: the chunk count, the chunk size, the payload size,
// the request time and the total budget.  The host is checked against the
// same private-address rules the source fetcher uses, so a hostile sample
// cannot make the deobfuscator probe the local network.

const crypto = require('crypto');
const { hostAllowed } = require('../fetchsource.js');
const LIFT = require('./vxeze-lift.js');

const MAX_CHUNKS = 64;
const MAX_CHUNK_BYTES = 2 * 1024 * 1024;
const MAX_PAYLOAD_BYTES = 16 * 1024 * 1024;
const REQUEST_TIMEOUT_MS = 15000;
const TOTAL_BUDGET_MS = 120000;
const MAX_REDIRECTS = 3;

// The server's own vocabulary.  Every status below is a literal the server
// returned, so the classification is evidence, not a guess.
const STATUS = {
  LIVE: 'live',
  SESSION_EXPIRED: 'session-expired',
  TOKEN_INVALID: 'token-invalid',
  CHALLENGE_REJECTED: 'challenge-rejected',
  VERIFY_REJECTED: 'verify-rejected',
  CLIENT_REJECTED: 'client-rejected',
  CHUNK_REJECTED: 'chunk-rejected',
  DIGEST_MISMATCH: 'digest-mismatch',
  INCOMPLETE: 'incomplete',
  NETWORK_ERROR: 'network-error',
  REFUSED: 'refused',
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN_RE = /^sp\d+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const MANIFEST_RE = /^sha256:[0-9a-f]{64}$/;
const BASE_RE = /^https?:\/\/[^\s"']+$/;

// --- protocol extraction ----------------------------------------------------

// Pulls the delivery parameters out of the decoded container.  Everything
// comes from the sample's own constant table, so the protocol is read out of
// the program rather than guessed from the server.
function extractProtocol(ir) {
  const globals = (ir && ir.globals) || [];
  const texts = globals.map((g) => g.text);

  const pick = (re) => {
    for (const t of texts) if (re.test(t)) return t;
    return null;
  };

  const baseUrl = pick(/^https?:\/\/\S*\/api\/scripts\//);
  const sessionId = pick(UUID_RE);
  const token = pick(TOKEN_RE);
  const manifest = pick(MANIFEST_RE);
  const challenge = pick(/^\d+\+\d+$/);

  let answer = null;
  if (challenge) {
    const parts = challenge.split('+').map(Number);
    if (parts.length === 2 && parts.every((n) => Number.isFinite(n))) {
      answer = parts[0] + parts[1];
    }
  }

  const paths = {
    presence: null,
    verify: null,
    verify2: null,
    chunk: null,
    init: null,
  };
  for (const t of texts) {
    if (t.startsWith('/presence')) paths.presence = t;
    else if (t.startsWith('/stream/verify?')) paths.verify = t;
    else if (t.startsWith('/stream/verify2')) paths.verify2 = t;
    else if (t.startsWith('/stream/chunk/')) paths.chunk = t;
    else if (t.startsWith('/stream/init')) paths.init = t;
  }
  // The verify2 URL is embedded whole in the sample.
  let verify2Url = null;
  for (const t of texts) {
    if (/^https?:\/\/\S*\/stream\/verify2\?/.test(t)) verify2Url = t;
  }

  const expected = {
    verified: texts.indexOf('VERIFIED') >= 0 ? 'VERIFIED' : null,
    ok: texts.indexOf('OK') >= 0 ? 'OK' : null,
  };

  const separator = texts.indexOf('|') >= 0 ? '|' : null;

  // The globals the program reads.  This is the executor API surface the
  // loader needs, and it is what makes the anti-hook probes visible.
  const globalsUsed = new Set();
  let liftedText = '';
  try {
    const lifted = LIFT.liftAll(ir);
    for (const b of lifted.blocks) liftedText += b.lines.join('\n') + '\n';
  } catch {
    liftedText = '';
  }
  const useRe = /G\["([^"]+)"\]/g;
  let m;
  while ((m = useRe.exec(liftedText)) !== null) globalsUsed.add(m[1]);

  const HOOK_PROBES = [
    'request', 'http_request', 'http', 'hook', 'unhook',
    'get_root_callback', 'getrootcallback', 'makeunhookable',
    'isfunctionhooked', 'restorefunction',
  ];
  // The loader probes for hooks through rawget with the names as plain
  // constants, so the probe list comes from the constant table.
  const hookProbes = HOOK_PROBES.filter((n) => texts.indexOf(n) >= 0);

  const errorStrings = texts.filter((t) =>
    /rejected|mismatch|Invalid protected|Failed to load|checksum/i.test(t));

  return {
    baseUrl,
    sessionId,
    token,
    manifest,
    manifestHex: manifest ? manifest.slice('sha256:'.length) : null,
    challenge,
    answer,
    paths,
    verify2Url,
    expected,
    separator,
    globalsUsed: Array.from(globalsUsed).sort(),
    hookProbes,
    errorStrings,
    complete: Boolean(baseUrl && sessionId && token && manifest && challenge !== null),
  };
}

// --- HTTP -------------------------------------------------------------------

function joinUrl(base, suffix) {
  if (!suffix) return base;
  return base.endsWith('/') ? base + suffix.slice(1) : base + suffix;
}

// The sample's path constants already carry their own query prefix
// ("/presence?session=", "/stream/verify?session="), so a parameter whose
// name the constant already ends with is appended as a bare value.
function appendParams(url, params) {
  const pairs = [];
  for (const key of Object.keys(params)) {
    const value = params[key];
    if (value === null || value === undefined) continue;
    pairs.push([key, value]);
  }
  if (!pairs.length) return url;

  let out = url;
  for (const [name, value] of pairs) {
    const enc = encodeURIComponent(String(value));
    if (out.endsWith(name + '=')) {
      out += enc;
    } else if (out.indexOf('?') >= 0) {
      out += '&' + name + '=' + enc;
    } else {
      out += '?' + name + '=' + enc;
    }
  }
  return out;
}

// Reads at most `limit` bytes of a response body.  Returns `{ text }` on
// success or `{ error }` when the limit is exceeded; on the error path the
// stream is CANCELLED so a server that lies about its content-length cannot
// make the puller download without bound.
async function readBoundedBody(res, limit) {
  if (!res.body) {
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > limit) return { error: 'response too large' };
    return { text: buf.toString('utf8') };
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
      if (total > limit) {
        try {
          await reader.cancel();
        } catch {}
        return { error: 'response too large' };
      }
      chunks.push(chunk);
    }
  } finally {
    try {
      reader.releaseLock();
    } catch {}
  }
  return { text: Buffer.concat(chunks, total).toString('utf8') };
}

async function request(url, opts = {}) {
  const started = Date.now();
  let current = url;
  let redirects = 0;

  while (true) {
    if (opts.signal && opts.signal.aborted) {
      return { error: 'aborted' };
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), opts.timeoutMs || REQUEST_TIMEOUT_MS);
    let res;
    try {
      res = await fetch(current, {
        method: 'GET',
        redirect: 'manual',
        headers: opts.headers || {},
        signal: controller.signal,
      });

      if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
        const location = res.headers.get('location');
        let next;
        try {
          next = new URL(location, current).href;
        } catch {
          return { error: 'bad redirect' };
        }
        if (redirects >= MAX_REDIRECTS) return { error: 'too many redirects' };
        const host = new URL(next).hostname;
        if (!(await hostAllowed(host, opts.signal))) {
          return { error: 'redirect to a private address refused' };
        }
        current = next;
        redirects++;
        continue;
      }

      const advertised = Number(res.headers.get('content-length'));
      if (Number.isFinite(advertised) && advertised > MAX_CHUNK_BYTES) {
        return { error: 'response too large' };
      }

      // Stream with a hard cap rather than trusting content-length: a hostile
      // server can lie about the length and the body must never be read
      // unbounded.
      const read = await readBoundedBody(res, MAX_CHUNK_BYTES);
      if (read.error) return { error: read.error };
      const body = read.text;

      const headers = {};
      res.headers.forEach((v, k) => {
        headers[k] = v;
      });
      return {
        ok: true,
        status: res.status,
        headers,
        body,
        ms: Date.now() - started,
        url: current,
      };
    } catch (e) {
      if (opts.signal && opts.signal.aborted) return { error: 'aborted' };
      return { error: 'request failed: ' + String((e && e.message) || e) };
    } finally {
      clearTimeout(timer);
    }
  }
}

// --- the session probe ------------------------------------------------------

// The probe replays the handshake and classifies the server's answer.  The
// classification is the evidence: every status names the literal the server
// returned.
async function probeSession(protocol, opts = {}) {
  const evidence = [];
  const controller = new AbortController();
  const budget = setTimeout(() => controller.abort(), opts.budgetMs || TOTAL_BUDGET_MS);

  try {
    if (!protocol || !protocol.complete) {
      return {
        status: STATUS.INCOMPLETE,
        detail: 'the sample does not carry a complete delivery protocol',
        evidence,
      };
    }
    // `trustHost` skips the host checks.  It exists for the local mock-server
    // test and is never set by the engine, so a hostile sample cannot use it.
    if (!opts.trustHost) {
      if (!protocol.baseUrl.startsWith('https://')) {
        return {
          status: STATUS.REFUSED,
          detail: 'the delivery endpoint is not https',
          evidence,
        };
      }
      const host = new URL(protocol.baseUrl).hostname;
      if (!(await hostAllowed(host, controller.signal))) {
        return {
          status: STATUS.REFUSED,
          detail: 'the delivery host resolves to a private or internal address',
          evidence,
        };
      }
    }

    const authHeaders = protocol.token ? { Authorization: protocol.token } : {};

    // 1. presence
    const presenceUrl = appendParams(
      joinUrl(protocol.baseUrl, protocol.paths.presence),
      {
        session: protocol.sessionId,
        token: protocol.token,
        _: Math.floor(Date.now() / 1000),
      }
    );
    const presence = await request(presenceUrl, { headers: authHeaders, signal: controller.signal });
    evidence.push({ step: 'presence', url: presenceUrl.replace(protocol.token, '<token>'), result: presence });
    if (presence.error) {
      return { status: STATUS.NETWORK_ERROR, detail: presence.error, evidence };
    }
    if (presence.status === 403) {
      return {
        status: STATUS.TOKEN_INVALID,
        detail: 'the server refused the session/token pair: ' + presence.body.slice(0, 120),
        evidence,
      };
    }

    // 2. verify
    const verifyUrl = appendParams(
      joinUrl(protocol.baseUrl, protocol.paths.verify),
      { session: protocol.sessionId, a: protocol.answer }
    );
    const verify = await request(verifyUrl, { headers: authHeaders, signal: controller.signal });
    evidence.push({ step: 'verify', url: verifyUrl, result: verify });
    if (verify.error) {
      return { status: STATUS.NETWORK_ERROR, detail: verify.error, evidence };
    }
    const verifyBody = verify.body.trim();
    if (verifyBody !== protocol.expected.verified) {
      if (/SESSION_EXPIRED/i.test(verifyBody)) {
        return {
          status: STATUS.SESSION_EXPIRED,
          detail: 'the server no longer knows this delivery session: ' + verifyBody,
          evidence,
        };
      }
      if (/INVALID_ANSWER/i.test(verifyBody)) {
        return {
          status: STATUS.CHALLENGE_REJECTED,
          detail: 'the server did not accept the challenge answer: ' + verifyBody,
          evidence,
        };
      }
      return {
        status: STATUS.VERIFY_REJECTED,
        detail: 'the server answered the challenge with: ' + verifyBody.slice(0, 120),
        evidence,
      };
    }

    // 3. verify2
    const verify2Url = protocol.verify2Url ||
      appendParams(joinUrl(protocol.baseUrl, protocol.paths.verify2), { s: protocol.sessionId });
    const verify2 = await request(verify2Url, { headers: authHeaders, signal: controller.signal });
    evidence.push({ step: 'verify2', url: verify2Url, result: verify2 });
    if (verify2.error) {
      return { status: STATUS.NETWORK_ERROR, detail: verify2.error, evidence };
    }
    const verify2Body = verify2.body.trim();
    if (verify2Body !== protocol.expected.ok) {
      if (/SESSION_EXPIRED/i.test(verify2Body)) {
        return {
          status: STATUS.SESSION_EXPIRED,
          detail: 'the server no longer knows this delivery session: ' + verify2Body,
          evidence,
        };
      }
      return {
        status: STATUS.CLIENT_REJECTED,
        detail: 'the server refused the client verification: ' + verify2Body.slice(0, 120),
        evidence,
      };
    }

    return {
      status: STATUS.LIVE,
      detail: 'the delivery session is live and the challenge was accepted',
      evidence,
    };
  } finally {
    clearTimeout(budget);
  }
}

// --- the payload pull -------------------------------------------------------

function sha256Hex(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

// The candidate decodings of one chunk's data.  The sample uses its base64
// helper, but the manifest digest is the oracle, so every plausible reading
// is tried and the right one is the one that hashes to the manifest.
//
// Each candidate carries a FAMILY (the decoder that produced it) and a LABEL
// (how that particular chunk was written).  The families are tried in turn
// over the WHOLE payload, so a payload whose chunks use different padding
// still decodes: the family is the decoder, the label is only the report.
function decodeCandidates(text) {
  const out = [];
  const compact = text.replace(/\s+/g, '');

  out.push({ how: 'raw', family: 'raw', buf: Buffer.from(text, 'utf8') });

  if (!compact.length) {
    out.push({ how: 'base64', family: 'base64', buf: Buffer.alloc(0) });
    out.push({ how: 'hex', family: 'hex', buf: Buffer.alloc(0) });
    return out;
  }

  if (/^[A-Za-z0-9+/=]+$/.test(compact)) {
    // Node's base64 decoder accepts padded and unpadded input alike.
    out.push({
      how: compact.length % 4 === 0 ? 'base64' : 'base64-unpadded',
      family: 'base64',
      buf: Buffer.from(compact, 'base64'),
    });
  }
  if (/^[0-9a-fA-F]+$/.test(compact) && compact.length % 2 === 0) {
    out.push({ how: 'hex', family: 'hex', buf: Buffer.from(compact, 'hex') });
  }
  return out;
}

// Splits a chunk response into its rolling token and its data.
function splitChunk(body, separator) {
  const sep = separator || '|';
  const at = body.indexOf(sep);
  if (at < 0) return null;
  return {
    token: body.slice(0, at),
    data: body.slice(at + sep.length),
  };
}

// Pulls the protected payload.  Returns the payload only when its SHA-256
// matches the manifest the sample carries.
async function pullPayload(protocol, opts = {}) {
  const evidence = [];
  const controller = new AbortController();
  const budget = setTimeout(() => controller.abort(), opts.budgetMs || TOTAL_BUDGET_MS);

  try {
    const probe = await probeSession(protocol, {
      signal: controller.signal,
      budgetMs: opts.budgetMs,
      trustHost: opts.trustHost,
    });
    evidence.push({ step: 'probe', result: probe });
    if (probe.status !== STATUS.LIVE) {
      return {
        ok: false,
        status: probe.status,
        detail: probe.detail,
        evidence,
      };
    }

    const authHeaders = protocol.token ? { Authorization: protocol.token } : {};
    const manifestHex = protocol.manifestHex;
    const page = opts.page || '';
    const placeId = opts.placeId || '';
    const jobId = opts.jobId || '';

    // The "t" parameter of the first chunk is the value the sample inherits
    // from its enclosing scope.  The candidates below cover the shapes that
    // value can take; the server picks the right one.
    const firstTokenCandidates = [
      '',
      protocol.sessionId,
      protocol.token,
      protocol.manifest,
      '0',
      protocol.challenge,
    ].filter((v) => v !== null && v !== undefined);

    let rollingToken = null;
    const parts = [];
    let chunkIndex = 0;

    for (let attempt = 0; attempt < firstTokenCandidates.length && chunkIndex === 0; attempt++) {
      const url = buildChunkUrl(protocol, chunkIndex, firstTokenCandidates[attempt], page, placeId, jobId);
      const res = await request(url, { headers: authHeaders, signal: controller.signal });
      evidence.push({ step: 'chunk', index: chunkIndex, url, result: res });
      if (res.error) return { ok: false, status: STATUS.NETWORK_ERROR, detail: res.error, evidence };
      if (res.status >= 400) {
        const body = (res.body || '').trim();
        if (/SESSION_EXPIRED/i.test(body) || (res.status === 403 && /EXPIRED/i.test(body))) {
          return { ok: false, status: STATUS.SESSION_EXPIRED, detail: body, evidence };
        }
        if (res.status === 404) {
          // The server has no chunk 0 for this session: there is no payload.
          return {
            ok: false,
            status: STATUS.INCOMPLETE,
            detail: 'the server has no chunk 0 for this session',
            evidence,
          };
        }
        if (/INVALID/i.test(body)) {
          // A rejected token only means this candidate was wrong; the next
          // candidate gets its turn.
          continue;
        }
        return { ok: false, status: STATUS.CHUNK_REJECTED, detail: body || ('HTTP ' + res.status), evidence };
      }
      const split = splitChunk(res.body, protocol.separator);
      if (!split) {
        continue; // wrong "t": the server answered with something else
      }
      rollingToken = split.token;
      parts.push(split.data);
      chunkIndex = 1;
    }

    if (chunkIndex === 0) {
      return {
        ok: false,
        status: STATUS.CHUNK_REJECTED,
        detail: 'the server did not answer the first chunk in the expected format',
        evidence,
      };
    }

    // The remaining chunks are chained: each response's leading text is the
    // next request's "t" parameter.
    while (chunkIndex < MAX_CHUNKS) {
      const url = buildChunkUrl(protocol, chunkIndex, rollingToken, page, placeId, jobId);
      const res = await request(url, { headers: authHeaders, signal: controller.signal });
      evidence.push({ step: 'chunk', index: chunkIndex, url, result: res });
      if (res.error) return { ok: false, status: STATUS.NETWORK_ERROR, detail: res.error, evidence };

      const body = (res.body || '').trim();
      if (res.status >= 400) {
        if (/SESSION_EXPIRED/i.test(body) || (res.status === 403 && /EXPIRED/i.test(body))) {
          return {
            ok: false,
            status: STATUS.SESSION_EXPIRED,
            detail: 'the session expired after ' + chunkIndex + ' chunk(s): ' + body,
            evidence,
          };
        }
        // The payload may already be complete: check the digest before
        // calling the pull a failure.
        const done = assembleAndVerify(parts, protocol, manifestHex);
        if (done.payload) {
          return {
            ok: true,
            status: STATUS.LIVE,
            payload: done.payload,
            chunks: parts.length,
            encoding: done.encoding,
            digest: done.digest,
            detail: 'the payload was recovered and its digest matches the manifest',
            evidence,
          };
        }
        if (res.status === 404) {
          // The server ran out of chunks and the digest still does not match.
          return {
            ok: false,
            status: STATUS.DIGEST_MISMATCH,
            detail: 'the payload ended after ' + parts.length +
              ' chunk(s) and its digest does not match the manifest',
            evidence,
          };
        }
        return {
          ok: false,
          status: STATUS.CHUNK_REJECTED,
          detail: body || ('HTTP ' + res.status),
          evidence,
        };
      }

      const split = splitChunk(res.body, protocol.separator);
      if (!split) {
        const done = assembleAndVerify(parts, protocol, manifestHex);
        if (done.payload) {
          return {
            ok: true,
            status: STATUS.LIVE,
            payload: done.payload,
            chunks: parts.length,
            encoding: done.encoding,
            digest: done.digest,
            detail: 'the payload was recovered and its digest matches the manifest',
            evidence,
          };
        }
        return {
          ok: false,
          status: STATUS.CHUNK_REJECTED,
          detail: 'chunk ' + chunkIndex + ' did not answer in the expected format',
          evidence,
        };
      }

      parts.push(split.data);
      rollingToken = split.token;

      const done = assembleAndVerify(parts, protocol, manifestHex);
      if (done.payload) {
        return {
          ok: true,
          status: STATUS.LIVE,
          payload: done.payload,
          chunks: parts.length,
          encoding: done.encoding,
          digest: done.digest,
          detail: 'the payload was recovered and its digest matches the manifest',
          evidence,
        };
      }
      chunkIndex++;
    }

    return {
      ok: false,
      status: STATUS.INCOMPLETE,
      detail: 'the chunk limit (' + MAX_CHUNKS + ') was reached without a digest match',
      evidence,
    };
  } finally {
    clearTimeout(budget);
  }
}

function buildChunkUrl(protocol, index, token, page, placeId, jobId) {
  const path = (protocol.paths.chunk || '/stream/chunk/') + index;
  return appendParams(joinUrl(protocol.baseUrl, path), {
    session: protocol.sessionId,
    p: page || '',
    t: token || '',
    placeId: placeId || '',
    jobId: jobId || '',
    m: protocol.manifest || '',
  });
}

// Concatenates the chunk data in every plausible encoding and keeps the one
// whose SHA-256 matches the manifest.
//
// The encoding families are raw, base64 and hex.  A family applies only when
// EVERY chunk can be read with it; the manifest digest then decides which
// family was the right one.
function assembleAndVerify(parts, protocol, manifestHex) {
  const families = ['raw', 'base64', 'hex'];

  for (const family of families) {
    const bufs = [];
    const labels = new Set();
    let total = 0;
    let ok = true;
    for (const part of parts) {
      const cands = decodeCandidates(part).filter((c) => c.family === family);
      if (!cands.length) {
        ok = false;
        break;
      }
      bufs.push(cands[0].buf);
      labels.add(cands[0].how);
      total += cands[0].buf.length;
      if (total > MAX_PAYLOAD_BYTES) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    const payload = Buffer.concat(bufs, total);
    const digest = sha256Hex(payload);
    if (manifestHex && digest === manifestHex.toLowerCase()) {
      return {
        payload,
        encoding: labels.size === 1 ? Array.from(labels)[0] : family,
        digest,
      };
    }
  }
  return { payload: null, encoding: null, digest: null };
}

module.exports = {
  extractProtocol,
  probeSession,
  pullPayload,
  assembleAndVerify,
  decodeCandidates,
  splitChunk,
  sha256Hex,
  STATUS,
  MAX_CHUNKS,
  MAX_CHUNK_BYTES,
  MAX_PAYLOAD_BYTES,
};
