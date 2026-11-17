'use strict';

// core/engines/vxeze.js -- Vxeze Studio protected-loader engine.
//
// Vxeze compiles Lua/Luau into a custom 4-byte-instruction VM and embeds the
// result as a base85 blob inside the loader source.  This engine reverses the
// whole chain:
//
//   source
//     -> base85 blob
//     -> byte transform (offset-keyed)
//     -> container (constants + blocks)
//     -> per-block constant pools + line info
//     -> per-instruction word decode + opcode extraction
//     -> instruction IR (registers, immediates, jump targets, constants)
//     -> readable report + disassembly
//
// Every stage is validated against the sample's own readers, so the output is
// a real recovery rather than a guess.

const { decodeContainer, VxezeError } = require('./vxeze-decode.js');
const { buildIR } = require('./vxeze-ir.js');
const { emit } = require('./vxeze-emit.js');
const ops = require('./vxeze-ops/index.js');
const DELIVERY = require('./vxeze-delivery.js');

const HEADER_RE = /--\s*Vxeze stream transport v1\b/i;

// The 85-character base85 alphabet, spelled out exactly as the compiler emits
// it.  This is the strongest single marker in the plain source.
const ALPHABET_RE = /string\.char\(69,36,59,94,91,33,45,121,38,58,66,77,103,79,114,35,117,112,64,83,119,99,105,46,62,82,70,84,90,57,122,40,86,110,75,53,106,43,49,81,88,116,113,76,100,71,54,37,124,67,44,48,61,96,52,89,73,80,63,123,51,41,65,50,47,102,111,118,85,107,109,42,126,97,101,60,68,55,125,104,108,95,115,74,120\)/;

const PAYLOAD_RE = /local\s+_o__II___0Oll\s*=\s*"([^"]*)"/;

function isVxezeSource(src) {
  const s = String(src || '');
  if (HEADER_RE.test(s)) return true;
  if (ALPHABET_RE.test(s) && PAYLOAD_RE.test(s)) return true;
  return false;
}

function vxezeMarkers(src) {
  const s = String(src || '');
  const out = [];
  if (HEADER_RE.test(s)) out.push('Vxeze stream transport v1 header');
  if (ALPHABET_RE.test(s)) out.push('base85 alphabet (85 chars)');
  if (PAYLOAD_RE.test(s)) {
    const m = PAYLOAD_RE.exec(s);
    out.push('base85 payload literal (' + (m[1] ? m[1].length : 0) + ' chars)');
  }
  if (/ij__i_Ij______j/.test(s)) out.push('base85 decoder symbol');
  if (/l_1__1I1/.test(s)) out.push('anti-analysis seed symbol');
  if (/l____jilIlli_lIi/.test(s)) out.push('hook-probe counter symbol');
  return out;
}

async function run(source, opts, onProgress) {
  const src = String(source || '');
  const timeoutMs = (opts && opts.timeoutMs) || 300000;

  if (!isVxezeSource(src)) {
    return {
      ok: false,
      rejected: true,
      error: 'no Vxeze markers in the source',
    };
  }

  onProgress && onProgress({ stage: 'vxeze', note: 'decoding base85 payload', pct: 20 });

  let decoded;
  try {
    decoded = decodeContainer(src);
  } catch (e) {
    if (e instanceof VxezeError) {
      return { ok: false, rejected: true, error: e.message, code: e.code };
    }
    throw e;
  }

  onProgress && onProgress({
    stage: 'vxeze',
    note: 'decoded ' + decoded.constants.length + ' constants and ' + decoded.blocks.length + ' blocks',
    pct: 55,
  });

  const ir = buildIR(decoded);
  const opsStatus = ops.status();

  onProgress && onProgress({ stage: 'vxeze', note: 'building report', pct: 80 });

  // The live delivery is opt-in: a deobfuscation must not reach out to the
  // network unless the caller asked for it.  "probe" checks the session,
  // "pull" also pulls the payload.
  let deliveryStatus = null;
  let deliveryPayload = null;
  const fetchDelivery = opts && opts.fetchDelivery;
  if (fetchDelivery) {
    const protocol = DELIVERY.extractProtocol(ir);
    onProgress && onProgress({ stage: 'vxeze', note: 'probing the delivery session', pct: 85 });
    try {
      if (fetchDelivery === 'pull') {
        const pull = await DELIVERY.pullPayload(protocol, {
          page: opts.deliveryPage || '',
          placeId: opts.deliveryPlaceId || '',
          jobId: opts.deliveryJobId || '',
        });
        deliveryStatus = { status: pull.status, detail: pull.detail };
        if (pull.ok && pull.payload) deliveryPayload = pull.payload;
      } else {
        const probe = await DELIVERY.probeSession(protocol);
        deliveryStatus = { status: probe.status, detail: probe.detail };
      }
    } catch (e) {
      deliveryStatus = {
        status: DELIVERY.STATUS.NETWORK_ERROR,
        detail: String((e && e.message) || e),
      };
    }
  }

  const { output, artifacts, lift } = emit(ir, { opsStatus, deliveryStatus });

  if (deliveryPayload) {
    artifacts.push({
      name: 'payload.lua',
      content: deliveryPayload.toString('utf8'),
    });
  }

  let slots = 0;
  for (const b of ir.blocks) slots += b.instructionCount;

  const log = [
    'Vxeze container v' + ir.version + ' (mode ' + ir.mode + ')',
    'global constants : ' + ir.globals.length,
    'blocks           : ' + ir.blocks.length,
    'instruction slots: ' + slots,
    'opcode arms      : ' + opsStatus.translated + ' / ' + opsStatus.total +
      (opsStatus.complete ? ' (complete)' : ' (INCOMPLETE — ' + opsStatus.missing.length + ' missing)'),
    'lifted lines     : ' + (lift ? lift.instructions : 0) +
      (lift && lift.raw ? ' (' + lift.raw + ' raw fallback)' : ''),
  ];
  if (deliveryStatus) {
    log.push('delivery session: ' + deliveryStatus.status + ' — ' + deliveryStatus.detail);
  }

  const stats = {
    mode: 'static-lift',
    version: ir.version,
    containerMode: ir.mode,
    constants: ir.globals.length,
    blocks: ir.blocks.length,
    slots,
    opcodeArms: opsStatus.translated,
    opcodeArmsComplete: opsStatus.complete,
    liftedLines: lift ? lift.instructions : 0,
    liftedRaw: lift ? lift.raw : 0,
    captureSlots: lift ? lift.captureSlots : 0,
    deliveryStatus: deliveryStatus ? deliveryStatus.status : null,
    deliveryPayloadBytes: deliveryPayload ? deliveryPayload.length : 0,
  };

  onProgress && onProgress({ stage: 'vxeze', note: 'done', pct: 95 });

  return {
    ok: true,
    output,
    log,
    stats,
    artifacts,
  };
}

module.exports = { run, isVxezeSource, vxezeMarkers, label: 'Vxeze Studio', id: 'vxeze' };
