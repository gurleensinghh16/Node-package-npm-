import test from 'node:test';
import assert from 'node:assert';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { scan } from '../src/scan.js';

test('skips secrets and gitignored files', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'scan-'));
  const put = (n, c) => writeFile(path.join(dir, n), c);
  const SECRETS = ['.dev.vars', '.env', '.env.*', /* keep the rest as they are */];
  await put('app.js', 'function main() {}');
  await put('.env', 'KEY=1');
  await put('notes.log', 'x');
  await put('.gitignore', '*.log');
  await put('.dev.vars', '');
  const { files } = await scan(dir);
  assert.deepStrictEqual(files.map((f) => f.name), ['.gitignore', 'app.js']);
});
