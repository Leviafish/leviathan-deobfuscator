'use strict';

const { resolve } = require('./lua/scope');
const { unparse } = require('./lua/unparse');
const { matchWrapper } = require('./steps/01-wrap');
const { detect } = require('./vm/detect');
const { Kind } = require('./lua/ast');
const { walk } = require('./lua/walk');

function sweepEmptyDeclarations(chunk) {
  walk(chunk, {
    enter(node) {
      if (node.kind !== Kind.Block || !Array.isArray(node.statements)) return undefined;
      const kept = [];
      for (const statement of node.statements) {
        if (statement.kind === Kind.LocalDeclaration && !(statement.names || []).length) continue;
        kept.push(statement);
      }
      node.statements = kept;
      return undefined;
    },
  });
}

function cloneNode(node) {
  if (Array.isArray(node)) return node.map((c) => (c && typeof c === 'object' && c.kind ? cloneNode(c) : c));
  if (!node || typeof node !== 'object') return node;
  const copy = {};
  for (const key of Object.keys(node)) {
    const value = node[key];
    if (value && typeof value === 'object') {
      if (Array.isArray(value)) copy[key] = value.map((c) => (c && typeof c === 'object' && c.kind ? cloneNode(c) : c));
      else if (value.kind) copy[key] = cloneNode(value);
      else copy[key] = value;
    } else {
      copy[key] = value;
    }
  }
  return copy;
}

function collectLabelSites(chunk) {
  const { children } = require('./lua/walk');
  const byName = new Map();
  const stack = children(chunk);
  for (let top = 0; top < stack.length; top += 1) {
    const wrapper = stack[top];
    const node = wrapper.node;
    if (!node || typeof node !== 'object') continue;
    if (node.kind === Kind.Label && wrapper.key === 'statements' && Array.isArray(wrapper.parent.statements)) {
      const site = { block: wrapper.parent, index: wrapper.index, last: wrapper.index === wrapper.parent.statements.length - 1 };
      const list = byName.get(node.name);
      if (list) list.push(site);
      else byName.set(node.name, [site]);
    }
    const kids = children(node);
    for (let i = 0; i < kids.length; i += 1) stack.push(kids[i]);
  }
  return byName;
}

function sweepGotos(chunk) {
  let changed = true;
  let guard = 0;
  while (changed && guard < 12) {
    changed = false;
    guard += 1;
    const targetCounts = new Map();
    walk(chunk, {
      enter(node) {
        if (node.kind === Kind.Goto) targetCounts.set(node.label, (targetCounts.get(node.label) || 0) + 1);
        return undefined;
      },
    });
    const sitesByName = collectLabelSites(chunk);
    walk(chunk, {
      enter(node) {
        if (node.kind !== Kind.Block || !Array.isArray(node.statements)) return undefined;
        for (let i = node.statements.length - 1; i >= 0; i -= 1) {
          const statement = node.statements[i];
          if (statement.kind !== Kind.Goto) continue;
          const next = node.statements[i + 1];
          if (next && next.kind === Kind.Label && next.name === statement.label) {
            node.statements.splice(i, 1);
            changed = true;
            continue;
          }
          const count = targetCounts.get(statement.label) || 0;
          if (count !== 1) continue;
          const sites = sitesByName.get(statement.label);
          if (!sites || sites.length !== 1) continue;
          const site = sites[0];
          const isLastOfBlock = i === node.statements.length - 1;
          if (isLastOfBlock && site.last) {
            node.statements.splice(i, 1);
            changed = true;
            continue;
          }
          const tail = site.block.statements.slice(site.index + 1);
          if (!tail.length || !isLastOfBlock) continue;
          const tailSafe = tail.every((t) => t.kind === Kind.Return);
          if (!tailSafe) continue;
          const replacements = tail.map((t) => cloneNode(t));
          node.statements.splice(i, 1, ...replacements);
          changed = true;
        }
        return undefined;
      },
    });
    const targeted = new Set();
    walk(chunk, {
      enter(node) {
        if (node.kind === Kind.Goto) targeted.add(node.label);
        return undefined;
      },
    });
    walk(chunk, {
      enter(node) {
        if (node.kind !== Kind.Block || !Array.isArray(node.statements)) return undefined;
        const kept = [];
        for (const statement of node.statements) {
          if (statement.kind === Kind.Label && !targeted.has(statement.name)) {
            changed = true;
            continue;
          }
          kept.push(statement);
        }
        node.statements = kept;
        return undefined;
      },
    });
  }
}

class Context {
  constructor(chunk, options = {}) {
    this.chunk = chunk;
    this.options = options;
    this.notes = [];
    this.stats = {};
    this.warnings = [];
    this.step = null;
    this.resolved = null;
  }

