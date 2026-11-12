'use strict';
// The integrity digest lives in core/obfuscate/checksum.js — one implementation,
// one Lua mirror. This module stays as the VM's import path so the emitter
// keeps its existing dependency.
const { checksumBytes, toUnsigned32, luaChecksum } = require('../checksum');

module.exports = { checksumBytes, toUnsigned32, luaChecksum };
