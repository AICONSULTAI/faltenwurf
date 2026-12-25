// Spielserver fürs eigene WLAN, ohne Pakete:  node server/local.mjs [Port]   (oder PORT=…)
// Liefert docs/ aus und reicht je Raum Nachrichten weiter: Gastgeber → alle, Mitspieler → nur Gastgeber.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const WURZEL = fileURLToPath(new URL('../docs/', import.meta.url)), PORT = +(process.argv[2] || process.env.PORT || 8080);
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const MAX_LEITUNGEN = 16, MAX_BYTES = 64 * 1024, MAX_JE_SEKUNDE = 150, MAX_RAEUME = 200;
const raeume = new Map();
const lan = () => Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => `http://${i.address}:${server.address()?.port ?? PORT}/`);

const server = http.createServer((req, res) => {
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (p === '/ws/da') { res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify({ faltenwurf: 1, lan: lan() })); return; }
  if (p.endsWith('/')) p += 'index.html';
  const datei = path.join(WURZEL, p);
  if (!datei.startsWith(WURZEL) || p.includes('\0')) { res.writeHead(403).end(); return; }
  fs.readFile(datei, (err, daten) => {
    if (err) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Nicht gefunden'); return; }
    res.writeHead(200, { 'content-type': TYP[path.extname(datei)] || 'application/octet-stream', 'cache-control': 'no-cache' }).end(daten);
  });
});

const rahmen = (text, op = 1) => {
  const b = Buffer.isBuffer(text) ? text : Buffer.from(text), n = b.length;
  const h = n < 126 ? Buffer.from([0x80 | op, n]) : n < 65536 ? Buffer.from([0x80 | op, 126, n >> 8, n & 255]) : (() => { const x = Buffer.alloc(10); x[0] = 0x80 | op; x[1] = 127; x.writeBigUInt64BE(BigInt(n), 2); return x; })();
  return Buffer.concat([h, b]);
};

server.on('upgrade', (req, sock) => {
  const m = req.url.match(/^\/ws\/([A-Z]{4})(?:\?h=([a-z0-9]{6,40}))?$/), key = req.headers['sec-websocket-key'], herkunft = req.headers.origin;
  let fremd = false; try { fremd = !!herkunft && new URL(herkunft).host !== req.headers.host; } catch { fremd = true; }
  sock.on('error', () => sock.destroy());
  if (!m || !key || fremd) { sock.destroy(); return; }
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
  sock.setNoDelay(true); sock.setKeepAlive(true, 15000);
  const [, code, geheim] = m, sag = t => { if (sock.writable && sock.writableLength < 1e6) sock.write(rahmen(t)); }, absage = x => { sag(JSON.stringify({ x })); sock.end(rahmen(Buffer.from([0x03, 0xe8]), 8)); };
  let raum = raeume.get(code); if (!raum) { if (raeume.size >= MAX_RAEUME) { absage('voll'); return; } raeume.set(code, raum = { geheim: null, chef: null, leute: new Map() }); }
  const id = geheim ? 'h' : crypto.randomUUID().slice(0, 8), ich = { sag, sock };
  if (geheim) {
    if (raum.geheim && raum.geheim !== geheim) { absage('belegt'); return; }
    raum.geheim = geheim; const alt = raum.chef; raum.chef = ich; if (alt) alt.sock.destroy();
  } else { if (raum.leute.size >= MAX_LEITUNGEN) { absage('voll'); return; } raum.leute.set(id, ich); }
  sag(JSON.stringify({ id, h: raum.chef ? 1 : 0 }));

  let weg = false;
  const tschuess = () => {
    if (weg) return; weg = true; sock.destroy();
    if (geheim) { if (raum.chef === ich) { raum.chef = null; for (const p of raum.leute.values()) p.sag('{"l":"h"}'); } } else if (raum.leute.delete(id)) raum.chef?.sag(JSON.stringify({ l: id }));
    if (!raum.chef && !raum.leute.size && raeume.get(code) === raum) raeume.delete(code);
  };
  let puffer = Buffer.alloc(0), teile = [], sek = 0, n = 0;
  sock.on('data', d => {
    puffer = Buffer.concat([puffer, d]);
    for (;;) {
      if (weg || puffer.length < 2) return;
      const fin = puffer[0] & 128, op = puffer[0] & 15, maskiert = puffer[1] & 128; let len = puffer[1] & 127, o = 2;
      if (len === 126) { if (puffer.length < 4) return; len = puffer.readUInt16BE(2); o = 4; } else if (len === 127) { if (puffer.length < 10) return; len = Number(puffer.readBigUInt64BE(2)); o = 10; }
      if (len > MAX_BYTES || !maskiert) { tschuess(); return; }
      if (puffer.length < o + 4 + len) return;
      const maske = puffer.subarray(o, o + 4), inhalt = Buffer.from(puffer.subarray(o + 4, o + 4 + len));
      for (let i = 0; i < len; i++) inhalt[i] ^= maske[i & 3];
      puffer = puffer.subarray(o + 4 + len);
      if (op === 8) { tschuess(); return; }
      if (op === 9) { sock.write(rahmen(inhalt, 10)); continue; }
      if (op !== 1 && op !== 0) continue;
      teile.push(inhalt); if (!fin) { if (teile.reduce((s, b) => s + b.length, 0) > MAX_BYTES) { tschuess(); return; } continue; }
      const text = Buffer.concat(teile).toString(); teile = [];
      const s = Math.floor(Date.now() / 1000); if (s !== sek) { sek = s; n = 0; } if (++n > MAX_JE_SEKUNDE) continue;
      try { JSON.parse(text); } catch { continue; }
      if (geheim) { if (raum.chef === ich) for (const p of raum.leute.values()) p.sag(`{"d":${text}}`); } else raum.chef?.sag(`{"f":"${id}","d":${text}}`);
    }
  });
  sock.on('close', tschuess); sock.on('end', tschuess); sock.on('error', tschuess);
});

server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `\n  Port ${PORT} ist schon belegt. Versuch es mit:  PORT=8090 node server/local.mjs\n` : e); process.exit(1); });
server.listen(PORT, () => {
  console.log(`\n  Faltenwurf läuft.\n\n  Dieser Rechner:  http://localhost:${server.address().port}/`);
  for (const a of lan()) console.log(`  Handys im WLAN:  ${a}`);
  console.log('\n  Beenden mit Strg+C.\n');
});
