/* Was die Hand am Gesicht tut. Acht Werkzeuge, jedes mit eigener Geste, alle mit derselben Grundregel: ansetzen, halten, im
   richtigen Moment loslassen. Meldet über melde({ typ, art, i, p, n, kraft }); typ 'perfekt' ist der einzige, aus dem ein Wurf wird. */
import * as T from './extern/three.module.min.js';
import { DRUCK, hammerweg, WARZE_AB, FREI_MAX } from './gesicht.js';
import { klemme, vonVorn } from './form.js';

const V3 = (a, b, c) => new T.Vector3(a, b, c), ab = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), KLEBEN = 0.34, REISSEN = 0.62, TROCKNEN = 2.4, DECKUNG = 0.65, CREME = 0.25;

export const gegenden = F => { const [ax, ay, az, ar] = F.auge, w = F.wange, mY = F.mundY, o = F.ohr; return {
  fett: [[0, F.kinn[1] - 0.12, F.kinn[2] + 0.02, 0.44], [-(w[0] + 0.1), mY + 0.04, w[2] + 0.12, 0.4], [w[0] + 0.1, mY + 0.04, w[2] + 0.12, 0.4], [-ax, ay - ar * 1.15, az + 0.14, 0.21], [ax, ay - ar * 1.15, az + 0.14, 0.21]],
  mangel: [[0, mY, F.mundZ + 0.1, 0.36], [-w[0], w[1] - 0.03, w[2] + 0.24, 0.36], [w[0], w[1] - 0.03, w[2] + 0.24, 0.36]],
  knick: [[0, F.nase.spitze[0] + 0.08, F.nase.spitze[1] - 0.1, 0.4], [-o[0], o[1], o[2], 0.44], [o[0], o[1], o[2], 0.44]],
  taub: [[-ax, ay, az + ar], [ax, ay, az + ar], [-F.mundB, mY, F.mundZ], [F.mundB, mY, F.mundZ], [0, ay + 0.34, az + ar]], zahn: [[0, mY, F.mundZ + 0.02, F.mundB + 0.14]] }; };

