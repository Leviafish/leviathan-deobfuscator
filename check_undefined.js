const fs = require('fs');
const code = fs.readFileSync('core/obfuscate/protections_enhanced.js', 'utf8');

// Check for undefined variable references in the generated code
const patterns = [
  'C_CHAR',
  'C_BYTE',
  'C_SUB',
  'C_CONCAT',
  'CMTH_TOSTR_FN',
  'CP_CALL_FN',
  'C_ERROR_FN',
  'C_GETMT_FN',
  'C_SETMT_FN',
  'DB_GETINFO_FN',
  'DB_GETHOOK_FN',
  'DB_GETUPVALUE_FN',
];

const lines = code.split('\n');
lines.forEach((line, i) => {
  const matches = line.match(/\b(C_CHAR|C_BYTE|C_SUB|C_CONCAT|CMTH_TOSTR_FN|CP_CALL_FN|C_ERROR_FN|C_GETMT_FN|C_SETMT_FN|DB_GETINFO_FN|DB_GETHOOK_FN|DB_GETUPVALUE_FN)\b/g);
  if (matches) {
    console.log(`Line ${lines.indexOf(line) + 1}: ${matches.join(', ')}`);
  }
});