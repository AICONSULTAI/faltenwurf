/* Farbe auf der Haut: Striche als Text (damit sie reisen können) und zwei Leinwände, aus denen der Haut-Shader liest.
   Leinwand farbe: was man sieht. Leinwand material: Rot = Glanz, Grün = Glitzer, Blau = Gesichtsmaske. */
import * as T from './extern/three.module.min.js';
import { Schreiber, Leser, saat } from './gesicht.js';
import { HAARE, KRAM, HAARFARBEN } from './dinge.js';

export const TOENE = [
  { n: 'Kirsche', f: '#C8102E' }, { n: 'Pink', f: '#FF2E88' }, { n: 'Pflaume', f: '#6B1D4F' }, { n: 'Koralle', f: '#FF6B4A' }, { n: 'Karamell', f: '#B06A3B' }, { n: 'Dotter', f: '#FFC21F' }, { n: 'Pistazie', f: '#8CCB3F' }, { n: 'Türkis', f: '#16B8B0' },
  { n: 'Himmel', f: '#3E8BFF' }, { n: 'Flieder', f: '#A877FF' }, { n: 'Tinte', f: '#17131F' }, { n: 'Perlweiß', f: '#FFF7EE' },
];
export const PINSEL = [{ n: 'Lippenstift', art: 1 }, { n: 'Puder', art: 2 }, { n: 'Stift', art: 0 }, { n: 'Glitzer', art: 3 }, { n: 'Abschminken', art: 4 }];
export const DICKEN = [0.035, 0.065, 0.05, 0.11, 0.11].map((v, i) => [0.055, 0.17, 0.022, 0.12, 0.12][i] || v), FARBE_MAX = 2100, RASTER = 853;

export const karte = p => { const a = Math.atan2(p[0], p[2]) / Math.PI, t = Math.abs(a); return [0.5 + 0.5 * Math.sign(a) * t * (2 - t), (p[1] + 1.6) / 3.1]; };
export const vonKarte = (u, v, r = 0.8) => { const s = Math.sign(u - 0.5), q = Math.abs(2 * u - 1), t = 1 - Math.sqrt(1 - q), a = s * t * Math.PI; return [Math.sin(a) * r, v * 3.1 - 1.6, Math.cos(a) * r]; };

export class Leinwand {
  constructor(fein = true) {
    const mk = n => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: false }), t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = T.LinearFilter; return { c, x, t }; };
    this.F = mk(fein ? 1024 : 384); this.M = mk(fein ? 512 : 192); this.F.t.premultiplyAlpha = true; this.farbe = this.F.t; this.material = this.M.t; this.leeren(); this.striche = '';
  }
  leeren() { this.F.x.clearRect(0, 0, this.F.c.width, this.F.c.width); this.M.x.globalCompositeOperation = 'source-over'; this.M.x.fillStyle = '#000'; this.M.x.fillRect(0, 0, this.M.c.width, this.M.c.width); this.neu(); this.striche = ''; }
  neu() { this.F.t.needsUpdate = this.M.t.needsUpdate = true; }
  _tupf(L, u, v, r, farbe, deck, weich, misch) {
    const n = L.c.width, enge = Math.sqrt(1 - Math.min(0.96, Math.abs(2 * u - 1))), rx = ((r * enge) / (Math.PI * 0.8)) * n, ry = (r / 3.1) * n, x = L.x; x.save(); x.globalCompositeOperation = misch; x.globalAlpha = deck; x.translate(u * n, (1 - v) * n); x.scale(rx, ry);
    if (weich) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, farbe); g.addColorStop(1, farbe.length === 7 ? farbe + '00' : 'rgba(0,0,0,0)'); x.fillStyle = g; } else x.fillStyle = farbe; x.beginPath(); x.arc(0, 0, 1, 0, 6.2832); x.fill(); x.restore();
  }
  /* Ein Stück Strich von a nach b (Kartenpunkte) */
  zug(art, ton, r, a, b) {
    const d = Math.hypot((b[0] - a[0]) * 3.2, (b[1] - a[1]) * 3.1), n = Math.max(1, Math.ceil(d / (r * (art === 2 ? 0.35 : 0.28)))), f = TOENE[ton % TOENE.length].f; for (let i = 1; i <= n; i++) { const u = a[0] + ((b[0] - a[0]) * i) / n, v = a[1] + ((b[1] - a[1]) * i) / n;
      if (art === 4) { this._tupf(this.F, u, v, r, '#000000', 1, false, 'destination-out'); this._tupf(this.M, u, v, r * 1.05, '#ffff00', 1, false, 'difference'); this._tupf(this.M, u, v, r * 1.05, '#0000ff', 1, false, 'multiply'); }
      else if (art === 2) { this._tupf(this.F, u, v, r, f, 0.1, true, 'source-over'); }
      else if (art === 3) { this._tupf(this.F, u, v, r, f, 0.1, true, 'source-over'); this._tupf(this.M, u, v, r, '#00ff00', 0.3, true, 'lighter'); }
      else { this._tupf(this.F, u, v, r, f, art === 1 ? 0.92 : 1, false, 'source-over'); this._tupf(this.M, u, v, r, art === 1 ? '#ff0000' : '#000000', 1, false, art === 1 ? 'lighten' : 'source-over'); } }
  }
  /* Gesichtsmaske: eigener Kanal */
  creme(a, b, r) { const d = Math.hypot((b[0] - a[0]) * 3.2, (b[1] - a[1]) * 3.1), n = Math.max(1, Math.ceil(d / (r * 0.4))); for (let i = 1; i <= n; i++) this._tupf(this.M, a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, r, '#0000ff', 1, false, 'lighten'); this.M.t.needsUpdate = true; }
  cremeWeg() { this.M.x.globalCompositeOperation = 'multiply'; this.M.x.fillStyle = '#ffff00'; this.M.x.fillRect(0, 0, this.M.c.width, this.M.c.width); this.M.x.globalCompositeOperation = 'source-over'; this.M.t.needsUpdate = true; }
  /* Neuen Stand übernehmen: nur die hinzugekommenen Striche malen, wenn der alte ein Anfang davon ist */
  zeige(s) { s ||= ''; if (s === this.striche) return; let ab = 0; if (this.striche && s.startsWith(this.striche)) ab = this.striche.length; else { const m = s; this.leeren(); s = m; } try { for (const q of liesStriche(s.slice(ab))) this.strich(q); this.striche = s; } catch { this.striche = s; } this.neu(); }
  strich({ art, ton, r, spiegeln, p }) { for (const sp of spiegeln ? [false, true] : [false]) { const q = p.map(([u, v]) => [sp ? 1 - u : u, v]); if (q.length === 1) this.zug(art, ton, r, [q[0][0] - 1e-4, q[0][1]], q[0]); for (let i = 1; i < q.length; i++) this.zug(art, ton, r, q[i - 1], q[i]); } }
  weg() { this.farbe.dispose(); this.material.dispose(); }
}
export function packeStrich({ art, ton, r, spiegeln, p }) { const S = new Schreiber(), n = Math.min(89, p.length); S.z(art + (spiegeln ? 8 : 0)).z(ton).z(r * 250).z(n); for (let i = 0; i < n; i++) { const u = Math.round(Math.min(1, Math.max(0, p[i][0])) * (RASTER - 1)), v = Math.round(Math.min(1, Math.max(0, p[i][1])) * (RASTER - 1)); S.z(u * RASTER + v, 3); } return S.s; }
export function liesStriche(s) { const L = new Leser(s), a = []; while (!L.ende && a.length < 400) { const k = L.z(), ton = L.z(), r = L.z() / 250, n = L.z(), p = []; for (let i = 0; i < n; i++) { const w = L.z(3); p.push([Math.floor(w / RASTER) / (RASTER - 1), (w % RASTER) / (RASTER - 1)]); } if (n) a.push({ art: k & 7, ton, r, spiegeln: !!(k & 8), p }); } return a; }

