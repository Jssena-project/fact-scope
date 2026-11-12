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
  const file = path.join(__dirname, 'public', 'index.html');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(fs.readFileSync(file));
}).listen(PORT, () => console.log('FactScope jalan di http://localhost:' + PORT));
