/* Die großen OPs. Alle operieren gleichzeitig denselben Patienten: aufschneiden, die richtige Struktur finden, etwas herausziehen
   oder hineinstopfen, zunähen. Jeder Handgriff verlangt eine ruhige Hand; jeder Treffer spritzt jemandem auf die Linse. */
import * as T from './extern/three.module.min.js';
import { schnittplan, stichplan, auftraege, wasLiegtHier, trifft, hirnareal, HIRNORT, NAMEN, FOLGEN, ortVon } from './anatomie.js';
import { fremdGeo, FREMD, dingMaterial, wurfGeo } from './dinge.js';
import { Brust, OBEN, UNTEN, kissenGeo, brustfundGeo, BRUSTFUND } from './brust.js';
import { Bahn, Kurbel, Takt } from './geschick.js';
import { spiele, brabbel, schrei, brumm } from './ton.js';
import { FARBEN, KUNDEN } from './konfig.js';
import { klemme } from './form.js';
import { el } from './zeichen.js';

const abst = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), V3 = (x, y, z) => new T.Vector3(x, y, z), MARKEN = [0, 0.2, 0.4, 0.6, 0.8];
/* „ein Teelöffel“ → „den Teelöffel“ */
const den = t => t.replace(/^(eine|ein) (?=(\S+))/, (_, a, w) => (a === 'eine' ? 'die ' : /chen$/.test(w) ? 'das ' : 'den '));
/* Glatte Linie durch ein paar Punkte */
const glatt = (P, n = 44) => new T.CatmullRomCurve3(P).getPoints(n);
class Eingriff {
  constructor(S, art) { this.S = S; this.K = S.kopf; this.art = art; this.ST = S.stufe; this.nr = -1; this.schritt = ''; this.schnitt = 0; this.offen = 0; this.stiche = 0; this.punkte = 0; this.fehl = 0; this.i = 0; this.liste = []; this.schlaff = 0; this.herzT = 0; this.T = this.ST.puls || 0.95; this.seit = 0; this.t = 0; this.dinge = []; }
  teil() { return [Math.round(this.schnitt * 100), Math.round(this.offen * 100), this.stiche, Math.max(0, Math.round(this.punkte)), this.schritt === 'fertig' ? 1 : 0, this.schlaff, this.extra?.() || 0]; }
  get auftrag() { return this.liste[this.i]; }
  get grob() { return !!this.S.grobZeiger; }
  weiter() { this.nr++; this.bahn = this.kurbel = this.pumpe = null; this.schritt = this.plan[this.nr] || 'fertig'; this.seit = 0; this['an_' + this.schritt]?.(); if (this.schritt === 'fertig') { this.S._sage('Zu! Der Nächste bitte.'); spiele.schwung(); } this._zettel(); }
  _zettel() {
    const S = this.S, A = this.auftrag, arbeit = this.schritt === 'arbeit' && !this.blutet, [t, h] = this.blutet ? ['Finger drauf!', 'Auf die Blutung drücken und halten.'] : arbeit ? [A.text, this.hilft ? A.hilfe : ''] : this.TEXTE[this.schritt] || ['Zu', 'Alle anderen haben noch jemanden offen.'], puls = arbeit && this.ST.puls;
    this.pulsUI = puls ? el('span.pulsbar', { 'aria-hidden': 'true' }, el('i')) : null; const kopf = arbeit ? el('p.stufe', {}, el('span.punkte', { 'aria-label': `Auftrag ${this.i + 1} von ${this.liste.length}` }, this.liste.map((_, i) => el('i', { class: i < this.i ? 'voll' : i === this.i ? 'jetzt' : '' }))), this.pulsUI, puls ? el('span.pulstext', { text: 'Nur zwischen den Schlägen' }) : null) : null;
    const z = el('div.auftrag' + (this.blutet ? '.blutet' : ''), { role: 'status' }, kopf, el('b', { text: t }), el('p.hilfe', { text: h })); if (S.stand.ph === 'op') S.fuss.replaceChildren(z);
  }
  /* ---------- Bahnen: schneiden, ziehen, nähen ---------- */
  /* o: { punkte(): Weltpunkte, weite, tempo, wert, marken?, knoten?, puls?, beiZug(u, ort), beiFehler(), beiEnde(guete) } */
  neueBahn(o) { const f = this.grob ? 1 : 0.72; this.bahn = { ...o, B: new Bahn({ weite: o.weite * f * this.ST.eng, tempo: o.tempo ?? 0.55, ansatz: this.grob ? 92 : 44, marken: o.marken || MARKEN }), ab: { x: 0, y: 0 }, laut: 0 }; }
  _bahnpx() { return this.bahn.punkte().map(p => this.S.b.pixel(p)); }
  _bahnRunter() { const b = this.bahn, S = this.S, P = this._bahnpx(); if (!b.B.setzAn(P, S.px)) return false; const o = b.B.ort(P); b.ab = { x: o.x - S.px.x, y: o.y - S.px.y }; brumm(8); return true; }
  _bahntakt(dt) {
    const b = this.bahn, S = this.S, M = b.B, P = this._bahnpx(), eng = b.puls && this.ST.nr > 1 ? 1 - 0.24 * Math.exp(-(((this.herzT / this.T - 0.1) / 0.13) ** 2)) : 1, q = S.px && { x: S.px.x + b.ab.x, y: S.px.y + b.ab.y }, e = q ? M.takt(P, q, this.echt, eng) : ''; void dt; const ort = M.ort(P); b.ortPx = M.haelt && q ? q : ort;
    S.spur.bahn(P, { weite: M.weite * eng, u: M.u, gefahr: M.haelt ? M.abstand : 0, haelt: M.haelt, ziel: b.ziel, knoten: b.knoten?.(P, M.u) }); if (M.u - b.laut > 0.03) { b.laut = M.u; b.beiZug?.(M.u, S.b.welt(ort.x, ort.y, 1.2)); } else if (M.u < b.laut) b.laut = M.u; b.stand?.(M.u);
    if (e === 'fertig') { const g = M.guete; this.punkte += b.wert * g; brumm(30); S._wortPx(ort, g > 0.85 ? 'Ruhige Hand' : g > 0.6 ? 'Sauber' : 'Geht so', g > 0.6 ? 'gut' : 'schlecht'); if (g > 0.75) { spiele.perfekt(3); S._wirf('blut', null, null, ort); } b.beiEnde?.(g); this.weiter(); }
    else if (e) { this.fehl++; this.punkte -= 0.7; spiele.bzz(); brumm([50, 30, 70]); S.b.ruettle(0.5); S._wortPx(ort, e === 'schnell' ? 'Zu hastig' : 'Abgerutscht', 'schlecht'); S._zaehl('ausrutscher'); this._zuck(0.8); S._spruch('rutsch', 0.35); S.b.funken(S.b.welt(ort.x, ort.y, 1.3), { n: 14, farben: ['#C4101E', '#FFE27A'], tempo: 2, gross: 0.08 }); b.beiFehler?.(); }
  }
  /* Ein Ding, das am Ende der Bahn hängt */
  _haenge(geo, farbe, gross) { const m = new T.Mesh(geo, dingMaterial(farbe)); m.material.uniforms.stoff.value = this.S.b.umgebung; m.scale.setScalar(gross); this.S.b.vorn.add(m); this.dinge.push(m); this.ding = m; return m; }
  _haengeOrt(dt, z = 1.25) { const m = this.ding, q = this.bahn?.ortPx; if (!m || !q) return; m.position.copy(this.S.b.welt(q.x, q.y, z)); m.rotation.set(0.25 * Math.sin(this.t * 2.3), 0.5 * Math.sin(this.t * 1.7), 0.12 * Math.sin(this.t * 5)); void dt; }
  _abhaengen() { const m = this.ding; if (!m) return; m.removeFromParent(); m.material.dispose(); this.dinge = this.dinge.filter(x => x !== m); this.ding = null; }

