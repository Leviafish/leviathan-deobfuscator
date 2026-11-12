'use strict';
// Events — the diagnostic model.
//
// Two rules govern everything in this file:
//
//   1. A diagnostic must never contain protected source code, an encoded
//      payload or sensitive runtime state. The event carries a CATEGORY and
//      a CODE — stable identifiers — plus a short, sanitised detail.
//
//   2. Logging is separate from enforcement. An event describes something
//      that HAPPENED; it never decides what happens next. The protection
//      layers keep their own (silent) enforcement path.
//
// The categories are stable identifiers, not free text — a caller can filter
// on them without parsing prose.

const CATEGORY = {
  ENVIRONMENT: 'environment',   // the execution environment was inspected or rejected
  INTEGRITY: 'integrity',       // protected data did not match its metadata
  TAMPER: 'tamper',             // the protected build was modified
  DUMP: 'dump',                 // an attempt to extract protected content was detected
  LOGGER: 'logger',             // unauthorised observation was detected
  TRAP: 'trap',                 // a trap was activated
  VM: 'vm',                     // the VM failed to execute
  AST: 'ast',                   // an AST transformation failed
  SERIALIZER: 'serializer',     // the bytecode serializer failed
  DECODER: 'decoder',           // the payload decoder failed
  PARSER: 'parser',             // the source parser failed
  TIER: 'tier',                 // the build fell back to a weaker tier
};

// The maximum length of a detail string. Diagnostics are not a data channel.
const MAX_DETAIL = 160;

// Redact anything that could carry source or payload material.
//
// The parser used to embed a window of the source in its error messages
// ("...context: \"local SECRET = ...\""), and those messages reach the web
// API and the CLI through stats.warnings. The source is now kept out of the
// message in the first place, and this is the second line of defence.
function sanitize(detail) {
  let s = String(detail === undefined || detail === null ? '' : detail);
  // strip anything that looks like a quoted string literal or a source window
  s = s.replace(/"(?:[^"\\]|\\.)*"/g, '"…"');
  s = s.replace(/'(?:[^'\\]|\\.)*'/g, "'…'");
  s = s.replace(/\.\.\.context:.*$/s, '');
  s = s.replace(/\s+/g, ' ').trim();
  if (s.length > MAX_DETAIL) s = s.slice(0, MAX_DETAIL - 1) + '…';
  return s;
}

// An event is { category, code, detail? }.
function make(category, code, detail) {
  const ev = { category: String(category), code: String(code) };
  const d = sanitize(detail);
  if (d) ev.detail = d;
  return ev;
}

// A small collector that keeps the event list bounded.
function createCollector(limit) {
  const max = Number(limit) || 64;
  const events = [];
  let dropped = 0;
  return {
    events,
    get dropped() { return dropped; },
    add(category, code, detail) {
      if (events.length >= max) { dropped++; return null; }
      const ev = make(category, code, detail);
      events.push(ev);
      return ev;
    },
    // A stable, human-readable summary: "tier:2 parser:1"
    summary() {
      const counts = new Map();
      for (const ev of events) {
        const k = ev.category + ':' + ev.code;
        counts.set(k, (counts.get(k) || 0) + 1);
      }
      return Array.from(counts.entries()).map(([k, n]) => (n > 1 ? k + '×' + n : k)).join(' ');
    },
  };
}

module.exports = { CATEGORY, sanitize, make, createCollector, MAX_DETAIL };
