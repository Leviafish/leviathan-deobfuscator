'use strict';

const { execFileSync } = require('child_process');

let _cached = null;

function findPython() {
  if (_cached) return _cached;
  const explicit = process.env.PYTHON_BIN;
  const candidates = explicit ? [explicit] : (process.platform === 'win32' ? ['python', 'py', 'python3'] : ['python3', 'python']);
  for (const cmd of candidates) {
    const base = cmd.toLowerCase().endsWith('py') && process.platform === 'win32' && !explicit ? null : cmd;
    try {
      if (base === null) {
        execFileSync(cmd, ['-3', '--version'], { stdio: 'ignore', timeout: 5000, windowsHide: true });
        _cached = { cmd, args: ['-3'] };
        return _cached;
      }
      execFileSync(cmd, ['--version'], { stdio: 'ignore', timeout: 5000, windowsHide: true });
      _cached = { cmd, args: [] };
      return _cached;
    } catch {}
  }
  throw new Error('Python 3.10+ not found. Install Python or set PYTHON_BIN in .env');
}

function pythonEnv(extra) {
  const env = { ...process.env, PYTHONNOUSERSITE: '1', PYTHONDONTWRITEBYTECODE: '1', PYTHONIOENCODING: 'utf-8' };
  if (extra) Object.assign(env, extra);
  return env;
}

module.exports = { findPython, pythonEnv };
