/* Der Zustand eines Gesichts, ganz ohne Grafik: welche Makel es hat, was es wert ist, was dazukommt, wie es reist.
   Makel verschwinden nicht, sie wechseln das Gesicht: wer sauber arbeitet, bekommt von behandle() einen Wurf zurück. */
import { KUNDEN } from './konfig.js';

export const ANZAHL = { pickel: 22, haar: 9, falte: 8, fett: 5, mangel: 3, knick: 3, taub: 5 }, WARZE_AB = 17, FREI_MAX = 10;
export const saat = s => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
const klemme = (v, a, b) => (v < a ? a : v > b ? b : v), feld = n => new Array(n).fill(0);

/* Wie sehr ein Makel stört */
const GEWICHT = { pickel: 4, warze: 6, haar: 7, falte: 6, fett: 7, mangel: 7, nase: 11, ohr: 6, dreck: 10, zahn: 9, frei: 5, taub: 4 };
export const WURFARTEN = ['pickel', 'warze', 'haar', 'falte', 'fett', 'mangel', 'knick', 'zahn', 'dreck'];
export const MAKELNAME = { pickel: 'einen Pickel', warze: 'eine Warze', haar: 'ein Haarbüschel', falte: 'eine Falte', fett: 'ein Fettpolster', mangel: 'eine Delle', knick: 'einen Knick', zahn: 'Zahnbelag', dreck: 'eine Schicht Dreck' };

export class Gesicht {
  constructor() { this.pickel = feld(22); this.haar = feld(9); this.falte = feld(8); this.fett = feld(5); this.mangel = feld(3); this.knick = feld(3); this.taub = feld(5); this.dreck = 0; this.zahn = 0; this.frei = []; this.maske = 0; this.trocken = 0; }

