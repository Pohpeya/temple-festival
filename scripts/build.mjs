import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const distDir = resolve(root, 'dist');

rmSync(distDir, { recursive: true, force: true });
mkdirSync(distDir, { recursive: true });

const entries = ['index.html', 'manifest.json', 'sw.js', 'assets', 'src'];
for (const entry of entries) {
  cpSync(resolve(root, entry), resolve(distDir, entry), { recursive: true });
}

console.log('Built dist/ successfully:', entries.join(', '));
