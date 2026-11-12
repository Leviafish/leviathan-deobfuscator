'use strict';
// Source diagnostics — what is WRONG with this source, in words a human can
// act on.
//
// The parser says "expected } but got ideBarWidth at line 17". That is
// precise but not actionable: the user has to work out that `ideBarWidth` is
// the tail of `SideBarWidth`, which was split across a newline by whatever
// produced the file.
//
// This module looks for the specific, common shape that makes a source
// UNPARSEABLE even though it is nearly valid: an identifier SPLIT across a
// line break (`... true, S` / `ideBarWidth = 200,`).
//
// The detector is driven by the PARSER, not by guessing: the parse error
// names the line, and only that line (and the one before it) is examined. A
// naive scan of every line pair produces hundreds of false positives — every
// line that ends in `then` or `end` "looks" like a split.
//
// The repair is NEVER applied silently — a build is only ever made from the
// source the user gave.

const fs = require('fs');

const LUA_KEYWORDS = new Set([
  'and', 'break', 'do', 'else', 'elseif', 'end', 'false', 'for', 'function',
  'if', 'in', 'local', 'nil', 'not', 'or', 'repeat', 'return', 'then', 'true',
  'until', 'while', 'continue', 'export', 'type',
]);

// Does this line END a statement? If so, the fragment at its end is a
// complete token and cannot be half of a split identifier.
function endsStatement(line) {
  const t = line.trimEnd();
  if (t === '') return true;
  // a line ending in an operator, a comma, or an opening bracket continues
  if (/[,;{(\[=+\-*/%^<>~|&:]$/.test(t)) return false;
  // `local x = foo,` — the comma means the TABLE ENTRY list continues, so
  // the fragment after the comma is a value that is still being written.
  // `Resizable = true, S` is exactly this shape: the `S` is half of a name.
  const m = /,\s*([A-Za-z_][A-Za-z0-9_]*)\s*$/.exec(t);
  if (m) return false;
  // `foo = bar` is a complete statement
  if (/[A-Za-z0-9_)\]"']$/.test(t)) {
    // ... but `local x` / `function f` are NOT complete
    if (/\b(local|function)$/.test(t)) return false;
    return true;
  }
  return true;
}

// The fragment at the end of a line, if it could be half an identifier.
function tailFragment(line) {
  const m = /([A-Za-z_][A-Za-z0-9_]*)\s*$/.exec(line);
  if (!m) return null;
  const tail = m[1];
  // a keyword is a complete token
  if (LUA_KEYWORDS.has(tail)) return null;
  return tail;
}

// The fragment at the start of a line, if it could continue an identifier.
function headFragment(line) {
  const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)/.exec(line);
  if (!m) return null;
  const head = m[1];
  if (LUA_KEYWORDS.has(head)) return null;
  return head;
}

// Examine ONE candidate line pair (the line before the parse error and the
// error line itself).
function examinePair(lines, errorLine) {
  const i = errorLine - 2; // 0-based index of the line BEFORE the error line
  if (i < 0 || i + 1 >= lines.length) return null;
  const a = lines[i];
  const b = lines[i + 1];
  if (endsStatement(a)) return null;
  const tail = tailFragment(a);
  const head = headFragment(b);
  if (!tail || !head) return null;
  const joined = tail + head;
  if (LUA_KEYWORDS.has(joined)) return null;
  return {
    kind: 'split-identifier',
    line: i + 1,
    tail,
    head,
    joined,
    before: a + '\n' + b,
    // the repair: the head fragment continues the tail, the rest of line B
    // stays where it is
    after: a + head + b.slice(b.indexOf(head) + head.length),
  };
}

function bomFinding(source) {
  if (source.charCodeAt(0) === 0xfeff) {
    return { kind: 'bom', line: 1, detail: 'the file starts with a UTF-8 BOM — it must be removed before the source can be parsed' };
  }
  return null;
}

// The full diagnostic for a source that failed to parse.
function diagnose(source, parseError) {
  const findings = [];
  const bom = bomFinding(source);
  if (bom) findings.push(bom);

  // the parser's error line points at the line where it gave up — the split
  // is usually the line BEFORE it
  const errLine = parseError && parseError.line ? parseError.line : null;
  if (errLine) {
    const lines = source.split(/\r?\n/);
    const found = examinePair(lines, errLine);
    if (found) findings.push(found);
  }

  if (!findings.length) return null;
  const repairable = findings.length === 1 && findings[0].kind === 'split-identifier';
  return {
    findings,
    repairable,
    message: buildMessage(findings),
  };
}

function buildMessage(findings) {
  const parts = [];
  for (const f of findings) {
    if (f.kind === 'split-identifier') {
      parts.push('the identifier "' + f.tail + '" at the end of line ' + f.line
        + ' and "' + f.head + '" at the start of the next line are one name that was split across a line break — it should be "'
        + f.joined + '"');
    } else if (f.kind === 'bom') {
      parts.push(f.detail);
    }
  }
  return parts.join('; ');
}

// Apply the repair to a source. Only ever called with an explicit, verified
// finding.
function repair(source, diag) {
  if (!diag || !diag.repairable) return null;
  const f = diag.findings[0];
  if (f.kind !== 'split-identifier') return null;
  const idx = source.indexOf(f.before);
  if (idx < 0) return null;
  return source.slice(0, idx) + f.after + source.slice(idx + f.before.length);
}

// Read a file and diagnose it.
function diagnoseFile(file, parseError) {
  let src;
  try {
    src = fs.readFileSync(file, 'utf8');
  } catch (e) {
    return null;
  }
  return diagnose(src, parseError);
}

module.exports = {
  diagnose, diagnoseFile, repair, examinePair, endsStatement, tailFragment, headFragment,
  LUA_KEYWORDS,
};
