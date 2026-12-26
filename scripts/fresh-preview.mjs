// A fresh browser origin for each run. Never clear an existing guest's storage.
import { spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'moments-fresh-'));
const env = { ...process.env, EXPO_NO_DOTENV: '1', CI: '1' };
for (const k of Object.keys(env)) if (k.startsWith('EXPO_PUBLIC_')) delete env[k];
const result = spawnSync('npm', ['run', 'export:web', '--', '--output-dir', dir], {
  cwd: root,
  env,
  stdio: 'inherit',
});
if (result.status !== 0) process.exit(result.status ?? 1);
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
  '.json': 'application/json',
};
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const route = pathname === '/moments' ? '/' : pathname.replace(/^\/moments(?=\/)/, '');
    const file = resolve(dir, route === '/' ? 'index.html' : '.' + route);
    if (!file.startsWith(dir + sep)) throw Error();
    const bytes = await readFile(file);
    res.writeHead(200, {
      'Content-Type': mime[extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(bytes);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
server.listen(0, '127.0.0.1', () =>
  console.log('Moments fresh guest • http://127.0.0.1:' + server.address().port + '/moments/'),
);
