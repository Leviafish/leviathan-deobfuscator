'use strict';

function fmtBytes(n) {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  if (!Number.isFinite(n) || n < 0) return '0 B';
  let i = 0;
  let v = n;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return (i === 0 ? String(v) : v.toFixed(i >= 2 ? 2 : 1)) + ' ' + units[i];
}

module.exports = { fmtBytes };
