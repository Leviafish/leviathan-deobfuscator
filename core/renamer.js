'use strict';

const { walk, buildScopes } = require('./analysis');

const RESERVED = new Set(['and', 'break', 'do', 'else', 'elseif', 'end', 'false', 'for', 'function', 'goto', 'if', 'in', 'local', 'nil', 'not', 'or', 'repeat', 'return', 'then', 'true', 'until', 'while', 'continue', 'self', '_G', '_VERSION']);

const GLOBAL_WHITELIST = new Set([
  'game', 'workspace', 'script', 'print', 'warn', 'error', 'assert', 'pcall', 'xpcall', 'select', 'type', 'typeof', 'ipairs', 'pairs', 'next', 'unpack', 'rawget', 'rawset', 'rawequal', 'rawlen', 'setmetatable', 'getmetatable', 'tonumber', 'tostring', 'require', 'getfenv', 'setfenv', 'tick', 'time', 'wait', 'spawn', 'delay', 'elapsedTime', 'collectgarbage', 'gcinfo', 'newproxy', 'loadstring', 'load', 'string', 'table', 'math', 'os', 'io', 'coroutine', 'bit32', 'buffer', 'utf8', 'task', 'shared', 'Instance', 'Players', 'Enum', 'Color3', 'Vector3', 'Vector2', 'CFrame', 'UDim2', 'UDim', 'BrickColor', 'NumberRange', 'NumberSequence', 'ColorSequence', 'TweenInfo', 'Ray', 'Random', 'DateTime', 'os', 'debug', 'getgenv', 'getrawmetatable', 'setreadonly', 'hookmetamethod', 'hookfunction', 'newcclosure', 'checkcaller', 'identifyexecutor', 'writefile', 'readfile', 'isfile', 'listfiles', 'delfile', 'http', 'request', 'http_request', 'syn', 'queue_on_teleport', 'setclipboard', 'firetouchinterest', 'fireclickdetector', 'getsenv', 'getcallbackvalue', 'is_l_closure', 'islclosure', 'getcallingscript', 'getupvalue', 'setupvalue', 'getconnections', 'secure_call', 'syn_context_set', 'clamp', 'lph', 'LPH_JIT', 'LPH_NO_VIRTUALIZE',
]);

function isMachineName(name) {
  if (!name || RESERVED.has(name)) return false;
  if (/^\d+$/.test(name)) return false;
  if (/^[a-zA-Z]\d{0,3}$/.test(name)) return true;
  if (/^[a-zA-Z]{1,2}\d{0,2}[A-Z]?$/.test(name) && name.length <= 4) return true;
  if (/^[A-Za-z_][A-Za-z0-9_$]*$/.test(name) && /[A-Z]/.test(name) && /[a-z]/.test(name) && /(?=.*[A-Z].*[A-Z])/.test(name)) return false;
  if (/^[A-Za-z]\w{0,2}\d*$/.test(name) && name.length <= 4) return true;
  return false;
}

function collectBanned(chunk) {
  const banned = new Set();
  walk(chunk, (node) => {
    if (node.type === 'Identifier') {
      if (!node.__decl) banned.add(node.name);
      else banned.add(node.name);
    }
    if (node.type === 'MemberExpression' && node.indexer === '.') banned.add(node.identifier);
  });
  for (const g of GLOBAL_WHITELIST) banned.add(g);
  return banned;
}

function inferRole(name, entry, chunk) {
  let suggestion = null;
  walk(chunk, (node, parents) => {
    if (suggestion) return false;
    if (node.type === 'LocalStatement' && node.init.length === node.names.length && node.names.includes(name)) {
      const idx = node.names.indexOf(name);
      const init = node.init[idx];
      if (init && init.type === 'CallExpression' && init.base.type === 'MemberExpression' && init.base.identifier === 'GetService' && init.arguments[0] && init.arguments[0].type === 'StringLiteral') {
        const svc = init.arguments[0].value;
        if (/^[A-Za-z]+$/.test(svc)) {
          suggestion = svc.charAt(0).toLowerCase() + svc.slice(1);
          return false;
        }
      }
      if (init && init.type === 'TableConstructorExpression' && init.fields.length === 0) {
        suggestion = 'tbl';
        return false;
      }
    }
    return true;
  });
  if (suggestion) return suggestion;
  if (entry && entry.reads > entry.writes && entry.reads > 3) return 'val';
  return 'var';
}

function renameIdentifiers(chunk, { aggressive = false } = {}) {
  const { scopes, root } = buildScopes(chunk);
  const banned = collectBanned(chunk);
  const renameMap = new Map();
  const usedNames = new Set();

  function freshName(base, scope) {
    if (!banned.has(base) && !usedNames.has(base) && !scope.names.has(base)) return base;
    for (let i = 2; i < 999; i++) {
      const cand = base + i;
      if (!banned.has(cand) && !usedNames.has(cand) && !scope.names.has(cand)) return cand;
    }
    return null;
  }

  const scopeFor = new Map();
  for (const s of scopes) {
    for (const [name, entry] of s.names) {
      scopeFor.set(entry, s);
    }
  }

  for (const s of scopes) {
    for (const [name, entry] of s.names) {
      if (!isMachineName(name) && !aggressive) continue;
      if (name === 'self' || RESERVED.has(name)) continue;
      const base = inferRole(name, entry, chunk);
      const fresh = freshName(base, s) || freshName('var', s);
      if (fresh && fresh !== name) {
        renameMap.set(entry, fresh);
        usedNames.add(fresh);
      }
    }
  }

  if (!renameMap.size) return { renamed: 0, map: renameMap };
  let renamed = 0;
  walk(chunk, (node) => {
    if (node.type === 'Identifier' && node.__decl && renameMap.has(node.__decl)) {
      node.name = renameMap.get(node.__decl);
      renamed++;
    }
  });
  for (const [entry, fresh] of renameMap) {
    for (const h of entry.holders || []) {
      if (h.kind === 'names' || h.kind === 'variables') {
        if (h.node && Array.isArray(h.node[h.kind]) && h.index < h.node[h.kind].length) {
          h.node[h.kind][h.index] = fresh;
          renamed++;
        }
      } else if (h.kind === 'identifier') {
        if (h.node) {
          h.node.identifier = fresh;
          renamed++;
        }
      } else if (h.kind === 'variable') {
        if (h.node) {
          h.node.variable = fresh;
          renamed++;
        }
      } else if (h.kind === 'param') {
        if (h.node && h.index < h.node.params.length) {
          h.node.params[h.index] = fresh;
          renamed++;
        }
      }
    }
  }
  return { renamed, map: renameMap };
}

module.exports = { renameIdentifiers, isMachineName };