  note(message, count) {
    this.notes.push({ step: this.step, message, count });
  }

  warn(message) {
    this.warnings.push({ step: this.step, message });
  }

  bump(key, amount = 1) {
    this.stats[key] = (this.stats[key] || 0) + amount;
  }

  resolve() {
    this.resolved = resolve(this.chunk);
    return this.resolved;
  }

  reportProgress(event, data = {}) {
    if (typeof this.options.onProgress === 'function') {
      try {
        this.options.onProgress(event, { step: this.step, ...data, stats: this.stats });
      } catch (_) {}
    }
  }

  source() {
    return unparse(this.chunk, this.options.print);
  }
}

const STEPS = [
  require('./steps/01-wrap'),
  require('./steps/02-fold'),
  require('./steps/03-str'),
  require('./steps/04-lift'),
  require('./steps/05-if'),
  require('./steps/06-proxy'),
  require('./steps/07-opt'),
  require('./steps/08-vars'),
  require('./steps/09-fmt'),
  require('./steps/10-name'),
  require('./steps/11-scope'),
];

const SETTLE = ['03-str', '06-proxy', '07-opt'];
const FINAL = ['08-vars', '09-fmt', '10-name', '11-scope'];
const PASSES = 4;
const LAYERS = 8;

function pastDeadline(options) {
  return !!(options.deadlineMs && Date.now() > options.deadlineMs);
}

function runStep(context, step, options, pass, layer) {
  if (pastDeadline(options) && !FINAL.includes(step.name)) {
    context.bump('deadline.skips');
    return;
  }
  context.step = step.name;
  context.reportProgress('start', { step: step.name, pass, layer });
  const started = Date.now();
  try {
    step.run(context);
  } catch (error) {
    if (options.strict) throw error;
    context.warn(`step failed: ${error.message}`);
    if (options.verbose) console.error(error.stack);
  }
  context.bump(`time.${step.name}`, Date.now() - started);
  context.reportProgress('end', { step: step.name, pass, layer });
  if (options.trace) {
    const fs = require('fs');
    const path = require('path');
    fs.mkdirSync(options.trace, { recursive: true });
    const deep = layer > 1 ? `.layer${layer}` : '';
    const suffix = pass > 1 ? `.pass${pass}` : '';
    fs.writeFileSync(
      path.join(options.trace, `${step.name}${deep}${suffix}.lua`),
      context.source(),
      'latin1',
    );
  }
}

function settle(context, group, options, layer) {
  const enabling = new Set(['03-str', '06-proxy']);
  for (let pass = 2; pass <= PASSES; pass += 1) {
    if (pastDeadline(options)) return;
    const before = context.notes.length;
    let moved = false;
    for (const step of group) {
      const mark = context.notes.length;
      runStep(context, step, options, pass, layer);
      if (enabling.has(step.name) && context.notes.length > mark) moved = true;
    }
    if (context.notes.length === before || !moved) return;
  }
}

function stacked(context) {
  if (matchWrapper(context.chunk.body)) return true;
  context.resolve();
  try {
    return detect(context.chunk).instances.length > 0;
  } catch (_) {
    return false;
  }
}

function run(chunk, options = {}) {
  const context = new Context(chunk, options);
  const only = options.only ? new Set(options.only) : null;
  const skip = options.skip ? new Set(options.skip) : new Set();
  const wanted = STEPS.filter((step) => (!only || only.has(step.name)) && !skip.has(step.name));
  const early = wanted.filter((step) => !FINAL.includes(step.name));
  const last = wanted.filter((step) => FINAL.includes(step.name));
  const group = SETTLE.map((name) => early.find((step) => step.name === name)).filter(Boolean);
  const closes = group.length ? Math.max(...group.map((step) => early.indexOf(step))) : -1;

  for (let layer = 1; layer <= LAYERS && early.length; layer += 1) {
    if (pastDeadline(options)) break;
    const before = context.notes.length;
    for (let i = 0; i < early.length; i += 1) {
      runStep(context, early[i], options, 1, layer);
      if (i === closes) settle(context, group, options, layer);
    }
    if (context.notes.length === before) break;
    if (pastDeadline(options)) break;
    if (!stacked(context)) break;
    context.bump('layers.stacked');
  }

  if (context.stats['deadline.skips']) context.warn('deadline reached — best-effort output within the time budget');
  for (const step of last) runStep(context, step, options, 1, 1);
  sweepEmptyDeclarations(context.chunk);
  sweepGotos(context.chunk);
  context.step = null;
  return context;
}
module.exports = { Context, STEPS, run };
