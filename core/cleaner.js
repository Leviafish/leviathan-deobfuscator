'use strict';

const { beautify } = require('./beautify');
const { aiCleanCodeChunked, available } = require('./ai');

const MAX_SOURCE_BYTES = 32 * 1024 * 1024;

async function cleanCode(source, { heavy = false, useAI = true, maxChunks = 6 } = {}) {
  // Step 1: Beautify first - clean up formatting
  let code = beautify(source);
  
  // Step 2: If AI is available and requested, do AI cleaning
  if (useAI && available()) {
    try {
      code = await aiCleanCodeChunked(code, { heavy: false, maxChunks: 6 });
    } catch (e) {
      // AI failed, continue with just beautified code
      console.warn('[cleanCode] AI pass failed:', e.message);
    }
  }
  
  return code;
}

async function cleanCodeWithAI(source, { heavy = false, maxChunks = 6 } = {}) {
  // Full pipeline: beautify + AI clean
  let code = beautify(source);
  
  if (available()) {
    code = await aiCleanCodeChunked(code, { heavy, maxChunks: 6 });
  }
  
  return code;
}

function beautifyOnly(source) {
  return beautify(source);
}

module.exports = {
  beautify,
  cleanCode,
  cleanCodeWithAI,
  beautifyOnly,
  MAX_SOURCE_BYTES
};