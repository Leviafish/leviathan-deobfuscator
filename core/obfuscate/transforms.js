'use strict';
// Transforms — JS port of Leviathan leviathan_stable.py transforms (Phase 1)
// Covers: rename, string encryption, numeric masking, junk/opaque, flatten, wrappers, armor.
// VM (bytecode) is phase 2 — see vm.js. This file is token/string based, no AST needed
// except optional constant folding which safely no-ops on parse failure.

const lexer = require('./lexer');
const stringvm = require('./stringvm');
const names = require('./names');
const { tokenize, significantTokens } = lexer;

const LUA_KEYWORDS = lexer.LUA_KEYWORDS;

// Per-build reserved names (protection secret/checker + already-used names).
// The set is scoped to a single obfuscate() call — a module-level set would leak
// between builds and break reproducibility.
let RESERVED_NAMES = new Set();
function setReservedNames(names) {
  const previous = RESERVED_NAMES;
  RESERVED_NAMES = new Set(names || []);
  return previous;
}
function restoreReservedNames(previous) {
  RESERVED_NAMES = previous || new Set();
}
function isReserved(name) { return RESERVED_NAMES.has(name); }

// Friendly word pairs are intentionally NOT used for generated identifiers by default:
// dictionary words leak (a user string containing "Player" would match the identifier
// "PlayerPeace42"), which hands string-hunting engines a free dictionary attack.
// The 'branded' style keeps them as an explicit opt-in.
const FRIENDLY_PAIRS = [
  ['Happy','Apple'],['Sunny','River'],['Blue','Smile'],['Green','Friend'],['Red','Garden'],
  ['Golden','Star'],['Silver','Moon'],['Bright','Cat'],['Kind','Dog'],['Brave','Bird'],
  ['Calm','Fish'],['Clever','Tree'],['Gentle','Flower'],['Honest','Cloud'],['Lucky','Rain'],
  ['Merry','Berry'],['Apple','Melon'],['Mango','Honey'],['Banana','Cookie'],['River','Player'],
  ['Mountain','Winner'],['Forest','Buddy'],['Ocean','Oak'],['Cloud','Pine'],['Friend','Ruby'],
  ['Family','Pearl'],['Buddy','Comet'],['Garden','Planet'],['Flower','Spring'],['Tree','Summer'],
  ['Bird','Winter'],['Fish','Morning'],['Cat','Evening'],['Dog','Brook'],['Star','Meadow'],
  ['Moon','Joy'],['Game','Hope'],['Player','Peace'],['Team','Cake'],['Maple','Bread'],
  ['Oak','Juice'],['Ruby','Trail'],['Pearl','Park'],['Cookie','Grace'],['Honey','Bliss'],
];

// Cap extra pairs deterministically (python file has long generated tails)
//
// The dictionary is a STYLE, never a correctness surface: every name it
// produces also carries the build's unbounded counter, so the name space is
// unlimited and no two names can ever be equal. The default ('random') style
// never touches the dictionary at all.
function friendlyName(rng) {
  const pair = rng.choice(FRIENDLY_PAIRS);
  return pair[0] + pair[1] + rng.randint(1, 99);
}

// The build-wide name factory. Every component that holds the build's RNG
// reaches the SAME factory, so the transform rename, the protection anchor,
// the string pool and the VM emitter can never hand out the same name twice
// in one build.
function buildFactory(rng, reserved) {
  const factory = names.factoryFor(rng);
  if (reserved) factory.forbidAll(reserved);
  for (const n of RESERVED_NAMES) factory.forbid(n);
  return factory;
}

// makeNameFactory — the rename pass's name source.
//
// The name space is UNBOUNDED (an increasing counter, not a pool), every name
// is UNIQUE within the build by construction, and every name is SAFE: it
// starts with `_` + a letter, so it can never be a Lua/Luau keyword, and the
// caller can hand in a FORBIDDEN set so a generated name can never shadow an
// identifier the script (or the VM runtime) already owns.
function makeNameFactory(rng, style, reserved) {
  const factory = buildFactory(rng, reserved);
  const used = new Set([...RESERVED_NAMES, ...(reserved || [])]);
  return function next(styleOverride) {
    const st = styleOverride || style || 'random';
    for (let attempt = 0; attempt < 1000; attempt++) {
      let candidate;
      if (st === 'branded') {
        // dictionary flavour + the unbounded counter: unlimited and unique
        candidate = factory.next('branded', friendlyName(rng));
      } else if (st === 'hex') {
        candidate = factory.next('hex');
      } else if (st === 'soup') {
        candidate = factory.next('soup');
      } else {
        candidate = factory.next('mixed');
      }
      if (candidate.length < 3) continue;
      if (candidate[0] >= '0' && candidate[0] <= '9') continue; // never start with a digit
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(candidate)) continue;
      if (LUA_KEYWORDS.has(candidate)) continue;
      if (used.has(candidate)) continue;
      used.add(candidate);
      return candidate;
    }
    // Unreachable in practice: the counter makes repeats impossible. Kept so
    // the function can never return undefined.
    const fallback = factory.next('mixed');
    used.add(fallback);
    return fallback;
  };
}

