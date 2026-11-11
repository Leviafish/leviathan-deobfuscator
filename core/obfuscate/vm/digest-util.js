'use strict';
// 16-bit checksum over a byte array — mirrors the Lua side exactly.
function checksumBytes(bytes) {
  let sum = 0;
  for (const b of bytes) sum = (sum + (b & 0xff)) & 0xffff;
  return sum;
}

module.exports = { checksumBytes };
