const fs = require('fs');

function checkFile(file) {
  const code = fs.readFileSync(file, 'utf8');
  const lines = code.split('\n');
  const issues = [];
  
  // Patterns that might be undefined
  const suspicious = [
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
    'C_STR',
    'C_TAB',
    'C_MATH',
    'C_BIT',
    'C_DEBUG',
    'C_OS',
    'C_TYPE',
    'C_TONUM',
    'C_TOSTR',
    'C_SELECT',
    'C_PCALL',
    'C_ERROR',
    'C_RAWGET',
    'C_RAWSET',
    'C_GETMT',
    'C_SETMT',
    'C_GETGENV',
    'C_GETFENV',
    'C_CLOCK',
    'C_TIME',
    'DB_GETINFO_FN',
    'DB_GETHOOK_FN',
    'DB_GETUPVALUE_FN',
  ];
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (let pi = 0; pi < suspicious.length; pi++) {
      const pattern = suspicious[pi];
      const regex = new RegExp('\\b' + pattern + '\\b');
      const match = line.match(new RegExp('\\b' + pattern + '\\b'));
      if (match) {
        const varName = match[0];
        // Skip if it's a definition line
        if (!line.includes('const ' + varName) && !line.includes('let ' + varName) && !line.includes('var ' + varName)) {
          // Check if it's defined earlier in the file
          const before = lines.slice(0, i).join('\n');
          const defRegex = new RegExp('(const|let|var)\\s+' + pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*=');
          const isDefined = defRegex.test(before);
          if (!isDefined) {
            issues.push('Line ' + (i + 1) + ': ' + varName + ' - possibly undefined');
          }
        }
      }
    }
  }
  
  return issues;
}

const files = [
  'core/obfuscate/protections_enhanced.js',
  'core/obfuscate/vm/runtime.js',
  'core/obfuscate/protections.js',
];

for (let fi = 0; fi < files.length; fi++) {
  const f = files[fi];
  if (fs.existsSync(f)) {
    console.log('\n=== Checking ' + f + ' ===');
    const issues = checkFile(f);
    if (issues.length > 0) {
      for (let ii = 0; ii < issues.length; ii++) {
        console.log('  ' + issues[ii]);
      }
    } else {
      console.log('  No issues found');
    }
  } else {
    console.log('\n=== ' + f + ' NOT FOUND ===');
  }
}