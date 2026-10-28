'use strict';

const MAX_HANDLERS = 600;
const MAX_STATES_PER_HANDLER = 64;
const MAX_SCAN = 2 * 1024 * 1024;

const NUM_LIT = /-?0[xX][0-9a-fA-F_]+|-?0[bB][01_]+|-?\d[\d_]*(?:\.\d+)?/;
const STATE_CMP = /\b(\w+)\s*([=~]){2}\s*(-?0[xX][0-9a-fA-F_]+|-?0[bB][01_]+|-?\d[\d_]*)/g;
const OP_CALLS = /\b(buffer\.\w+|bit32\.\w+|string\.\w+|table\.\w+|math\.\w+|loadstring|getfenv|setmetatable|rawget|rawset|pcall)\b/g;

function parseNum(tok) {
  const t = String(tok || '').replace(/_/g, '');
  try {
    if (/^0[xX]/.test(t)) return parseInt(t.slice(2), 16);
    if (/^0[bB]/.test(t)) return parseInt(t.slice(2), 2);
    return parseFloat(t);
  } catch {
    return NaN;
  }
}

function extractHandlers(src) {
  const out = [];
  const s = src.length > MAX_SCAN ? src.slice(0, MAX_SCAN) : src;
  const re = /(\w+)\s*=\s*function\s*\(([^)]*)\)/g;
  let m;
  while ((m = re.exec(s)) && out.length < MAX_HANDLERS) {
    const name = m[1];
    const params = m[2].trim();
    const bodyStart = m.index + m[0].length;
    const body = sliceBalanced(s, bodyStart);
    if (!body) continue;
    const states = [];
    STATE_CMP.lastIndex = 0;
    let sm;
    while ((sm = STATE_CMP.exec(body)) && states.length < MAX_STATES_PER_HANDLER) {
      const n = parseNum(sm[3]);
      if (Number.isFinite(n)) states.push(n);
    }
    const ops = new Set();
    OP_CALLS.lastIndex = 0;
    let om;
    let opCount = 0;
    while ((om = OP_CALLS.exec(body)) && opCount < 400) {
      ops.add(om[1]);
      opCount++;
    }
    if (states.length || ops.size) out.push({ name, params, states, ops: [...ops] });
  }
  return out;
}

function sliceBalanced(s, start) {
  let depth = 1;
  let i = start;
  let inStr = 0;
  const n = Math.min(s.length, start + 24000);
  while (i < n && depth > 0) {
    const c = s.charCodeAt(i);
    if (inStr === 1 || inStr === 2) {
      if (c === 92) i++;
      else if ((inStr === 1 && c === 34) || (inStr === 2 && c === 39)) inStr = 0;
      i++;
      continue;
    }
    if (c === 34) {
      inStr = 1;
      i++;
      continue;
    }
    if (c === 39) {
      inStr = 2;
      i++;
      continue;
    }
    if (c === 40 || c === 123) depth++;
    else if (c === 41 || c === 125) depth--;
    i++;
  }
  if (depth !== 0) return null;
  return s.slice(start, i - 1);
}

function classifyHandler(h) {
  const ops = new Set(h.ops);
  const signals = [];
  if (ops.has('loadstring') || ops.has('setmetatable') || ops.has('getfenv')) signals.push('closure');
  if (ops.has('rawset') || ops.has('rawget')) signals.push('env/global');
  if (ops.has('buffer.readstring')) signals.push('long-operand');
  if (ops.has('buffer.readu8')) signals.push('opcode+small-operands');
  if (ops.has('buffer.readi32') || ops.has('buffer.readf32')) signals.push('wide-operand');
  if (ops.has('pcall')) signals.push('call/protect');
  if (ops.has('string.sub') || ops.has('string.char')) signals.push('string-op');
  if (ops.has('table.concat')) signals.push('blob-build');
  if (ops.has('math.floor') || ops.has('bit32.band') || ops.has('bit32.bxor')) signals.push('arith/index');
  const states = h.states;
  let guess = 'unknown';
  let confidence = signals.length >= 3 ? 'medium' : signals.length >= 1 ? 'low' : 'guess';
  if (signals.includes('opcode+small-operands') && signals.includes('arith/index')) guess = 'decode-instruction';
  if (signals.includes('closure') && signals.includes('env/global')) guess = 'make-closure';
  if (signals.includes('call/protect')) guess = 'call-instruction';
  if (signals.includes('blob-build')) guess = 'build-bytecode';
  if (signals.includes('long-operand')) guess = 'fetch-constant';
  if (states.length === 0) confidence = 'uncertain';
  return { guess, confidence, signals };
}

function buildOpcodeReport(src) {
  const handlers = extractHandlers(src);
  const spins = (src.match(/repeat[\s\S]{0,600}?until\s+false/g) || []).length;
  const dispatchLoops = (src.match(/while\s+(?:true|0x0|1)\s+do/g) || []).length;
  const stateConsts = new Set();
  STATE_CMP.lastIndex = 0;
  const s = src.length > MAX_SCAN ? src.slice(0, MAX_SCAN) : src;
  let sm;
  let scans = 0;
  while ((sm = STATE_CMP.exec(s)) && scans < 20000) {
    const n = parseNum(sm[3]);
    if (Number.isFinite(n)) stateConsts.add(n);
    scans++;
  }
  const lines = [];
  lines.push('VM opcode / handler map (static extraction)');
  lines.push('handler functions : ' + handlers.length);
  lines.push('dispatch loops    : ' + dispatchLoops + ' while-true, ' + spins + ' repeat-until-false spin blocks');
  lines.push('distinct state constants : ' + stateConsts.size);
  const classified = handlers.map((h) => ({ ...h, ...classifyHandler(h) }));
  const reliable = classified.filter((h) => h.confidence !== 'uncertain');
  lines.push('classified handlers : ' + reliable.length + '/' + handlers.length + ' (rest marked uncertain — not guessed)');
  lines.push('');
  const byGuess = {};
  for (const h of classified) {
    byGuess[h.guess] = (byGuess[h.guess] || 0) + 1;
  }
  lines.push('semantics histogram: ' + Object.entries(byGuess).map(([g, c]) => g + '=' + c).join(' '));
  lines.push('');
  const sorted = [...stateConsts].sort((a, b) => a - b).slice(0, 300);
  if (sorted.length) {
    lines.push('state constant range: ' + sorted[0] + ' .. ' + sorted[sorted.length - 1]);
    lines.push('states: ' + sorted.join(', '));
    lines.push('');
  }
  for (const h of classified.slice(0, 160)) {
    const st = h.states.length ? [...new Set(h.states)].sort((a, b) => a - b).slice(0, 16).join(',') + (h.states.length > 16 ? ',...' : '') : '-';
    lines.push(h.name + '(' + h.params + ') states[' + st + '] guess=' + h.guess + '/' + h.confidence + ' ops: ' + (h.ops.length ? h.ops.join(' ') : '-'));
  }
  return { handlers: classified, spins, dispatchLoops, stateConsts: [...stateConsts], report: lines.join('\n') };
}

module.exports = { extractHandlers, buildOpcodeReport, parseNum };
