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
const { genObfuscatedIdentifier } = require('../transforms');

// The anti-hook probes, as source. They are compiled *into* the program, so they
// run before the user's code — inside the VM, which means they cannot be
// removed without breaking the image checksum.
//
// The probes are behavioural, not structural: a wrapper that lies about one
// call still has to lie about all of them, so the set covers the string, table,
// bit and conversion helpers the interpreter itself depends on. Every probe
// that touches an optional library is guarded — a missing library is not a
// tamper, a lying one is.
function probePrelude(opts, rng, secretName) {
  if (!opts || !opts.antiHook) return '';
  const kind = traps.pickKind(rng);
  const trap = traps.trapSource(kind, secretName || 'L');
  const n1 = genObfuscatedIdentifier(rng);
  const n2 = genObfuscatedIdentifier(rng);
  const lines = [
    `local ${n1} = string.char`,
    `if ${n1}(65) ~= "A" then ${trap} end`,
    `local ${n2} = table.concat`,
    `if ${n2}({"a","b"}) ~= "ab" then ${trap} end`,
    'if type(string.char) ~= "function" or type(table.concat) ~= "function" then ' + trap + ' end',
    'if string.byte("A") ~= 65 then ' + trap + ' end',
    'if string.sub("abcd",2,3) ~= "bc" then ' + trap + ' end',
  ];
  // The source probe (a native reports "=[C]", a Lua-level wrapper does not)
  // runs in the runtime, where the captured natives live — it must not pull
  // `debug` into the program's global list.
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
      harden: !!opts.harden,
      strictHooks: !!opts.strictHooks,
      forceFallbackEnv: !!opts.forceFallbackEnv,
      antiHook: !!opts.antiHook,
      antiDebug: !!opts.antiDebug,
      antiTamper: !!opts.antiTamper,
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
    return {
      ok: false,
      error: String((e && e.message) || e).slice(0, 200),
      // the line number survives: the source diagnostic needs it to find the
      // split identifier that caused the failure
      errorLine: e && e.line ? e.line : null,
      luaParse: !!(e && e.luaParse),
      stack: String((e && e.stack) || '').split('\n').slice(0, 6).join('\n'),
    };
  }
}

module.exports = { buildVmChunk, probePrelude, VmCompileError };
