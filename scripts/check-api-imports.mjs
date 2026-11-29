/**
 * After the build: load every serverless function in plain Node, the way Vercel
 * runs it. Node needs exact file names (`./x.js`), while Vite fills them in, so a
 * missing extension builds fine and then crashes every request on Vercel
 * (FUNCTION_INVOCATION_FAILED). Plan item P0-4.
 */
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const apiDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'api');
const files = readdirSync(apiDir).filter((f) => f.endsWith('.js'));
const failures = [];

for (const file of files) {
  try {
    const mod = await import(pathToFileURL(join(apiDir, file)).href);
    if (typeof mod.default !== 'function') failures.push(`${file}: no default export handler`);
  } catch (error) {
    failures.push(`${file}: ${String(error?.message || error).split('\n')[0]}`);
  }
}

if (failures.length) {
  console.error(`API functions that would crash on Vercel (${failures.length}):\n  ${failures.join('\n  ')}`);
  process.exit(1);
}
console.log(`API check passed: ${files.length} functions load in plain Node.`);
