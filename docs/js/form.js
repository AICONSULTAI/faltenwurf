/* Kopfformen als Abstandsfunktion (SDF) und daraus ein Netz.
   Einheiten: Kopf etwa 2 hoch, Mitte im Ursprung, Gesicht nach +z, rechts vom Betrachter +x.
   Ein Kopf ist eine weiche Verschmelzung aus Schädel, Kiefer, Wangen, Nase, Lippen, Ohren. Was sich im Spiel
   bewegt (Lippen aufspritzen, Kinn absaugen, Nase richten), verformt danach die Grafikkarte, siehe verform(). */

export const klemme = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const weich = (a, b, v) => { const t = klemme((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const misch = (a, b, t) => a + (b - a) * t;

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const kugel = (x, y, z, r) => Math.sqrt(x * x + y * y + z * z) - r;
const ei = (x, y, z, a, b, c) => { const X = x / a, Y = y / b, Z = z / c, k0 = Math.sqrt(X * X + Y * Y + Z * Z), U = X / a, V = Y / b, W = Z / c, k1 = Math.sqrt(U * U + V * V + W * W); return k1 < 1e-6 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1; };
/* Kapsel mit zwei Radien */
const kapsel = (x, y, z, ax, ay, az, bx, by, bz, ra, rb) => {
  const px = x - ax, py = y - ay, pz = z - az, dx = bx - ax, dy = by - ay, dz = bz - az, h = klemme((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz));
  return kugel(px - dx * h, py - dy * h, pz - dz * h, ra + (rb - ra) * h);
};

/* Grundform. Jeder Kunde überschreibt davon, was ihn auszeichnet (konfig.js). */
export const GRUND = {
  schaedel: [0.8, 0.86, 0.88], schaedelY: 0.32, kiefer: [0.62, 0.6, 0.62], kieferY: -0.42, kieferZ: 0.12,
  kinn: [0, -0.88, 0.42, 0.22], wange: [0.42, -0.2, 0.46, 0.28], brauen: 0.1, brauenZ: 0, brauenY: 0,
  nase: { oben: [0.2, 0.78], spitze: [-0.1, 1.05], r0: 0.09, r1: 0.17, fluegel: 0.1, hoecker: 0 },
  auge: [0.31, 0.12, 0.655, 0.2], schnauze: [0.36, 0.26, 0.26], mundY: -0.475, mundB: 0.25, mundZ: 0.8, lippe: 1,
  ohr: [0.84, 0.02, -0.06, 0.25, 0.17], hals: 0.4, spitz: 0,
};
export const formVon = f => ({ ...GRUND, ...f, nase: { ...GRUND.nase, ...f?.nase } });

/* Liefert d(x, y, z). teil: 'lippe' oder 'mund' für die Einfärbung */
export function abstand(F) {
  const [sx, sy, sz] = F.schaedel, [kx, ky, kz] = F.kiefer, [, cy, cz, cr] = F.kinn, [wx, wy, wz, wr] = F.wange, N = F.nase, [ax, ay, az, ar] = F.auge, [mx, my, mz] = F.schnauze, L = F.lippe, mY = F.mundY, mB = F.mundB, mZ = F.mundZ, [ox, oy, oz, oh, ob] = F.ohr;
  const lippen = (x, y, z) => { const q = z + 0.55 * x * x, bogen = 0.02 * Math.cos(x * 14) * (x * x < 0.05 ? 1 : 0); return Math.min(ei(x, y - (mY + 0.062 * L) + bogen, q - mZ, mB + 0.03, 0.07 * L, 0.115), ei(x, y - (mY - 0.066 * L), q - mZ + 0.01, mB - 0.01, 0.082 * L, 0.115)); };
  const spalt = (x, y, z) => { const q = z + 0.55 * x * x; return Math.min(ei(x, y - mY, q - mZ, mB, 0.026, 0.34), ei(x, y - mY, q - mZ + 0.24, mB - 0.02, 0.13, 0.17)); };
  const d = (x, y, z) => {
    const X = Math.abs(x);
    const enge = 1 + F.spitz * weich(-0.2, 1.2, y);                                    // Schädel nach oben zuspitzen oder aufblasen
    let r = ei(x * enge, y - F.schaedelY, (z + 0.08) * enge, sx, sy, sz);
    r = smin(r, ei(x, y - F.kieferY, z - F.kieferZ, kx, ky, kz), 0.3);
    r = smin(r, kugel(X * 0.8, y - cy, z - cz, cr), 0.24);
    r = smin(r, kugel(X - wx, y - wy, z - wz, wr), 0.2);
    r = smin(r, ei(x, y - mY + 0.01, z - 0.6, mx, my, mz), 0.16);
    r = smin(r, kapsel(x, y, z, 0, -0.55, -0.15, 0, -1.9, -0.28, F.hals, F.hals * 1.12), 0.22);
    r = smax(r, -kugel(X - ax, y - ay, z - az - 0.13, ar * 1.02), 0.09);                 // Augenhöhle
    r = smin(r, kapsel(X, y, z, 0.13, 0.3 + F.brauenY, 0.73 + F.brauenZ, 0.5, 0.29 + F.brauenY, 0.55 + F.brauenZ, F.brauen, F.brauen * 0.8), 0.1);
    let n = kapsel(x, y, z, 0, N.oben[0], N.oben[1] - 0.06, 0, N.spitze[0], N.spitze[1], N.r0, N.r1 * 0.9);
    n = smin(n, kugel(x, y - N.spitze[0], z - N.spitze[1], N.r1), 0.05);
    if (N.hoecker) n = smin(n, kugel(x, y - misch(N.oben[0], N.spitze[0], 0.45), z - misch(N.oben[1], N.spitze[1], 0.45) - 0.03, N.hoecker), 0.08);
    n = smin(n, kugel(X - N.r1 * 0.85, y - N.spitze[0] + N.r1 * 0.3, z - N.spitze[1] + N.r1 * 0.75, N.fluegel), 0.06);
    n = smax(n, -ei(X - N.r1 * 0.5, y - N.spitze[0] + N.r1 * 0.95, z - N.spitze[1] + N.r1 * 0.25, N.r1 * 0.3, N.r1 * 0.5, N.r1 * 0.36), 0.025);
    r = smin(r, n, 0.09);
    r = smin(r, lippen(x, y, z), 0.045);
    r = smax(r, -spalt(x, y, z), 0.022);
    const ex = X - ox, ez = z - oz, c = 0.88, s = 0.47, u = ex * c - ez * s, w = ex * s + ez * c;      // Ohr, nach außen gedreht
    let o = ei(u, y - oy, w, 0.085, oh, ob); o = smax(o, -ei(u - 0.075, y - oy - 0.02, w - 0.02, 0.07, oh * 0.68, ob * 0.62), 0.045); o = smin(o, ei(u - 0.01, y - oy + oh * 0.86, w - 0.03, 0.06, 0.08, 0.075), 0.05);
    return smin(r, o, 0.09);
  };
  d.lippen = lippen; d.spalt = spalt; return d;
}

/* Netz aus der Abstandsfunktion (Surface Nets) auf einem Gitter der Weite w. Grobe Blöcke fern der Oberfläche werden übersprungen. */
export function netz(d, w = 0.034, kasten = [-1.35, -1.75, -1.25, 1.35, 1.5, 1.5]) {
  const [x0, y0, z0, x1, y1, z1] = kasten, B = 4, g = a => Math.ceil(a / w / B) * B, nx = g(x1 - x0) + 1, ny = g(y1 - y0) + 1, nz = g(z1 - z0) + 1, nxy = nx * ny, V = new Float32Array(nxy * nz).fill(9), akt = [], halb = (B * w) / 2, weit = halb * 1.733 * 1.5;
  for (let k = 0; k < nz - 1; k += B) for (let j = 0; j < ny - 1; j += B) for (let i = 0; i < nx - 1; i += B) {
    const m = d(x0 + i * w + halb, y0 + j * w + halb, z0 + k * w + halb); if (Math.abs(m) > weit) { if (m < 0) for (let c = k; c <= k + B; c++) for (let b = j; b <= j + B; b++) for (let a = i; a <= i + B; a++) { const q = a + b * nx + c * nxy; if (V[q] === 9) V[q] = -9; } continue; }
    akt.push(i, j, k); for (let c = k; c <= k + B; c++) for (let b = j; b <= j + B; b++) for (let a = i; a <= i + B; a++) { const q = a + b * nx + c * nxy; if (V[q] === 9 || V[q] === -9) V[q] = d(x0 + a * w, y0 + b * w, z0 + c * w); }
  }
  const nr = new Map(), P = [], I = [], ecke = [0, 1, nx, nx + 1, nxy, nxy + 1, nxy + nx, nxy + nx + 1], K = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let t = 0; t < akt.length; t += 3) for (let k = akt[t + 2]; k < akt[t + 2] + B; k++) for (let j = akt[t + 1]; j < akt[t + 1] + B; j++) for (let i = akt[t]; i < akt[t] + B; i++) {
    const q = i + j * nx + k * nxy; let m = 0; for (let e = 0; e < 8; e++) if (V[q + ecke[e]] < 0) m |= 1 << e; if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0; for (const [a, b] of K) { const A = (m >> a) & 1, C = (m >> b) & 1; if (A === C) continue; const va = V[q + ecke[a]], vb = V[q + ecke[b]], u = va / (va - vb); sx += (a & 1) + ((b & 1) - (a & 1)) * u; sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * u; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * u; n++; }
    nr.set(q, P.length / 3); P.push(x0 + (i + sx / n) * w, y0 + (j + sy / n) * w, z0 + (k + sz / n) * w);
  }
  for (const [q] of nr) {
    const innen = V[q] < 0;
    for (const [a, b, c] of [[1, nx, nxy], [nx, nxy, 1], [nxy, 1, nx]]) if (innen !== V[q + a] < 0) {
      const A = nr.get(q), Bq = nr.get(q - b), C = nr.get(q - b - c), D = nr.get(q - c); if (Bq === undefined || C === undefined || D === undefined) continue;
      if (innen) I.push(A, Bq, C, A, C, D); else I.push(A, C, Bq, A, D, C);
    }
  }
  return { punkte: new Float32Array(P), dreiecke: nr.size > 65535 ? new Uint32Array(I) : new Uint16Array(I) };
}

export function normale(d, x, y, z, e = 0.006) { const a = d(x + e, y, z) - d(x - e, y, z), b = d(x, y + e, z) - d(x, y - e, z), c = d(x, y, z + e) - d(x, y, z - e), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; }

/* Von außen auf die Oberfläche fallen: Punkt und Normale für einen Ort (x, y) von vorn oder eine beliebige Richtung */
export function falle(d, ox, oy, oz, rx, ry, rz) {
  let t = 0; for (let i = 0; i < 90 && t < 6; i++) { const v = d(ox + rx * t, oy + ry * t, oz + rz * t); if (v < 0.0008) break; t += v * 0.7; }
  const p = [ox + rx * t, oy + ry * t, oz + rz * t]; return { p, n: normale(d, ...p) };
}
export const vonVorn = (d, x, y) => falle(d, x, y, 2.2, 0, 0, -1);

/* Eingebackenes Licht: Umgebungsverdeckung, Schatten des Hauptlichts, Dünnstellen (Ohren leuchten gegen das Licht) */
export const LICHT = (() => { const v = [-0.55, 0.62, 0.9], l = Math.hypot(...v); return v.map(a => a / l); })();
export function backe(d, P, F) {
  const n = P.length / 3, N = new Float32Array(P.length), A = new Float32Array(n * 4), M = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], [a, b, c] = normale(d, x, y, z); N.set([a, b, c], i * 3);
    let v = 0, g = 1; for (const h of [0.03, 0.08, 0.17, 0.32]) { v += g * Math.max(0, h - d(x + a * h, y + b * h, z + c * h)); g *= 0.62; }
    let s = 1; for (let t = 0.04; t < 1.6;) { const h = d(x + a * 0.015 + LICHT[0] * t, y + b * 0.015 + LICHT[1] * t, z + c * 0.015 + LICHT[2] * t); s = Math.min(s, 0.5 + (4.5 * h) / t); if (s < 0) { s = 0; break; } t += klemme(h, 0.03, 0.2); }
    const duenn = klemme(1 - Math.max(0, -d(x - a * 0.16, y - b * 0.16, z - c * 0.16)) / 0.09);
    const [ax, , ,] = F.auge, X = Math.abs(x), nase = weich(0.42, 0.1, Math.hypot(x, y - F.nase.spitze[0], z - F.nase.spitze[1])), ohr = weich(F.ohr[0] - 0.12, F.ohr[0] + 0.14, X), backen = weich(0.5, 0.08, Math.hypot(X - 0.45, y + 0.42, z - 0.5)), kinn = weich(0.5, 0.1, Math.hypot(x, y - F.kinn[1], z - F.kinn[2])), lip = weich(0.05, -0.01, d.lippen(x, y, z));
    const innen = weich(0.035, 0.008, Math.abs(d.spalt(x, y, z))) * weich(F.mundZ + 0.055 - 0.55 * x * x, F.mundZ - 0.01 - 0.55 * x * x, z) * (X < F.mundB + 0.03 ? 1 : 0);
    A.set([klemme(1 - v * 2.4), weich(0, 1, klemme(s)), duenn, Math.max(nase * 0.8, ohr, backen * 0.75, kinn * 0.55, lip * 0.6)], i * 4); M.set([lip * (1 - innen) * (z > F.mundZ - 0.12 ? 1 : 0), innen], i * 2);
  }
  return { normalen: N, licht: A, mund: M };
}

/* ---------- Verformung, hier und wortgleich in shader.js ---------- */
export const kieferGewicht = (F, x, y, z) => { const w = 0.03 + 0.5 * weich(0.18, 0.6, Math.abs(x)); return weich(F.mundY + w, F.mundY - w, y) * weich(-0.45, 0.45, z) * weich(-1.5, -1.0, y); };
export function verform(F, V, p, n, locker = 0) {
  const g = kieferGewicht(F, p[0], p[1], p[2]) * V.kiefer; let x = p[0], y = p[1] - g, z = p[2] - g * 0.22;
  for (const b of V.beulen) { const dx = p[0] - b[0], dy = p[1] - b[1], dz = p[2] - b[2], t = (dx * dx + dy * dy + dz * dz) / (b[3] * b[3]); if (t < 1) { const w = (1 - t) * (1 - t), q = w * b[7]; x += w * b[4] + n[0] * q; y += w * b[5] + n[1] * q; z += w * b[6] + n[2] * q; } }
  return [x + V.wackel[0] * locker, y + V.wackel[1] * locker, z + V.wackel[2] * locker];
}
