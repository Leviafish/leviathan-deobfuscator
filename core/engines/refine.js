'use strict';

const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const parser = require('../lua-parser');
const { generate } = require('../lua-gen');
const analysis = require('../analysis');
const { renameIdentifiers } = require('../renamer');
const { cleanSource } = require('../cleanpass');

const LUAU_AST = path.join(__dirname, '..', '..', 'vendor', 'luraph', 'bin', process.platform === 'win32' ? 'luau-ast.exe' : 'luau-ast');

function validateWithLuauAst(source, timeoutMs = 30000) {
  return new Promise((resolve) => {
    if (!fs.existsSync(LUAU_AST)) return resolve({ available: false, ok: null });
    const os = require('os');
    const tmpFile = path.join(os.tmpdir(), 'omni_validate_' + Date.now() + '_' + Math.random().toString(36).slice(2) + '.lua');
    try {
      fs.writeFileSync(tmpFile, source);
    } catch (e) {
      return resolve({ available: true, ok: false, reason: 'could not write temp file' });
    }
    let out = '';
    let ok = false;
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        fs.unlinkSync(tmpFile);
      } catch {}
      resolve(result);
    };
    let proc;
    const timer = setTimeout(() => {
      if (proc) {
        try {
          proc.kill('SIGKILL');
        } catch {}
      }
      finish({ available: true, ok: false, reason: 'timeout' });
    }, timeoutMs);
    try {
      proc = spawn(LUAU_AST, [tmpFile], { windowsHide: true });
    } catch (e) {
      return finish({ available: true, ok: false, reason: e.message });
    }
    proc.stdout.on('data', () => {
      ok = true;
    });
    proc.stderr.on('data', (d) => {
      out += d;
    });
    proc.on('error', (e) => finish({ available: true, ok: false, reason: e.message }));
    proc.on('close', () => finish({ available: true, ok: ok && !/error/i.test(out.slice(0, 200)), reason: out.split('\n')[0].slice(0, 200) }));
  });
}

async function run(source, opts, onProgress) {
  const src = String(source || '');
  onProgress && onProgress({ stage: 'refine', note: 'parsing to AST', pct: 15 });
  let ast;
  try {
    ast = parser.parse(src);
  } catch (e) {
    return { ok: false, rejected: true, error: 'input is not parseable Lua/Luau (' + String(e.message).slice(0, 160) + ')' };
  }

  onProgress && onProgress({ stage: 'refine', note: 'scope + data-flow analysis', pct: 35 });
  let scopes = null;
  try {
    scopes = analysis.buildScopes(ast);
  } catch {}
  let renamed = 0;
  let folded = 0;
  let dead = 0;
  let simplified = 0;
  try {
    folded = analysis.foldConstants(ast);
  } catch {}
  try {
    dead = analysis.removeDeadCode(ast);
  } catch {}
  try {
    simplified = analysis.simplifyExpressions(ast);
  } catch {}
  try {
    if (opts && opts.rename === true) {
      const r = renameIdentifiers(ast, { aggressive: !!(opts && opts.aggressiveRename) });
      renamed = r.renamed;
    }
  } catch {}

  onProgress && onProgress({ stage: 'refine', note: 'reconstructing source', pct: 60 });
  let output;
  try {
    output = generate(ast);
  } catch (e) {
    return { ok: false, rejected: true, error: 'source reconstruction failed (' + String(e.message).slice(0, 120) + ')' };
  }
  output = cleanSource(output);
  if (!output.trim() || output.length < 4) {
    return { ok: false, rejected: true, error: 'refinement produced empty output' };
  }

  onProgress && onProgress({ stage: 'refine', note: 'validating with luau-ast', pct: 80 });
  const validation = await validateWithLuauAst(output);
  const cfg = analysis.cfgStats(ast);
  const segments = [];
  let confidence = 'recovered';
  if (validation.available === false) {
    confidence = 'partial';
    segments.push('validator unavailable — parse success could not be proven (structure recovered by internal parser)');
  } else if (validation.ok) {
    segments.push('recovered: output parses clean under luau-ast');
  } else {
    confidence = 'validation failed';
    segments.push('validation failed: ' + (validation.reason || 'luau-ast rejected the reconstruction — returning the refined output annotated as unverified'));
  }
  if (folded + dead + simplified + renamed === 0) {
    confidence = confidence === 'recovered' ? 'partial' : confidence;
    segments.push('no safe transformations applied — input may already be clean');
  }

  const stats = {
    renamed,
    folded,
    deadRemoved: dead,
    simplified,
    functions: cfg.functions,
    cfgBlocks: cfg.blocks,
    cfgEdges: cfg.edges,
    loops: cfg.loops,
    branches: cfg.branches,
    note: 'AST refine: scope analysis + constant propagation + folding + dead-code removal + capture-safe renaming + source reconstruction',
  };

  const report = [
    'refine / source reconstruction report',
    '',
    'confidence        : ' + confidence,
    ...segments.map((s) => '- ' + s),
    '',
    'transformations   : ' + renamed + ' identifier(s) renamed, ' + folded + ' constant fold(s), ' + dead + ' dead statement(s) removed, ' + simplified + ' simplification(s)',
    'structure         : ' + cfg.functions + ' function(s), ' + cfg.blocks + ' block(s), ' + cfg.edges + ' cfg edge(s), ' + cfg.loops + ' loop(s), ' + cfg.branches + ' branch(es)',
    'input size        : ' + src.length + ' chars -> ' + output.length + ' chars',
  ].join('\n');

  onProgress && onProgress({ stage: 'refine', note: 'done', pct: 95 });
  return {
    ok: true,
    partial: confidence !== 'recovered',
    output,
    log: ['AST refine pass', 'confidence: ' + confidence, 'renamed ' + renamed + ', folded ' + folded + ', dead ' + dead + ', simplified ' + simplified, 'structure: ' + cfg.functions + ' fn / ' + cfg.blocks + ' blocks / ' + cfg.edges + ' edges'],
    confidence,
    stats,
    artifacts: [{ name: 'refine_report.txt', content: report }],
  };
}

module.exports = { run, validateWithLuauAst, label: 'AST refine (rename + reconstruct)', id: 'refine' };
