'use strict';

const { parse } = require('./lua/parser');
const { unparse } = require('./lua/unparse');
const { Context, STEPS, run } = require('./pipeline');
const { identify } = require('./detect/prometheus');
const { prePassPrometheus } = require('./prepass');

class NotPrometheusError extends Error {
  constructor(report) {
    super(`unsupported Prometheus payload: ${report.reasons.join('; ')}`);
    this.name = 'NotPrometheusError';
    this.report = report;
  }
}

function deobfuscate(source, options = {}) {
  const name = options.name || 'chunk';
  let chunk = null;
  let unparsable = null;
  try {
    chunk = parse(source, { name });
  } catch (error) {
    unparsable = error;
  }
  let report = null;
  if (options.detect !== false) {
    report = identify(source, chunk);
    if (!report.prometheus) throw new NotPrometheusError(report);
  }
  if (unparsable) throw unparsable;
  let preSteps = [];
  if (options.prepass !== false) {
    let pre = null;
    try {
      pre = prePassPrometheus(source);
    } catch {}
    if (pre && pre.code && pre.code !== source) {
      let reparsed = null;
      try {
        reparsed = parse(pre.code, { name });
      } catch {}
      if (reparsed) {
        chunk = reparsed;
        source = pre.code;
        preSteps = pre.steps;
      }
    }
  }
  const context = run(chunk, options);
  return {
    code: context.source(),
    chunk,
    notes: context.notes,
    warnings: context.warnings,
    stats: context.stats,
    context,
    preSteps,
    detected: report,
  };
}

module.exports = {
  deobfuscate,
  NotPrometheusError,
  identify,
  parse,
  unparse,
  run,
  Context,
  STEPS,
  ast: require('./lua/ast'),
  detect: require('./vm/detect').detect,
  liftVm: require('./vm/lift').liftVm,
};
