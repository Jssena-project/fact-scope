// Server lokal: node server.js  (atau npm start) lalu buka http://localhost:3000
const http = require('http');
const fs = require('fs');
const path = require('path');

// baca .env tanpa library tambahan
try {
  fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/).forEach((l) => {
    const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  });
} catch (e) {}

const handler = require('./api/analyze.js');
const result = require('./api/result.js');
const health = require('./api/health.js');
const PORT = process.env.PORT || 3000;

http.createServer((req, res) => {
  if (req.url.startsWith('/api/analyze')) {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      try { req.body = raw ? JSON.parse(raw) : {}; } catch (e) { req.body = {}; }
      handler(req, res);
    });
    return;
  }
  if (req.url.startsWith('/api/health')) return health(req, res);
  if (req.url.startsWith('/api/result')) return result(req, res);
  const rel = decodeURIComponent(req.url.split('?')[0]);
  let file = path.join(__dirname, 'public', rel === '/' ? 'index.html' : rel);
  if (!file.startsWith(path.join(__dirname, 'public')) || !fs.existsSync(file)) file = path.join(__dirname, 'public', 'index.html');
  const types = { '.html': 'text/html; charset=utf-8', '.zip': 'application/zip' };
  res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
  res.end(fs.readFileSync(file));
}).listen(PORT, () => console.log('FactScope jalan di http://localhost:' + PORT));
