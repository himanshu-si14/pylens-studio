import fs from 'node:fs';
import path from 'node:path';

const srcDir = path.resolve('node_modules', 'pyodide');
const dstDir = path.resolve('public', 'pyodide');

if (!fs.existsSync(srcDir)) {
  console.warn('[sync-pyodide] node_modules/pyodide not found; skipping.');
  process.exit(0);
}

fs.mkdirSync(dstDir, { recursive: true });

const files = fs.readdirSync(srcDir);
let copied = 0;
for (const file of files) {
  // Copy runtime assets required for offline/first-party Pyodide 314 execution
  if (
    file.endsWith('.wasm') ||
    file.endsWith('.zip') ||
    file.endsWith('.json') ||
    file.endsWith('.mjs') ||
    file.endsWith('.js')
  ) {
    if (file === 'package.json') continue;
    const from = path.join(srcDir, file);
    const to = path.join(dstDir, file);
    if (fs.statSync(from).isFile()) {
      fs.copyFileSync(from, to);
      copied++;
    }
  }
}

console.log(`[sync-pyodide] Synced ${copied} Pyodide runtime assets to public/pyodide/`);