  /* ---------- Eingabe ---------- */
  runter() { const S = this.S; this.unten = true; if (this.blutet) { this.drueckt = this._weitBlutung() < 82; return this.drueckt; } if (this.bahn) return this._bahnRunter(); if (this.kurbel) { this.kurbel.setzAn(this._mitte(), S.px); return true; } if (this.pumpe) { this._pumpstoss(); return true; } const t = this._treff(); this.start = { t, x: S.px.x, y: S.px.y }; return !!t; }
  hoch() { if (!this.unten) return; this.unten = false; this.bahn?.B.los(); this.kurbel?.los(); if (this.drueckt) { this.drueckt = false; return; } if (this.schritt === 'arbeit' && !this.S.dreht && !this.blutet) { const a = this.start, p = this.S.px; if (a) this._greife(a.t?.id && Math.hypot(a.x - p.x, a.y - p.y) < 14 ? a.t : this._treff()); } this.start = null; }

  /* ---------- Suchen und Greifen ---------- */
  get imSchlag() { const p = this.herzT / this.T; return this.ST.puls && p < [0, 0.3, 0.36, 0.42][this.ST.nr]; }
  _greife(t) {
    if (!t?.id || performance.now() < (this.sperre || 0)) return; const S = this.S, A = this.auftrag, ort = this._weltVon(t); if (!A) return; if (this.imSchlag) { this.punkte -= 1; this.fehl++; this.sperre = performance.now() + 450; spiele.platsch(); brumm([30, 20, 50]); S._wort(ort, 'Mitten im Schlag', 'schlecht'); S.b.funken(ort, { n: 12, farben: ['#C4101E', '#8E0A14'], tempo: 2.4, gross: 0.08 }); S.b.ruettle(0.3); this._zuck(0.5); this._hetz(); return; }
    if (this._stimmt(t, A)) { const p = 5 * (this.versuche ? 0.4 : this.hilft ? 0.7 : 1); this.punkte += p; S._wort(ort, A.gut, 'gut'); spiele.klack(); setTimeout(() => spiele.perfekt(this.i), 90); brumm(30); S.b.funken(ort, { n: 16, farben: ['#FFE27A', '#fff'], stern: true, gross: 0.11, schwer: 0.4, tempo: 1.8 }); S._zaehl(t.hirn ? 'op_hirn' : 'op_gut'); this._wirkung(A.id, true); S._wirf('blut', null, ort); this.i++; this.versuche = 0; this.hilft = this.ST.nr === 0; this.seit = 0; this.sperre = performance.now() + 350; if (this.i >= this.liste.length) this.weiter(); else this._zettel(); }
    else { this.versuche = (this.versuche || 0) + 1; this.hilft = true; this.punkte -= 2; this.fehl++; S._zaehl('op_falsch'); S._sage(`Das war ${NAMEN[t.id]}. ${FOLGEN[t.id]}`, 'boese'); spiele.daneben(); brumm([40, 40, 60]); this._zuck(1); schrei(KUNDEN[S.nr].stimme, 0.8); S.b.ruettle(0.4); this.sperre = performance.now() + 700; this._wirkung(t.id, false); this._hetz(); if (this._ader(t.id)) { this.blutet = { t: 0, halt: 0, ort: this._festort(t) }; spiele.blut(); } this._zettel(); }
  }
  /* Jeder Fehler treibt den Puls hoch */
  _hetz() { this.T = Math.max(0.5, this.T * 0.95); }
  _zuck(st) { this.S._schreck(st); }
  _weitBlutung() { const q = this.S.b.pixel(this.blutet.ort()), p = this.S.px; return Math.hypot(q.x - p.x, q.y - p.y); }
  _bluttakt(dt) { const b = this.blutet, S = this.S, B = S.b; b.t += dt; const p = b.ort(); if (Math.random() < dt * (this.drueckt ? 8 : 46)) B.funken(p, { n: 2, farben: ['#C4101E', '#8E0A14'], hin: { x: 0.3, y: 1, z: 0.5 }, tempo: this.drueckt ? 0.8 : 3.4 * (0.7 + 0.5 * Math.sin(b.t * 9)), gross: 0.1, dauer: 0.8 }); if (this.drueckt && this._weitBlutung() < 92) { b.halt += dt; if (b.halt > 0.9) { this.blutet = null; this.drueckt = false; S._wort(p, 'Gestillt', 'gut'); S._zaehl('blutung'); spiele.pariert(); this._zettel(); } } else { b.spritz = (b.spritz || 0) + dt; if (b.spritz > 1.3) { b.spritz = 0; this.punkte -= 0.5; S._fleck(1, 'blut'); spiele.blut(); } } }

