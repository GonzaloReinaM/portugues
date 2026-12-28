// El número de versión sube en cada publicación. Se sube con: npm run version-nueva
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { esMayor } from './mayor.mjs';

const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const { version: publicada } = JSON.parse(execFileSync('git', ['show', 'origin/main:package.json'], { encoding: 'utf8' }));
if (!esMayor(version, publicada)) {
  console.error(`La versión publicada es ${publicada} y esta es ${version}. Súbela con: npm run version-nueva`);
  process.exit(1);
}
