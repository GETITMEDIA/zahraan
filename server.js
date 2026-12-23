const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const ROOT = path.resolve('.');
const CONTENT_FILE = path.join(ROOT, 'assets', 'data', 'content.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

function sendJson(res, code, data) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 5 * 1024 * 1024) reject(new Error('Payload too large'));
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

function listImages() {
  const dirs = [
    'Food-Menu/Biriyani', 'Food-Menu/Non-veg', 'Food-Menu/North Indian', 'Food-Menu/Salad',
    'Food-Menu/Soups', 'Food-Menu/South-Indian', 'Food-Menu/Starters', 'Food-Menu/sea-foods', 'Food-Menu/Tandoor and Breads',
    'Food-Menu/Turkish', 'Food-Menu/veg', 'Food-Menu/desserts', 'Food-Menu/ice-creams-and-shakes',
    'Food-Menu/juice', 'Food-Menu/mojito', 'img/hotel-images', 'img/hero3', 'img/p'
  ];
  const out = [];
  for (const d of dirs) {
    const full = path.join(ROOT, d);
    if (!fs.existsSync(full)) continue;
    for (const f of fs.readdirSync(full)) {
      if (/\.(webp|png|jpe?g)$/i.test(f)) out.push(d + '/' + f);
    }
  }
  return out;
}

const server = http.createServer(async (req, res) => {
  const urlPath = decodeURIComponent(req.url.split('?')[0]);

  if (urlPath === '/api/dishes' && req.method === 'GET') {
    try {
      const content = JSON.parse(fs.readFileSync(CONTENT_FILE, 'utf8'));
      return sendJson(res, 200, { categories: content.categories || [], items: content.items || [] });
    } catch (e) {
      return sendJson(res, 500, { error: e.message });
    }
  }

  if (urlPath === '/api/dishes' && req.method === 'POST') {
    try {
      const body = JSON.parse(await readBody(req));
      if (!Array.isArray(body.items)) return sendJson(res, 400, { error: 'items array required' });
      const content = JSON.parse(fs.readFileSync(CONTENT_FILE, 'utf8'));
      content.items = body.items;
      fs.writeFileSync(CONTENT_FILE, JSON.stringify(content, null, 2));
      fs.writeFileSync(path.join(ROOT, 'assets', 'data', 'content.js'), 'window.SITE_CONTENT = ' + JSON.stringify(content) + ';\n');
      return sendJson(res, 200, { ok: true, count: content.items.length });
    } catch (e) {
      return sendJson(res, 500, { error: e.message });
    }
  }

  if (urlPath === '/api/images' && req.method === 'GET') {
    return sendJson(res, 200, { images: listImages() });
  }

  let filePath = path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.stat(filePath, (err, stat) => {
    if (!err && stat.isDirectory()) filePath = path.join(filePath, 'index.html');
    fs.readFile(filePath, (readErr, data) => {
      if (readErr) {
        res.writeHead(404);
        return res.end('Not found');
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      res.end(data);
    });
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
