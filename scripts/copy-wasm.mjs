import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(root, 'node_modules', '@rdkit', 'rdkit', 'dist');
const destDir = path.join(root, 'public', 'rdkit');

if (!fs.existsSync(srcDir)) {
  throw new Error(`RDKit dist directory not found: ${srcDir}`);
}

fs.mkdirSync(destDir, { recursive: true });

for (const file of ['RDKit_minimal.js', 'RDKit_minimal.wasm']) {
  const from = path.join(srcDir, file);
  const to = path.join(destDir, file);
  if (!fs.existsSync(from)) {
    throw new Error(`Missing RDKit asset: ${from}`);
  }
  fs.copyFileSync(from, to);
}

console.log(`Copied RDKit offline assets to ${path.relative(root, destDir)}`);
