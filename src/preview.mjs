// Serve only the static website on the loopback interface.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
const root = new URL('../', import.meta.url);
const types = {
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.html': 'text/html; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
};
const pages = new Set(['index.html', 'zh.html', 'style.css', 'app.js', 'signal.js']);
const server = createServer(async (req, res) => {
  try {
    const name = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
    if (!pages.has(name) && !/^assets\/[\w-]+(?:\/[\w-]+)*\.[a-z0-9]+$/i.test(name)) throw Error();
    const type = types[extname(name)];
    if (!type) throw Error();
    const data = await readFile(new URL(name, root));
    res.writeHead(200, {
      'Content-Type': type,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
});
server.listen(Number(process.env.PORT || 4177), '127.0.0.1', () => {
  console.log('Preview on http://127.0.0.1:' + server.address().port + '/');
});
