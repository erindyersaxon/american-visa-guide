// A small static server for public/, for the page checks only. Like the live
// site it serves /guide/nvc from guide/nvc.html. /api/data and /api/dashboard
// answer with made-up data (fixture-data.mjs). Unlike the live site it returns
// a real 404 for an unknown address, so a missing file shows up.
//
// To look at the pages with that data: node test/pages/server.mjs
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { apiResponses } from './fixture-data.mjs';

const PUBLIC = path.join(import.meta.dirname, '..', '..', 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain', '.pdf': 'application/pdf' };

const isFile = (p) => fs.statSync(p, { throwIfNoEntry: false })?.isFile();

// The file for an address: itself, then with .html, then index.html for "/".
function fileFor(pathname) {
  const p = path.join(PUBLIC, pathname);
  if (p !== PUBLIC && !p.startsWith(PUBLIC + path.sep)) return null;
  return [p, `${p.replace(/\/$/, '')}.html`, path.join(p, 'index.html')].find(isFile) || null;
}

// Starts on a free port by default, so two checkouts can run at once.
export async function startServer(port = 0) {
  const api = await apiResponses();
  const server = http.createServer((req, res) => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { res.writeHead(400).end(); return; }
    if (api[pathname]) { res.writeHead(200, { 'Content-Type': TYPES['.json'] }).end(api[pathname]); return; }
    const file = fileFor(pathname);
    if (!file) { res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolve); });
  return { url: `http://127.0.0.1:${server.address().port}`, close: () => { server.closeAllConnections(); return new Promise((r) => server.close(r)); } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(`Page checks server: ${(await startServer(4173)).url}`);
