// Pelayan tempatan untuk mencuba app:  node test/mock-server.mjs  → http://localhost:3000
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const root = new URL('../public/', import.meta.url).pathname;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };

createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/api/status') { res.writeHead(404); return res.end() } // mod percuma: tiada backend
  const f = normalize(join(root, u.pathname === '/' ? 'index.html' : u.pathname));
  if (!f.startsWith(root)) { res.writeHead(403); return res.end() }
  try { const b = await readFile(f); res.writeHead(200, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream' }); res.end(b) }
  catch { res.writeHead(404); res.end('not found') }
}).listen(process.env.PORT || 3000, () => console.log('BandingBeli: http://localhost:' + (process.env.PORT || 3000)));