export class Hand {
  constructor({ kopf, gesicht, leinwand, melde = () => {}, grob = false, stufe = {} }) {
    this.zone = stufe.zone ?? 1; const D0 = DRUCK, eng = D => ({ ...D, von: (D.von + D.bis) / 2 - ((D.bis - D.von) / 2) * this.zone, bis: (D.von + D.bis) / 2 + ((D.bis - D.von) / 2) * this.zone }); this.D = { ...D0, pickel: eng(D0.pickel), warze: eng(D0.warze), fett: eng(D0.fett), filler: eng(D0.filler) };
    Object.assign(this, { kopf, g: gesicht, leinwand, melde, grob }); this.w = 0; this.unten = false; this.akt = null; this.treff = null; this.strahl = null; this.ring = null; this.orte = kopf.form.orte; this.geg = gegenden(kopf.F); this.versatz = this.orte.falte.map(() => [0, 0]); kopf.faltenVersatz = this.versatz; this.zeit = 0; this.sperre = 0;
    const F = kopf.F; this.creme = []; for (let y = F.kinn[1] + 0.14; y < F.auge[1] + 0.52; y += 0.13) for (let x = -0.6; x <= 0.61; x += 0.15) { const q = vonVorn(kopf.form.d, x, y); if (q.p[2] > 0.1 && ab(q.p, [Math.sign(x) * F.auge[0], F.auge[1], F.auge[2] + F.auge[3]]) > F.auge[3] * 1.1) this.creme.push({ p: q.p, da: false }); }
  }
  waehle(i) { if (i === this.w) return; this.abbruch(); this.w = i; this.ring = null; }
  abbruch() { const a = this.akt; this.akt = null; this.unten = false; this.ring = null; this.kopf.greif = null; if (a?.falle) a.falle(); }
  /* Punkt unter dem Zeiger auf der Ebene durch q (Kamera schaut entlang −z) */
  _ebene(q) { const s = this.strahl, t = (q.z - s.origin.z) / s.direction.z; return V3(s.origin.x + s.direction.x * t, s.origin.y + s.direction.y * t, q.z); }
  _naechste(liste, wahl, weit) { let b = null, bd = 1e9; liste.forEach((o, i) => { if (!wahl(i)) return; const p = o.p || o, d = ab(p, this.treff.p) / (weit ?? p[3]); if (d < 1 && d < bd) { bd = d; b = i; } }); if (b == null && this.strahl) liste.forEach((o, i) => { if (!wahl(i)) return; const p = o.p || o, d = this.strahl.distanceToPoint(this.kopf.weltpunkt(p.slice(0, 3))) / ((weit ?? p[3]) * 0.75); if (d < 1 && d < bd) { bd = d; b = i; } }); return b; }
  /* Welche Stellen warten auf dieses Werkzeug? Für Zielringe und für die Tastatur */
  ziele(w = this.w) {
    const g = this.g, l = [], n = (p, nn, r) => l.push({ p: p.slice(0, 3), n: nn || [p[0] * 0.6, 0, 1], r }); switch (w) {
      case 0: g.pickel.forEach((v, i) => v > 0.05 && n(this.orte.pickel[i].p, this.orte.pickel[i].n, 0.1)); break; case 1: g.haar.forEach((v, i) => v > 0.1 && n(this.orte.haar[i].p, this.orte.haar[i].n, 0.17)); break;
      case 2: g.falte.forEach((v, i) => { if (v > 0.1) { const o = this.orte.falte[i], q = this.versatz[i]; n([0, 1, 2].map(k => o.p[k] + o.t[k] * q[0] + o.b[k] * q[1]), o.n, 0.13); } }); break;
      case 3: g.fett.forEach((v, i) => v > 0.2 && n(this.geg.fett[i], null, i > 2 ? 0.13 : 0.24)); break; case 4: g.mangel.forEach((v, i) => v > 0.2 && n(this.geg.mangel[i], null, 0.22)); break; case 5: g.knick.forEach((v, i) => Math.abs(v) > 0.15 && n(this.geg.knick[i], i ? [i === 1 ? -0.7 : 0.7, 0, 0.7] : null, 0.24)); break;
      case 6: if (g.dreck > 0.1 && !g.maske) n([0, this.kopf.F.nase.oben ? this.kopf.F.nase.oben[0] : 0.1, 0.9], null, 0.5); break; case 7: if (g.zahn > 0.1) n(this.geg.zahn[0], null, 0.28); break; } return l;
  }
  runter() { this.unten = true; if (this.sperre > 0 || !this.strahl) return; this.treff = this.kopf.triff(this.strahl); if (!this.treff) { this.melde({ typ: 'luft' }); return; } this[['_finger', '_wachs', '_botox', '_sauger', '_filler', '_hammer', '_maske', '_buerste'][this.w]](); if (this.akt) { this.akt.w = this.w; if ([0, 2, 3, 4].includes(this.w)) this.akt.anker = { p: this.treff.p, n: this.treff.n }; this.melde({ typ: 'an', art: this.w, p: this.treff.p, n: this.treff.n }); } }
  hoch() { this.unten = false; const a = this.akt; this.akt = null; this.ring = null; this.kopf.greif = null; a?.los?.(); }
  _ende(ev) { this.akt = null; this.ring = null; this.kopf.greif = null; this.melde(ev); }

