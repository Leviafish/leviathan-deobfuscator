const core = require('../core');
const vmEnh = require('../core/obfuscate/vm/protections_vm');

const rng2 = {
  _state: 42,
  random() {
    this._state = (this._state * 1664525 + 1013904223) % 4294967296;
    return this._state / 4294967296;
  },
  randint(min, max) {
    return Math.floor(this.random() * (max - min + 1)) + min;
  },
  choice(arr) {
    return arr[Math.floor(this.random() * arr.length)];
  },
};

console.log('=== ENHANCED GUARD ===');
const guard = vmEnh.buildEnhancedGuard(rng2, {
  antiHook: true,
  antiDebug: true,
  antiTamper: true,
  strictHooks: true,
  harden: true,
  secretName: '_testSecret',
  secretValue: 123456,
  base: 0x12345678,
}, '_testSecret', 123456, 0x12345678, 'C_BXOR(sum,__CIPHER[1])', '__TRAP__');

console.log(guard);
console.log('---');
console.log('Length:', guard.length);

console.log('\n=== PRE BODY ===');
const preBody = require('../core/obfuscate/vm/protections_vm').buildEnhancedPreBody(rng2, {
  antiHook: true,
  antiDebug: true,
  antiTamper: true,
  strictHooks: true,
  harden: true,
  secretName: '_testSecret',
}, '_testSecret');
console.log(preBody);

console.log('\n=== POST BODY ===');
const postBody = require('../core/obfuscate/vm/protections_vm').buildEnhancedPostBody(rng2, {
  antiHook: true,
  antiDebug: true,
  antiTamper: true,
  strictHooks: true,
  harden: true,
  secretName: '_testSecret',
}, '_testSecret');
console.log(postBody);