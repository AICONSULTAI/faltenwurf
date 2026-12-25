/* Ein Kopf auf der Bühne: Netz, Augen, Zähne, Haare, Pickel, Umhang, und eine Miene, die sich federnd bewegt.
   Kopf.zeige(bild) bekommt den Zustand eines Gesichts (gesicht.js), Kopf.takt(dt) lässt ihn weich dorthin wandern. */
import * as T from './extern/three.module.min.js';
import { KUNDEN } from './konfig.js';
import { formVon, abstand, netz, backe, falle, vonVorn, normale, verform, kieferGewicht, klemme, misch, weich } from './form.js';
import * as SH from './shader.js';
import { muskelplan, stichplan, adernplan } from './anatomie.js';
import { Bau, stichGeo, dingMaterial, perueckeGeo, kramGeo, HAARFARBEN, merkeHaar } from './dinge.js';

export const N_PICKEL = 22, N_WARZE_AB = 17, N_HAAR = 9, N_FALTE = 8, N_FREI = 10, G_HAAR = N_PICKEL, G_BRAUE = N_PICKEL + N_HAAR, G_FEST = 47;
export const farbeLin = hex => new T.Color(hex);
const zufall = saat => () => { saat = (saat * 1664525 + 1013904223) >>> 0; return saat / 4294967296; };
const V3 = (a, b, c) => new T.Vector3(a, b, c);

/* ---------- Orte auf dem Kopf: aus der Form abgeleitet, damit jeder Gast seine Pickel an der richtigen Stelle hat ---------- */
function orte(F, d) {
  const [ax, ay] = F.auge, sy = F.nase.spitze[0], sz = F.nase.spitze[1], mY = F.mundY, wx = F.wange[0], ky = F.kinn[1], oben = F.schaedelY + F.schaedel[1], st = (ay + 0.3 + oben) / 2;
  const vorn = (x, y) => vonVorn(d, x, y), P = [
    [-0.42, st - 0.1], [-0.14, st + 0.06], [0.18, st], [0.46, st - 0.14], [0.02, st - 0.16], [-wx - 0.08, ay - 0.27], [wx + 0.1, ay - 0.25], [-wx + 0.06, sy - 0.22], [wx - 0.04, sy - 0.18], [-wx - 0.12, mY - 0.02], [wx + 0.12, mY + 0.05],
    [0.05, sy + 0.05], [-0.1, sy + 0.16], [-0.17, ky + 0.12], [0.16, ky + 0.04], [0.34, mY - 0.24], [-0.36, mY - 0.2], [0.3, st + 0.12], [-wx - 0.02, sy - 0.02], [0.14, sy - 0.02], [-0.04, ky + 0.02], [wx + 0.04, sy - 0.32]].map(([x, y]) => vorn(x, y));
  const ohr = s => falle(d, s * 2, F.ohr[1], F.ohr[2] + 0.1, -s, 0, 0), nl = s => ({ p: [s * F.nase.r1 * 0.5, sy - F.nase.r1 * 0.62, sz - F.nase.r1 * 0.2], n: [s * 0.15, -0.9, 0.42] });
  const H = [vorn(0, ay + 0.19 + F.brauenY), nl(-1), nl(1), ohr(-1), ohr(1), vorn(0, ky + 0.02), vorn(0, mY + 0.17), vorn(-wx - 0.1, mY + 0.12), vorn(wx + 0.1, mY + 0.12), vorn(-ax, ay + 0.24 + F.brauenY), vorn(ax, ay + 0.24 + F.brauenY)];
  const fa = (x, y, tx, ty, L, B, bogen, linien) => { const q = vorn(x, y), t = V3(tx, ty, 0), n = V3(...q.n); t.addScaledVector(n, -t.dot(n)).normalize(); return { ...q, t: t.toArray(), b: n.clone().cross(t).toArray(), L, B, bogen, linien }; };
  const FA = [fa(0, st + 0.04, 1, 0, 0.5, 0.075, 0.5, 2), fa(0, st - 0.15, 1, 0.02, 0.46, 0.07, 0.4, 2), fa(0, ay + 0.24, 0.12, 1, 0.16, 0.05, 0, 2), fa(-ax - 0.27, ay + 0.0, 1, 0.25, 0.15, 0.09, 0, 3), fa(ax + 0.27, ay + 0.0, 1, -0.25, 0.15, 0.09, 0, 3),
    fa(-F.mundB - 0.08, (sy + mY) / 2 - 0.02, 0.55, 1, 0.24, 0.05, 0.5, 1), fa(F.mundB + 0.08, (sy + mY) / 2 - 0.02, -0.55, 1, 0.24, 0.05, -0.5, 1), fa(0, mY - 0.22, 1, 0, 0.24, 0.05, -0.7, 2)];
  return { pickel: P, haar: H, falte: FA };
}

