'use strict';
// Bytecode VM — build step: source -> bytecode image -> encrypted VM chunk.
//
// The whole program (protection probes + the user's code) is compiled ahead of
// time and shipped as bytecode. At runtime the program is interpreted — there
// is no source string anywhere, so a runtime dumper that hooks loadstring has
// nothing to capture.

const parser = require('../../lua-parser');
const { compileProgram, VmCompileError } = require('./compiler');
const { serializeProgram, emitVmChunk, randomMagic } = require('./emit');
const { permute } = require('./opcodes');
const { hardenProgram } = require('./harden');
const traps = require('../traps');

// The anti-hook probes, as source. They are compiled *into* the program, so they
// run before the user's code — inside the VM, which means they cannot be
// removed without breaking the image checksum.
function probePrelude(opts, rng, secretName) {
  if (!opts || !opts.antiHook) return '';
  const kind = traps.pickKind(rng);
  const trap = traps.trapSource(kind, secretName || 'L');
  const lines = [
    'local _pv1 = string.char',
    'if _pv1(65) ~= "A" then ' + trap + ' end',
    'local _pv2 = table.concat',
    'if _pv2({"a","b"}) ~= "ab" then ' + trap + ' end',
    'if type(string.char) ~= "function" or type(table.concat) ~= "function" then ' + trap + ' end',
  ];
  if (opts.strictHooks) {
    lines.push('if debug and debug.getinfo then local _pi = debug.getinfo(string.char) if _pi and _pi.source and _pi.source ~= "=[C]" then ' + trap + ' end end');
    lines.push('if debug and debug.getinfo then local _pi2 = debug.getinfo(loadstring) if _pi2 and _pi2.source and _pi2.source ~= "=[C]" then ' + trap + ' end end');
  }
  return lines.join('\n');
}

function buildVmChunk(source, rng, opts = {}) {
  try {
    const ast = parser.parse(source);
    const program = compileProgram(ast);
    // Hardening: permute the protos + the constant pools and add noise. The
    // image is different in every build and bigger (volume without runtime
    // cost — the junk is never executed).
    const level = Math.max(0, Math.min(5, Number(opts.junkLevel) || 0));
    const junkProtos = level > 0 ? Math.ceil(program.protos.length * (0.04 * level)) : 0;
    const junkConsts = level > 0 ? level : 0;
    hardenProgram(program, rng, { junkProtos, junkConsts, shuffle: true });
    const opMap = opts.opcodeMap || permute(rng);
    const magic = opts.magic || randomMagic(rng);
    const image = serializeProgram(program, opMap, magic);
    const emitted = emitVmChunk(image, rng, {
      globals: program.globals,
      secretName: opts.secretName || null,
      secretValue: opts.secretValue || 0,
      prologue: opts.prologue || '',
      trap: opts.trap || null,
      opcodeMap: opMap,
      magic,
    });
    return {
      ok: true,
      code: emitted.code,
      protos: program.protos.length,
      imageBytes: emitted.imageBytes,
      globals: program.globals.length,
      opcodeCount: emitted.opcodeCount,
    };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e).slice(0, 200), stack: String((e && e.stack) || '').split('\n').slice(0, 6).join('\n') };
  }
}

module.exports = { buildVmChunk, probePrelude, VmCompileError };
