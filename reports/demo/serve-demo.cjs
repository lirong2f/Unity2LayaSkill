// 本地静态服务器:serve demo 目录(ES module 需 http 而非 file://)
const http = require('http');
const fs = require('fs');
const path = require('path');
const root = __dirname;
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
const PORT = 8777;
http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (f.endsWith(path.sep) || req.url === '/') f = path.join(root, 'colorblock-demo.html');
  fs.readFile(f, (e, data) => {
    if (e) { res.writeHead(404); res.end('not found: ' + req.url); return; }
    res.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' });
    res.end(data);
  });
}).listen(PORT, () => console.log('ColorBlock demo 服务已启动:\n  http://localhost:' + PORT + '/colorblock-demo.html'));