/* ---------- Kleinteile zu einem Netz zusammenfügen ---------- */
class Sammler {
  constructor() { this.p = []; this.n = []; this.w = []; this.wn = []; this.d = []; this.i = []; }
  teil(geo, m, wurzel, wn, gruppe, laenge, ton, locker) {
    const P = geo.attributes.position, N = geo.attributes.normal, ab = this.p.length / 3, v = V3(), nm = new T.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const l = laenge(v, i); v.applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.w.push(...wurzel); this.wn.push(...wn); this.d.push(gruppe, l, ton, locker); }
    const I = geo.index; for (let i = 0; i < I.count; i++) this.i.push(ab + I.getX(i));
  }
  fertig() { const g = new T.BufferGeometry(), a = (k, l, n) => g.setAttribute(k, new T.Float32BufferAttribute(l, n)); a('position', this.p, 3); a('normal', this.n, 3); a('wurzel', this.w, 3); a('wnormale', this.wn, 3); a('daten', this.d, 4); g.setIndex(this.i); return g; }
}
const aufrecht = (p, n, dreh = 0) => { const q = new T.Quaternion().setFromUnitVectors(V3(0, 1, 0), V3(...n).normalize()); return new T.Matrix4().compose(V3(...p), q.multiply(new T.Quaternion().setFromAxisAngle(V3(0, 1, 0), dreh)), V3(1, 1, 1)); };
/* Haar: dünner Schlauch, wächst entlang n und fällt dann Richtung zug */
function strang(S, p, n, zug, laenge, dick, gruppe, ton, locker) {
  const R = 5, E = 3, g = new T.BufferGeometry(), P = [], N = [], I = [], q = V3(...p), r = V3(...n).normalize(), z = V3(...zug), s = V3(), t = V3(), pos = [];
  for (let k = 0; k <= R; k++) { const u = k / R; s.crossVectors(r, Math.abs(r.y) < 0.9 ? V3(0, 1, 0) : V3(1, 0, 0)).normalize(); t.crossVectors(r, s); const rad = dick * (1 - u * 0.85); for (let e = 0; e < E; e++) { const a = (e / E) * 6.283, c = Math.cos(a), y = Math.sin(a); N.push(s.x * c + t.x * y, s.y * c + t.y * y, s.z * c + t.z * y); P.push(q.x + N.at(-3) * rad, q.y + N.at(-2) * rad, q.z + N.at(-1) * rad); pos.push(u); } q.addScaledVector(r, laenge / R); r.addScaledVector(z, 1 / R).normalize(); }
  for (let k = 0; k < R; k++) for (let e = 0; e < E; e++) { const a = k * E + e, b = k * E + ((e + 1) % E); I.push(a, b, a + E, b, b + E, a + E); }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); S.teil(g, new T.Matrix4(), p, n, gruppe, (_, i) => pos[i], ton, locker);
}

const formen = new Map(), gebacken = new Map(), wartet = new Map(); let ofen = null, brief = 0;
/* Rechnen im Hintergrund, damit das Bild nicht stockt. Ohne Worker rechnet bauForm einfach selbst. */
function rechne(auftrag) {
  if (ofen === false) return Promise.resolve(null); if (!ofen) { const aus = () => { ofen = false; for (const f of wartet.values()) f(null); wartet.clear(); }; try { ofen = new Worker(new URL('./ofen.js', import.meta.url), { type: 'module' }); ofen.onmessage = e => { wartet.get(e.data.id)?.(e.data.d); wartet.delete(e.data.id); }; ofen.onerror = ofen.onmessageerror = aus; } catch { ofen = false; return Promise.resolve(null); } }
  return new Promise(ok => { const id = ++brief; wartet.set(id, ok); ofen.postMessage({ ...auftrag, id }); });
}
const laufend = new Map(), einmal = (k, f) => { if (!laufend.has(k)) laufend.set(k, f()); return laufend.get(k); };
export const vorbacken = (nr, fein = true) => { const k = nr + (fein ? 'f' : 'g'); return formen.has(k) ? Promise.resolve() : einmal(k, () => rechne({ art: 'kopf', nr, fein }).then(d => { if (d) gebacken.set(k, d); })); };
export const vorkaemmen = (typ, nr) => einmal('h' + typ + '.' + nr, () => rechne({ art: 'haar', typ, nr }).then(d => { if (d) merkeHaar(typ, nr, d); }));
export const formFuer = nr => formVon(KUNDEN[nr].form);
/* Alles Unveränderliche eines Gastes. fein: großes Bild, sonst für die Spiegel */
export function bauForm(nr, fein = true) {
  const k = nr + (fein ? 'f' : 'g'); if (formen.has(k)) return formen.get(k);
  const K = KUNDEN[nr], F = formVon(K.form), d = abstand(F), g0 = gebacken.get(k), m = g0 || netz(d, fein ? 0.034 : 0.055), b = g0 || backe(d, m.punkte, F), z = zufall(nr * 97 + 5); gebacken.delete(k);
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(m.punkte, 3)); geo.setAttribute('normal', new T.BufferAttribute(b.normalen, 3)); geo.setAttribute('licht', new T.BufferAttribute(b.licht, 4)); geo.setAttribute('mund', new T.BufferAttribute(b.mund, 2)); geo.setIndex(new T.BufferAttribute(m.dreiecke, 1)); geo.boundingSphere = new T.Sphere(V3(0, 0, 0), 2.4);
  const O = orte(F, d), lock = (p) => { let best = 9, l = 0; for (let i = 0; i < m.punkte.length; i += 9) { const q = Math.hypot(m.punkte[i] - p[0], m.punkte[i + 1] - p[1], m.punkte[i + 2] - p[2]); if (q < best) { best = q; l = b.licht[(i / 3) * 4 + 3]; } } return l; };
  // Pickel und Warzen
  const A = new Sammler(), hoecker = new T.SphereGeometry(1, fein ? 16 : 8, fein ? 12 : 6);
  O.pickel.forEach(({ p, n }, i) => { const warze = i >= N_WARZE_AB, r = warze ? 0.062 + z() * 0.018 : 0.056 + z() * 0.02, M = aufrecht(p, n, z() * 6), l = lock(p), g = hoecker.clone(), P = g.attributes.position;
    for (let v = 0; v < P.count; v++) { let x = P.getX(v), y = P.getY(v), q = P.getZ(v); const s = warze ? 1 + 0.16 * Math.sin(x * 9 + i) * Math.sin(y * 8 + 2) * Math.sin(q * 9 + 1) : 1, sp = warze ? 0.85 : 0.62 + 0.3 * Math.max(0, y) ** 3; P.setXYZ(v, x * r * s, y * r * sp * s, q * r * s); } g.computeVertexNormals();
    A.teil(g, M, p, n, i, v => klemme(v.y / (r * 0.9)), warze ? 1 : 0, l); });
  const H = new Sammler(), haare = (o, gruppe, anzahl, breit, hoch, laenge, dick, zug, spreiz = 0.4) => { for (let i = 0; i < anzahl; i++) { const x = o.p[0] + (z() - 0.5) * 2 * breit, y = o.p[1] + (z() - 0.5) * 2 * hoch, q = o.lose ? { p: [x, y, o.p[2] + (z() - 0.5) * breit], n: o.n } : vonVorn(d, x, y); if (o.seite) { q.p = [o.p[0], y, o.p[2] + (z() - 0.5) * 2 * breit]; q.n = o.n; } const n = q.n.map(v => v + (z() - 0.5) * spreiz); strang(H, q.p, n, zug(x - o.p[0], y - o.p[1]), laenge * (0.65 + z() * 0.7), dick * (0.8 + z() * 0.5), gruppe, z(), 0.4); } };
  const dichte = fein ? 1 : 0.5, D = fein ? 0.0075 : 0.012, [ax] = F.auge;
  haare(O.haar[0], G_HAAR, 46 * dichte, ax * 0.42, 0.05, 0.17, D, x => [x * 5, 0.5, 0]); for (const s of [1, 2]) haare({ ...O.haar[s], lose: true }, G_HAAR + s, 17 * dichte, 0.035, 0.012, 0.25, D, () => [s === 1 ? -0.3 : 0.3, -1.2, 0.2], 0.7);
  for (const s of [3, 4]) haare({ ...O.haar[s], seite: true }, G_HAAR + s, 26 * dichte, 0.07, 0.09, 0.27, D, () => [0, -0.9, 0.3], 1.1); haare(O.haar[5], G_HAAR + 5, 44 * dichte, 0.15, 0.09, 0.3, D, x => [-x * 3, -1.6, 0.3]); haare(O.haar[6], G_HAAR + 6, 46 * dichte, 0.23, 0.03, 0.15, D, x => [x * 5, -1.1, 0]);
  for (const s of [7, 8]) haare(O.haar[s], G_HAAR + s, 44 * dichte, 0.12, 0.14, 0.2, D, () => [s === 7 ? -0.5 : 0.5, -1.3, 0]);
  for (const s of [9, 10]) { const v = s === 9 ? -1 : 1; haare(O.haar[s], G_BRAUE + s - 9, 60 * dichte, 0.17, 0.028, 0.13, D * 1.05, () => [v * 2.4, 0.35, 0], 0.35); }
  // Zähne und Zunge
  const Z = new Sammler(), zg = new T.SphereGeometry(1, 10, 8), zahn = (x, unten, i) => { const mY = F.mundY, zz = F.mundZ - 0.55 * x * x - 0.105, g = zg.clone(), P = g.attributes.position; for (let v = 0; v < P.count; v++) { const e = q => Math.sign(q) * Math.abs(q) ** 0.45; P.setXYZ(v, e(P.getX(v)), e(P.getY(v)), e(P.getZ(v))); } g.computeVertexNormals();
    const s = V3(0.036 * (0.85 + z() * 0.4), 0.074 * (0.8 + z() * 0.45), 0.026), y = mY + (unten ? -0.045 : 0.035), M = new T.Matrix4().compose(V3(x, y, zz), new T.Quaternion().setFromEuler(new T.Euler(0, -x * 0.9, (z() - 0.5) * 0.45)), s); Z.teil(g, M, [x, mY + (unten ? -0.16 : 0.16), zz], [0, 0, 1], G_FEST, v => klemme(unten ? 0.5 + v.y * 0.6 : 0.5 - v.y * 0.6), i / 14, 0); };
  const nz = Math.round(F.mundB * 24); for (let i = 0; i < nz; i++) { const x = ((i + 0.5) / nz - 0.5) * F.mundB * 1.62; if (!(nr === 2 && i === 4) && !(nr === 0 && i === 1)) zahn(x, false, i); if (i % 5 !== 3) zahn(x * 0.94, true, i + 7); }
  Z.teil(new T.SphereGeometry(1, 16, 12), new T.Matrix4().compose(V3(0, F.mundY - 0.09, F.mundZ - 0.24), new T.Quaternion(), V3(F.mundB * 0.62, 0.05, 0.16)), [0, F.mundY - 0.17, F.mundZ - 0.24], [0, 0, 1], G_FEST, () => 1, -1, 0);
  const o = { nr, K, F, d, geo, orte: O, auf: A.fertig(), haar: H.fertig(), zahn: Z.fertig(), punkte: m.punkte, normalen: b.normalen, licht: b.licht, dreiecke: m.dreiecke }; formen.set(k, o); return o;
}

