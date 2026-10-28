'use strict';

const MAX_UNWRAPS = 200;
const MAX_GUARD_REWRITES = 300;
const MAX_SCAN = 2 * 1024 * 1024;

const HOOK_WRAPPERS = ['hookmetamethod', 'hookfunction', 'replaceclosure', 'newcclosure'];
const HOOK_RE = /\b(hookmetamethod|hookfunction|replaceclosure|newcclosure|restorefunction|hooksignal)\s*\(/g;
const META_GUARD_RE = /\b(getrawmetatable|setreadonly|readonly|checkcaller|islclosure|is_l_closure|getcallingscript)\b/g;
const TAMPER_RE = /\b(HookCheck|EnvGuard|HookClip|__SERVERCHECK|anti_?tamper|antitamper|tampercheck|integritycheck)\b/gi;
const KICK_RE = /[:.]Kick\s*\(/g;
const SPIN_RE = /\bwhile\s+true\s+do\b|\buntil\s+false\b/g;

function findStringEnd(s, i) {
  const q = s[i];
  let j = i + 1;
  while (j < s.length) {
    if (s[j] === '\\') j += 2;
    else if (s[j] === q) return j + 1;
    else if (s[j] === '\n') return j;
    else j++;
  }
  return j;
}

function findLongEnd(s, i) {
  const m = /^\[(=*)\[/.exec(s.slice(i, i + 32));
  if (!m) return -1;
  const close = ']' + m[1] + ']';
  const j = s.indexOf(close, i);
  return j === -1 ? s.length : j + close.length;
}

function matchBlockEnd(s, start) {
  let depth = 1;
  let i = start;
  const n = Math.min(s.length, start + 200000);
  while (i < n) {
    const c = s.charCodeAt(i);
    if (c === 34 || c === 39) {
      i = findStringEnd(s, i);
      continue;
    }
    if (c === 91) {
      const long = findLongEnd(s, i);
      if (long > i) {
        i = long;
        continue;
      }
    }
    if (c === 45 && s.charCodeAt(i + 1) === 45) {
      const m = /^--\[(=*)\[/.exec(s.slice(i, i + 32));
      if (m) {
        i = findLongEnd(s, i);
        continue;
      }
      const nl = s.indexOf('\n', i);
      i = nl === -1 ? n : nl + 1;
      continue;
    }
    if (/[A-Za-z_]/.test(s[i])) {
      let j = i;
      while (j < n && /[A-Za-z0-9_]/.test(s[j])) j++;
      const word = s.slice(i, j);
      if (word === 'function' || word === 'if' || word === 'for' || word === 'while' || word === 'do') {
        if (word !== 'do' || !/\bend\s*$/.test(s.slice(j, j + 12))) depth++;
        else if (/\bdo$/.test(s.slice(Math.max(0, i - 60), i + 2).replace(/[\s,]+$/, ''))) depth++;
      } else if (word === 'end' || word === 'until') {
        depth--;
        if (depth === 0) return { end: i, after: j };
      }
      i = j;
      continue;
    }
    i++;
  }
  return null;
}

function unwrapHookCalls(code) {
  let out = code;
  let unwrapped = 0;
  for (let pass = 0; pass < 6 && unwrapped < MAX_UNWRAPS; pass++) {
    let changed = false;
    for (const wrapper of HOOK_WRAPPERS) {
      const re = new RegExp('\\b' + wrapper + '\\s*\\(', 'g');
      let m;
      while ((m = re.exec(out)) && unwrapped < MAX_UNWRAPS) {
        const openIdx = m.index + m[0].length - 1;
        const closeIdx = matchParen(out, openIdx);
        if (closeIdx === -1) continue;
        const inner = out.slice(openIdx + 1, closeIdx);
        if (!/\bfunction\s*\(/.test(inner)) continue;
        const fnStart = openIdx + 1 + inner.indexOf('function');
        const fnEnd = matchBlockEnd(out, fnStart + 8);
        if (!fnEnd) continue;
        let tail = fnEnd.after;
        let extraParens = 0;
        while (out[tail] === ')' && tail < closeIdx) {
          extraParens++;
          tail++;
        }
        if (tail !== closeIdx) continue;
        const replacement = out.slice(fnStart, fnEnd.after);
        out = out.slice(0, m.index) + replacement + out.slice(closeIdx + 1);
        unwrapped++;
        changed = true;
        re.lastIndex = 0;
        break;
      }
    }
    if (!changed) break;
  }
  return { code: out, unwrapped };
}

function matchParen(s, openIdx) {
  let depth = 0;
  let i = openIdx;
  const n = Math.min(s.length, openIdx + 400000);
  while (i < n) {
    const c = s.charCodeAt(i);
    if (c === 34 || c === 39) {
      i = findStringEnd(s, i);
      continue;
    }
    if (c === 91) {
      const long = findLongEnd(s, i);
      if (long > i) {
        i = long;
        continue;
      }
    }
    if (c === 40) depth++;
    else if (c === 41) {
      depth--;
      if (depth === 0) return i;
    }
    i++;
  }
  return -1;
}

function neutralizeTamperGuards(code) {
  let out = code;
  const rewrites = [];
  let count = 0;
  let m;
  const flagRe = /\b(HookCheck|EnvGuard|HookClip)\s*=\s*(["'])(block|kick|true|crash)\2/gi;
  while ((m = flagRe.exec(out)) && count < MAX_GUARD_REWRITES) {
    out = out.slice(0, m.index) + m[1] + ' = ' + m[2] + 'off' + m[2] + out.slice(m.index + m[0].length);
    flagRe.lastIndex = m.index + m[1].length + 8;
    rewrites.push(m[1] + '="' + m[3] + '" -> "off"');
    count++;
  }
  const kickGuardRe = /\bif\s+[^;\n]{0,220}(?:tamper|hook|integrity|envguard|hookcheck|servercheck)[^;\n]{0,220}\bthen\s*\n?[^\n]{0,240}[:.]Kick\s*\(/gi;
  let km;
  let kicks = 0;
  while ((km = kickGuardRe.exec(out)) && kicks < MAX_GUARD_REWRITES) {
    out = out.slice(0, km.index) + 'if false then --[[bypass: guard]] ' + out.slice(km.index + 3);
    kickGuardRe.lastIndex = km.index + 11;
    kicks++;
    count++;
  }
  return { code: out, rewrites, kicks };
}

function scan(src) {
  const s = src.length > MAX_SCAN ? src.slice(0, MAX_SCAN) : src;
  const hookCalls = [];
  let m;
  HOOK_RE.lastIndex = 0;
  while ((m = HOOK_RE.exec(s)) && hookCalls.length < 40) hookCalls.push(m[1]);
  const metaGuards = [];
  META_GUARD_RE.lastIndex = 0;
  while ((m = META_GUARD_RE.exec(s)) && metaGuards.length < 40) metaGuards.push(m[1]);
  const tamper = [];
  TAMPER_RE.lastIndex = 0;
  while ((m = TAMPER_RE.exec(s)) && tamper.length < 40) tamper.push(m[0]);
  let kicks = 0;
  KICK_RE.lastIndex = 0;
  while (KICK_RE.exec(s)) kicks++;
  let spins = 0;
  SPIN_RE.lastIndex = 0;
  while (SPIN_RE.exec(s)) spins++;
  return { hookCalls, metaGuards, tamper, kicks, spins };
}

function applyAll(code, { stripGuards = true, unwrapHooks = true } = {}) {
  const found = scan(code);
  let out = code;
  let unwrapped = 0;
  let guardRewrites = [];
  let kicksDisabled = 0;
  if (unwrapHooks && found.hookCalls.length) {
    const r = unwrapHookCalls(out);
    out = r.code;
    unwrapped = r.unwrapped;
  }
  if (stripGuards && found.tamper.length) {
    const r = neutralizeTamperGuards(out);
    out = r.code;
    guardRewrites = r.rewrites;
    kicksDisabled = r.kicks;
  }
  return { code: out, found, unwrapped, guardRewrites, kicksDisabled };
}

module.exports = { scan, applyAll, unwrapHookCalls, neutralizeTamperGuards };