  _finger() {
    const g = this.g, k = this.kopf, i = this._naechste(this.orte.pickel, i => g.pickel[i] > 0.05, this.grob ? 0.26 : 0.19), t = this.treff; if (i == null) { const o = { u: 0, takt: dt => { o.u = Math.min(1, o.u + dt * 5); k.greif = { p: t.p, n: t.n, r: 0.2, druck: o.u * 0.8 }; }, los: () => { k.roete(t.p, 0.35); this.melde({ typ: 'leer', p: t.p, n: t.n }); } }; this.akt = o; return; }
    const art = i >= WARZE_AB ? 'warze' : 'pickel', D = this.D[art], { p, n } = this.orte.pickel[i], a = this.akt = { u: 0, takt: dt => { a.u += dt / D.dauer; k.greif = { p, n, r: 0.2, druck: Math.min(1, a.u * 1.15), pickel: i }; this.ring = { u: a.u, von: D.von, bis: D.bis }; if (a.u >= 1) { g.pickel[i] = 0; k.roete(p, 1); this._ende({ typ: 'platzt', art, i, p, n }); } },
      los: () => { if (a.u < D.von) { g.pickel[i] = Math.min(1.45, g.pickel[i] + 0.12); k.roete(p, 0.8); this.melde({ typ: 'frueh', art, i, p, n }); } else { const gut = a.u <= D.bis; g.pickel[i] = 0; k.roete(p, gut ? 0.4 : 1); this.melde({ typ: gut ? 'perfekt' : 'spaet', art, i, p, n }); } } };
  }
  _wachs() {
    const g = this.g, k = this.kopf, i = this._naechste(this.orte.haar.slice(0, 9), i => g.haar[i] > 0.1, this.grob ? 0.4 : 0.34); if (i == null) { this.akt = { takt: () => {}, los: () => this.melde({ typ: 'leer', p: this.treff?.p }) }; return; } const { p, n } = this.orte.haar[i], q = k.weltpunkt(p, n), start = this._ebene(q), weg = V3(0, 0, 0);
    const a = this.akt = { u: 0, seit: 0, takt: dt => {
      a.u += dt / KLEBEN; weg.copy(this._ebene(q)).sub(start); const l = weg.length(); if (a.u < 1) { this.ring = { u: a.u, von: 1, bis: 1 }; k.greif = { p, n, r: 0.26, druck: Math.min(0.7, a.u), haar: i }; if (l > 0.3) this._ende({ typ: 'rutsch', art: 'haar', p, n }); return; }
      if (l > 0.12) a.seit += dt; this.ring = l > 0.05 ? { u: Math.min(1, l / REISSEN), von: 1, bis: 1, eilt: a.seit > 0.3 } : { u: 1, von: 1, bis: 1, los: true }; const z = weg.clone().transformDirection(k.gruppe.matrixWorld.clone().invert()).multiplyScalar(Math.min(0.5, l * 0.72)); k.greif = { p, n, zug: [z.x, z.y, z.z + Math.min(0.2, l * 0.35)], zr: 0.44, haar: i };
      if (l > REISSEN) { const gut = a.seit < 0.3; g.haar[i] = 0; k.roete(p, gut ? 0.6 : 1); k.schubs(-weg.x * 2.4, -weg.y * 2.4, 0); this._ende({ typ: gut ? 'perfekt' : 'langsam', art: 'haar', i, p, n, zug: [weg.x, weg.y] }); } }, los: () => { k.roete(p, 0.5); this.melde({ typ: 'zurueck', art: 'haar', p, n }); } };
  }
  _botox() {
    const g = this.g, k = this.kopf, t = this.treff; let i = -1, bd = 1; this.orte.falte.forEach((o, j) => { if (g.falte[j] < 0.1) return; const v = this.versatz[j], d = [0, 1, 2].map(c => t.p[c] - o.p[c] - o.t[c] * v[0] - o.b[c] * v[1]), l = Math.abs(d[0] * o.t[0] + d[1] * o.t[1] + d[2] * o.t[2]) / (o.L * 0.6 + 0.06), q = Math.abs(d[0] * o.b[0] + d[1] * o.b[1] + d[2] * o.b[2]) / (0.09 + (this.grob ? 0.05 : 0)), m = Math.max(l, q); if (m < bd) { bd = m; i = j; } });
    if (i >= 0) { const { p, n } = this.orte.falte[i], a = this.akt = { u: 0, falte: i, takt: dt => { a.u += dt / DRUCK.falte.dauer; k.greif = { p: t.p, n: t.n, r: 0.16, druck: 0.6 }; this.ring = { u: a.u, von: 1, bis: 1 }; if (a.u >= 1) { g.falte[i] = 0; this._ende({ typ: 'perfekt', art: 'falte', i, p, n }); } }, los: () => this.melde({ typ: 'frueh', art: 'falte', i, p, n }) }; return; }
    const a = this.akt = { u: 0, takt: dt => { a.u += dt / 0.6; k.greif = { p: t.p, n: t.n, r: 0.16, druck: 0.6 }; this.ring = { u: a.u, von: 2, bis: 2 }; if (a.u >= 1) { let b = 0, d = 9; this.geg.taub.forEach((o, j) => { const q = ab(o, t.p); if (q < d) { d = q; b = j; } }); if (d < 0.6) { g.taub[b] = 1; k.roete(t.p, 0.5); this._ende({ typ: 'taub', i: b, p: t.p, n: t.n }); } else this._ende({ typ: 'leer', p: t.p, n: t.n }); } }, los: () => this.melde({ typ: 'knapp', p: t.p, n: t.n }) };
  }
  /* Absauger und Filler: dieselbe Uhr, einmal raus, einmal rein */
  _pumpe(liste, orte, art, D, start, setze, spaet) {
    const k = this.kopf, t = this.treff, i = this._naechste(orte, j => liste[j] > 0.2); if (i == null) return false; const s0 = liste[i], p = orte[i].slice(0, 3), n = t.n, mitte = (D.von + D.bis) / 2;
    const a = this.akt = { u: 0, takt: dt => { a.u += dt / D.dauer; liste[i] = a.u < D.bis ? s0 * Math.max(0, 1 - a.u / mitte) : setze(a.u); k.greif = { p: t.p, n: t.n, r: 0.2, druck: art === 'fett' ? -0.9 : 0.5 }; this.ring = { u: a.u, von: D.von, bis: D.bis }; if (a.u >= 1) this._ende({ typ: spaet, art, i, p, n }); },
      los: () => { if (a.u < D.von) this.melde({ typ: 'frueh', art, i, p, n }); else if (a.u <= D.bis) { liste[i] = 0; this.melde({ typ: 'perfekt', art, i, p, n }); } else this.melde({ typ: 'spaet', art, i, p, n }); } }; void start; return true;
  }
  _frei(vz, D) {
    const g = this.g, k = this.kopf, t = this.treff, nah = g.frei.find(f => ab(f, t.p) < 0.2); let f = nah; if (!f) { f = [...t.p, 0]; if (g.frei.length >= FREI_MAX) g.frei.shift(); g.frei.push(f); } const s0 = f[3], a = this.akt = { u: 0, takt: dt => { a.u += dt / D.dauer; const v = s0 + vz * a.u * 1.1; f[3] = klemme(v, -0.95, 1.5); k.greif = { p: t.p, n: t.n, r: 0.18, druck: vz < 0 ? -0.8 : 0.4 }; this.ring = { u: Math.abs(f[3]) / (vz < 0 ? 0.95 : 1.4), von: 2, bis: 2 }; if (vz > 0 && f[3] >= 1.38) { g.frei.splice(g.frei.indexOf(f), 1); k.roete(t.p, 1); this._ende({ typ: 'geplatzt', p: t.p, n: t.n }); } },
      los: () => { if (Math.abs(f[3]) < 0.12) g.frei.splice(g.frei.indexOf(f), 1); this.melde({ typ: vz > 0 ? 'beule' : 'delle', p: t.p, n: t.n, st: f[3] }); } };
  }
  _sauger() { const g = this.g; if (!this._pumpe(g.fett, this.geg.fett, 'fett', this.D.fett, 0, u => -Math.min(0.75, (u - this.D.fett.bis) * 4.5), 'spaet')) this._frei(-1, this.D.fett); }
  _filler() {
    const g = this.g, m = this.geg.mangel; if (this._pumpe(g.mangel, m, 'mangel', this.D.filler, 0, u => -Math.min(1, (u - this.D.filler.bis) * 6), 'spaet')) return; const t = this.treff; if (ab(m[0], t.p) > 0.3) { this._frei(1, this.D.filler); return; }
    const s0 = g.mangel[0], a = this.akt = { u: 0, takt: dt => { a.u += dt / 1.8; g.mangel[0] = s0 - a.u * 1.5; this.kopf.greif = { p: t.p, n: t.n, r: 0.18, druck: 0.4 }; this.ring = { u: -g.mangel[0] / 1.9, von: 2, bis: 2 }; if (g.mangel[0] < -1.88) { g.mangel[0] = 0.8; this.kopf.roete(t.p, 1); this._ende({ typ: 'geplatzt', p: t.p, n: t.n }); } }, los: () => this.melde({ typ: 'beule', p: t.p, n: t.n, st: -g.mangel[0] }) };
  }
  _hammer() {
    const g = this.g, k = this.kopf, t = this.treff, i = this._naechste(this.geg.knick, () => true), wert = i == null ? 0 : g.knick[i], p = i == null ? t.p : this.geg.knick[i].slice(0, 3), n = t.n; const richtung = i === 0 ? (t.p[0] > 0.0 ? -1 : 1) : -1, hilft = i != null && Math.abs(wert) > 0.15 && Math.sign(wert) === -richtung, zu = x => klemme((x - 0.12) / 1.25), von = hilft ? zu(Math.abs(wert) - 0.13 * Math.max(0.45, this.zone)) : 2, bis = hilft ? zu(Math.abs(wert) + 0.13 * Math.max(0.45, this.zone)) : 2;
    const a = this.akt = { u: 0, takt: dt => { a.u = Math.min(1, a.u + dt / DRUCK.hammer.dauer); this.ring = { u: a.u, von, bis, kraft: true }; k.greif = null; }, los: () => { const u = a.u, st = 0.35 + u * 0.65; this.sperre = 0.16; k.schubs((i === 0 ? richtung : -Math.sign(t.p[0] || 1)) * 2.6 * st, 0.5, -1.2 * st); k.stossOrt = t.p; k.f.stoss.g -= 5 * st; k.roete(t.p, 0.4 + 0.5 * u);
      if (i == null) { if (u > 0.3) { if (g.frei.length >= FREI_MAX) g.frei.shift(); g.frei.push([...t.p, 0.35 + u * 0.4]); } this.melde({ typ: 'schlag', p: t.p, n, st, beule: u > 0.3 }); return; } const alt = Math.abs(wert); g.knick[i] = i === 0 ? klemme(wert + richtung * hammerweg(u), -1.15, 1.15) : klemme(wert - hammerweg(u), -1, 1.1); const neu = Math.abs(g.knick[i]); if (neu < 0.16) g.knick[i] = 0; this.melde({ typ: neu < 0.16 * Math.max(0.45, this.zone) && alt > 0.15 ? 'perfekt' : 'schlag', art: 'knick', i, p, n, st }); } };
  }
  _maske() {
    const g = this.g, k = this.kopf, L = this.leinwand; if (g.trocken >= 1) { const q = k.weltpunkt(this.treff.p, this.treff.n), start = this._ebene(q), weg = V3(0, 0, 0), a = this.akt = { u: 0, takt: () => { weg.copy(this._ebene(q)).sub(start); const l = weg.length(); a.u = l / 0.6; this.ring = { u: Math.min(1, a.u), von: 1, bis: 1 }; k.greif = { p: this.treff?.p || [0, 0, 0.8], n: [0, 0, 1], zug: [weg.x * 0.3, weg.y * 0.3, Math.min(0.2, l * 0.4)], zr: 0.6 }; if (a.u >= 1) { this.kopf.greif = null; k.schubs(-weg.x * 3, -weg.y * 3, 0); this.maskeWeg([weg.x, weg.y]); } }, los: () => this.melde({ typ: 'zurueck', art: 'maske' }) }; return; }
    let alt = null; const a = this.akt = { u: 0, takt: () => { const t = this.treff; if (!t) { alt = null; return; } if (alt && ab(alt, t.p) < 0.02) return; L?.creme(this._karte(alt || t.p), this._karte(t.p), CREME); alt = t.p; let da = 0; for (const c of this.creme) { if (!c.da && ab(c.p, t.p) < CREME + 0.05) c.da = true; if (c.da) da++; } g.maske = da / this.creme.length; g.trocken = 0; this.ring = { u: Math.min(1, g.maske / DECKUNG), von: 1, bis: 1 }; }, los: () => {} };
  }
  _karte(p) { const w = Math.atan2(p[0], p[2]) / Math.PI, t = Math.abs(w); return [0.5 + 0.5 * Math.sign(w) * t * (2 - t), (p[1] + 1.6) / 3.1]; }
  maskeWeg(zug) {
    const g = this.g, ab3 = []; const kand = []; g.pickel.forEach((v, i) => v > 0.05 && kand.push([i >= WARZE_AB ? 'warze' : 'pickel', i])); for (let i = 0; i < 2 && kand.length; i++) { const [[art, j]] = kand.splice(Math.floor(Math.random() * kand.length), 1); g.pickel[j] = 0; ab3.push({ art, p: this.orte.pickel[j].p }); } const war = g.dreck > 0.1; g.dreck = 0; g.maske = 0; g.trocken = 0; for (const c of this.creme) c.da = false; this.akt = null; this.ring = null; this.melde({ typ: 'maske', zug, p: [0, 0, 0.9], n: [0, 0, 1], mit: ab3, war });
  }
  maskeReset() { this.g.maske = this.g.trocken = 0; for (const c of this.creme) c.da = false; this.leinwand?.cremeWeg(); }
  _buerste() {
    const g = this.g, k = this.kopf, z = this.geg.zahn[0]; let alt = this.treff.p, zu = 0; const a = this.akt = { u: 0, takt: dt => { const t = this.treff; if (!t) return; const d = ab(alt, t.p); alt = t.p; zu += dt; if (ab(z, t.p) > z[3] + 0.12) { if (d > 0.01 && zu > 0.1) { zu = 0; k.roete(t.p, 0.3); } return; } if (g.zahn > 0) { g.zahn = Math.max(0, g.zahn - Math.min(d, 0.25) * 0.42); this.ring = { u: 1 - g.zahn, von: 1, bis: 1 }; if (d > 0.012 && zu > 0.05) { zu = 0; this.melde({ typ: 'schrubb', p: t.p, n: t.n }); } if (g.zahn < 0.04) { g.zahn = 0; this._ende({ typ: 'perfekt', art: 'zahn', i: 0, p: z.slice(0, 3), n: [0, 0, 1] }); } } }, los: () => {} };
  }