/* Lid: Halbkugel mit dickem Rand */
const lidGeo = (() => { let g; return () => g ??= (() => { const a = new T.SphereGeometry(1, 28, 12, 0, 6.2832, 0, Math.PI / 2), b = new T.TorusGeometry(1, 0.045, 8, 32).rotateX(Math.PI / 2), P = [], N = [], U = [], I = []; for (const q of [a, b]) { const ab = P.length / 3; P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); U.push(...q.attributes.uv.array); for (const i of q.index.array) I.push(ab + i); } const r = new T.BufferGeometry(); r.setAttribute('position', new T.Float32BufferAttribute(P, 3)); r.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); r.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); r.setIndex(I); return r; })(); })();
/* Friseurumhang mit Faltenwurf, im Satin des Spielers */
let umhangGeo; const umhang = () => umhangGeo ??= (() => {
  const S = 160, R = 22, P = [], F = [], U = [], I = []; for (let r = 0; r <= R; r++) { const v = r / R, y = -1.13 - 1.55 * v ** 1.15, rad = 0.43 + 1.25 * Math.sin(v * 1.35) ** 0.85; for (let s = 0; s <= S; s++) { const a = (s / S) * 6.2832, f = v * (0.055 * Math.sin(a * 13 + 0.8 * Math.sin(a * 3)) + 0.035 * Math.sin(a * 23 + 2)) + 0.012 * Math.sin(a * 34) * (1 - v), q = rad + f + (r === 0 ? 0.03 : 0); P.push(Math.sin(a) * q * 1.08, y + 0.05 * v * Math.sin(a * 13 + 1), Math.cos(a) * q * 0.86 - 0.12); F.push(Math.sin(a) * 0.4, -1, Math.cos(a) * 0.4); U.push(0.1 + (s / S) * 0.8, r === 0 ? 0 : 0.2 + v * 0.6); } }
  for (let r = 0; r < R; r++) for (let s = 0; s < S; s++) { const a = r * (S + 1) + s, b = a + S + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('faden', new T.Float32BufferAttribute(F, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; })();
export const umhangGeometrie = umhang;
export const stoffMaterial = (farbe, glanz = 1) => new T.ShaderMaterial({ vertexShader: SH.TUCH_V, fragmentShader: SH.TUCH_F, side: T.DoubleSide, uniforms: { farbton: { value: farbeLin(farbe) }, glanz: { value: glanz }, deckkraft: { value: 1 }, vor: { value: 0 } } });

/* Feder: weich, mit Überschwingen */
class Feder { constructor(v = 0, k = 170, c = 14) { this.v = v; this.z = v; this.g = 0; this.k = k; this.c = c; } takt(dt) { this.g += ((this.z - this.v) * this.k - this.g * this.c) * dt; this.v += this.g * dt; return this.v; } }

export const leer = () => ({ pickel: new Array(N_PICKEL).fill(0), haar: new Array(N_HAAR).fill(0), falte: new Array(N_FALTE).fill(0), fett: [0, 0, 0, 0, 0], mangel: [0, 0, 0], knick: [0, 0, 0], dreck: 0, zahn: 0, frei: [], taub: [0, 0, 0, 0, 0] });

export class Kopf {
  constructor(nr, { fein = true, tuch = '#D9143F', karte = null } = {}) {
    this.form = bauForm(nr, fein); this.nr = nr; const { K, F } = this.form; this.F = F; this.fein = fein; this.gruppe = new T.Group(); this.zeit = Math.random() * 50; this.bild = leer(); this.ist = leer(); this.V = { kiefer: 0, wackel: [0, 0, 0], beulen: [] };
    this.bC = Array.from({ length: SH.BEULEN }, () => new T.Vector4()); this.bV = Array.from({ length: SH.BEULEN }, () => new T.Vector4()); this.gr = Array.from({ length: SH.GRUPPEN }, () => new T.Vector4(1, 0, 0, 0)); this.zug = V3();
    const leerTex = () => { const t = new T.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; }; this.farbe = karte?.farbe || leerTex(); this.material = karte?.material || leerTex();
    const v4 = n => Array.from({ length: n }, () => new T.Vector4()), v3 = n => Array.from({ length: n }, () => V3());
    const U = this.U = { bC: { value: this.bC }, bV: { value: this.bV }, bN: { value: 0 }, kiefer: { value: 0 }, wackel: { value: V3() }, mundY: { value: F.mundY }, zeit: { value: 0 }, dreck: { value: 0 }, trocken: { value: 0 }, nurMaske: { value: 0 }, deckkraft: { value: 1 }, haut: { value: farbeLin(K.haut) }, haut2: { value: farbeLin(K.haut2) }, lippe: { value: farbeLin(K.lippe) }, stoff: { value: farbeLin('#0E8A6E') }, maske: { value: farbeLin('#7FBF6A') }, flecken: { value: 0.75 },
      farbe: { value: this.farbe }, material: { value: this.material }, fC: { value: v4(SH.FALTEN) }, fT: { value: v3(SH.FALTEN) }, fB: { value: v3(SH.FALTEN) }, fD: { value: v4(SH.FALTEN) }, rot: { value: v4(SH.ROT) }, dreh: { value: new T.Matrix3() }, gr: { value: this.gr }, zug: { value: this.zug }, haar: { value: farbeLin(K.haar) }, gelb: { value: 0 }, op: { value: new T.Vector4() }, opG: { value: new T.Vector4(F.kinn[1] - 0.12, F.schaedelY + F.schaedel[1] * 0.86, 1.3, F.auge[1] + 0.42 + F.brauenY) }, tief: { value: 0 } };
    this.form.orte.falte.forEach((f, i) => { U.fC.value[i].set(...f.p, 0); U.fT.value[i].set(...f.t); U.fB.value[i].set(...f.b); U.fD.value[i].set(f.L, f.B * f.linien * 0.62, 0, f.bogen); });
    const mat = (v, f, extra = {}) => new T.ShaderMaterial({ vertexShader: v, fragmentShader: f, uniforms: U, ...extra }), netzE = (g, m) => { const o = new T.Mesh(g, m); o.frustumCulled = false; this.gruppe.add(o); return o; };
    this.haut = netzE(this.form.geo, mat(SH.HAUT_V, SH.HAUT_F)); this.auf = netzE(this.form.auf, mat(SH.AUF_V, SH.PICKEL_F)); this.haare = netzE(this.form.haar, mat(SH.AUF_V, SH.HAAR_F, { side: T.DoubleSide })); this.zaehne = netzE(this.form.zahn, mat(SH.AUF_V, SH.ZAHN_F));
    this.augen = [-1, 1].map(s => { const [ax, ay, az, r] = F.auge, g = new T.Group(); g.position.set(s * ax, ay, az - 0.035); g.scale.setScalar(r); this.gruppe.add(g);
      const u = { iris: { value: farbeLin(K.iris) }, stoff: U.stoff, pupille: { value: 0.45 }, adern: { value: 0.6 }, lidschatten: { value: 0 } }, ball = new T.Mesh(new T.SphereGeometry(0.985, 32, 24), new T.ShaderMaterial({ vertexShader: SH.AUGE_V, fragmentShader: SH.AUGE_F, uniforms: u })); g.add(ball);
      const lid = () => { const lu = { lokal: { value: new T.Matrix4() }, haut: U.haut, haut2: U.haut2, stoff: U.stoff, farbe: U.farbe, material: U.material }, m = new T.Mesh(lidGeo(), new T.ShaderMaterial({ vertexShader: SH.LID_V, fragmentShader: SH.LID_F, uniforms: lu, side: T.DoubleSide })); m.scale.setScalar(1.05); g.add(m); return m; };
      const nerv = new T.Mesh(new T.CylinderGeometry(0.16, 0.24, 1, 10, 1).rotateX(Math.PI / 2), dingMaterial()); { const n = nerv.geometry.attributes.position.count, c = farbeLin('#C22A3E'); nerv.geometry.setAttribute('ton', new T.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3)); nerv.geometry.setAttribute('stoffart', new T.Float32BufferAttribute(Array.from({ length: n * 2 }, (_, i) => (i % 2 ? 0 : 0.85)), 2)); } nerv.visible = false; g.add(nerv);
      return { g, ball, nerv, u, oben: lid(), unten: lid(), auf: new Feder(0.62, 260, 20), s }; });
    this.umhang = new T.Mesh(umhang(), stoffMaterial(tuch)); this.umhang.position.y = F.hals - 0.4 + (F.kinn[1] < -1 ? -0.12 : 0); this.gruppe.add(this.umhang);
    this.f = { kiefer: new Feder(0, 220, 15), mundL: new Feder(0), mundR: new Feder(0), brL: new Feder(0), brR: new Feder(0), wx: new Feder(0, 130, 6), wy: new Feder(0, 130, 6), wz: new Feder(0, 130, 6), dx: new Feder(0, 60, 11), dy: new Feder(0, 60, 11), dz: new Feder(0, 60, 11), pr: new Feder(0, 300, 18), stoss: new Feder(0, 150, 9), glubsch: new Feder(0, 90, 7) };
    this.miene = { kiefer: 0.0, mund: -0.35, braue: 0, auf: 0.62, schreck: 0 }; this.blick = V3(0, 0, 6); this.blickIst = V3(0, 0, 6); this.zwinkern = 2; this.schau = { x: 0, y: 0 }; this.greif = null; this.rotListe = []; this.redet = 0; this.anhang = {};
  }
  get welt() { return this.gruppe; }
  tuchfarbe(hex) { this.umhang.material.uniforms.farbton.value.set(hex); }
  umgebung(c) { this.U.stoff.value.copy(c); }
  zeige(bild, sofort) { this.bild = bild; if (sofort) { this.ist = JSON.parse(JSON.stringify(bild)); } }
  roete(p, st = 0.8) { this.rotListe.unshift([...p, st]); this.rotListe.length = Math.min(this.rotListe.length, SH.ROT); }
  /* Stoß: Fleisch schwappt */
  schubs(x, y, z) { this.f.wx.g += x; this.f.wy.g += y; this.f.wz.g += z; }
  /* Fester Schlag: Die Augen kommen kurz raus und schauen, was los ist */
  glubsche(st = 1) { this.f.glubsch.g += 13 * st; }
  rede(sek) { this.redet = Math.max(this.redet, sek); }

  _beulen() {
    const F = this.F, g = this.ist, L = this.V.beulen = [], b = (cx, cy, cz, r, vx, vy, vz, blas) => { if (Math.abs(vx) + Math.abs(vy) + Math.abs(vz) + Math.abs(blas) > 0.002 && L.length < SH.BEULEN) L.push([cx, cy, cz, r, vx, vy, vz, blas]); }, [ax, ay, az, ar] = F.auge, sy = F.nase.spitze[0], sz = F.nase.spitze[1], mY = F.mundY, mB = F.mundB, mZ = F.mundZ, w = F.wange, f = this.f, t = this.zeit;
    const k = g.knick; b(0, sy, sz - 0.04, 0.44, k[0] * 0.34, -Math.abs(k[0]) * 0.04, -Math.abs(k[0]) * 0.03, 0); for (const s of [0, 1]) { const v = s ? 1 : -1, o = k[1 + s]; b(v * F.ohr[0], F.ohr[1], F.ohr[2], F.ohr[3] * 1.85, v * 0.3 * o, 0.05 * o, 0.3 * o, 0.02 * o); }
    const fe = g.fett; b(0, F.kinn[1] - 0.22, 0.3, 0.6, 0, -0.03 * fe[0], 0.16 * fe[0], 0.13 * fe[0]); for (const v of [-1, 1]) b(v * 0.3, F.kinn[1] - 0.16, 0.22, 0.46, v * 0.1 * fe[0], -0.05 * fe[0], 0.1 * fe[0], 0.15 * fe[0]); for (const s of [0, 1]) { const v = s ? 1 : -1; b(v * (w[0] + 0.1), mY + 0.02, w[2] - 0.02, 0.48, v * 0.13 * fe[1 + s], -0.17 * fe[1 + s], 0.05 * fe[1 + s], 0.08 * fe[1 + s]); b(v * ax, ay - ar * 1.02, az + 0.13, 0.17, 0, -0.03 * fe[3 + s], 0.02, 0.085 * fe[3 + s]); }
    const mg = g.mangel, vo = -mg[0]; const bl = vo < 0 ? 0.18 : 1; b(0, mY + 0.07, mZ + 0.09, mB + 0.1, 0, vo < 0 ? 0.03 * vo : 0.035 * vo, 0.06 * vo, 0.085 * vo * bl); b(0, mY - 0.08, mZ + 0.08, mB + 0.08, 0, vo < 0 ? -0.03 * vo : -0.05 * vo, 0.06 * vo, 0.095 * vo * bl); for (const s of [0, 1]) b((s ? 1 : -1) * w[0], w[1] - 0.03, w[2] + 0.2, 0.34, 0, 0, 0, -0.17 * mg[1 + s]);
    for (const v of g.frei) b(v[0], v[1], v[2], 0.27, 0, 0, 0, 0.24 * v[3]);
    const l = this.schlaff || 0, ta = l ? g.taub.map((t, i) => (i === 1 || i === 3 ? Math.max(t, l) : t)) : g.taub; for (const s of [0, 1]) { const v = s ? 1 : -1, m = (s ? f.mundR : f.mundL).v * (1 - ta[2 + s]) - 0.75 * ta[2 + s]; b(v * mB * 1.02, mY, mZ - 0.02, 0.26, v * 0.055 * Math.max(0, m), 0.115 * m, -0.03 * m, 0); const q = (s ? f.brR : f.brL).v * (1 - ta[s] - ta[4]) - 0.85 * ta[s] + 1.5 * ta[4]; b(v * ax, ay + 0.27 + F.brauenY, az + 0.12, 0.3, 0, 0.1 * q, 0, 0); }
    const p = this.greif; if (p) { if (p.druck) b(...p.p, p.r || 0.2, -p.n[0] * 0.09 * f.pr.v, -p.n[1] * 0.09 * f.pr.v, -p.n[2] * 0.09 * f.pr.v, 0); if (p.zug) b(...p.p, p.zr || 0.42, p.zug[0], p.zug[1], p.zug[2], 0); }
    const st = f.stoss.v; if (Math.abs(st) > 0.01 && this.stossOrt) b(...this.stossOrt, 0.55, 0, 0, 0, 0.14 * st); return L;
  }

  takt(dt) {
    dt = Math.min(dt, 0.05); this.zeit += dt; const g = this.ist, z = this.bild, U = this.U, F = this.F, f = this.f, m = this.miene, a = 1 - Math.exp(-dt * 13), zu = (o, q, k) => { for (let i = 0; i < q.length; i++) o[i] = misch(o[i] ?? 0, q[i], k); };
    zu(g.pickel, z.pickel, 1 - Math.exp(-dt * 20)); zu(g.haar, z.haar, a); zu(g.falte, z.falte, a); zu(g.fett, z.fett, a); zu(g.mangel, z.mangel, a); zu(g.knick, z.knick, 1 - Math.exp(-dt * 24)); zu(g.taub, z.taub, a * 0.5); g.dreck = misch(g.dreck, z.dreck, a); g.zahn = misch(g.zahn, z.zahn, a);
    while (g.frei.length > z.frei.length) g.frei.pop(); z.frei.forEach((v, i) => { const o = g.frei[i] ||= [v[0], v[1], v[2], 0]; if (Math.hypot(o[0] - v[0], o[1] - v[1], o[2] - v[2]) > 0.01) { o[0] = v[0]; o[1] = v[1]; o[2] = v[2]; o[3] = 0; } o[3] = misch(o[3], v[3], a); });
    // Miene
    const S = m.schreck; if (this.redet > 0) this.redet -= dt; const rede = this.redet > 0 ? 0.05 + 0.075 * Math.abs(Math.sin(this.zeit * 13) * Math.sin(this.zeit * 7.3 + 1)) : 0;
    f.kiefer.z = Math.max(m.kiefer, rede, S * 0.13) - 0.022 * (rede || S || m.kiefer > 0.01 ? 0 : 1); f.mundL.z = f.mundR.z = m.mund - S * 0.5; f.brL.z = m.braue + S * 1.1 + 0.1 * Math.sin(this.zeit * 0.7); f.brR.z = m.braue + S * 0.9 + 0.12 * Math.sin(this.zeit * 0.9 + 2); f.pr.z = this.greif?.druck || 0; f.stoss.z = 0;
    // Kopfhaltung: folgt dem Zeiger ein wenig, Fleisch zieht nach
    f.dy.z = this.schau.x + 0.05 * Math.sin(this.zeit * 0.6); f.dx.z = this.schau.y + 0.03 * Math.sin(this.zeit * 0.83 + 1); f.dz.z = 0.03 * Math.sin(this.zeit * 0.47) + (this.schau.z || 0); const vy = f.dy.g, vx = f.dx.g; for (const k in f) f[k].takt(dt);
    this.gruppe.rotation.set(f.dx.v, f.dy.v, f.dz.v); f.wx.g -= (f.dy.g - vy) * 0.55; f.wy.g += (f.dx.g - vx) * 0.4;
    this.V.kiefer = f.kiefer.v; this.V.wackel = [klemme(f.wx.v, -0.2, 0.2), klemme(f.wy.v, -0.2, 0.2) + 0.004 * Math.sin(this.zeit * 1.7), klemme(f.wz.v, -0.2, 0.2)]; U.wackel.value.set(...this.V.wackel); U.kiefer.value = this.V.kiefer;
    const L = this._beulen(); U.bN.value = L.length; L.forEach((b, i) => { this.bC[i].set(b[0], b[1], b[2], b[3]); this.bV[i].set(b[4], b[5], b[6], b[7]); });
    U.zeit.value = this.zeit; U.dreck.value = g.dreck; U.gelb.value = g.zahn;
    for (let i = 0; i < N_FALTE; i++) { U.fC.value[i].w = g.falte[i]; const o = this.form.orte.falte[i], w = this.faltenVersatz?.[i]; U.fC.value[i].x = o.p[0] + (w ? o.t[0] * w[0] + o.b[0] * w[1] : 0); U.fC.value[i].y = o.p[1] + (w ? o.t[1] * w[0] + o.b[1] * w[1] : 0); U.fC.value[i].z = o.p[2] + (w ? o.t[2] * w[0] + o.b[2] * w[1] : 0); U.fD.value[i].z = this.zeit * 0.9 + i; }
    for (let i = 0; i < N_PICKEL; i++) { const p = this.greif?.pickel === i ? this.greif.druck || 0 : 0; this.gr[i].set(this.opAus?.pickel[i] ? 0 : g.pickel[i] * (1 + 0.55 * p), p * 0.7, p, 0); } for (let i = 0; i < N_HAAR; i++) this.gr[G_HAAR + i].set(this.opAus?.haar[i] ? 0 : g.haar[i], 0, 0, this.greif?.haar === i ? 1 : 0); for (const i of [0, 1]) this.gr[G_BRAUE + i].set(this.opAus?.haar[9 + i] ? 0 : 1, 0, 0, 0); this.gr[G_FEST].set(1, 0, 0, 0); if (this.greif?.zug) this.zug.set(...this.greif.zug).multiplyScalar(0.35);
    for (let i = 0; i < SH.ROT; i++) { const r = this.rotListe[i]; if (r) { r[3] -= dt * 0.22; U.rot.value[i].set(r[0], r[1], r[2], Math.max(0, r[3])); } else U.rot.value[i].w = 0; }
    // Augen
    this.zwinkern -= dt; const zw = this.zwinkern < 0.14 ? 1 : 0; if (this.zwinkern < 0) this.zwinkern = 1.6 + Math.random() * 3.6; this.blickIst.lerp(this.blick, 1 - Math.exp(-dt * 16)); const v = V3();
    this.augen.forEach((A, i) => { v.copy(this.blickIst); this.gruppe.updateMatrixWorld(); A.g.worldToLocal(v); A.ball.rotation.set(klemme(-Math.atan2(v.y, Math.max(0.6, v.z)), -0.5, 0.5), klemme(Math.atan2(v.x, Math.max(0.6, v.z)), -0.62, 0.62), 0); A.u.pupille.value = misch(A.u.pupille.value, S > 0.3 ? 0.24 : 0.46, 0.2); A.u.adern.value = 0.15 + 0.6 * klemme(g.fett[3 + i] + g.dreck * 0.5);
      const gl = Math.max(0, f.glubsch.v) * (i ? 1 : 0.55); A.ball.position.set(0, -gl * gl * 0.35, gl * 1.9); A.ball.scale.setScalar(1 + Math.min(0.12, gl * 0.1)); A.nerv.visible = gl > 0.28; if (A.nerv.visible) { A.nerv.scale.z = gl * 1.9; A.nerv.position.set(0, -gl * gl * 0.17, gl * 0.95); }
      const ta = g.taub[i]; A.auf.z = zw ? -0.1 : (m.auf + S * 0.5) * (1 - ta * 0.75) - ta * 0.1; const o = A.auf.takt(dt); A.oben.rotation.set(misch(0.42, -1.0, klemme(o, -0.1, 1.15)), 0, A.s * -0.10 * (1 - S) - A.s * 0.22 * ta); A.unten.rotation.set(Math.PI + misch(-0.38, 0.62, klemme(o * 1.1, 0, 1.1)) + 0.12 * klemme(m.mund) * (S ? 0 : -1), 0, 0); for (const l of [A.oben, A.unten]) { l.updateMatrix(); l.material.uniforms.lokal.value.multiplyMatrices(A.g.matrix, l.matrix); } });
    this.gruppe.updateMatrixWorld(); U.dreh.value.setFromMatrix4(this.gruppe.matrixWorld); this._stand = null;
  }

  /* ---------- Zeigen und Greifen ---------- */
  _verformt() { if (this._stand) return this._stand; const { punkte: P, normalen: N, licht: A } = this.griffnetz ||= bauForm(this.nr, false), o = this._puffer ||= new Float32Array(P.length), p = [0, 0, 0], n = [0, 0, 0]; for (let i = 0; i < P.length; i += 3) { p[0] = P[i]; p[1] = P[i + 1]; p[2] = P[i + 2]; n[0] = N[i]; n[1] = N[i + 1]; n[2] = N[i + 2]; const q = verform(this.F, this.V, p, n, A[(i / 3) * 4 + 3]); o[i] = q[0]; o[i + 1] = q[1]; o[i + 2] = q[2]; } return (this._stand = o); }
  /* Strahl trifft Haut: { p: Ort auf dem unverformten Kopf, n, q: Ort jetzt, t } */
  triff(strahl) {
    const inv = this.gruppe.matrixWorld.clone().invert(), o = strahl.origin.clone().applyMatrix4(inv), r = strahl.direction.clone().transformDirection(inv), Q = this._verformt(), I = this.griffnetz.dreiecke, P = this.griffnetz.punkte, N = this.griffnetz.normalen; let best = 1e9, bi = -1, bu = 0, bv = 0;
    for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ex = Q[b] - Q[a], ey = Q[b + 1] - Q[a + 1], ez = Q[b + 2] - Q[a + 2], fx = Q[c] - Q[a], fy = Q[c + 1] - Q[a + 1], fz = Q[c + 2] - Q[a + 2], hx = r.y * fz - r.z * fy, hy = r.z * fx - r.x * fz, hz = r.x * fy - r.y * fx, det = ex * hx + ey * hy + ez * hz; if (det < 1e-9) continue;
      const sx = o.x - Q[a], sy = o.y - Q[a + 1], sz = o.z - Q[a + 2], u = (sx * hx + sy * hy + sz * hz) / det; if (u < 0 || u > 1) continue; const qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex, v = (r.x * qx + r.y * qy + r.z * qz) / det; if (v < 0 || u + v > 1) continue; const t = (fx * qx + fy * qy + fz * qz) / det; if (t > 0 && t < best) { best = t; bi = i; bu = u; bv = v; } }
    if (bi < 0) return null; const a = I[bi] * 3, b = I[bi + 1] * 3, c = I[bi + 2] * 3, w = 1 - bu - bv, m = X => [0, 1, 2].map(k => X[a + k] * w + X[b + k] * bu + X[c + k] * bv); return { p: m(P), n: m(N), q: m(Q), t: best };
  }
  /* Wo liegt ein Punkt des unverformten Kopfes gerade in der Welt? */
  weltpunkt(p, n = [0, 0, 1], ab = 0) { const q = verform(this.F, this.V, p, n, 0.4); return V3(q[0] + n[0] * ab, q[1] + n[1] * ab, q[2] + n[2] * ab).applyMatrix4(this.gruppe.matrixWorld); }
  weltrichtung(n) { return V3(...n).transformDirection(this.gruppe.matrixWorld); }
  /* Perücke, Haarfarbe und Kram aufsetzen: { h, hf, k: [] } */
  putze({ h = 0, hf = 0, k = [] } = {}) {
    const s = h + '|' + hf + '|' + k.join(); if (this.putzStand === s) return; this.putzStand = s; for (const o of this.putz || []) { o.removeFromParent(); o.material.dispose(); } this.putz = []; const an = (g, ziel = this.gruppe, f) => { const o = new T.Mesh(g, dingMaterial(f)); o.material.uniforms.stoff = this.U.stoff; o.frustumCulled = false; ziel.add(o); this.putz.push(o); return o; };
    if (h) an(perueckeGeo(h, this.nr, this.F), this.gruppe, HAARFARBEN[hf % HAARFARBEN.length]); for (const i of k) if (i === 6) this.augen.forEach(A => { an(kramGeo(6, 0, this.F), A.oben).scale.x = A.s; }); else an(kramGeo(i, this.nr, this.F));
  }
  /* Operation: { art: 0 zu | 1 halbes Gesicht | 2 Schädel, offen, schnitt }. Das Fleisch darunter ist dasselbe Netz, nach innen gesetzt */
  op(o) {
    const U = this.U; if (!o || !o.art) { if (!this.opArt) return; this.opArt = 0; U.op.value.set(0, 0, 0, 0); this.opAus = null; for (const k of ['fleisch', 'deckel', 'hirn', 'fremd']) if (this[k]) this[k].visible = false; if (this.adern) for (const m of this.adern.values()) m.visible = false; for (const l of [this.augen[1].oben, this.augen[1].unten]) l.visible = true; return; }
    const { art, offen, schnitt } = o, F = this.F; if (this.opArt !== art) {
      this.opArt = art; const g = this.form.orte, R = p => (art === 1 ? p[0] > 0.02 && p[1] < U.opG.value.y && Math.atan2(p[0], p[2]) < 1.3 : p[1] > U.opG.value.w - 0.05); this.opAus = { pickel: g.pickel.map(q => R(q.p)), haar: g.haar.map(q => R(q.p)) };
      if (!this.fleisch) { const n = SH.MUSKELN, v = () => Array.from({ length: n }, () => new T.Vector4()); this.mU = { ...U, tief: { value: 0.05 }, mA: { value: v() }, mB: { value: v() }, mC: { value: v().map(q => q.set(-1, 0, 0, 0)) } }; this.fleisch = new T.Mesh(this.form.geo, new T.ShaderMaterial({ vertexShader: SH.HAUT_V, fragmentShader: SH.FLEISCH_F, uniforms: this.mU, side: T.DoubleSide })); this.fleisch.frustumCulled = false; this.gruppe.add(this.fleisch); muskelplan(this.form).forEach((m, i) => { this.mU.mA.value[i].set(...m.a, m.w0); this.mU.mB.value[i].set(...m.b, m.w1); this.mU.mC.value[i].set(m.ring ? 1 : 0, 0, 0, m.druese ? 1 : 0); }); }
      for (const c of this.mU.mC.value) { c.y = 0; c.z = 0; } this.fleisch.visible = false;
      if (art === 2 && !this.hirn) { const [a, b, c] = F.schaedel, h = U.opG.value.w; this.hirn = new T.Mesh(new T.SphereGeometry(1, 64, 48), new T.ShaderMaterial({ vertexShader: SH.HIRN_V, fragmentShader: SH.HIRN_F, uniforms: { stoff: U.stoff, puls: { value: 0 }, reiz: { value: new T.Vector4() }, dreh: U.dreh } })); this.hirn.scale.set(a * (1 - F.spitz * 0.5) - 0.085, b - 0.045, c - 0.1); this.hirn.position.set(0, F.schaedelY, -0.08); this.gruppe.add(this.hirn);
        this.deckel = new T.Mesh(this.form.geo, new T.ShaderMaterial({ vertexShader: SH.HAUT_V, fragmentShader: SH.HAUT_F, side: T.DoubleSide, uniforms: { ...U, op: { value: new T.Vector4(2, 1, 1, 1) } } })); this.deckel.frustumCulled = false; this.angel = new T.Group(); this.angel.position.set(0, h, -c * 0.92); this.deckel.position.set(0, -h, c * 0.92); this.angel.add(this.deckel); this.gruppe.add(this.angel); }
    }
    if (art === 1 && offen > 0.01 && this.fein && !this.adern) { this.adern = new Map(); for (const a of adernplan(this.form)) { const b = new Bau(); for (const w of a.wege) a.id === 'bichat' ? b.kugel(w[4], [0.1, 0.085, 0.07], a.farbe, 0.9) : b.rohr(w, a.r, a.farbe, 0.85, 0, w.length * 3, 8); const m = new T.Mesh(b.fertig(), dingMaterial()); m.material.uniforms.stoff = U.stoff; m.frustumCulled = false; this.adern.set(a.id, m); this.gruppe.add(m); } }
    U.op.value.set(art, offen, schnitt, 0); const auf = offen > 0.01; if (this.adern) for (const m of this.adern.values()) m.visible = art === 1 && offen > 0.25 && !m.userData.raus; this.fleisch.visible = auf; if (this.hirn) { this.hirn.visible = art === 2 && auf; this.deckel.visible = art === 2 && auf; this.hirn.position.y = F.schaedelY + 0.05 * offen; this.angel.rotation.x = -offen * 1.75; this.angel.position.y = U.opG.value.w + 0.35 * Math.sin(Math.min(1, offen * 1.4) * 3.14) + 0.02; } for (const l of [this.augen[1].oben, this.augen[1].unten]) l.visible = !(art === 1 && offen > 0.32);
  }
  /* Eine Struktur aufleuchten lassen (0–1) oder durchtrennen */
  zeigeTeil(id, licht, schnitt) { const i = muskelplan(this.form).findIndex(m => m.id === id), a = this.adern?.get(id); if (i >= 0 && this.mU) { const c = this.mU.mC.value[i]; c.z = licht; if (schnitt) c.y = Math.max(c.y, schnitt); } else if (a) { a.material.uniforms.mischung.value = licht * 0.55; if (schnitt && id === 'bichat') a.userData.raus = true; } }
  /* Strahl trifft Gehirn: Punkt auf der Einheitskugel */
  triffHirn(strahl) { const h = this.hirn; if (!h?.visible) return null; const inv = h.matrixWorld.clone().invert(), o = strahl.origin.clone().applyMatrix4(inv), r = strahl.origin.clone().add(strahl.direction).applyMatrix4(inv).sub(o), a = r.dot(r), b = o.dot(r), c = o.dot(o) - 1, d = b * b - a * c; if (d < 0) return null; const e = o.addScaledVector(r, (-b - Math.sqrt(d)) / a); return [e.x, e.y, e.z]; }
  hirnwelt(e) { return V3(...e).applyMatrix4(this.hirn.matrixWorld); }
  /* Stiche, die nach der OP bleiben */
  naht(art, n) { const s = art + '|' + n; if (s === this.nahtStand) return; this.nahtStand = s; for (const o of this.stiche || []) o.removeFromParent(); this.stiche = []; if (!art) return; const P = stichplan(this.form, art, this.U.opG.value); this.stichMat ||= dingMaterial(); this.stichMat.uniforms.stoff = this.U.stoff; for (const q of P.slice(0, n)) { const m = new T.Mesh(stichGeo(), this.stichMat); m.position.set(...q.p); m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V3(...q.quer), V3(...q.laengs), V3(...q.n))); m.frustumCulled = false; this.gruppe.add(m); this.stiche.push(m); } }
  weg() { this.gruppe.removeFromParent(); this.gruppe.traverse(o => o.material?.dispose?.()); }
}
export { kieferGewicht, normale, weich };