// The single-name generator used across the build. It draws from the same
// per-build factory as makeNameFactory, so the two can never collide.
function genObfuscatedIdentifier(rng) {
  const factory = buildFactory(rng, null);
  for (let attempt = 0; attempt < 50; attempt++) {
    const candidate = factory.next('mixed');
    if (!isReserved(candidate)) return candidate;
  }
  return factory.next('mixed');
}

function opaqueTrue(rng) {
  const pick = rng.randint(0, 2);
  const base = rng.randint(4, 92);
  if (pick === 0) return `((${base}*${base}-${base})%2==0)`;
  if (pick === 1) return `((${base}*2)%2==0)`;
  return `((${base}+${base})%2==0)`;
}
function opaqueFalse(rng) {
  const pick = rng.randint(0, 2);
  const base = rng.randint(4, 92);
  if (pick === 0) return `((${base}*${base}-${base})%2==1)`;
  if (pick === 1) return `((${base}*2+1)%2==0)`;
  return `((${base}*2)%2==1)`;
}

function junkLocalBlock(rng) {
  const hexDigits = '0123456789abcdef';
  const junkName = genObfuscatedIdentifier(rng);
  const choice = rng.randint(0, 8);
  let value;
  if (choice === 0) {
    let h = '';
    for (let i = 0; i < 8; i++) h += hexDigits[rng.randint(0, 15)];
    value = '"d' + h + '"';
  } else if (choice === 1) value = String(rng.randint(3, 5002));
  else if (choice === 2) value = '{' + rng.randint(0, 255) + ',' + rng.randint(0, 255) + '}';
  else if (choice === 3) value = '(function() return ' + rng.randint(0, 999) + ' end)()';
  else if (choice === 4) {
    value = '({[((' + rng.randint(1, 90) + '+1))]="' + rng.randint(0, 65535).toString(16) + '"})';
  } else if (choice === 5) {
    const a = rng.randint(0, 500), b = rng.randint(0, 500);
    value = '(bit32.band(bit32.bxor(' + a + ',' + b + '),255))';
  } else if (choice === 6) {
    // nested table junk
    value = '{' + rng.randint(1, 9) + ',{' + rng.randint(1, 9) + ',' + rng.randint(1, 9) + '},' + rng.randint(10, 99) + '}';
  } else if (choice === 7) {
    // arithmetic junk that always folds to a constant
    const a = rng.randint(2, 40);
    value = '(' + a + '*' + a + '-' + a + ')';
  } else {
    // concat junk
    value = '("' + genObfuscatedIdentifier(rng).slice(0, 5) + '".."' + genObfuscatedIdentifier(rng).slice(0, 4) + '")';
  }
  const wrapper = rng.randint(0, 2);
  if (wrapper === 0) return `do local ${junkName}=${value};\nend;`;
  if (wrapper === 1) return `do local ${junkName};\n${junkName}=${value};\nend;`;
  const guard = opaqueTrue(rng);
  return `if ${guard} then\nlocal ${junkName}=${value};\nend;`;
}
function deadBranch(rng) {
  return `if ${opaqueFalse(rng)} then ${junkLocalBlock(rng)} end`;
}
function opaqueWrapper(rng, inner) {
  return `if ${opaqueTrue(rng)} then ${inner} end`;
}
function junkDispatchArm(rng, opcodeVar) {
  const bogus = 200 + rng.randint(0, 49);
  const factor = rng.randint(2, 8);
  const trap = genObfuscatedIdentifier(rng);
  const idx = genObfuscatedIdentifier(rng);
  return `if ${opcodeVar}==${bogus} then local ${trap}={} for ${idx}=1,2 do ${trap}[${idx}]=${idx}*${factor} end end`;
}

