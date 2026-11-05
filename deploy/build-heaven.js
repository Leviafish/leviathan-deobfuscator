'use strict';

const fs = require('fs');
const path = require('path');
const esbuild = require('esbuild');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(__dirname, 'heaven-dist');

const WORKER_EXTERNALS = [];
const MAIN_EXTERNALS = [
  'zlib-sync', 'bufferutil', 'utf-8-validate', 'erlpack', '@discordjs/opus',
  'sodium', 'sodium-native', 'libsodium-wrappers', 'hilbert-curve', 'zucc',
];

async function main() {
  if (!fs.existsSync(OUT)) {
    fs.mkdirSync(OUT, { recursive: true });
  } else {
    try {
      fs.rmSync(OUT, { recursive: true, force: true });
      fs.mkdirSync(OUT, { recursive: true });
    } catch {
      for (const entry of fs.readdirSync(OUT)) {
        try {
          fs.rmSync(path.join(OUT, entry), { recursive: true, force: true });
        } catch {}
      }
      console.log('note: heaven-dist dir is held by another process (explorer/editor) — cleared contents instead');
    }
  }

  const workerBuild = await esbuild.build({
    entryPoints: [path.join(ROOT, 'core', 'worker-child.js')],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node18',
    minify: true,
    keepNames: true,
    external: WORKER_EXTERNALS,
    write: false,
    logLevel: 'silent',
  });
  const workerCode = workerBuild.outputFiles[0].text;
  fs.writeFileSync(
    path.join(ROOT, 'core', 'worker-child-source.js'),
    "'use strict';\n\nmodule.exports = " + JSON.stringify(workerCode) + ";\n"
  );
  console.log('worker-child embedded: ' + (workerCode.length / 1024).toFixed(0) + ' KB');

  const mainBuild = await esbuild.build({
    entryPoints: [path.join(ROOT, 'bot', 'index.js')],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node18',
    minify: true,
    keepNames: true,
    external: MAIN_EXTERNALS,
    write: false,
    logLevel: 'silent',
    banner: { js: 'globalThis.__LEVIATHAN_BUNDLED__ = true;' },
  });
  const mainCode = mainBuild.outputFiles[0].text;
  const mainPath = path.join(OUT, 'index.js');
  fs.writeFileSync(mainPath, mainCode);
  console.log('main bundle: ' + (mainCode.length / 1024).toFixed(0) + ' KB -> ' + mainPath);

  fs.writeFileSync(path.join(OUT, 'package.json'), JSON.stringify({
    name: 'leviathan-deobfuscator-single',
    version: '1.0.0',
    private: true,
    main: 'index.js',
  }, null, 2) + '\n');

  fs.writeFileSync(path.join(OUT, '.env.example'), 'DISCORD_TOKEN=paste-your-token-here\nOWNER_IDS=your-discord-user-id\n');

  const steps = [
    'LEVIATHAN SINGLE-FILE DEPLOY (HeavenCloud / any flat-file host)',
    '',
    '1. Upload index.js to the server root (files only, no folders needed).',
    '2. Set the startup file to: index.js',
    '3. Create a .env file next to it with:',
    '   DISCORD_TOKEN=your-token',
    '   OWNER_IDS=your-discord-user-id',
    '4. Start. No npm install needed — every dependency is inside index.js.',
    '',
    'Check health: open your status URL /api/stats (phase/user/lastError tell all).',
    'Engines using external binaries (luraph, moonsec, f77, luast) auto-skip on this host;',
    'prometheus, luaobfuscator, clyde, ironveil, beautify + all spawn-free engines work fully.',
  ].join('\n');
  fs.writeFileSync(path.join(OUT, 'HEAVEN-STEPS.txt'), steps + '\n');

  const total = fs.statSync(mainPath).size;
  console.log('done. flat files in ' + OUT + ': index.js (' + (total / 1024 / 1024).toFixed(2) + ' MB), package.json, .env.example, HEAVEN-STEPS.txt');
}

main().catch((e) => { console.error('BUILD FAILED:', e.message); process.exit(1); });