/* So schminkt der Computer: Lidschatten, Rouge, Lippen, und dann geht es mit ihm durch */
export function kiSchminke(s, F) {
  const z = saat(s >>> 0); for (let i = 0; i < 5; i++) z(); const [ax, ay, az, ar] = F.auge, mY = F.mundY, o = [], k = (x, y, zz) => karte([x, y, zz]), bogen = (x0, y0, x1, y1, h, n, zz) => Array.from({ length: n }, (_, i) => { const u = i / (n - 1); return k(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + h * Math.sin(u * Math.PI), zz); }), t = () => Math.floor(z() * TOENE.length), l = t(), e = t(), w = z() < 0.6 ? 1 : 3;
  o.push({ art: 2, ton: e, r: 0.13, spiegeln: true, p: [...bogen(ax - ar, ay + ar * 0.6, ax + ar, ay + ar * 0.6, 0.12, 6, az), ...bogen(ax + ar, ay + ar * 0.9, ax - ar, ay + ar * 0.9, 0.12, 6, az)] }); o.push({ art: 2, ton: w, r: 0.17, spiegeln: true, p: bogen(F.wange[0], F.wange[1], F.wange[0] + 0.12, F.wange[1] + 0.1, 0, 5, F.wange[2] + 0.2) });
  for (const [y, h] of [[mY + 0.055, 0.03], [mY - 0.065, -0.04]]) o.push({ art: 1, ton: l, r: 0.052, spiegeln: false, p: bogen(-F.mundB, y, F.mundB, y, h, 7, F.mundZ) });
  if (z() < 0.55) o.push({ art: 3, ton: t(), r: 0.12, spiegeln: true, p: bogen(ax - 0.05, ay - ar - 0.12, ax + 0.3, ay - ar + 0.05, -0.04, 6, az) }); if (z() < 0.4) { const p = [], cx = 0.42, cy = F.wange[1] - 0.08; for (let i = 0; i < 11; i++) { const a = (i * 4 * Math.PI) / 5 / 1 + 1.57; p.push(k(cx + Math.cos(a) * 0.1, cy + Math.sin(a) * 0.1, 0.65)); if (i === 5) break; } o.push({ art: 0, ton: t(), r: 0.022, spiegeln: z() < 0.5, p }); }
  return { f: o.map(packeStrich).join(''), h: Math.floor(z() * HAARE.length), hf: Math.floor(z() * HAARFARBEN.length), k: KRAM.map((_, i) => i).filter(() => z() < 0.24).slice(0, 3) };
}
