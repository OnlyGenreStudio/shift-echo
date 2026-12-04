import { cpSync, mkdirSync, rmSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { validateLevels } from '../src/game.js';

const root = process.cwd();
const dist = join(root, 'dist');

const report = validateLevels();
const failed = report.filter((r) => !r.ok);
if (failed.length) {
  console.error('LEVEL VALIDATION FAILED');
  console.error(failed);
  process.exit(1);
}
console.log(`Levels validated: ${report.map((r) => `${r.id} (${r.steps} recording steps)`).join(', ')}`);

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
for (const item of ['index.html', 'src']) {
  cpSync(join(root, item), join(dist, item), { recursive: true });
}

const required = ['index.html', 'src/main.js', 'src/game.js', 'src/render.js', 'src/audio.js', 'src/style.css'];
for (const file of required) {
  if (!existsSync(join(dist, file))) {
    console.error(`Missing build file: ${file}`);
    process.exit(1);
  }
}

const hash = createHash('sha256');
hash.update(readFileSync(join(dist, 'src/game.js')));
writeFileSync(join(dist, 'BUILD_INFO.json'), JSON.stringify({
  name: 'SHIFT//ECHO',
  version: '1.0.0',
  builtAt: new Date().toISOString(),
  levels: report.map((r) => ({ id: r.id, valid: r.ok, steps: r.steps })),
  gameLogicSha256: hash.digest('hex'),
}, null, 2));

console.log('Built dist/ — index.html at archive root. Zip the CONTENTS of dist/ for itch.io.');