  takt(dt) {
    const S = this.S, B = S.b, jetzt = performance.now(); this.t += dt; this.echt = Math.min(0.3, (jetzt - (this.letzt || jetzt - 16)) / 1000); this.letzt = jetzt; S.spur.leer(); this._herztakt(dt); const t = this._treff(); if (this.schritt === 'arbeit' && !this.blutet) { this.seit += dt; if (!this.hilft && this.seit > this.ST.hinweis) { this.hilft = true; this._zettel(); } } if (this.pulsUI) { this.pulsUI.style.setProperty('--p', (this.herzT / this.T).toFixed(3)); this.pulsUI.classList.toggle('schlag', !!this.imSchlag); }
    if (this.blutet) this._bluttakt(dt); else if (this.bahn) { this._bahntakt(dt); this._haengeOrt(dt); } this._eigen(dt, t); const z = this.blutet ? 'finger' : this._zeug(); if (this.zeug !== z) { this.zeug = z; B.werkzeug(9, z); } B.zeigeRinge(this.blutet ? [{ p: this.blutet.ort(), r: 0.13 }] : [], 0.95); return t;
  }
  /* Spitze des Werkzeugs, solange gezogen wird */
  get spitze() { return this.bahn?.B.haelt && this.bahn.ortPx ? this.bahn.ortPx : null; }
  _herztakt(dt) { this.herzT += dt; if (this.herzT > this.T) { this.herzT -= this.T; this.beiSchlag(); } }
  beiSchlag() { spiele.piep(this.blutet ? 1 : 0); if (this.schritt === 'arbeit' && this.ST.puls) { spiele.herz(0.8); this.S._schlagrand(); } }
  _aufraeumen() { while (this.dinge.length) { const m = this.dinge.pop(); m.removeFromParent(); m.material.dispose(); } this.S.spur.leer(); }
}

