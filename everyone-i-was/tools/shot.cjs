const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const types = { js: 'text/javascript', css: 'text/css', html: 'text/html' };
exports.start = async (w = 390, h = 844, o = {}) => {
  const s = http.createServer((q, r) => { const f = path.join(root, q.url.split(/[?#]/)[0].replace(/\/$/, '/index.html')); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[f.split('.').pop()] || 'text/plain' }); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: w, height: h }, ...o }); const errs = []; p.on('pageerror', e => errs.push(e.stack)); p.on('console', m => m.type() === 'error' && !/404|ERR_/.test(m.text()) && errs.push(m.text()));
  await p.goto(`http://localhost:${s.address().port}/#test`); await p.waitForFunction('window.T'); return { p, errs, end: async () => { await b.close(); s.close(); } };
};
