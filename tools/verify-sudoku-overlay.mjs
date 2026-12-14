/** Compare against the live-verified immutable baseline, including path additions/deletions. */
import { readdir, readFile } from 'node:fs/promises';
import { resolve, join, relative } from 'node:path';
import { createHash } from 'node:crypto';
const [before, after] = process.argv.slice(2).map(p => resolve(p));
if (!before || !after || before === after) throw new Error('Two separate site roots required');
async function manifest(root, dir = root, result = new Map()) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name);
    if (entry.isSymbolicLink()) throw new Error('Symlink in site: ' + file);
    if (entry.isDirectory()) await manifest(root, file, result);
    else {
      const key = relative(root, file).replaceAll('\\', '/');
      if (!key.startsWith('sudoku/')) result.set(key, createHash('sha256').update(await readFile(file)).digest('hex'));
    }
  }
  return result;
}
const a = await manifest(before), b = await manifest(after);
if (!a.size) throw new Error('Empty preserved baseline');
const differences = [...new Set([...a.keys(), ...b.keys()])].filter(key => a.get(key) !== b.get(key));
if (differences.length) throw new Error('Changes outside Sudoku: ' + differences.join(', '));
console.log(`Verified ${a.size} preserved files byte-for-byte against live-verified baseline; only sudoku/ may change.`);