  /* Alle in einer Runde bekommen dasselbe Gesicht */
  static neu(kunde, s) {
    const g = new Gesicht(), z = saat((s * 7919 + kunde * 104729) >>> 0); for (let i = 0; i < 6; i++) z();
    const ziehe = (n, ab, bis) => { const l = []; for (let i = ab; i < bis; i++) l.push(i); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(z() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l.slice(0, n); };
    for (const i of ziehe(6, 0, WARZE_AB)) g.pickel[i] = 0.75 + z() * 0.5; for (const i of ziehe(2, WARZE_AB, 22)) g.pickel[i] = 0.9 + z() * 0.4;
    for (const i of ziehe(3, 0, 9)) g.haar[i] = 0.85 + z() * 0.3; for (const i of ziehe(3, 0, 8)) g.falte[i] = 1; for (const i of ziehe(2, 0, 5)) g.fett[i] = 0.85 + z() * 0.3; g.mangel[Math.floor(z() * 3)] = 1;
    g.knick[0] = (z() < 0.5 ? -1 : 1) * (0.65 + z() * 0.35); g.knick[1 + Math.floor(z() * 2)] = 0.8 + z() * 0.2; g.dreck = 0.9; g.zahn = 0.9; return g;
  }

  last() {
    let s = 0; this.pickel.forEach((v, i) => { if (v > 0.05) s += i >= WARZE_AB ? GEWICHT.warze : GEWICHT.pickel; }); for (const v of this.haar) s += GEWICHT.haar * klemme(v, 0, 1); for (const v of this.falte) s += GEWICHT.falte * klemme(v, 0, 1);
    for (const v of this.fett) s += GEWICHT.fett * klemme(Math.abs(v) - 0.14, 0, 1); this.mangel.forEach((v, i) => { s += GEWICHT.mangel * klemme(v > 0 ? v - 0.14 : -v - (i ? 0.3 : 0.62), 0, 1.2); });
    s += GEWICHT.nase * klemme(Math.abs(this.knick[0]) - 0.12, 0, 1) + GEWICHT.ohr * (klemme(Math.abs(this.knick[1]) - 0.15, 0, 1) + klemme(Math.abs(this.knick[2]) - 0.15, 0, 1)) + GEWICHT.dreck * this.dreck + GEWICHT.zahn * this.zahn;
    for (const v of this.frei) s += GEWICHT.frei * klemme(Math.abs(v[3]) - 0.25, 0, 1); for (const v of this.taub) s += GEWICHT.taub * v; return s;
  }
  /* Spiegelwert 0–100 */
  wert() { return Math.round(100 * Math.exp(-this.last() / 62)); }
  makellos() { return this.last() < 1.2; }
  /* Was gibt es zu tun? */
  liste() {
    const l = [], n = (art, i, st) => l.push({ art, i, st }); this.pickel.forEach((v, i) => v > 0.05 && n(i >= WARZE_AB ? 'warze' : 'pickel', i, v)); this.haar.forEach((v, i) => v > 0.1 && n('haar', i, v)); this.falte.forEach((v, i) => v > 0.1 && n('falte', i, v)); this.fett.forEach((v, i) => v > 0.2 && n('fett', i, v));
    this.mangel.forEach((v, i) => v > 0.2 && n('mangel', i, v)); this.knick.forEach((v, i) => Math.abs(v) > 0.15 && n('knick', i, v)); if (this.zahn > 0.1) n('zahn', 0, this.zahn); if (this.dreck > 0.1) n('dreck', 0, this.dreck); return l;
  }
  /* Ein Wurf landet. Liefert { art, i } oder null, wenn dafür kein Platz mehr ist */
  nimm(art, zufall = Math.random) {
    const freie = (l, ab = 0, bis = l.length, voll = 0.3) => { const f = []; for (let i = ab; i < bis; i++) if (Math.abs(l[i]) < voll) f.push(i); return f.length ? f[Math.floor(zufall() * f.length)] : -1; }; let i;
    switch (art) {
      case 'pickel': i = freie(this.pickel, 0, WARZE_AB); if (i < 0) return null; this.pickel[i] = 0.9 + zufall() * 0.45; break;
      case 'warze': i = freie(this.pickel, WARZE_AB, 22); if (i < 0) return null; this.pickel[i] = 1 + zufall() * 0.35; break;
      case 'haar': i = freie(this.haar); if (i < 0) return null; this.haar[i] = 0.9 + zufall() * 0.3; break;
      case 'falte': i = freie(this.falte); if (i < 0) return null; this.falte[i] = 1; break;
      case 'fett': i = freie(this.fett, 0, 5, 0.5); if (i < 0) return null; this.fett[i] = klemme(this.fett[i] + 1, -0.4, 1.3); break;
      case 'mangel': i = freie(this.mangel, 0, 3, 1.7); if (i < 0) return null; this.mangel[i] = klemme(this.mangel[i] + 0.95, -1, 1.1); break;
      case 'knick': i = Math.floor(zufall() * 3); if (i === 0) this.knick[0] = klemme(this.knick[0] + (this.knick[0] >= 0 ? 0.8 : -0.8) * (Math.abs(this.knick[0]) > 0.5 ? -2 : 1), -1, 1); else this.knick[i] = 1; break;
      case 'zahn': i = 0; this.zahn = Math.min(1, this.zahn + 0.8); break;
      case 'dreck': i = 0; this.dreck = Math.min(1, this.dreck + 0.6); break;
      default: return null;
    }
    return { art, i };
  }
  taubheit(dt) { for (let i = 0; i < 5; i++) if (this.taub[i] > 0) this.taub[i] = Math.max(0, this.taub[i] - dt / 11); }

  /* ---------- Reiseformat: ein Zeichen je Zahl, zur Basis 90 ---------- */
  packe() {
    const S = new Schreiber(), v = (x, a, b) => S.z(((klemme(x, a, b) - a) / (b - a)) * 89); for (const x of this.pickel) v(x, 0, 1.5); for (const x of this.haar) v(x, 0, 1.5); for (const x of this.falte) v(x, 0, 1); for (const x of this.fett) v(x, -1, 1.5); for (const x of this.mangel) v(x, -2, 1.2); for (const x of this.knick) v(x, -1.2, 1.2); for (const x of this.taub) v(x, 0, 1);
    v(this.dreck, 0, 1); v(this.zahn, 0, 1); v(this.maske, 0, 1); v(this.trocken, 0, 1); S.z(Math.min(FREI_MAX, this.frei.length)); for (const f of this.frei.slice(0, FREI_MAX)) for (let k = 0; k < 4; k++) S.z((klemme(f[k], -2, 2) + 2) * 2000, 2); return S.s;
  }
  static lies(s) {
    const L = new Leser(s), g = new Gesicht(), v = (a, b) => a + (L.z() / 89) * (b - a), f = (n, a, b, eng = 0) => Array.from({ length: n }, () => { const x = v(a, b); return Math.abs(x) < eng ? 0 : x; });
    g.pickel = f(22, 0, 1.5); g.haar = f(9, 0, 1.5); g.falte = f(8, 0, 1); g.fett = f(5, -1, 1.5, 0.02); g.mangel = f(3, -2, 1.2, 0.02); g.knick = f(3, -1.2, 1.2, 0.02); g.taub = f(5, 0, 1); g.dreck = v(0, 1); g.zahn = v(0, 1); g.maske = v(0, 1); g.trocken = v(0, 1); const n = Math.min(FREI_MAX, L.z()); for (let i = 0; i < n; i++) g.frei.push([0, 1, 2, 3].map(() => L.z(2) / 2000 - 2)); return g;
  }
}

/* Zahlen zur Basis 90 in druckbaren Zeichen, ohne " und \, damit JSON nichts verdoppelt */
const Z = [], W = new Int8Array(128).fill(-1); for (let i = 0; i < 90; i++) { const c = 35 + i + (i >= 57 ? 1 : 0); Z.push(String.fromCharCode(c)); W[c] = i; }
const HOCH = [1, 90, 8100, 729000];
export class Schreiber { constructor() { this.s = ''; } z(v, n = 1) { v = Math.round(+v || 0); v = v < 0 ? 0 : v >= HOCH[n] ? HOCH[n] - 1 : v; for (let i = n - 1; i >= 0; i--) this.s += Z[((v / HOCH[i]) | 0) % 90]; return this; } }
export class Leser { constructor(s) { if (typeof s !== 'string') throw new Error('kein Text'); this.s = s; this.i = 0; } get ende() { return this.i >= this.s.length; } z(n = 1) { let v = 0; for (; n > 0; n--) { const w = W[this.s.charCodeAt(this.i++)] ?? -1; if (!(w >= 0)) throw new Error('kaputtes Paket'); v = v * 90 + w; } return v; } }

/* Universelle Druckregel: halten, im grünen Bereich loslassen. von/bis sind Anteile der vollen Dauer */
export const DRUCK = {
  pickel: { dauer: 1.15, von: 0.58, bis: 0.9 }, warze: { dauer: 1.9, von: 0.74, bis: 0.92 }, falte: { dauer: 0.75, von: 1, bis: 1 }, fett: { dauer: 1.5, von: 0.6, bis: 0.86 }, filler: { dauer: 1.6, von: 0.6, bis: 0.86 }, hammer: { dauer: 0.95 },
};
/* Hammer: Kraft 0–1 aus der Haltezeit, so weit rutscht die Nase */
export const hammerweg = u => 0.12 + 1.25 * u;
export const gast = i => KUNDEN[((i % KUNDEN.length) + KUNDEN.length) % KUNDEN.length];