/* ---------------- Kopf: halbes Gesicht (1) oder Schädel (2) ---------------- */
export class KopfOp extends Eingriff {
  constructor(S, art, s) { super(S, art); const K = this.K, G = K.U.opG.value; this.liste = auftraege(art, s, K.form); this.linie = schnittplan(K.form, art, G); this.nahtort = stichplan(K.form, art, G); this.fremdNr = s % FREMD.length; this.hilft = this.ST.nr === 0; this.plan = ['schnitt', 'auf', 'arbeit', 'zug', 'zu', 'naht'];
    this.TEXTE = { schnitt: art === 2 ? ['Aufsägen', 'Bei der Markierung ansetzen und in der Bahn bleiben. Nicht hetzen.'] : ['Aufschneiden', 'Bei der Markierung ansetzen und in der Bahn bleiben. Nicht hetzen.'], auf: ['Aufklappen', 'Tief einatmen.'], zug: art === 2 ? [`Hol ${den(FREMD[this.fremdNr])} raus`, 'Durch die Bahn ziehen, ohne den Rand zu berühren.'] : ['Hol den Fettpfropf raus', 'Bichat-Fett. Durch die Bahn ziehen, ohne den Rand zu berühren.'], zu: ['Zuklappen', ''], naht: ['Zunähen', 'Im Zickzack durch alle Stiche fahren, ohne abzusetzen.'] }; this.weiter(); }
  /* Was liegt unter dem Zeiger? */
  _treff() { const S = this.S; if (!S.hatZeiger || !S.strahl) return null; if (this.art === 2 && this.offen > 0.8) { const e = this.K.triffHirn(S.strahl); return e ? { hirn: e, id: hirnareal(e) } : null; } const t = this.K.triff(S.strahl); return t && this.schritt === 'arbeit' ? { ...t, id: this.K.U.op.value.y > 0.5 && this._offenHier(t.p) ? wasLiegtHier(this.K.form, t.p) : null } : t; }
  _offenHier(p) { const G = this.K.U.opG.value, a = Math.atan2(p[0], Math.max(p[2], -0.2)); return a > 0.0 && a < G.z && p[1] > G.x && p[1] < G.y; }
  _weltVon(t) { return t.hirn ? this.K.hirnwelt(t.hirn) : this.K.weltpunkt(t.p, t.n, 0.1); }
  _festort(t) { return () => this.K.weltpunkt(t.p, t.n, 0.03); }
  _ader(id) { return /^[av]_/.test(id); }
  _stimmt(t, A) { const g = this.grob && this.ST.nr < 3; return t.hirn ? t.id === A.id || [[0.07, 0], [-0.07, 0], [0, 0.07], [0, -0.07]].some(([x, z]) => g && hirnareal([t.hirn[0] + x, t.hirn[1], t.hirn[2] + z]) === A.id) : trifft(this.K.form, A.id, t.p, (this.grob ? 0.058 : 0.03) * Math.min(1.1, this.ST.eng)); }
  an_schnitt() { const K = this.K, S = this.S, saege = this.art === 2; this.neueBahn({ wert: 9, weite: 24, tempo: 0.4, punkte: () => this.linie.map(q => K.weltpunkt(q.p, q.n, 0.02)), stand: u => { this.schnitt = Math.max(this.schnitt, u); }, beiZug: (u, p) => { saege ? spiele.saege() : spiele.schnitt(); S.b.funken(p, saege ? { n: 6, farben: ['#F1E6CF', '#fff', '#E2334A'], tempo: 1.7, gross: 0.055 } : { n: 3, farben: ['#C4101E'], tempo: 0.8, gross: 0.06 }); if (saege) S.b.ruettle(0.16); S._schreck(0.5); }, beiEnde: () => { this.schnitt = 1; } }); }
  an_auf() { spiele.aufklapp(); brumm(60); this.S.b.ruettle(0.4); this._zuck(1); schrei(KUNDEN[this.S.nr].stimme, 0.9); if (this.art === 2) this._fremd(); }
  an_zug() {
    const K = this.K, S = this.S, d = this.art === 2 ? (this.fremdOrt[0] > 0 ? -1 : 1) : -1, start = () => (this.art === 2 ? K.hirnwelt(this.fremdOrt) : K.weltpunkt(ortVon(K.form, 'bichat'), [0, 0, 1], 0.05)), zug = this.art === 2 ? [[0, 0], [0.04, 0.17], [0.24, 0.22], [0.33, 0.02], [0.5, -0.07], [0.66, 0.12], [0.9, 0.1]] : [[0, 0], [-0.14, 0.2], [0.02, 0.4], [0.26, 0.36], [0.34, 0.08], [0.6, -0.02], [0.9, -0.3]]; if (this.art === 2 && K.fremd) K.fremd.visible = false; else K.zeigeTeil('bichat', 0, 1); this._haenge(this.art === 2 ? fremdGeo(this.fremdNr) : wurfGeo('fett'), '#fff', this.art === 2 ? 1.05 : 0.5);
    this.neueBahn({ wert: 9, weite: 25, tempo: 0.42, puls: true, ziel: true, punkte: () => { const a = start(); return glatt(zug.map(([x, y], i) => V3(a.x + x * d, a.y + y, 1.1 + 0.02 * i))); }, beiZug: () => spiele.dehn(), beiFehler: () => { if (this.art === 2) K.hirn.material.uniforms.reiz.value.set(...this.fremdOrt, 1); }, beiEnde: () => { spiele.plopp(); const m = this.ding.position.clone(); S.b.funken(m, { n: 22, farben: this.art === 2 ? ['#FFE27A', '#fff'] : ['#F6D27A', '#FFE9A0'], stern: this.art === 2, tempo: 2.2, gross: 0.11 }); this._abhaengen(); S._zaehl('op_gut'); S._sage(this.art === 2 ? `Fundstück: ${FREMD[this.fremdNr]}.` : 'Hohle Wangen, volle Kasse.'); } });
  }
  an_naht() {
    const K = this.K, N = 7, a = this.art === 2 ? 0.13 : 0.115; this.nadeln = []; for (let i = 0; i < N; i++) { const k = (i * 8) / (N - 1), j = Math.min(7, Math.floor(k)), t = k - j, A = this.nahtort[j], B = this.nahtort[j + 1]; for (const s of i % 2 ? [1, -1] : [-1, 1]) this.nadeln.push({ p: [0, 1, 2].map(c => A.p[c] + (B.p[c] - A.p[c]) * t + (A.quer[c] + (B.quer[c] - A.quer[c]) * t) * a * s), n: A.n }); }
    this.neueBahn({ wert: 12, weite: 17, tempo: 0.3, marken: Array.from({ length: N }, (_, i) => (i * 2) / (N * 2 - 1)), punkte: () => { const W = this.nadeln.map(q => K.weltpunkt(q.p, q.n, 0.03)), o = []; W.forEach((p, i) => { if (i) for (let k = 1; k < 4; k++) o.push(W[i - 1].clone().lerp(p, k / 4)); o.push(p); }); return o; }, knoten: (P, u) => P.filter((_, i) => i % 4 === 0).map((p, i) => [p, u * (N * 2 - 1) >= i - 0.02]), stand: u => { const n = Math.min(9, Math.floor(u * 9.001)); if (n > this.stiche) { this.stiche = n; this.S._zaehl('stich'); spiele.stich(n); brumm(10); K.naht(this.art, n); K.schubs(0, 1, 0); } }, beiEnde: () => { this.stiche = 9; K.naht(this.art, 9); } });
  }
  /* Der Patient merkt, wo man drückt */
  _wirkung(id, gut) {
    const K = this.K, S = this.S, st = KUNDEN[S.nr].stimme; if (!HIRNORT[id]) K.zeigeTeil(id, 0, gut ? 1 : id === 'fett' ? 0 : 0.6); if (id === 'n_facialis') { this.schlaff = 1; K.schlaff = 1; } else if (id === 'motor_r') { K.zuckt = { s: 0, t: 1.6 }; } else if (id === 'motor_l') { K.zuckt = { s: 1, t: 1.6 }; } else if (id === 'broca') { K.rede(brabbel(st, 9, 0.5)); S._rede('Goedemorgen! Waar is de kaas?'); } else if (id === 'sensorik') { K.rede(brabbel(st + 0.2, 6, 0.8)); S._rede('Hihihi! Nicht da!'); } else if (id === 'stirnhirn') { S._rede('Ich will alles. Mit Mayo.'); K.rede(brabbel(st, 5, 0.4)); } else if (id === 'scheitel') { K.blick.set(-3, 2, 3); K.schubs(0, 0, 8); S._rede('Wo ist oben?'); } else if (id === 'fissur') { K.glubsche(1); } else if (id === 'parotis' || id === 'a_facialis') { spiele.schlurf(); } if (!gut && id !== 'n_facialis') K.schubs((Math.random() - 0.5) * 6, 3, 0);
    if (K.hirn && (HIRNORT[id] || id === 'fissur')) { const u = K.hirn.material.uniforms.reiz.value, o = HIRNORT[id]; u.set(o[0], o[1], o[2], 1); }
  }
  _zeug() { return this.schritt === 'schnitt' ? (this.art === 2 ? 'saege' : 'skalpell') : this.schritt === 'naht' ? 'nadel' : 'klemme'; }
  _eigen(dt, t) {
    const K = this.K, S = this.S; if (K.hirn) { K.hirn.material.uniforms.puls.value = Math.max(0, 1 - (this.herzT / this.T) * 3.4); const r = K.hirn.material.uniforms.reiz.value; r.w = Math.max(0, r.w - dt * 0.9); } if (this.schritt === 'auf') { this.offen = Math.min(1, this.offen + dt * 1.4); if (this.offen >= 1) this.weiter(); } else if (this.schritt === 'zu') { this.offen = Math.max(0, this.offen - dt * 1.8); if (!this.offen) { spiele.klack(); this.weiter(); } }
    // Was unter dem Zeiger liegt, leuchtet. Nach zwei Fehlern leuchtet das Gesuchte.
    if (this.art === 1 && this.offen > 0.5) { const h = this.schritt === 'arbeit' && !this.blutet && t?.id && (!this.grob || this.unten) ? t.id : ''; if (this.hell && this.hell !== h) K.zeigeTeil(this.hell, 0); if (h && h !== 'fett') K.zeigeTeil(h, 0.4); this.hell = h; if (this.versuche > 1 && this.auftrag && this.ST.nr < 3) K.zeigeTeil(this.auftrag.id, 0.75); } else if (this.art === 2 && this.versuche > 1 && this.auftrag && this.ST.nr < 3) { const o = HIRNORT[this.auftrag.id], u = K.hirn.material.uniforms.reiz.value; if (u.w < 0.3) u.set(o[0], o[1], o[2], 0.8); }
    K.op({ art: this.art, offen: this.offen, schnitt: this.schnitt }); if (K.zuckt) { K.zuckt.t -= dt; if (K.zuckt.t < 0) K.zuckt = null; } const z = this.ST.zappel, W = S.wank ||= { x: 0, y: 0 }; W.x = z * (0.06 * Math.sin(this.t * 1.15) + 0.035 * Math.sin(this.t * 2.9 + 1)); W.y = z * 0.035 * Math.sin(this.t * 1.7 + 2);
  }
  _fremd() { const K = this.K, m = (K.fremd = new T.Mesh(fremdGeo(this.fremdNr), dingMaterial())); m.material.uniforms.stoff = K.U.stoff; this.fremdOrt = [[-0.16, 0.86, 0.48], [0.22, 0.9, -0.3], [-0.5, 0.82, 0.1], [0.12, 0.94, 0.3]][this.fremdNr]; const l = Math.hypot(...this.fremdOrt); this.fremdOrt = this.fremdOrt.map(v => v / l); const h = K.hirn || (K.op({ art: 2, offen: 0.02, schnitt: 1 }), K.hirn), o = this.fremdOrt; m.position.set(o[0], o[1], o[2]); m.scale.set(0.95 / h.scale.x, 0.95 / h.scale.y, 0.95 / h.scale.z); h.add(m); }
  /* Wird die Zeit knapp, tackert die Assistenz zu */
  ende() { const K = this.K, z = this.schritt === 'fertig'; this._aufraeumen(); K.op(null); if (!z && this.schnitt > 0.3) this.S._zaehl('offen'); K.naht(this.schnitt > 0.3 ? this.art : 0, Math.max(this.stiche, 3)); if (K.adern) for (const m of K.adern.values()) m.userData.raus = false; this.S.wank = null; }
}

