import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const dist = resolve('dist');
const android = resolve('android/app/src/main/assets/public');
const digest = buffer => createHash('sha256').update(buffer).digest('hex');

async function walk(directory, prefix = '') {
  const output = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const relative = join(prefix, entry.name);
    if (entry.isDirectory()) output.push(...await walk(join(directory, entry.name), relative));
    else if (entry.isFile()) output.push(relative);
  }
  return output;
}

try {
  const entries = await walk(dist);
  if (!entries.includes('index.html') || !entries.some(path => path.startsWith('assets') && path.endsWith('.js'))) {
    throw new Error('Vite production output is missing its entry page or JS bundle.');
  }
  for (const path of entries) {
    const [source, packed] = await Promise.all([readFile(join(dist, path)), readFile(join(android, path))]);
    if (digest(source) !== digest(packed)) throw new Error(`Native asset differs from dist: ${path}`);
  }
  const config = JSON.parse(await readFile(resolve('android/app/src/main/assets/capacitor.config.json'), 'utf8'));
  if (config.server?.url) throw new Error('Release uses a remote WebView URL rather than the packaged web assets.');
  console.log(`Verified ${entries.length} freshly built web assets in the Android source tree.`);
} catch (error) {
  console.error('Android release asset verification failed:', error.message);
  console.error('Run npm ci and npm run android:prepare-release from the repository root.');
  process.exitCode = 1;
}
