'use strict';
// Python obfuscator bridge - calls leviathan.py when available, falls back to JS

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

let _pythonAvailable = null;
let _pythonBin = null;

function findPython() {
  if (_pythonBin !== null) return _pythonBin;
  const candidates = process.platform === 'win32' ? ['python', 'py', 'python3'] : ['python3', 'python'];
  for (const cmd of candidates) {
    try {
      const args = cmd.toLowerCase().endsWith('py') && process.platform === 'win32' ? ['-3', '--version'] : ['--version'];
      const { execFileSync } = require('child_process');
      execFileSync(cmd, args, { stdio: 'ignore', timeout: 5000, windowsHide: true });
      _pythonBin = { cmd, args: cmd.toLowerCase().endsWith('py') && process.platform === 'win32' ? ['-3'] : [] };
      return _pythonBin;
    } catch {}
  }
  _pythonBin = null;
  return null;
}

function isPythonAvailable() {
  if (_pythonAvailable !== null) return _pythonAvailable;
  try {
    const py = findPython();
    if (!py) { _pythonAvailable = false; return false; }
    const script = path.join(__dirname, '..', 'leviathan.py');
    if (!fs.existsSync(script)) { _pythonAvailable = false; return false; }
    // Test that leviathan.py can be imported
    const { execFileSync } = require('child_process');
    execFileSync(py.cmd, [...py.args, '-c', 'import leviathan; print("ok")'], {
      cwd: path.join(__dirname, '..'),
      stdio: 'ignore',
      timeout: 10000,
      windowsHide: true,
    });
    _pythonAvailable = true;
    return true;
  } catch {
    _pythonAvailable = false;
    return false;
  }
}

function obfuscateWithPython(source, opts = {}) {
  return new Promise((resolve, reject) => {
    const py = findPython();
    if (!py) return reject(new Error('Python not available'));
    const script = path.join(__dirname, '..', 'leviathan.py');
    if (!fs.existsSync(script)) return reject(new Error('leviathan.py not found'));

    const input = JSON.stringify({ source, opts });
    const env = { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONDONTWRITEBYTECODE: '1' };

    const proc = spawn(py.cmd, [...py.args, script, '--json'], {
      cwd: path.join(__dirname, '..'),
      env,
      windowsHide: true,
    });

    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (d) => { stdout += d.toString(); });
    proc.stderr.on('data', (d) => { stderr += d.toString(); });

    proc.on('error', (err) => reject(err));
    proc.on('close', (code) => {
      if (code !== 0) {
        return reject(new Error(`Python obfuscator exited with code ${code}: ${stderr.slice(0, 200)}`));
      }
      try {
        const result = JSON.parse(stdout);
        if (!result.ok) return reject(new Error(result.error || 'Python obfuscation failed'));
        resolve({ ok: true, output: result.code, stats: result.stats });
      } catch (e) {
        reject(new Error(`Failed to parse Python output: ${e.message}`));
      }
    });

    proc.stdin.write(input);
    proc.stdin.end();
  });
}

module.exports = {
  isPythonAvailable,
  obfuscateWithPython,
  findPython,
};