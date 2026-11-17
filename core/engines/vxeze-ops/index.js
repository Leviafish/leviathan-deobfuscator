'use strict';

// core/engines/vxeze-ops/index.js -- assembles the translated opcode table.
//
// Every opcode arm is translated in its own file (part-0 .. part-7) by a
// separate lane, so a half-finished translation is visible instead of
// silently missing.  The assembler refuses to load an incomplete table.
//
// Opcodes 31 and 51 have NO arm in the sample's dispatch chain: the hash of
// their index never matches a branch, so the interpreter falls through to its
// error arm.  They are routed to a handler that reproduces that error.

const path = require('path');

const PARTS = [
  'part-0.js',
  'part-1.js',
  'part-2.js',
  'part-3.js',
  'part-4.js',
  'part-5.js',
  'part-6.js',
  'part-7.js',
];

const TOTAL_OPCODES = 83;

// Opcodes the sample's dispatch chain does not implement.
//
// Verified against the sample's own chain (dev/dev-vxeze-hashcheck.js): the
// chain holds 82 hash comparisons for 83 opcodes, and the only opcode whose
// hash is absent is 51.  Opcode 31 DOES have an arm (hash 159, `_Ybnd += 1`).
const NO_HANDLER = new Set([51]);

function missingArm(op) {
  return {
    name: null,
    fn(ctx) {
      ctx.error('vxeze: unhandled opcode ' + op);
    },
  };
}

function loadParts(dir) {
  const table = Object.create(null);
  const loaded = [];
  const absent = [];

  for (const file of PARTS) {
    let mod;
    try {
      mod = require(path.join(dir, file));
    } catch (e) {
      if (e && e.code === 'MODULE_NOT_FOUND' && String(e.message).includes(file)) {
        absent.push(file);
        continue;
      }
      throw e;
    }
    loaded.push(file);
    for (const key of Object.keys(mod)) {
      const op = Number(key);
      if (!Number.isInteger(op) || op < 0 || op >= TOTAL_OPCODES) {
        throw new Error('vxeze-ops: ' + file + ' exports an out-of-range opcode key "' + key + '"');
      }
      if (table[op]) {
        throw new Error('vxeze-ops: opcode ' + op + ' is defined by more than one part');
      }
      const entry = mod[key];
      if (!entry || typeof entry.fn !== 'function') {
        throw new Error('vxeze-ops: opcode ' + op + ' in ' + file + ' has no fn');
      }
      table[op] = { name: entry.name, fn: entry.fn, part: file };
    }
  }

  const missing = [];
  for (let op = 0; op < TOTAL_OPCODES; op++) {
    if (!table[op] && !NO_HANDLER.has(op)) missing.push(op);
  }

  return { table, loaded, absent, missing };
}

let cached = null;

// Returns the opcode table: a map from opcode number to
// `{ name, fn, part }`.  Throws when the table is incomplete, so a
// half-translated lane can never be used silently.
function getTable() {
  if (cached) return cached;
  const dir = __dirname;
  const res = loadParts(dir);
  if (res.missing.length) {
    const err = new Error(
      'vxeze-ops: incomplete opcode table, missing ' + res.missing.length +
      ' opcode(s): ' + res.missing.join(', ') +
      (res.absent.length ? ' (parts not yet translated: ' + res.absent.join(', ') + ')' : '')
    );
    err.code = 'ERR_VXEZE_OPS_INCOMPLETE';
    err.missing = res.missing;
    throw err;
  }
  for (const op of NO_HANDLER) {
    if (!res.table[op]) res.table[op] = { ...missingArm(op), part: 'built-in' };
  }
  cached = res.table;
  return res.table;
}

function hasTable() {
  try {
    getTable();
    return true;
  } catch {
    return false;
  }
}

function status() {
  const res = loadParts(__dirname);
  return {
    total: TOTAL_OPCODES,
    translated: Object.keys(res.table).length,
    missing: res.missing,
    noHandler: [...NO_HANDLER],
    partsLoaded: res.loaded,
    partsAbsent: res.absent,
    complete: res.missing.length === 0,
  };
}

module.exports = { getTable, hasTable, status, TOTAL_OPCODES, NO_HANDLER };
