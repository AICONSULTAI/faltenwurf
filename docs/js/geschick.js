/* Fingerfertigkeit, rein gerechnet und ohne Grafik: eine Bahn entlangfahren, kurbeln, im Takt drücken.
   Tempo zählt in echter Zeit, egal wie flüssig das Bild läuft. Alle Orte sind Bildpunkte und kommen frisch von außen, denn der Patient atmet und die Bahn wandert mit. */
const TAU = Math.PI * 2, klemme = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

/* Eine Bahn aus Punkten. Man setzt am Ende an und zieht weiter, ohne den Rand zu berühren.
   weite: erlaubter Abstand; tempo: höchstens so viel Bahn je Sekunde; marken: Punkte, bis zu denen man zurückfällt (sonst bleibt man stehen) */
export class Bahn {
  constructor({ weite = 24, tempo = 0.6, ansatz = 46, marken = null } = {}) { this.weite = weite; this.tempo = tempo; this.ansatz = ansatz; this.marken = marken; this.u = 0; this.haelt = false; this.fertig = false; this.fehler = 0; this.summe = 0; this.mal = 0; this.flott = 0; this.abstand = 0; }
  /* Wo auf der Bahn liegt q am nächsten? Gesucht wird nur ein Stück voraus und ein wenig zurück */
  _lot(P, q, von, bis) { const n = P.length - 1; let b = null; for (let i = Math.max(0, Math.floor(von * n)); i < Math.min(n, Math.ceil(bis * n)); i++) { const p = P[i], r = P[i + 1], dx = r.x - p.x, dy = r.y - p.y, t = klemme(((q.x - p.x) * dx + (q.y - p.y) * dy) / (dx * dx + dy * dy || 1)), d = Math.hypot(p.x + dx * t - q.x, p.y + dy * t - q.y); if (!b || d < b.d) b = { d, u: (i + t) / n }; } return b; }
  ort(P, u = this.u) { const n = P.length - 1, k = klemme(u) * n, i = Math.min(n - 1, Math.floor(k)), t = k - i; return { x: P[i].x + (P[i + 1].x - P[i].x) * t, y: P[i].y + (P[i + 1].y - P[i].y) * t }; }
  setzAn(P, q) { if (this.fertig) return false; const o = this.ort(P), d = Math.hypot(o.x - q.x, o.y - q.y); this.haelt = d < this.ansatz; this.flott = 0; return this.haelt; }
  los() { this.haelt = false; }
  /* Liefert 'daneben', 'schnell', 'fertig' oder '' */
  takt(P, q, dt, eng = 1) {
    if (!this.haelt || this.fertig) return ''; const l = this._lot(P, q, this.u - 0.02, this.u + 0.16), w = this.weite * eng; this.abstand = l ? l.d / w : 0; if (!l) return '';
    if (l.d > w) return this._raus('daneben'); const vor = Math.max(0, l.u - this.u); const k = Math.exp(-dt * 9); this.flott = this.flott * k + (vor / Math.max(dt, 0.001)) * (1 - k); if (this.flott > this.tempo * 1.9 && this.flott > 0.45) return this._raus('schnell');
    if (vor > 0) { this.summe += (1 - klemme(l.d / w)) * vor; this.mal += vor; this.u = l.u; } if (this.u >= 0.992) { this.u = 1; this.fertig = true; this.haelt = false; return 'fertig'; } return '';
  }
  _raus(art) { this.haelt = false; this.fehler++; if (this.marken) { let z = 0; for (const m of this.marken) if (m <= this.u) z = m; this.u = z; } return art; }
  /* 0–1: wie genau man in der Mitte geblieben ist, Ausrutscher kosten */
  get guete() { return klemme((this.mal ? 0.12 + (this.summe / this.mal) : 0) - this.fehler * 0.12); }
}
/* Kurbeln: um die Mitte kreisen. Rückwärts und zu hastig zählt nicht */
export class Kurbel {
  constructor({ runden = 2.5, tempo = 1.7, innen = 22 } = {}) { this.soll = runden * TAU; this.tempo = tempo * TAU; this.innen = innen; this.w = 0; this.u = 0; this.flott = 0; this.fehler = 0; this.haelt = false; this.sperre = 0; }
  setzAn(m, q) { this.haelt = Math.hypot(q.x - m.x, q.y - m.y) < this.innen * 8; this.alt = Math.atan2(q.y - m.y, q.x - m.x); this.flott = 0; return this.haelt; }
  los() { this.haelt = false; }
  takt(m, q, dt) {
    this.sperre = Math.max(0, this.sperre - dt); if (!this.haelt || this.u >= 1) return ''; if (Math.hypot(q.x - m.x, q.y - m.y) < this.innen) { this.alt = null; return ''; } const w = Math.atan2(q.y - m.y, q.x - m.x); if (this.alt == null) { this.alt = w; return ''; }
    let d = w - this.alt; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; this.alt = w; this.w += d; if (d <= 0 || this.sperre) return ''; const k = Math.exp(-dt * 7); this.flott = this.flott * k + (d / Math.max(dt, 0.001)) * (1 - k); if (this.flott > this.tempo * 1.5) { this.fehler++; this.flott = 0; this.sperre = 0.5; this.u = Math.max(0, this.u - 0.08); return 'knack'; }
    this.u = Math.min(1, this.u + d / this.soll); return this.u >= 1 ? 'fertig' : '';
  }
  get guete() { return klemme(1 - this.fehler * 0.22); }
}
/* Im Takt drücken. fenster: wie viele Sekunden daneben noch zählt */
export class Takt {
  constructor({ abstand = 0.55, fenster = 0.12, treffer = 8 } = {}) { this.T = abstand; this.f = fenster; this.soll = treffer; this.t = -abstand * 2; this.n = 0; this.schlag = -1; this.fehler = 0; this.fein = 0; this.fertig = false; }
  /* 0–1: wie weit der Ring schon zu ist; bei 1 wird gedrückt */
  get phase() { const p = this.t / this.T; return p < -1 ? 0 : p - Math.floor(p); }
  takt(dt) { this.t += dt; const k = Math.floor((this.t - this.f) / this.T); if (this.t > 0 && k >= 0 && k > this.schlag && !this.fertig) { this.schlag = k; this.fehler++; this.n = Math.max(0, this.n - 1); return 'verpasst'; } return ''; }
  druck() { if (this.fertig || this.t < -this.f) return ''; const k = Math.round(this.t / this.T), d = Math.abs(this.t - k * this.T); if (k <= this.schlag || d > this.f) { this.fehler++; this.n = Math.max(0, this.n - 1); return 'daneben'; } this.schlag = k; this.n++; this.fein += 1 - d / this.f; if (this.n >= this.soll) { this.fertig = true; return 'fertig'; } return 'gut'; }
  get guete() { return klemme(0.55 + 0.45 * (this.fein / Math.max(1, this.n + this.fehler)) * 1.3 - this.fehler * 0.07); }
}
