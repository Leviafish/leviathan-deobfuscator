'use strict';

const { spawn } = require('child_process');

function killTree(proc) {
  if (!proc || proc.exitCode !== null || proc.signalCode) return;
  const pid = proc.pid;
  if (!pid) return;
  if (process.platform === 'win32') {
    try { spawn('taskkill', ['/pid', String(pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' }); } catch {}
    try { proc.kill('SIGKILL'); } catch {}
  } else {
    try { process.kill(-pid, 'SIGKILL'); } catch {}
    try { proc.kill('SIGKILL'); } catch {}
  }
}

function spawnDetachedGroup(cmd, args, opts) {
  const child = spawn(cmd, args, { ...opts, detached: process.platform !== 'win32' });
  return child;
}

module.exports = { killTree, spawnDetachedGroup };