  takt(dt) {
    this.zeit += dt; this.sperre = Math.max(0, this.sperre - dt); const g = this.g, k = this.kopf; this.bild = (this.bild || 0) + 1; if (this.strahl) { if (this.akt || this.bild % 2 === 0) this.treff = k.triff(this.strahl); } else this.treff = null;
    // Falten schlängeln sich, und vor der Nadel fliehen sie
    this.versatz.forEach((v, i) => { if (g.falte[i] < 0.1 || this.akt?.falte === i) return; const o = this.orte.falte[i]; let zu = 0.055 * Math.sin(this.zeit * 1.7 + i * 2), zv = 0.04 * Math.sin(this.zeit * 2.3 + i); if (this.w === 2 && this.treff) { const d = [0, 1, 2].map(c => o.p[c] + o.t[c] * v[0] + o.b[c] * v[1] - this.treff.p[c]), l = Math.hypot(...d); if (l < 0.34 && l > 1e-3) { const f = ((0.34 - l) / l) * 0.85; zu += (d[0] * o.t[0] + d[1] * o.t[1] + d[2] * o.t[2]) * f; zv += (d[0] * o.b[0] + d[1] * o.b[1] + d[2] * o.b[2]) * f; } } const a = 1 - Math.exp(-dt * 5); v[0] += (klemme(zu, -0.13, 0.13) - v[0]) * a; v[1] += (klemme(zv, -0.09, 0.09) - v[1]) * a; });
    if (g.maske >= DECKUNG && this.akt?.w !== 6 && g.trocken < 1) { const war = g.trocken; g.trocken = Math.min(1, g.trocken + dt / TROCKNEN); if (g.trocken >= 1 && war < 1) this.melde({ typ: 'trocken' }); }
    // Der Kunde zappelt: Wer den Punkt verliert, rutscht ab
    const an = this.akt?.anker; if (an && this.strahl && this.strahl.distanceToPoint(k.weltpunkt(an.p, an.n)) > (this.grob ? 0.23 : 0.16)) { k.roete(an.p, 0.7); this._ende({ typ: 'abgerutscht', p: an.p, n: an.n }); }
    this.akt?.takt(dt); g.taubheit(dt);
  }
}
