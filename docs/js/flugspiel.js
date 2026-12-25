/* Der Ausflug mit der Kapsel: Ein Finger lenkt, ein Tippen schießt. Alle fliegen gleichzeitig dieselbe Strecke.
   flugplan.js rechnet, flugbild.js zeichnet, hier wird bedient, gejubelt und geschleimt. */
import { Flug, lage } from './flugplan.js';
import { Flugbild } from './flugbild.js';
import { FARBEN, FLUGORTE, VORLAUF, ZEITEN } from './konfig.js';
import { FREMD } from './dinge.js';
import { spiele, brumm } from './ton.js';
import { klemme } from './form.js';
import { el } from './zeichen.js';

const wahl = l => l[(Math.random() * l.length) | 0];
export class Flugspiel {
  constructor(S) {
    this.S = S; const s = S.stand; this.runde = s.r; this.F = new Flug(s.s + 17, S.stufe); this.V = S.flugbild ||= new Flugbild(S.b); this.V.richte(this.F, s.o, FARBEN[S._ich().farbe].hex); S.b.flug = this.V; this.vor = Math.max(0, VORLAUF - Math.max(0, ZEITEN.flug - S.rest())); this.zeiger = new Map(); this.lenker = null; this.tasten = 0; this.andere = new Map(); this.zahl = 9; this.schleim = 0; this.wach = false; this._leiste();
  }
  teil() { return this.F.teil(); }
  _leiste() {
    const S = this.S; S.fotoKeime ||= Flugbild.bilder().map(g => S.b.bildchen(g, '#fff', { rx: 0.12, ry: -0.25, rz: 0, px: 160 })); this.regelUI = S.fotoKeime.map((f, i) => { const wort = el('b', { text: i ? 'Schonen' : 'Schießen' }); return { e: el('div.regel' + (i ? '' : '.feind'), {}, el('img', { src: f, alt: i ? 'Lila Privatkeim' : 'Grüner Kassenkeim' }), wort), wort }; }); this.wertUI = el('b.meinwert', { text: '0' }); this.serieUI = el('span.serie', { text: 'Punkte' }); S.fuss.replaceChildren(el('div.flugleiste', {}, this.regelUI[0].e, el('div.meinstand', {}, this.wertUI, this.serieUI), this.regelUI[1].e));
    this.punkte = new Map(); const linie = el('div.strecke', { 'aria-hidden': 'true' }, el('i.linie')); for (const p of S.stand.sp) { const e = el('i.kapsel' + (p.id === S.uid ? '.ich' : ''), { stil: { '--f': FARBEN[p.farbe].hex } }); this.punkte.set(p.id, e); linie.append(e); } S.reihe.replaceChildren(linie);
  }
  /* Wo sitzt die Kapsel von id in der Leiste oben? */
  ort(id) { const r = this.punkte.get(id)?.getBoundingClientRect(); return r?.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; }
  _regel() { this.regelUI.forEach((r, i) => { const feind = i === this.F.regel; r.e.classList.toggle('feind', feind); r.wort.textContent = feind ? 'Schießen' : 'Schonen'; r.e.animate?.([{ transform: 'rotateY(90deg) scale(1.2)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' }); }); }

  /* ---------- Eingabe: mehrere Finger zugleich ---------- */
  runter(id, x, y, art) {
    const maus = art === 'mouse'; this.wach = true; if (maus) { this.zeiger.set(id, { x, y, maus }); this._lenkeMaus(x, y); this.schiess(x, y, 30); return; } const z = { x, y, x0: x, y0: y, t: performance.now() }; this.zeiger.set(id, z); if (this.lenker == null) { this.lenker = id; if (this._ziel(x, y, 50)) { this.schiess(x, y, 50); z.schoss = true; } } else this.schiess(x, y, 54);
  }
  hin(id, x, y, art) { if (art === 'mouse') { this._lenkeMaus(x, y); return; } const z = this.zeiger.get(id); if (!z) return; if (id === this.lenker) { const k = 1.55 / this.V.s; this.F.schub((x - z.x) * k, -(y - z.y) * k); } z.x = x; z.y = y; }
  hoch(id) { const z = this.zeiger.get(id); this.zeiger.delete(id); if (id !== this.lenker) return; this.lenker = [...this.zeiger].find(([, q]) => !q.maus)?.[0] ?? null; if (z && !z.schoss && performance.now() - z.t < 230 && Math.hypot(z.x - z.x0, z.y - z.y0) < 14) this.schiess(z.x, z.y, 54); }
  _lenkeMaus(x, y) { this.maus = { x, y }; if (performance.now() - this.tasten < 1800) return; const [a, b] = this.V.quer(x, y); this.F.lenke(a, b); }
  taste(k) { if (k !== ' ') return; const F = this.F; let b = null; for (const o of F.sichtbar(11)) if (o.art === 'keim' && o.z > F.z + 0.3) { const q = lage(o, F.t); if (Math.hypot(q.x - F.p.x, q.y - F.p.y) < 0.42 && (!b || o.z < b.z)) b = o; } if (this.maus && performance.now() - this.tasten > 1800) this.schiess(this.maus.x, this.maus.y, 30); else this._schuss(b, null); }
  /* Der Keim unter dem Finger: der nächste im Bild gewinnt, auch wenn es der falsche ist */
  _ziel(x, y, r) { const F = this.F, V = this.V; let b = null, bd = 1; for (const o of F.sichtbar()) { if (o.art !== 'keim' || o.z < F.z + 0.1) continue; const q = lage(o, F.t), p = V.pixel(V.welt(q.x, q.y, o.z)), d = Math.hypot(p.x - x, p.y - y) / Math.max(r, V.mass(o.z) * 0.3); if (d < bd) { bd = d; b = { o, p }; } } return b; }
  schiess(x, y, r) { const S = this.S; if (this.vor > 0) return; if (S._parade(x, y)) { spiele.schuss(); return; } const z = this._ziel(x, y, r); this._schuss(z?.o, { x, y }); }
  _schuss(o, px) {
    const S = this.S, F = this.F, V = this.V, e = F.schuss(o); if (!e) return; const [qx, qy] = px ? [px.x, px.y] : [0, 0]; let ziel; if (o) ziel = o; else { let v = V.welt(F.p.x, F.p.y, F.z + 9); if (px) { v = V.kam.position.clone().add(v.set((qx / S.b.W) * 2 - 1, 1 - (qy / S.b.H) * 2, 0.5).unproject(V.kam).sub(V.kam.position).normalize().multiplyScalar(9)); } ziel = { ziel: v }; } spiele.schuss(); brumm(6); if (e.typ === 'heiss') { S._sage('Überhitzt! Erst zielen, dann schießen.', 'boese'); spiele.daneben(); return; }
    const w = V.schiess({ ...ziel, farbe: FARBEN[S._ich().farbe].hex }), p = V.pixel(w), q = S.b.welt(p.x, p.y, 1.5); if (e.typ === 'keim') { spiele.plopp(); S.b.funken(q, { n: 20, farben: o.sorte ? ['#8F5BFF', '#C9B0FF', '#F0B429'] : ['#86D21F', '#E9FF5C', '#3F8E12'], tempo: 2.4, gross: 0.09 }); S._zaehl('keim'); this._treffer(e, p); } else if (e.typ === 'privat') { spiele.platsch(); spiele.daneben(); S.b.funken(q, { n: 24, farben: ['#F0B429', '#8F5BFF', '#fff'], tempo: 2.8, gross: 0.09 }); S.b.ruettle(0.4); brumm([40, 30, 60]); S._wortPx(p, 'Falscher Keim', 'schlecht'); S._zaehl('privat'); } else S.b.funken(q, { n: 5, farben: ['#FFD9C8'], tempo: 1, gross: 0.05 });
  }
  _treffer(e, p) { const S = this.S; if (e.reihe && e.reihe % 8 === 0) { S._wortPx(p, `${e.reihe} in Folge`, 'schwung'); spiele.schwung(); S._wirf('schleim', null, null, p); } else if (e.typ === 'keim' && e.reihe % 4 === 0) S._wortPx(p, `×${e.reihe}`, 'gut'); }
  _ereignis(e) {
    const S = this.S, F = this.F, V = this.V, o = e.o, mich = V.pixel(V.welt(F.p.x, F.p.y, F.z)), q = S.b.welt(mich.x, mich.y, 1.5);
    switch (e.typ) {
      case 'durch': spiele.durch(e.reihe); this._treffer(e, mich); break;
      case 'wand': o.rot = 1; V.zuck = 1; spiele.platsch(); spiele.bzz(); brumm([50, 30, 80]); S.b.ruettle(0.75); S.b.funken(q, { n: 22, farben: ['#FF9C8E', '#C4303A', '#F1D65A'], tempo: 2.6, gross: 0.09 }); S._wortPx(mich, wahl(['Rempler', 'Wandkontakt', 'Eng hier']), 'schlecht'); S._zaehl('wand'); break;
      case 'biss': case 'kuss': V.zuck = 1; spiele.einschlag(); brumm([40, 30, 40]); S.b.ruettle(0.5); S._fleck(1, 'schleim'); S._wortPx(mich, e.typ === 'biss' ? 'Gebissen' : 'Der war privat', 'schlecht'); break;
      case 'fund': spiele.perfekt(Math.min(6, e.reihe)); S.b.funken(q, { n: 16, farben: ['#FFE27A', '#fff'], stern: true, gross: 0.12, schwer: 0.4, tempo: 2 }); S._wortPx(mich, FREMD[o.ding % FREMD.length], 'gut'); S._zaehl('fund'); this._treffer(e, mich); break;
      case 'entwischt': S._wortPx({ x: S.b.W / 2, y: mich.y - 60 }, 'Entwischt', 'schlecht'); break;
      case 'wechsel': this._regel(); S._karte('Umgekehrt!', F.regel ? 'Jetzt Lila schießen, Grün schonen.' : 'Wieder Grün schießen, Lila schonen.', 1500); spiele.warnung(); brumm([30, 30, 30, 30, 60]); break;
      case 'ziel': { const vor = [...this.andere.values()].filter(r => r.fertig).length; S._karte(vor ? `Platz ${vor + 1}` : 'Als Erster durch', `Angekommen ${FLUGORTE[S.stand.o].hin}. ${F.wert} Punkte.`, 2600); spiele.tusch(); if (!vor) S.b.konfetti(S.b.welt(S.b.W / 2, S.b.H * 0.5, 1.3), [FARBEN[S._ich().farbe].hex, '#FFE27A', '#fff'], 70); break; }
    }
  }
  /* Der Stand der anderen kommt fünfmal je Sekunde; dazwischen wird weitergeflogen */
  _rivalen(dt) {
    const S = this.S, l = []; for (const p of S.stand.sp) { if (p.id === S.uid) continue; const v = S.teile.get('f_' + p.id); let r = this.andere.get(p.id); if (!r) this.andere.set(p.id, (r = { id: p.id, farbe: FARBEN[p.farbe].hex, z: 0, soll: 0, v: 0, x: 0, y: 0, alt: 0, seit: 0 })); r.seit += dt; if (Array.isArray(v) && v[0] === S.stand.r) { const z = (klemme(+v[1] || 0, 0, 1000) / 1000) * this.F.lang; if (z !== r.alt) { r.v = klemme((z - r.alt) / Math.max(0.12, r.seit), 0, 12); r.alt = z; r.seit = 0; } r.fertig = !!v[3]; r.tx = (+v[4] || 0) / 100; r.ty = (+v[5] || 0) / 100; } r.soll = r.alt + Math.min(0.5, r.seit) * r.v; r.z += (r.soll - r.z) * (1 - Math.exp(-dt * 7)); r.x += ((r.tx || 0) - r.x) * (1 - Math.exp(-dt * 6)); r.y += ((r.ty || 0) - r.y) * (1 - Math.exp(-dt * 6)); l.push(r); } return l;
  }
  takt(dt) {
    const S = this.S, F = this.F, V = this.V, t = S.taste; if (this.vor > 0) { this.vor -= dt; const z = Math.ceil(this.vor); if (z !== this.zahl && z <= 3) { this.zahl = z; if (z > 0) { S._kartenzahl(z); spiele.tick(false); } else { S._karteWeg(); spiele.tick(true); spiele.wurf(); } } }
    const dx = (t.has('ArrowRight') || t.has('d') ? 1 : 0) - (t.has('ArrowLeft') || t.has('a') ? 1 : 0), dy = (t.has('ArrowUp') || t.has('w') ? 1 : 0) - (t.has('ArrowDown') || t.has('s') ? 1 : 0); if (dx || dy) { this.tasten = performance.now(); const n = Math.hypot(dx, dy); F.schub((dx / n) * 2.5 * dt, (dy / n) * 2.5 * dt); }
    if (this.vor <= 0) { const E = F.takt(dt); for (const e of E) this._ereignis(e); } else { F.t += dt; const a = 1 - Math.exp(-dt * 9); F.p.x += (F.ziel.x - F.p.x) * a; F.p.y += (F.ziel.y - F.p.y) * a; }
    const R = this._rivalen(dt); V.takt(dt, S.mitteR, R); this.punkte.get(S.uid)?.style.setProperty('--u', (F.z / F.lang).toFixed(4)); for (const r of R) this.punkte.get(r.id)?.style.setProperty('--u', (r.z / F.lang).toFixed(4)); const w = F.wert; if (w !== this.wAlt) { this.wAlt = w; this.wertUI.textContent = w; } const s = F.reihe > 2 ? `${F.reihe} in Folge` : 'Punkte'; if (s !== this.sAlt) { this.sAlt = s; this.serieUI.textContent = s; }
  }
  ende() { this.S.b.flug = null; this.zeiger.clear(); }
}