function injectJunkBetweenStatements(statementList, rng, junkRate) {
  const rate = junkRate === undefined ? 24 : junkRate;
  const out = [];
  for (const stmt of statementList) {
    out.push(stmt);
    const trimmed = stmt.trim().toLowerCase();
    const isTerm = trimmed.startsWith('return') || trimmed === 'break' || trimmed.startsWith('goto ');
    if (!isTerm && rng.randint(0, 99) < rate) {
      const kind = rng.randint(0, 2);
      if (kind === 0) out.push(junkLocalBlock(rng));
      else if (kind === 1) out.push(deadBranch(rng));
      else out.push(opaqueWrapper(rng, junkLocalBlock(rng)));
    }
  }
  return out;
}

function splitStringChunks(inner, rng) {
  if (inner.length <= 4) return [inner];
  const chunkCount = 2 + rng.randint(0, 1);
  const chunkSize = Math.ceil(inner.length / chunkCount);
  const chunks = [];
  for (let i = 0; i < inner.length; i += chunkSize) chunks.push(inner.slice(i, i + chunkSize));
  return chunks;
}

function randomizeEncryptionParams(rng) {
  const multipliers = [17, 43, 69, 105, 131, 167, 193, 229];
  const addends = [7, 19, 47, 81, 119, 155, 191, 227];
  return {
    crypt_multiplier: rng.choice(multipliers),
    crypt_addend: rng.choice(addends),
    key_variant: rng.randint(1, 3),
    key_salt: rng.randint(0, 255),
  };
}

function deriveConstantKey(variant, salt, depth, idx) {
  const a = salt & 255, b = depth & 255, c = idx & 255;
  if (variant === 2) return (a + b * 7 ^ (c * 13)) & 255; // eslint-disable-line no-bitwise
  if (variant === 3) return (a * 3 ^ (b * 5) ^ (c * 11)) & 255; // eslint-disable-line no-bitwise
  return (a ^ b ^ c) & 255; // eslint-disable-line no-bitwise
}

function encryptTextToBytes(text, keySeed, mult, add) {
  const out = [];
  let rk = keySeed & 255;
  for (let i = 0; i < text.length; i++) {
    const b = text.charCodeAt(i) & 255;
    out.push(b ^ rk); // eslint-disable-line no-bitwise
    rk = (rk * mult + b + add) & 255;
  }
  return out;
}

function encodeStringValue(text, rng) {
  const params = randomizeEncryptionParams(rng);
  const keySeed = params.key_salt;
  const chunks = splitStringChunks(text, rng);
  const chunkCalls = [];
  chunks.forEach((chunkText, chunkIndex) => {
    const chunkSalt = (keySeed + chunkIndex * 37 + rng.randint(0, 15)) & 255;
    const encoded = encryptTextToBytes(chunkText, chunkSalt, params.crypt_multiplier, params.crypt_addend);
    const byteParts = encoded.map((bv) => (rng.randint(0, 99) < 40 ? '0x' + bv.toString(16) : String(bv)));
    const outName = genObfuscatedIdentifier(rng);
    const keyName = genObfuscatedIdentifier(rng);
    const srcName = genObfuscatedIdentifier(rng);
    const idxName = genObfuscatedIdentifier(rng);
    const valName = genObfuscatedIdentifier(rng);
    const plainName = genObfuscatedIdentifier(rng);
    chunkCalls.push(
      `(function(${keyName}) local ${outName}={};\nlocal ${keyName}=${chunkSalt};\nlocal ${srcName}={${byteParts.join(',')}};\nfor ${idxName}=1,#${srcName} do\nlocal ${valName}=${srcName}[${idxName}];\nlocal ${plainName}=bit32.band(bit32.bxor(${valName},${keyName}),255);\n${outName}[${idxName}]=string.char(${plainName});\n${keyName}=bit32.band((${keyName}*${params.crypt_multiplier}+${plainName}+${params.crypt_addend}),255);\nend;\nreturn table.concat(${outName});\nend)(${chunkSalt})`
    );
  });
  if (chunkCalls.length === 1) return chunkCalls[0];
  return '(' + chunkCalls.join('..') + ')';
}

