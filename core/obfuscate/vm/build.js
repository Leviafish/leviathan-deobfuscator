'use strict';
// Bytecode VM — build step: source -> bytecode image -> encrypted VM chunk.
//
// The whole program (protection prologue + string pool + transformed code) is
// compiled ahead of time and shipped as bytecode. At runtime the program is
// interpreted — there is no source string anywhere, so a runtime dumper that
// hooks loadstring has nothing to capture.

const parser = require('../../lua-parser');
const { compileProgram, VmCompileError } = require('./compiler');
const { serializeProgram, emitVmChunk } = require('./emit');

function buildVmChunk(source, rng, opts = {}) {
  const ast = parser.parse(source);
  const program = compileProgram(ast);
  const image = serializeProgram(program);
  const emitted = emitVmChunk(image, rng, {
    globals: program.globals,
    secretName: opts.secretName || null,
    secretValue: opts.secretValue || 0,
    trap: opts.trap || null,
  });
  return {
    code: emitted.code,
    protos: program.protos.length,
    imageBytes: emitted.imageBytes,
    globals: program.globals,
  };
}

module.exports = { buildVmChunk, VmCompileError };
