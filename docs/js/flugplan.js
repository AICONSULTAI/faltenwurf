/* Der Kapselflug, rein gerechnet: Strecke aus einer Saat (für alle gleich), Steuern, Ausweichen, Schießen, Regelwechsel.
   Der Querschnitt der Röhre ist ein Kreis mit Radius 1, die Strecke läuft entlang z. */
import { saat } from './gesicht.js';
export const KAPSEL = 0.115, BASIS = 4.5, FERN = 24;
/* Schwung der Röhre. Dieselbe Formel steht im Shader */
export const mitte = (z, s) => [1.5 * Math.sin(z * 0.085 + s) + 0.55 * Math.sin(z * 0.21 + s * 2.3), 1.1 * Math.sin(z * 0.103 + s * 1.7) + 0.4 * Math.sin(z * 0.237 + s)];
/* Schnellere Stufen fliegen weiter, damit alle etwa gleich lange unterwegs sind */
export const laenge = ST => Math.round(168 * ST.flug);
export function strecke(s, ST) {
  const LAENGE = laenge(ST), z = saat((s * 31 + 77) >>> 0), L = []; for (let i = 0; i < 6; i++) z(); const rund = (r0, r1) => { const w = z() * 6.2832, r = r0 + z() * (r1 - r0); return [Math.cos(w) * r, Math.sin(w) * r]; }, eng = 1 / (0.75 + 0.25 * ST.flug); let id = 0;
  const n = (art, zz, o) => L.push({ id: id++, art, z: zz, ...o }), wechsel = []; for (let i = 1; i <= ST.wechsel; i++) wechsel.push((LAENGE * i) / (ST.wechsel + 1)); let q = 13, vor = '', k = 0;
  while (q < LAENGE - 9) {
    if (wechsel.length && q > wechsel[0]) { n('wechsel', q, {}); wechsel.shift(); q += 5; continue; }
    let was = k++ % 5 === 4 ? 'fund' : z() < 0.42 ? 'ring' : z() < 0.72 ? 'keime' : 'riegel'; if (was === vor) was = was === 'keime' ? 'ring' : 'keime'; vor = was; const spaet = q / LAENGE;
    if (was === 'ring') { const [x, y] = rund(0.12, 0.92 - ST.loch * 0.95); n('ring', q, { x, y, r: ST.loch * (1.08 - 0.16 * spaet), puls: ST.nr > 1 && z() < 0.6 ? 0.16 : 0, w: z() * 6.28 }); q += (8.5 - spaet * 1.5) * eng; }
    else if (was === 'keime') { const m = 2 + Math.floor(z() * (2 + spaet)), a = z() * 6.28; for (let i = 0; i < m; i++) { const w = a + (i / m) * 6.28, r = 0.3 + z() * 0.38; n('keim', q + i * 1.5, { x: Math.cos(w) * r, y: Math.sin(w) * r, sorte: z() < 0.62 ? 0 : 1, bahn: ST.nr ? 0.1 + z() * 0.12 * ST.nr : 0, w: z() * 6.28, v: (z() < 0.5 ? -1 : 1) * (0.9 + z() * 1.1) }); } q += (5 + m * 1.5) * eng; }
    else if (was === 'riegel') { n('riegel', q, { w: z() * 3.14, v: (z() < 0.5 ? -1 : 1) * (0.25 + 0.4 * ST.nr * z()), x: (z() - 0.5) * 0.3, dick: 0.1 }); if (spaet > 0.45 && ST.nr) n('riegel', q + 3.2, { w: z() * 3.14, v: (z() < 0.5 ? -1 : 1) * (0.25 + 0.4 * ST.nr * z()), x: (z() - 0.5) * 0.3, dick: 0.1 }); q += 8.2 * eng; }
    else { const [x, y] = rund(0.35, 0.66); n('fund', q, { x, y, ding: Math.floor(z() * 4), w: z() * 6.28 }); q += 5.5 * eng; }
  } return L.sort((a, b) => a.z - b.z);
}
/* Wo ein Teil zur Zeit t steht */
export const lage = (o, t) => o.art === 'keim' && o.bahn ? { x: o.x + Math.cos(o.w + t * o.v) * o.bahn, y: o.y + Math.sin(o.w + t * o.v) * o.bahn } : { x: o.x || 0, y: o.y || 0 };
export const lochweite = (o, t) => o.r * (1 - (o.puls || 0) * (0.5 + 0.5 * Math.sin(o.w + t * 3.4)));
export class Flug {
  constructor(s, ST) { this.ST = ST; this.s = s; this.phase = (s % 628) / 100; this.L = strecke(s, ST); this.lang = laenge(ST); this.voll = this._voll(); this.z = 0; this.p = { x: 0, y: 0 }; this.v = { x: 0, y: 0 }; this.ziel = { x: 0, y: 0 }; this.t = 0; this.tempo = 0; this.stau = 0; this.punkte = 0; this.reihe = 0; this.regel = 0; this.i = 0; this.weg = new Set(); this.fertig = false; this.konto = { keim: 0, privat: 0, fund: 0, wand: 0, ring: 0, beste: 0 }; this.lade = 0; this.heiss = 0; }
  /* So viel holt ein fast fehlerfreier Flug */
  _voll() { let r = 0, n = 3; for (const o of this.L) { if (o.art === 'wechsel') r = 1 - r; else n += o.art === 'ring' ? 1.5 : o.art === 'riegel' ? 1.3 : o.art === 'fund' ? 2.4 : o.sorte === r ? 1.35 : 0; } return n * 1.25; }
  get wert() { return Math.max(0, Math.min(45, Math.round((45 * this.punkte) / this.voll))); }
  /* Zielpunkt in der Röhre, Radius höchstens 0.8 */
  lenke(x, y) { const r = Math.hypot(x, y), m = 0.8; this.ziel.x = r > m ? (x / r) * m : x; this.ziel.y = r > m ? (y / r) * m : y; }
  schub(dx, dy) { this.lenke(this.ziel.x + dx, this.ziel.y + dy); }
  _gut(p, art, o) { this.reihe++; this.konto.beste = Math.max(this.konto.beste, this.reihe); this.punkte += p * (1 + Math.min(4, Math.floor(this.reihe / 4)) * 0.12); return { typ: art, o, reihe: this.reihe }; }
  _schlecht(p, art, o, bremse = 0) { this.reihe = 0; this.punkte = Math.max(0, this.punkte - p); if (bremse) { this.tempo *= 1 - bremse; this.stau = 0.55; } return { typ: art, o }; }
  takt(dt) {
    const E = []; if (this.fertig) return E; this.t += dt; this.lade = Math.max(0, this.lade - dt); this.heiss = Math.max(0, this.heiss - dt * 0.55); this.stau = Math.max(0, this.stau - dt);
    const soll = BASIS * this.ST.flug * (1 + 0.32 * (this.z / this.lang)) * (1 + Math.min(0.22, this.reihe * 0.018)); this.tempo += (soll - this.tempo) * (1 - Math.exp(-dt * (this.stau ? 0.4 : 2.2)));
    for (const k of ['x', 'y']) { const a = (this.ziel[k] - this.p[k]) * 95 - this.v[k] * 17; this.v[k] += a * dt; this.p[k] += this.v[k] * dt; } this.z += this.tempo * dt;
    while (this.i < this.L.length && this.L[this.i].z <= this.z) { const o = this.L[this.i++]; if (this.weg.has(o.id)) continue; const q = lage(o, this.t), d = Math.hypot(this.p.x - q.x, this.p.y - q.y);
      if (o.art === 'wechsel') { this.regel = 1 - this.regel; E.push({ typ: 'wechsel', o }); } else if (o.art === 'ring') { if (d < lochweite(o, this.t) - KAPSEL * 0.55) { this.konto.ring++; E.push(this._gut(1.5, 'durch', o)); } else { this.konto.wand++; E.push(this._schlecht(2, 'wand', o, 0.72)); } }
      else if (o.art === 'riegel') { const w = o.w + this.t * o.v, ab = Math.abs(-Math.sin(w) * (this.p.x - o.x * Math.cos(w)) + Math.cos(w) * (this.p.y - o.x * Math.sin(w))); if (ab > o.dick + KAPSEL * 0.7) { this.konto.ring++; E.push(this._gut(1.3, 'durch', o)); } else { this.konto.wand++; E.push(this._schlecht(2, 'wand', o, 0.6)); } }
      else if (o.art === 'fund') { if (d < 0.3) { this.weg.add(o.id); this.konto.fund++; E.push(this._gut(2.4, 'fund', o)); } else E.push({ typ: 'vorbei', o }); }
      else if (d < 0.2 + KAPSEL) { this.weg.add(o.id); E.push(this._schlecht(o.sorte === this.regel ? 1.5 : 2, o.sorte === this.regel ? 'biss' : 'kuss', o, 0.4)); } else if (o.sorte === this.regel) { this.reihe = 0; E.push({ typ: 'entwischt', o }); } }
    if (this.z >= this.lang) { this.z = this.lang; this.fertig = true; this.punkte += 3; E.push({ typ: 'ziel' }); } return E;
  }
  /* Ein Schuss auf ein Teil (oder null: ins Leere) */
  schuss(o) {
    if (this.fertig || this.lade > 0) return null; if (this.heiss >= 1) return { typ: 'heiss' }; this.lade = 0.14; if (!o || this.weg.has(o.id)) { this.heiss = Math.min(1.15, this.heiss + 0.3); return this.heiss >= 1 ? { typ: 'heiss' } : { typ: 'leer' }; }
    this.weg.add(o.id); if (o.sorte === this.regel) { this.konto.keim++; return this._gut(1.35, 'keim', o); } this.konto.privat++; return this._schlecht(3, 'privat', o, 0.3);
  }
  sichtbar(vor = FERN) { const l = []; for (let i = Math.max(0, this.i - 2); i < this.L.length && this.L[i].z < this.z + vor; i++) if (!this.weg.has(this.L[i].id)) l.push(this.L[i]); return l; }
  teil() { return [Math.round((this.z / this.lang) * 1000), this.wert, this.fertig ? 1 : 0, Math.round(this.p.x * 100), Math.round(this.p.y * 100)]; }
}