function encryptStringToken(tokenText, rng) {
  if (tokenText.startsWith('[')) {
    const [content] = lexer.longStringContent(tokenText);
    if (content === null) return null;
    if ([...content].some((c) => c.charCodeAt(0) > 255)) return null; // byte cipher is Latin-1 only; leave as-is to avoid corruption
    return encodeStringValue(content, rng);
  }
  const value = lexer.interpretShortString(tokenText);
  if (value === null) return null;
  if ([...value].some((c) => c.charCodeAt(0) > 255)) return null; // byte cipher is Latin-1 only; leave as-is to avoid corruption
  // Skip tiny strings (single char / empty) — encryption overhead > benefit
  if (value.length <= 1) return null;
  return encodeStringValue(value, rng);
}

function maskNumberValue(num, rng) {
  const style = rng.randint(0, 3);
  const maskKey = rng.randint(1, 65535);
  const masked = ((Number(num) ^ maskKey) >>> 0); // eslint-disable-line no-bitwise
  const useHex = rng.randint(0, 99) < 60;
  const maskedText = useHex ? '0x' + masked.toString(16) : String(masked);
  const keyText = useHex ? '0x' + maskKey.toString(16) : String(maskKey);
  if (style === 0) return `(bit32.band(bit32.bxor(${maskedText},${keyText}),4294967295))`;
  if (style === 1) {
    const bias = rng.randint(7, 1006);
    return `(bit32.band((bit32.bxor(${maskedText},${keyText})+${bias}-${bias}),4294967295))`;
  }
  if (style === 2) return `((bit32.bxor(${maskedText},${keyText})%4294967296))`;
  return `(bit32.band(bit32.bxor((${maskedText}+0),(${keyText}+0)),4294967295))`;
}

function maskIntegerToken(tokenText, rng) {
  let v;
  try { v = parseInt(String(tokenText).replace(/_/g, ''), 10); } catch { return null; }
  if (!Number.isFinite(v) || v < 0 || v > 4294967295 || v === 1 || v === 2) return null;
  return maskNumberValue(v, rng);
}

