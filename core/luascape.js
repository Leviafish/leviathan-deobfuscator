'use strict';

function decodeStringBody(raw) {
  let out = '';
  let i = 0;
  const n = raw.length;
  while (i < n) {
    const c = raw[i];
    if (c !== '\\') {
      out += c;
      i++;
      continue;
    }
    const d = raw[i + 1];
    if (d == null) {
      out += c;
      i++;
      continue;
    }
    if (d === 'a') {
      out += '\x07';
      i += 2;
    } else if (d === 'b') {
      out += '\x08';
      i += 2;
    } else if (d === 'f') {
      out += '\x0c';
      i += 2;
    } else if (d === 'n') {
      out += '\n';
      i += 2;
    } else if (d === 'r') {
      out += '\r';
      i += 2;
    } else if (d === 't') {
      out += '\t';
      i += 2;
    } else if (d === 'v') {
      out += '\x0b';
      i += 2;
    } else if (d === '\\') {
      out += '\\';
      i += 2;
    } else if (d === '"') {
      out += '"';
      i += 2;
    } else if (d === "'") {
      out += "'";
      i += 2;
    } else if (d === '\n') {
      out += '\n';
      i += 2;
    } else if (d === 'z') {
      i += 2;
      while (i < n && /[ \t\r\n]/.test(raw[i])) i++;
    } else if (d === 'x' && /[0-9a-fA-F]/.test(raw[i + 2] || '')) {
      const m = /^\\x([0-9a-fA-F]{2})/.exec(raw.slice(i));
      if (m) {
        out += String.fromCharCode(parseInt(m[1], 16));
        i += m[0].length;
      } else {
        out += c;
        i++;
      }
    } else if (d === 'u' && raw[i + 2] === '{') {
      const m = /^\\u\{([0-9a-fA-F]{1,6})\}/.exec(raw.slice(i));
      if (m) {
        out += String.fromCodePoint(parseInt(m[1], 16));
        i += m[0].length;
      } else {
        out += c;
        i++;
      }
    } else if (/[0-9]/.test(d)) {
      const m = /^\\(\d{1,3})/.exec(raw.slice(i));
      out += String.fromCharCode(parseInt(m[1], 10) & 0xff);
      i += m[0].length;
    } else {
      out += d;
      i += 2;
    }
  }
  return out;
}

module.exports = { decodeStringBody };
