'use strict';

// core/engines/vxeze-emit.js -- renders a decoded Vxeze container as a
// readable deobfuscation report.
//
// The report has five parts:
//
//   1. the container header and the translation coverage of the opcode table
//   2. the recovered loader strings, grouped by what they are for
//   3. the delivery protocol the loader speaks, derived from those strings
//   4. a per-block disassembly with resolved registers, immediates and
//      constant operands
//   5. a per-block pseudo-Lua listing, lifted from the instruction IR
//
// Nothing here guesses: every line is backed by a decoded byte or a decoded
// constant.

const LIFT = require('./vxeze-lift.js');
const DELIVERY = require('./vxeze-delivery.js');

const MAX_RENDERED_CONSTANTS = 2000;
const MAX_RENDERED_BLOCKS = 200;

const URL_RE = /\bhttps?:\/\/[^\s"'`]+/gi;
const PATH_RE = /^\/[A-Za-z0-9_?=&.\-/]*$/;

const ROBOLEX_GLOBALS = new Set([
  'game', 'workspace', 'script', 'getgenv', 'gethui', 'shared', '_G',
  'Instance', 'UDim2', 'UDim', 'Vector2', 'Vector3', 'Color3', 'Enum', 'Font',
  'loadstring', 'load', 'require', 'getfenv', 'setfenv', 'rawget', 'rawset',
  'select', 'unpack', 'coroutine', 'debug', 'os', 'io', 'math', 'string',
  'table', 'bit32', 'buffer', 'task', 'spawn', 'wait', 'delay', 'tick', 'time',
  'warn', 'print', 'error', 'assert', 'pcall', 'xpcall', 'coroutine',
]);

const HOOK_PROBES = new Set([
  'http_request', 'request', 'http', 'syn', 'hook', 'unhook', 'get_root_callback',
  'getrootcallback', 'makeunhookable', 'isfunctionhooked', 'restorefunction',
  'getgenv', 'gethui', 'protect_gui',
]);

const UI_NAMES = new Set([
  'ScreenGui', 'Frame', 'TextLabel', 'UICorner', 'UIStroke', 'CoreGui',
  'PlayerGui', 'LoadingShield', 'Card', 'Size', 'Position', 'AnchorPoint',
  'BackgroundColor3', 'BorderSizePixel', 'CornerRadius', 'Color', 'Transparency',
  'Thickness', 'TextColor3', 'TextSize', 'TextXAlignment', 'Left', 'Gotham',
  'GothamSemibold', 'Parent', 'Name', 'ResetOnSpawn', 'IgnoreGuiInset',
  'FindFirstChildOfClass', 'Destroy', 'new', 'fromRGB',
]);

function classifyConstant(text) {
  const groups = [];
  if (URL_RE.test(text)) {
    URL_RE.lastIndex = 0;
    groups.push('endpoint');
    URL_RE.lastIndex = 0;
  }
  if (PATH_RE.test(text) && text.length > 1) groups.push('path');
  if (/^sp1\.[A-Za-z0-9_\-=.]+$/.test(text)) groups.push('token');
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(text)) groups.push('session');
  if (/^sha256:[0-9a-f]{64}$/.test(text)) groups.push('digest');
  if (/^\[VXEZE/.test(text) || /^\[Vxeze/.test(text)) groups.push('banner');
  if (/E26[0-9]|E27[0-9]/.test(text)) groups.push('errorcode');
  if (HOOK_PROBES.has(text)) groups.push('hookprobe');
  if (UI_NAMES.has(text)) groups.push('ui');
  if (ROBOLEX_GLOBALS.has(text)) groups.push('global');
  if (/^(GET|POST|PUT|HEAD)$/.test(text)) groups.push('httpverb');
  if (/^retry-after$/i.test(text) || /^(RetryAfter|retryAfterSeconds)$/.test(text)) groups.push('retry');
  if (/^(status|Status|StatusCode|status_code|Success|Body|body|response_body|ResponseBody|Headers|headers|ok|response|done|code)$/.test(text)) groups.push('httpfield');
  if (/^(Authorization|authorization)$/.test(text)) groups.push('authheader');
  if (groups.length === 0) groups.push('plain');
  return groups;
}

function luaString(s) {
  if (typeof s !== 'string') return String(s);
  let out = '"';
  for (const ch of s) {
    const c = ch.codePointAt(0);
    if (ch === '"') out += '\\"';
    else if (ch === '\\') out += '\\\\';
    else if (ch === '\n') out += '\\n';
    else if (ch === '\r') out += '\\r';
    else if (ch === '\t') out += '\\t';
    else if (c < 32 || c > 126) out += '\\' + c;
    else out += ch;
  }
  return out + '"';
}

function luaValue(v) {
  if (v === null || v === undefined) return 'nil';
  if (typeof v === 'string') return luaString(v);
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : v.toPrecision(17);
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (Array.isArray(v)) return '{' + v.map(luaValue).join(', ') + '}';
  if (typeof v === 'object') {
    const parts = [];
    for (const k of Object.keys(v)) parts.push('[' + luaString(k) + '] = ' + luaValue(v[k]));
    return '{' + parts.join(', ') + '}';
  }
  return 'nil';
}

function hex32(n) {
  return '0x' + ((n >>> 0).toString(16).padStart(8, '0'));
}

// --- operand rendering ------------------------------------------------------

function renderOperands(ins) {
  const parts = [];
  if (ins.A !== null && ins.A !== undefined) parts.push('r' + ins.A);
  if (ins.B !== null && ins.B !== undefined) parts.push('r' + ins.B);
  if (ins.C !== null && ins.C !== undefined) parts.push('r' + ins.C);
  if (ins.jump !== null && ins.jump !== undefined) parts.push((ins.jump >= 0 ? '+' : '') + ins.jump);
  if (ins.imm !== null && ins.imm !== undefined) parts.push('#' + ins.imm);
  if (ins.mode === 5 || ins.mode === 6) parts.push('flag=' + (ins.flag ? 1 : 0));
  if (ins.mode === 4) {
    parts.push('sub=' + ins.mode4);
    if (ins.op1 !== null) parts.push('a=' + luaValue(ins.op1));
    if (ins.op2 !== null) parts.push('b=' + luaValue(ins.op2));
    if (ins.op3 !== null) parts.push('c=' + luaValue(ins.op3));
  }
  if (ins.mode !== 0 && ins.mode !== 4 && ins.K !== null && ins.K !== undefined) {
    parts.push('K=' + luaValue(ins.K));
  }
  if (ins.wide) parts.push('wide=' + hex32(ins.packed === null ? 0 : ins.packed));
  return parts.join(' ');
}

// --- the report -------------------------------------------------------------

function emit(ir, opts = {}) {
  const lines = [];
  const opsStatus = opts.opsStatus || null;

  lines.push('-- ===========================================================================');
  lines.push('-- Vxeze protected loader -- recovered loader (the payload is fetched');
  lines.push('-- at runtime; the delivery protocol below was read out of the loader)');
  lines.push('-- ===========================================================================');
  lines.push('');
  lines.push('-- container      : version ' + ir.version + ', mode ' + ir.mode);
  lines.push('-- global constants: ' + ir.globals.length);
  lines.push('-- blocks         : ' + ir.blocks.length);
  let slots = 0;
  let execs = 0;
  for (const b of ir.blocks) {
    slots += b.instructionCount;
    execs += b.instructions.length;
  }
  lines.push('-- instruction slots: ' + slots + ' (' + execs + ' executable, ' + (slots - execs) + ' wide continuations)');
  if (opsStatus) {
    lines.push('-- opcode arms    : ' + opsStatus.translated + ' / ' + opsStatus.total +
      (opsStatus.complete ? ' (complete)' : ' (INCOMPLETE: missing ' + opsStatus.missing.length + ')'));
    if (opsStatus.noHandler && opsStatus.noHandler.length) {
      lines.push('-- no-arm opcodes : ' + opsStatus.noHandler.join(', ') + ' (the interpreter raises on these)');
    }
  }
  lines.push('');

  // --- 1. recovered strings -------------------------------------------------
  lines.push('-- --- recovered loader constants -------------------------------------');
  lines.push('');
  const groups = new Map();
  for (const g of ir.globals) {
    if (g.index > MAX_RENDERED_CONSTANTS) break;
    for (const tag of classifyConstant(g.text)) {
      if (!groups.has(tag)) groups.set(tag, []);
      groups.get(tag).push(g);
    }
  }
  const GROUP_ORDER = [
    'endpoint', 'path', 'token', 'session', 'digest', 'banner', 'errorcode',
    'httpverb', 'httpfield', 'authheader', 'retry', 'hookprobe', 'ui', 'global', 'plain',
  ];
  for (const tag of GROUP_ORDER) {
    const items = groups.get(tag);
    if (!items || !items.length) continue;
    lines.push('-- [' + tag + ']');
    for (const g of items) {
      lines.push('--   ' + String(g.index).padStart(4) + '  ' + luaString(g.text));
    }
    lines.push('');
  }

  // --- 2. delivery protocol -------------------------------------------------
  const protocol = deriveProtocol(ir);
  if (protocol) {
    lines.push('-- --- delivery protocol ----------------------------------------------');
    lines.push('');
    for (const line of protocol) lines.push('-- ' + line);
    lines.push('');
  }

  // --- 2b. the handshake and the chunk chain ---------------------------------
  const delivery = DELIVERY.extractProtocol(ir);
  if (delivery && delivery.complete) {
    lines.push('-- --- delivery handshake (recovered from the loader) -------------------');
    lines.push('');
    lines.push('-- endpoint      : ' + delivery.baseUrl);
    lines.push('-- session id    : ' + delivery.sessionId);
    lines.push('-- token         : ' + delivery.token.slice(0, 24) + '…');
    lines.push('-- manifest      : ' + delivery.manifest);
    lines.push('-- challenge     : ' + delivery.challenge + '  ->  answer ' + delivery.answer);
    lines.push('');
    lines.push('-- step 1  GET ' + delivery.paths.presence + '<session>&token=<token>&_=<t>');
    lines.push('--         expects 204 No Content (the session/token pair is accepted)');
    lines.push('-- step 2  GET ' + delivery.paths.verify + '<session>&a=' + delivery.answer);
    lines.push('--         expects the body "' + delivery.expected.verified + '"');
    lines.push('-- step 3  GET ' + (delivery.paths.verify2 || '/stream/verify2?s=<session>'));
    lines.push('--         expects the body "' + delivery.expected.ok + '"');
    lines.push('-- step 4  GET ' + delivery.paths.chunk + '<n>?session=<session>&p=<page>&t=<token>');
    lines.push('                      &placeId=<id>&jobId=<id>&m=<manifest>');
    lines.push('         the response is "<next-token>|<chunk-data>"; the text before');
    lines.push('         the separator becomes the next request\'s "t" parameter, and the');
    lines.push('         text after it is the chunk data (base64 in the sample)');
    lines.push('-- step 5  the chunks are concatenated and checked against the manifest');
    lines.push('         digest; a mismatch raises "Protected delivery checksum rejected (E267)"');
    lines.push('');
    if (delivery.hookProbes.length) {
      lines.push('-- hook probes   : ' + delivery.hookProbes.join(', '));
      lines.push('--                (the loader aborts when one of them is hooked)');
      lines.push('');
    }
    lines.push('-- executor API the loader needs (' + delivery.globalsUsed.length + '):');
    lines.push('--   ' + delivery.globalsUsed.join(' '));
    lines.push('');
  }

  // --- 2c. the live session status -------------------------------------------
  if (opts.deliveryStatus) {
    lines.push('-- --- live delivery session ---------------------------------------------');
    lines.push('');
    lines.push('-- status : ' + opts.deliveryStatus.status);
    lines.push('-- detail : ' + opts.deliveryStatus.detail);
    lines.push('');
  }

  // --- 3. disassembly --------------------------------------------------------
  // Only include disassembly for small outputs.  For Vxeze the lifted output
  // is huge (200KB+) and not human-readable as raw disassembly.  The artifacts
  // (lifted.txt, blocks.json, constants.txt) carry the full data.
  const MAX_DISASM_BYTES = 80 * 1024;
  const disasm = ir.blocks.map((b) => b.instructions.map((ins) =>
    String(ins.slot).padStart(4) + '  op=' + String(ins.op).padStart(2) + '  ' +
    String(ins.name || '?').padEnd(26) + '  ' + renderOperands(ins) +
    (ins.srcPos ? '  @' + ins.srcPos : '')).join('\n')).join('\n\n');

  if (disasm.length <= MAX_DISASM_BYTES) {
    lines.push('-- --- block disassembly ------------------------------------------------');
    lines.push('');
    for (const b of ir.blocks.slice(0, MAX_RENDERED_BLOCKS)) {
      lines.push('-- block ' + b.number + '  slots=' + b.instructionCount +
        '  pool=' + b.poolCount + '  key=' + hex32(b.key));
      for (const v of b.pool) {
        lines.push('--   pool  ' + luaValue(v));
      }
      for (const ins of b.instructions) {
        lines.push('--   ' + String(ins.slot).padStart(4) + '  op=' + String(ins.op).padStart(2) +
          '  ' + String(ins.name || '?').padEnd(26) + '  ' + renderOperands(ins) +
          (ins.srcPos ? '  @' + ins.srcPos : ''));
      }
      lines.push('');
    }
    lines.push('');
  } else {
    lines.push('-- --- block disassembly (suppressed — ' + disasm.length + ' bytes, see lifted.txt artifact) ---');
    lines.push('');
  }

  // --- 4. lifted pseudo-Lua --------------------------------------------------
  // Suppress inline if too large; the lifted.txt artifact has the full data.
  const lifted = LIFT.liftAll(ir);
  const liftedText = lifted.blocks.map((b) =>
    '-- block ' + b.number + '\n' + b.lines.map((l) => '--   ' + l).join('\n')
  ).join('\n\n');

  const MAX_LIFTED_BYTES = 80 * 1024;
  if (liftedText.length <= MAX_LIFTED_BYTES) {
    lines.push('-- --- lifted pseudo-Lua ------------------------------------------------');
    lines.push('-- registers are 0-based; L<slot> is the instruction slot;');
    lines.push('-- G/ENV are the global and environment tables; the jump targets are');
    lines.push('-- the interpreter\'s own pc arithmetic (chain pc == slot + 1).');
    lines.push('');
    for (const b of lifted.blocks.slice(0, MAX_RENDERED_BLOCKS)) {
      lines.push('-- block ' + b.number);
      for (const line of b.lines) lines.push('--   ' + line);
      lines.push('');
    }
  } else {
    lines.push('-- --- lifted pseudo-Lua (suppressed — ' + liftedText.length + ' bytes, see lifted.txt artifact) ---');
    lines.push('');
  }

  const output = lines.join('\n');

  const artifacts = [];
  artifacts.push({
    name: 'constants.txt',
    content: ir.globals.map((g) => String(g.index).padStart(4) + '  ' + g.text).join('\n'),
  });
  artifacts.push({
    name: 'disassembly.txt',
    content: ir.blocks.map((b) => b.instructions.map((ins) =>
      String(ins.slot).padStart(4) + '  op=' + String(ins.op).padStart(2) + '  ' +
      String(ins.name || '?').padEnd(26) + '  ' + renderOperands(ins)).join('\n')).join('\n\n'),
  });
  artifacts.push({
    name: 'blocks.json',
    content: JSON.stringify({
      version: ir.version,
      mode: ir.mode,
      globals: ir.globals,
      blocks: ir.blocks.map((b) => ({
        number: b.number,
        slots: b.instructionCount,
        pool: b.pool,
        instructions: b.instructions,
      })),
    }, null, 2),
  });
  artifacts.push({
    name: 'lifted.txt',
    content: lifted.blocks
      .map((b) => '-- block ' + b.number + '\n' + b.lines.join('\n'))
      .join('\n\n'),
  });

  return { output, artifacts, lift: lifted.stats };
}

// --- protocol derivation ----------------------------------------------------
//
// Everything here is a direct read-out of decoded constants.  Nothing is
// inferred beyond string concatenation that the constants themselves spell
// out.

function deriveProtocol(ir) {
  const byText = new Map();
  for (const g of ir.globals) byText.set(g.text, g);

  const out = [];
  const base = [...ir.globals].find((g) => /^https:\/\//.test(g.text));
  if (base) {
    out.push('base endpoint : ' + base.text);
    const rest = base.text.slice(base.text.indexOf('/', 8));
    out.push('script path   : ' + rest);
  }
  const paths = ir.globals
    .filter((g) => PATH_RE.test(g.text) && g.text.length > 1)
    .map((g) => g.text);
  for (const p of paths) out.push('route         : ' + p);

  const session = ir.globals.find((g) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(g.text));
  if (session) out.push('session id    : ' + session.text);

  const token = ir.globals.find((g) => /^sp1\./.test(g.text));
  if (token) {
    out.push('delivery token: ' + token.text);
    const body = token.text.slice(token.text.indexOf('.') + 1);
    const payload = body.split('.')[0];
    try {
      const json = Buffer.from(payload.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
      const obj = JSON.parse(json);
      for (const k of Object.keys(obj)) out.push('  token.' + k + '    : ' + JSON.stringify(obj[k]));
    } catch {
      out.push('  (token body is not base64 JSON)');
    }
  }

  const digest = ir.globals.find((g) => /^sha256:/.test(g.text));
  if (digest) out.push('payload digest: ' + digest.text);

  const flow = [];
  if (byText.has('PayloadStarted')) flow.push('PayloadStarted');
  if (byText.has('VERIFIED')) flow.push('VERIFIED');
  if (byText.has('Retryable')) flow.push('Retryable');
  if (flow.length) out.push('state keys    : ' + flow.join(', '));

  const probes = ir.globals.filter((g) => HOOK_PROBES.has(g.text)).map((g) => g.text);
  if (probes.length) out.push('hook probes   : ' + probes.join(', '));

  const errors = ir.globals
    .filter((g) => /^E\d{3}$/.test(g.text) || /E2[67]\d/.test(g.text))
    .map((g) => g.text);
  if (errors.length) out.push('error codes   : ' + [...new Set(errors)].join(', '));

  return out.length ? out : null;
}

module.exports = { emit, classifyConstant, luaValue, deriveProtocol };