/* ---------------- Brust: Rippen auseinander, Kissen rein, Herz wieder an ---------------- */
export class BrustOp extends Eingriff {
  constructor(S, s) {
    super(S, 3); const f = FARBEN[S._ich().farbe].hex; this.farbe = f; this.brust = S.brustVor?.k === S.nr ? S.brustVor : new Brust(S.nr, { stoff: S.b.umgebung }); S.brustVor = null; S.b.szene.add(this.brust.gruppe); this.brust.zappel = this.ST.zappel; this.brust.zeigSperrer = false; this.brust.beiSchlag = () => this.beiSchlag(); this.brust.T = this.T; this.liste = auftraege(3, s); this.fundNr = s % BRUSTFUND.length; this.kissen = 0; this.hilft = this.ST.nr === 0; this.plan = ['schnitt', 'kurbel', 'arbeit', 'zug', 'kissen_l', 'kissen_r', 'herz', 'zu', 'naht'];
    this.TEXTE = { schnitt: ['Aufschneiden', 'Bei der Markierung ansetzen und in der Bahn bleiben. Er atmet.'], kurbel: ['Rippen auseinander', 'Kreise um die Kurbel drehen. Gleichmäßig, sonst knackt es.'], zug: [`Hol ${den(BRUSTFUND[this.fundNr])} raus`, 'Durch die Bahn ziehen, ohne den Rand zu berühren.'], kissen_l: ['Kissen rein, erste Seite', 'Dafür ist er hier. In die Tasche schieben, ohne anzuecken.'], kissen_r: ['Kissen rein, andere Seite', 'Symmetrie wird überschätzt, aber trotzdem.'], herz: ['Herzstillstand!', 'Aufs Herz drücken, genau wenn sich der Ring schließt.'], zu: ['Zuklappen', ''], naht: ['Zunähen', 'Im Zickzack durch alle Stiche fahren, ohne abzusetzen.'] };
    const K = this.K; K.umhang.visible = false; K.gruppe.scale.setScalar(0.4); K.gruppe.position.set(0, 1.36, -0.1); this.weiter();
  }
  extra() { return this.kissen + (this.brust.steht ? 4 : 0); }
  _treff() { const S = this.S; return S.hatZeiger && S.strahl && this.schritt === 'arbeit' ? this.brust.triff(S.strahl) : null; }
  _weltVon(t) { return t.p; }
  _festort(t) { const l = this.brust.herz.worldToLocal(t.p.clone()); return () => this.brust.herz.localToWorld(l.clone()); }
  _ader(id) { return /aorta|pulmonalis|cava|riva/.test(id); }
  _stimmt(t, A) { if (t.id === A.id) return true; if (!this.grob || this.ST.nr > 2) return false; const S = this.S, r = 11 * Math.min(1.2, this.ST.eng); return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, y]) => this.brust.triff(S.b.strahl(S.px.x + x * r, S.px.y + y * r))?.id === A.id); }
  _mitte() { return this.S.b.pixel(this.brust.kurbel.getWorldPosition(V3(0, 0, 0))); }
  _punkte(L) { return () => glatt(L.map(p => this.brust.haut.localToWorld(V3(...p)))); }
  runter() { super.runter(); return true; }
  an_schnitt() { const S = this.S, O = this.brust; this.neueBahn({ wert: 6, weite: 23, tempo: 0.42, punkte: () => Array.from({ length: 24 }, (_, i) => { const y = OBEN + ((UNTEN - OBEN) * i) / 23, p = O.ort(0, y, 0.01); p.x += O.sx; p.y += O.sy; return p; }), stand: u => { this.schnitt = Math.max(this.schnitt, u); }, beiZug: (u, p) => { spiele.schnitt(); S.b.funken(p, { n: 3, farben: ['#C4101E'], tempo: 0.8, gross: 0.06 }); O.U.rot.value = 0.6; S._schreck(0.5); }, beiEnde: () => { this.schnitt = 1; } }); }
  an_kurbel() { this.brust.zeigSperrer = true; this.kurbel = new Kurbel({ runden: 2 + this.ST.nr * 0.5, tempo: 1.55 + 0.1 * this.ST.nr }); spiele.klack(); }
  an_zug() { this._haenge(brustfundGeo(this.fundNr), '#fff', 0.9); this.neueBahn({ wert: 5, weite: 23, tempo: 0.4, puls: true, ziel: true, punkte: this._punkte([[-0.2, -0.48, 0.4], [-0.33, -0.28, 0.45], [-0.22, -0.02, 0.5], [-0.34, 0.24, 0.5], [-0.1, 0.42, 0.55], [0.12, 0.22, 0.6], [0.3, 0.42, 0.65], [0.66, 0.52, 0.7]]), beiZug: () => spiele.dehn(), beiFehler: () => { this.brust.stoss = 0.6; }, beiEnde: () => { spiele.plopp(); this.S.b.funken(this.ding.position, { n: 20, farben: ['#FFE27A', '#fff'], stern: true, tempo: 2.2, gross: 0.12 }); this._abhaengen(); this.S._zaehl('fund'); this.S._sage(`Fundstück: ${BRUSTFUND[this.fundNr]}.`); } }); }
  _kissen(s) { this._haenge(kissenGeo(), this.farbe, 0.8); this.neueBahn({ wert: 3, weite: 25, tempo: 0.5, puls: true, ziel: true, punkte: this._punkte([[0.78, -0.98, 0.75], [0.5, -0.84, 0.72], [0.3, -0.55, 0.68], [0.06, -0.3, 0.66], [0.14, 0.0, 0.62], [0.4, 0.06, 0.56], [0.55, 0.12, 0.5]].map(([x, y, z]) => [x * s, y, z])), stand: u => { if (this.ding) this.ding.scale.setScalar(0.8 * (1 - 0.45 * klemme((u - 0.6) / 0.4))); }, beiZug: () => spiele.dehn(), beiFehler: () => { this.brust.stoss = 0.6; }, beiEnde: () => { spiele.schlurf(); this._abhaengen(); this.kissen++; this.S._zaehl('kissen'); const k = [...this.brust.kissenZiel]; k[s < 0 ? 0 : 1] = 1; this.brust.stand({ kissen: k }); } }); }
  an_kissen_l() { this._kissen(-1); } an_kissen_r() { this._kissen(1); }
  an_herz() { const S = this.S; this.brust.steht = 1; this.pumpe = new Takt({ abstand: [0.62, 0.56, 0.52, 0.48][this.ST.nr], fenster: [0.17, 0.125, 0.1, 0.082][this.ST.nr], treffer: 8 }); spiele.linie(); brumm([200, 60, 200]); S._sage('Herzstillstand!', 'boese'); S.b.ruettle(0.5); this.K.miene.auf = 0; }
  _pumpstoss() { const S = this.S, p = this.pumpe, w = this.brust.herzpunkt(), q = S.b.pixel(w); if (Math.hypot(q.x - S.px.x, q.y - S.px.y) > 135) return; const e = p.druck(); if (!e) return; this.brust.stoss = 1; if (e === 'daneben') { spiele.daneben(); S._wort(w, p.t / p.T - Math.floor(p.t / p.T) > 0.5 ? 'Zu früh' : 'Zu spät', 'schlecht'); return; } spiele.herz(1); spiele.durch(p.n); brumm(25); S.b.ruettle(0.18); if (e === 'fertig') { this.punkte += 5 * p.guete; this.brust.steht = 0; this.brust.herzT = 0; S._zaehl('herz'); S._wort(w, 'Er lebt', 'schwung'); S._karte('Er lebt!', 'Und er hat alles mitgehört.', 1300); spiele.tusch(); S._wirf('blut', null, w); this.K.glubsche(0.8); this.weiter(); } }
  an_zu() { spiele.kurbel(); }
  an_naht() { const O = this.brust, N = 7, a = 0.125, L = []; O.zeigSperrer = false; for (let i = 0; i < N; i++) { const y = OBEN - 0.05 + ((UNTEN - OBEN + 0.1) * i) / (N - 1); for (const s of i % 2 ? [1, -1] : [-1, 1]) L.push([a * s, y]); } this.neueBahn({ wert: 5, weite: 17, tempo: 0.3, marken: Array.from({ length: N }, (_, i) => (i * 2) / (N * 2 - 1)), punkte: () => { const o = []; let v; L.forEach(([x, y], i) => { const p = O.ort(x, y, 0.02); p.x += O.sx; p.y += O.sy; if (i) for (let k = 1; k < 4; k++) o.push(v.clone().lerp(p, k / 4)); o.push(p); v = p; }); return o; }, knoten: (P, u) => P.filter((_, i) => i % 4 === 0).map((p, i) => [p, u * (N * 2 - 1) >= i - 0.02]), stand: u => { const n = Math.min(9, Math.floor(u * 9.001)); if (n > this.stiche) { this.stiche = n; this.S._zaehl('stich'); spiele.stich(n); brumm(10); } }, beiEnde: () => { this.stiche = 9; } }); }
  _wirkung(id, gut) { const O = this.brust, S = this.S, st = KUNDEN[S.nr].stimme; for (const k of O.organe.keys()) O.licht(k, 0); this.blitz = { id: O.organe.has(id) ? id : 'herz', t: 0.5 }; if (id === 'zwerchfell' || id === 'phrenicus') { S._rede('Hicks!'); this.K.rede(brabbel(st, 1, 1)); this.K.schubs(0, 5, 0); } else if (/lunge/.test(id)) { spiele.schlurf(); S._rede('Pfffff'); } else if (id === 'apex' && gut) S._rede('Ich fühl was.'); if (!gut) { O.stoss = 1; this.K.schubs(0, 4, 0); } }
  _herztakt(dt) { this.brust.T = this.T; this.herzT = this.brust.herzT; void dt; }
  _zeug() { return { schnitt: 'skalpell', naht: 'nadel', kurbel: 'finger', herz: 'finger' }[this.schritt] || 'klemme'; }
  _eigen(dt, t) {
    const S = this.S, O = this.brust, K = this.K; if (this.kurbel) { const m = this._mitte(), k = this.kurbel, u0 = k.u, e = k.takt(m, S.px || m, this.echt); O.kurbelW = -k.w; this.offen = k.u; S.spur.kurbel(m, 58, k.u, k.haelt ? k.w : null); if (Math.floor(k.u * 22) > Math.floor(u0 * 22)) { spiele.kurbel(); brumm(6); if (Math.floor(k.u * 5) > Math.floor(u0 * 5)) { spiele.knacks(); this._zuck(0.7); } } if (e === 'knack') { spiele.knacks(); spiele.bzz(); S.b.ruettle(0.6); S._wortPx(m, 'Rippe', 'schlecht'); S._zaehl('rippe'); this.fehl++; this.punkte -= 0.7; this._zuck(1); schrei(KUNDEN[S.nr].stimme, 1); } else if (e === 'fertig') { this.punkte += 3 * k.guete; this.offen = 1; spiele.aufklapp(); schrei(KUNDEN[S.nr].stimme, 0.8); this.weiter(); } }
    if (this.pumpe) { const p = this.pumpe, e = p.takt(this.echt), w = O.herzpunkt(), q = S.b.pixel(w), f = p.phase; S.spur.takt(q, 50, p.t < 0 ? 0 : f, Math.min(f, 1 - f) * p.T < p.f); if (e === 'verpasst') S._wort(w, 'Verpasst', 'schlecht'); this.linieZeit = (this.linieZeit || 0) + dt; if (this.linieZeit > 1.25) { this.linieZeit = 0; spiele.linie(); } this.seit += dt; if (this.seit > 16) { O.steht = 0; S._sage('Die Schwester hat übernommen.', 'boese'); this.weiter(); } }
    if (this.schritt === 'zu') { this.offen = Math.max(0, this.offen - dt * 1.6); if (!this.offen) { spiele.klack(); this.weiter(); } } O.stand({ offen: this.offen, schnitt: this.schnitt, stiche: this.stiche });
    const h = this.schritt === 'arbeit' && !this.blutet && t?.id && (!this.grob || this.unten) ? (O.organe.has(t.id) ? t.id : 'herz') : ''; if (this.hell && this.hell !== h) O.licht(this.hell, 0); if (h) O.licht(h, 0.35); this.hell = h; if (this.blitz) { this.blitz.t -= dt; O.licht(this.blitz.id, Math.max(0, this.blitz.t * 1.6)); if (this.blitz.t <= 0) this.blitz = null; } if (this.versuche > 1 && this.auftrag && this.schritt === 'arbeit' && this.ST.nr < 3) { const id = O.organe.has(this.auftrag.id) ? this.auftrag.id : 'herz'; O.licht(id, 0.35 + 0.25 * Math.sin(this.t * 7)); this.lichtId = id; } else if (this.lichtId) { O.licht(this.lichtId, 0); this.lichtId = ''; } O.takt(dt);
  }
  ende() { this._aufraeumen(); if (this.schritt !== 'fertig' && this.schnitt > 0.3) this.S._zaehl('offen'); const K = this.K; K.umhang.visible = true; K.gruppe.scale.setScalar(1); K.gruppe.position.set(0, 0, 0); this.brust.weg(); }
}
export const operiere = (S, art, s) => (art === 3 ? new BrustOp(S, s) : new KopfOp(S, art, s));