// applyLexedPasses — rename + pooled string encryption + numeric masking in one token pass
// Strings go through the pooled String VM (core/obfuscate/stringvm.js) instead of inline
// per-string decryptors — inline decoders are a known signature for every deobfuscator.
function applyLexedPasses(source, rng, opts) {
  const styleName = opts.nameStyle || 'random';
  const tokens = tokenize(source);
  const declared = lexer.collectDeclaredLocals(tokens);
  // The FORBIDDEN set is EVERY identifier the script already uses — locals,
  // globals, table keys, field names.
  //
  // A renamed local that lands on one of them SHADOWS it, and a file-scope
  // local shadows it for the WHOLE script. The old generator only knew the
  // per-build reserved names, so it could hand out a name the script already
  // owned; the name space was finite (a redraw from a fixed alphabet), so
  // "it never happened" was a probability, not a guarantee. Now the factory
  // is told what the script owns and steps past every one of those names.
  const scriptNames = new Set();
  for (const t of tokens) if (t.kind === 'name') scriptNames.add(t.value);
  const nextId = makeNameFactory(rng, styleName, (opts.reservedNames || []).concat([...scriptNames]));
  const effectiveStyle = ['hex','soup','branded'].includes(styleName) ? styleName : 'random';
  const mapping = {};
  for (const orig of declared) mapping[orig] = nextId(effectiveStyle);

  // --- collect strings for the pool (plain values, before encryption) ---
  // Long strings are split into several pool parts and re-joined at the call
  // site, so the pool never holds a long contiguous plaintext run.
  const poolEntries = [];
  const poolIndex = new Map();
  const poolParts = new Map();   // value -> [partIndex, ...]
  let pool = null;
  const plainOf = (t) => {
    if (t.kind === 'longstring') {
      const [content] = lexer.longStringContent(t.value);
      return content;
    }
    return lexer.interpretShortString(t.value);
  };
  const splitString = (value) => {
    const parts = [];
    // the split points come from the seeded rng — a build with a given seed is
    // byte-for-byte reproducible
    const rnd = rng && typeof rng.random === 'function' ? rng.random : Math.random;
    const maxPart = 6 + Math.floor(rnd() * 10);
    let i = 0;
    while (i < value.length) {
      const take = Math.min(value.length - i, 2 + Math.floor(rnd() * maxPart));
      parts.push(value.slice(i, i + take));
      i += take;
    }
    return parts;
  };
  if (opts.stringEncryption) {
    for (const t of tokens) {
      if (t.kind !== 'string' && t.kind !== 'longstring') continue;
      const plain = plainOf(t);
      if (plain === null || plain.length === 0) continue;
      if (poolParts.has(plain)) continue;
      const useParts = plain.length >= 10 && opts.splitStrings !== false;
      const pieces = useParts ? splitString(plain) : [plain];
      const idxs = [];
      for (const piece of pieces) {
        if (!poolIndex.has(piece)) {
          poolIndex.set(piece, poolEntries.length);
          poolEntries.push({ value: piece });
        }
        idxs.push(poolIndex.get(piece) + 1);
      }
      poolParts.set(plain, idxs);
    }
    if (poolEntries.length) {
      // pool locals live at file scope — they must not collide with any user name
      const forbidden = new Set(Object.values(mapping).concat(declared, Object.keys(mapping)));
      pool = stringvm.buildPool(poolEntries, rng, forbidden);
    }
  }

  const out = [];
  // Table-constructor tracking.
  //
  // A name followed by `=` inside a table constructor is a FIELD KEY and must
  // NOT be renamed (`{ picked = 1 }` — renaming it would change the table's
  // shape). But a `local` declaration inside a function that is ITSELF a table
  // field (`{ Callback = function() local picked = nil end }`) is a local, and
  // it MUST be renamed.
  //
  // A single brace counter cannot tell those apart: both are at depth > 0.
  // The tracker below keeps, per open brace, whether a `function` keyword was
  // seen since the brace opened — inside such a brace the code is a function
  // BODY, not a table key position.
  const braceStack = [];
  let curlyDepth = 0;
  let lastSig = null; // the previous significant token (name/keyword/symbol)
  const inFunctionBody = () => braceStack.length > 0 && braceStack[braceStack.length - 1].hasFunction;
  for (let position = 0; position < tokens.length; position++) {
    const { kind, value } = tokens[position];
    if (kind === 'space' || kind === 'comment') { out.push(value); continue; }
    if (kind === 'symbol') {
      if (value === '{') { curlyDepth++; braceStack.push({ hasFunction: false }); }
      else if (value === '}') { curlyDepth = Math.max(0, curlyDepth - 1); braceStack.pop(); }
      out.push(value); lastSig = { kind, value }; continue;
    }
    if (kind === 'keyword' && value === 'function') {
      // the NEXT brace (the function body) is a body, not a table key position
      if (braceStack.length) braceStack[braceStack.length - 1].hasFunction = true;
      out.push(value); lastSig = { kind, value }; continue;
    }
    if (kind === 'string' || kind === 'longstring') {
      if (!opts.stringEncryption) {
        if (opts.constantMutation && kind === 'string' && value.length >= 4) out.push('(' + value + '..' + '""' + ')');
        else out.push(value);
        lastSig = { kind, value }; continue;
      }
      const plain = plainOf({ kind, value });
      if (plain === null || plain.length === 0) { out.push(value); lastSig = { kind, value }; continue; }
      const idxs = poolParts.get(plain);
      if (!idxs) { out.push(value); lastSig = { kind, value }; continue; }
      // pool indices are blended with the per-build salt: the pool is unusable
      // without the secret (and the call site carries no recognisable index)
      const saltName = opts.poolSaltName;
      const saltValue = opts.poolSaltValue;
      const callFor = (oneBased) => {
        if (saltName && saltValue !== undefined) {
          const k = saltValue - oneBased;
          return pool.names.D + '(' + saltName + (k >= 0 ? '-' + k : '+' + (-k)) + ')';
        }
        return pool.names.D + '(' + oneBased + ')';
      };
      let call = idxs.map(callFor).join('..');
      if (opts.constantMutation) call = '(' + call + '..' + '""' + ')';
      out.push(call); lastSig = { kind, value: 'string' }; continue;
    }
    if (kind === 'number_int') {
      if (!opts.numericEncryption) {
        if (opts.constantMutation) {
          try {
            const nv = parseInt(value.replace(/_/g, ''), 10);
            if (nv >= 0 && nv <= 4294967295 && nv !== 1 && nv !== 2) { out.push('(' + value + '+0)'); lastSig = { kind, value: 'number' }; continue; }
          } catch {}
        }
        out.push(value); lastSig = { kind, value: 'number' }; continue;
      }
      const masked = maskIntegerToken(value, rng);
      if (masked === null) { out.push(value); lastSig = { kind, value: 'number' }; continue; }
      out.push(opts.constantMutation ? '((' + masked + ')+0-0)' : masked);
      lastSig = { kind, value: 'number' };
      continue;
    }
    if (kind === 'name' && mapping[value]) {
      // prev / next significant for guards
      let prev = null, nextSig = null;
      for (let b = position - 1; b >= 0; b--) { if (tokens[b].kind !== 'space' && tokens[b].kind !== 'comment') { prev = tokens[b]; break; } }
      for (let f = position + 1; f < tokens.length; f++) { if (tokens[f].kind !== 'space' && tokens[f].kind !== 'comment') { nextSig = tokens[f]; break; } }
      if (prev && prev.kind === 'symbol' && (prev.value === '.' || prev.value === ':')) { out.push(value); continue; }
      if (prev && prev.value === '::') { out.push(value); continue; }
      if (nextSig && nextSig.value === '::') { out.push(value); continue; }
      if (prev && prev.kind === 'keyword' && prev.value === 'goto') { out.push(value); lastSig = { kind, value }; continue; }
      // A table FIELD KEY: `{ picked = 1 }`. The key is part of the table's
      // shape, so it must survive verbatim.
      //
      // The old test was "brace depth > 0 and the next token is `=`", which
      // ALSO matched a `local` declaration inside a function that was itself
      // a table field — the brace depth was still > 0 there, so the local
      // kept its original name and leaked. The test now asks the precise
      // question: is this name in a table-KEY position (right after `{` or
      // `,` of a table constructor) and is that constructor a function BODY?
      if (curlyDepth > 0 && nextSig && nextSig.value === '='
        && !inFunctionBody()
        && lastSig && (lastSig.value === '{' || lastSig.value === ',' || lastSig.value === ';')) {
        out.push(value); lastSig = { kind, value }; continue;
      }
      out.push(mapping[value]); lastSig = { kind, value: 'name' }; continue;
    }
    out.push(value);
    lastSig = { kind, value };
  }
  return { code: out.join(''), mapping, pool };
}

