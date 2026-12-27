import fg from 'fast-glob';
import ignore from 'ignore';
import { lstat, readFile } from 'node:fs/promises';
import path from 'node:path';

const MAX_BYTES = 100_000;
const SKIP_DIRS = ['node_modules', '.git', 'dist', 'build', 'coverage', 'venv', '.venv', '__pycache__'];
// Never read these: they often hold secrets.
const SECRETS = ['.env', '.env.*', '*.pem', '*.key', '*.p12', '*.pfx', 'id_rsa*', 'id_ed25519*',
  '.npmrc', '.pypirc', '.netrc', 'credentials*.json', 'service-account*.json', 'secrets.*'];
const NOISE = ['package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', 'poetry.lock', '*.min.js', '*.map', '*.pdf'];

export async function scan(root) {
  const rules = ignore();
  try {
    rules.add(await readFile(path.join(root, '.gitignore'), 'utf8'));
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
  const blocked = ignore().add([...SECRETS, ...NOISE]);

  const found = await fg('**/*', {
    cwd: root,
    dot: true,
    onlyFiles: false,
    followSymbolicLinks: false,
    ignore: SKIP_DIRS.map((d) => `**/${d}/**`),
  });

  const files = [];
  const skipped = [];
  for (const name of found.sort()) {
    const info = await lstat(path.join(root, name));
    if (!info.isFile() || rules.ignores(name)) continue;
    if (blocked.ignores(name.toLowerCase())) { skipped.push({ name, reason: 'secret or generated file' }); continue; }
    if (info.size > MAX_BYTES) { skipped.push({ name, reason: 'too large' }); continue; }
    const data = await readFile(path.join(root, name));
    if (data.includes(0)) { skipped.push({ name, reason: 'binary' }); continue; }
    files.push({ name, content: data.toString('utf8') });
  }
  return { files, skipped };
}