function minifyLua(source, rng) {
  // already minified (single line, no comments) -> nothing to do (hot path)
  const src = String(source || '');
  if (src.indexOf('\n') === -1 && src.indexOf('\r') === -1 && src.indexOf('--') === -1) return src;
  const { statements } = lexer.stripAndSplit(src);
  const parts = statements.map((p) => {
    let s = p.replace(/[ \t]+/g, ' ').trim();
    while (s.endsWith(';')) s = s.slice(0, -1).trim();
    return s;
  }).filter(Boolean);
  if (!parts.length) return '';
  return parts.join(';') + ';';
}

function joinLuaStatements(parts) {
  return parts.map((s) => s.trim().replace(/;$/, '')).join('; ') + ';';
}

function normalizeLuauInner(s) { return s; }

function flattenStatementList(statementList, rng) {
  const plainJoin = () => statementList.map((s) => s.trim().replace(/;$/, '')).filter(Boolean).join('; ') + ';';
  if (statementList.length < 3) return plainJoin();
  // Bail on control flow that cannot be flattened safely (return/break/goto anywhere except
  // a lone trailing return is risky inside a while-loop in some Luau versions — bail on all returns)
  for (const stmt of statementList) {
    const lowered = stmt.trim().toLowerCase();
    if (lowered.startsWith('return ') || lowered === 'return' || lowered.startsWith('break') || lowered === 'break' || lowered.startsWith('goto ')) {
      return plainJoin();
    }
  }
  // Hoist top-level locals so they survive being moved into if-branches inside a while loop.
  // Extract `local a, b = ...`, `local function f...`, `local a` per statement.
  const hoisted = [];
  const hoistedSeen = new Set();
  const rewritten = statementList.map((raw) => {
    let stmt = raw.trim().replace(/;$/, '').trim();
    // local function f(...) ... end  ->  f = function(...) ... end  (anonymous!)
    let m = /^local\s+function\s+([A-Za-z_]\w*)\s*(?=\()/.exec(stmt);
    if (m) {
      const name = m[1];
      if (!hoistedSeen.has(name)) { hoistedSeen.add(name); hoisted.push(name); }
      stmt = name + ' = function ' + stmt.slice(m[0].length);
      return stmt;
    }
    // local a, b = ...  (single line leading local)
    m = /^local\s+([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s*(=|$)/.exec(stmt);
    if (m) {
      const names = m[1].split(',').map((s) => s.trim()).filter(Boolean);
      for (const n of names) if (!hoistedSeen.has(n)) { hoistedSeen.add(n); hoisted.push(n); }
      const rest = stmt.slice(m[0].length);
      // `local a, b` with no init -> drop (hoisted declaration is enough, value nil)
      if (!m[0].includes('=')) return '';
      stmt = names.join(', ') + ' =' + rest;
      return stmt;
    }
    return stmt;
  }).filter((s) => s !== '');
  if (rewritten.length < 3) return plainJoin(); // hoisting removed too much, fall back
  // If any rewritten statement still declares a *nested* local at depth 0 that we missed
  // (e.g. `local` inside a single-line `if ... then local` without spaces), fall back.
  // Conservative: if original had `local` inside a statement that is not a simple leading
  // local, the hoist is incomplete — but those locals are block-scoped to their own
  // statement in both original and flattened form, so it is safe.
  const stateVar = genObfuscatedIdentifier(rng);
  const branchIds = [];
  for (let i = 0; i < rewritten.length; i++) branchIds.push(rng.randint(1000, 900999) + i * 7919);
  rng.shuffle(branchIds);
  let body = '';
  if (hoisted.length) body += `local ${hoisted.join(', ')}; `;
  body += `local ${stateVar}=${branchIds[0]} while true do `;
  rewritten.forEach((stmt, idx) => {
    const cur = branchIds[idx];
    // terminate every branch statement with ';' — otherwise a statement ending in
    // ')' followed by one starting with '(' is parsed as a call chain (Lua ambiguity)
    const safe = /;\s*$/.test(stmt) ? stmt : stmt + ';';
    if (idx + 1 < rewritten.length) body += `if ${stateVar}==${cur} then ${safe} ${stateVar}=${branchIds[idx + 1]} else `;
    else body += `if ${stateVar}==${cur} then ${safe} break end `;
  });
  for (let i = 0; i < rewritten.length - 1; i++) body += 'end ';
  body += 'end';
  return body;
}

function applyArmorLayer(code, rng, armorLevel) {
  // armorLevel 1: anti-beautify ;(function() end)() injections
  // armorLevel 2+: loop armor + beautifier traps (light, token-safe)
  let out = code;
  const level = Math.max(0, Math.min(3, Number(armorLevel) || 0));
  if (level >= 1) {
    out = out.split(' end ').join(' end;');
    if (rng.randint(0, 1) === 0) out = out.split(';do ').join(';(function() end)();do ');
  }
  if (level >= 2) {
    const trapName = genObfuscatedIdentifier(rng);
    out = `do (function() end)(); local ${trapName} = ${rng.randint(10, 500)} end;` + out;
    const loopName = genObfuscatedIdentifier(rng);
    out = `repeat local ${loopName} = ${rng.randint(10, 500)} until true;` + out;
  }
  if (level >= 3) {
    const a = genObfuscatedIdentifier(rng);
    out += `;do local ${a}={} for _i=1,2 do ${a}[_i]=_i end end`;
  }
  return out;
}

function buildTypeArmor(inner, rng) {
  const t1 = genObfuscatedIdentifier(rng);
  const check = genObfuscatedIdentifier(rng);
  const pick = rng.randint(0, 2);
  let prologue;
  if (pick === 0) prologue = `--!strict\ntype ${t1}={[string]: any}\nlocal ${check}: ${t1}={}\n`;
  else if (pick === 1) prologue = `--!native\ntype ${t1}={[number]: any}\nlocal ${check}: any={}\n`;
  else prologue = `--!optimize 2\ntype ${t1}=any\nlocal ${check}: ${t1}={}\n`;
  return prologue + inner;
}

function hardenedWrapper(inner, rng) {
  const nextId = makeNameFactory(rng, 'random');
  const wrapperFn = nextId();
  // the junk fragments are minified on their own so the assembled wrapper stays
  // single-line — minifying the whole program again was the hot spot
  const junkPrefix = minifyLua(junkLocalBlock(rng), rng);
  const junkSuffix = minifyLua(deadBranch(rng), rng);
  const noiseVar = nextId();
  const dispatchNoise = junkDispatchArm(rng, noiseVar);
  let safeBody = inner.trim();
  if (!safeBody) {
    const empty = genObfuscatedIdentifier(rng);
    safeBody = `local ${empty}=0`;
  }
  const kind = rng.randint(0, 2);
  let wrapped;
  if (kind === 0) wrapped = `do ${junkPrefix} ${safeBody} ${junkSuffix} ${dispatchNoise} end`;
  else if (kind === 1) wrapped = `(function() ${junkPrefix} ${safeBody} ${junkSuffix} end)()`;
  else wrapped = `local function ${wrapperFn}() ${junkPrefix} ${safeBody} ${junkSuffix} end ${wrapperFn}()`;
  return minifyLua(wrapped, rng);
}

function buildOuterShell(inner, rng, opts) {
  const depth = Math.max(0, Math.min(3, Number(opts.wrapDepth) || 0)); // 0 = keep the code at the top level
  let current = inner;
  for (let i = 0; i < depth; i++) current = hardenedWrapper(current, rng);
  if (depth === 0) {
    // no wrapper (register budget) — the integrity check still applies
    const integrityName = genObfuscatedIdentifier(rng);
    const integrityValue = rng.randint(0, 4294967295);
    const trapName = genObfuscatedIdentifier(rng);
    return `local ${integrityName}=${integrityValue};\nlocal ${trapName}=0;\nif ${integrityName}~=${integrityValue} then\nwhile true do\n${trapName}=${trapName}+1;\nend;\nend;\n` + current;
  }
  current = applyArmorLayer(current, rng, opts.armorLevel || 1);
  // light integrity check (from python outer shell) — value-checked, always passes
  const integrityName = genObfuscatedIdentifier(rng);
  const integrityValue = rng.randint(0, 4294967295);
  const trapName = genObfuscatedIdentifier(rng);
  const check = `local ${integrityName}=${integrityValue};\nlocal ${trapName}=0;\nif ${integrityName}~=${integrityValue} then\nwhile true do\n${trapName}=${trapName}+1;\nend;\nend;\n`;
  return check + current;
}

// Constant folding via AST — best-effort, no-op (returns original) on parse failure.
function constantFoldSource(source) {
  try {
    const parser = require('../lua-parser');
    const gen = require('../lua-gen');
    const ast = parser.parse(source);
    let folded = 0;
    function isLit(n) { return n && n.type === 'NumericLiteral'; }
    function foldExpr(node) {
      if (!node) return node;
      if (node.type === 'BinaryExpression') {
        node.left = foldExpr(node.left);
        node.right = foldExpr(node.right);
        if (isLit(node.left) && isLit(node.right)) {
          const a = node.left.value, b = node.right.value, op = node.operator;
          let r = null;
          if (op === '+') r = a + b; else if (op === '-') r = a - b; else if (op === '*') r = a * b;
          else if (op === '/') r = b === 0 ? null : a / b; else if (op === '%') r = b === 0 ? null : a % b;
          else if (op === '^') r = Math.pow(a, b);
          else if (op === '..') { /* string concat handled below if both strings */ }
          if (r !== null && Number.isFinite(r)) { folded++; return { type: 'NumericLiteral', value: r, raw: String(r) }; }
        }
        if (node.operator === '..' && node.left.type === 'StringLiteral' && node.right.type === 'StringLiteral') {
          folded++;
          const v = node.left.value + node.right.value;
          return { type: 'StringLiteral', value: v, raw: JSON.stringify(v) };
        }
        return node;
      }
      if (node.type === 'UnaryExpression') {
        node.operand = foldExpr(node.operand);
        if (isLit(node.operand) && node.operator === '-') {
          folded++;
          const v = -node.operand.value;
          return { type: 'NumericLiteral', value: v, raw: '(' + v + ')' };
        }
        return node;
      }
      // recurse into common containers
      for (const key of Object.keys(node)) {
        const v = node[key];
        if (Array.isArray(v)) node[key] = v.map((x) => (x && typeof x === 'object' && x.type) ? foldExpr(x) : x);
        else if (v && typeof v === 'object' && v.type) node[key] = foldExpr(v);
      }
      return node;
    }
    // walk chunk body
    ast.body = ast.body.map((st) => foldExpr(st));
    return { code: gen.generate(ast), folded };
  } catch {
    return { code: source, folded: 0 };
  }
}

module.exports = {
  friendlyName, makeNameFactory, genObfuscatedIdentifier, setReservedNames, restoreReservedNames, isReserved, opaqueTrue, opaqueFalse,
  junkLocalBlock, deadBranch, opaqueWrapper, junkDispatchArm, injectJunkBetweenStatements,
  randomizeEncryptionParams, encryptTextToBytes, encodeStringValue, encryptStringToken,
  maskNumberValue, maskIntegerToken, applyLexedPasses, minifyLua, flattenStatementList,
  applyArmorLayer, buildTypeArmor, hardenedWrapper, buildOuterShell, constantFoldSource,
};
