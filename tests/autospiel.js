/* Wird in der Seite ausgeführt: bedient die Werkzeuge so, wie es Finger täten (über _runter/_hin/_hoch), und berichtet */
(() => {
  const S = FW.spiel, warte = ms => new Promise(r => setTimeout(r, ms)), bis = async (f, ms = 9000) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return true; await warte(12); } return false; };
  const pix = p => S.b.pixel(S.kopf.weltpunkt(p.p, p.n)); const los = {}; const merk = [], alt = S._melde.bind(S); S._melde = e => { if (e.typ !== 'an' && e.typ !== 'schrubb') merk.push(e.typ + ':' + (e.art ?? '')); alt(e); };
  los.werk = async (w, nr = 0) => {
    S._waehle(w); await warte(60); const H = S.hand, z = H.ziele()[nr]; if (!z) return 'kein Ziel'; const q = pix(z), n0 = merk.length; if (w === 6 && !(S.g.trocken >= 1)) { S._runter(q.x, q.y - 120, 'touch'); const W = S.b.rz.s; for (let r = 0; r < 9; r++) for (let i = 0; i <= 8; i++) { S._hin(S.b.rz.x + (i / 8 - 0.5) * W * 1.35 * (r % 2 ? 1 : -1), S.b.rz.y - W * 0.75 + r * W * 0.2); await warte(45); if (S.g.maske > 0.8) break; } S._hoch(); await bis(() => S.g.trocken >= 1, 15000); S._runter(S.b.rz.x, S.b.rz.y, 'touch'); await warte(80); for (let i = 1; i < 9; i++) { S._hin(S.b.rz.x + i * 40, S.b.rz.y - i * 20); await warte(50); } S._hoch(); return merk.slice(n0); }
    if (w === 5) { const k = S.g.knick; const i = Math.abs(k[0]) > 0.15 ? 0 : -1; if (i === 0) q.x += Math.sign(k[0]) * 0.12 * S.b.rz.s; } S._runter(q.x, q.y, 'touch'); if (!H.akt) { S._hoch(); return 'nicht getroffen'; }
    if (w === 7) { for (let i = 0; i < 160 && H.akt; i++) { S._hin(q.x + Math.sin(i) * 50, q.y); await warte(25); } S._hoch(); return merk.slice(n0); }
    if (w === 1) { await bis(() => H.ring?.los, 6000); for (let i = 1; i < 6 && H.akt; i++) { S._hin(q.x + i * 60, q.y - i * 30); await warte(20); } await warte(100); S._hoch(); return merk.slice(n0); }
    await bis(() => { const k = H.akt?.anker; if (k) { const o = pix(k); S._hin(o.x, o.y); } return !H.akt || (H.ring && (H.ring.von >= 1 ? false : H.ring.u >= H.ring.von + 0.04)); }, 9000); S._hoch(); await warte(80); return merk.slice(n0);
  };
  setInterval(() => { if (S.vorfall && !AUTO.vorfall) S.vorfall.liste = []; }, 50); los.alle = async () => { const r = {}; for (const w of [6, 0, 1, 2, 3, 4, 5, 7]) r[w] = await los.werk(w); r.wert = S.g.wert(); return r; }; globalThis.AUTO = los; globalThis.MERK = merk;
})();
/* Die OP von Anfang bis Naht, mit ruhiger Hand und über dieselben Eingaben wie ein Finger. halt: vor diesem Schritt (oder nach dem Auftrag 'falsch') stehen bleiben */
AUTO.op = async (halt = '', eile = 0.75) => {
  const S = FW.spiel, O = S.op, K = S.kopf, warte = ms => new Promise(r => setTimeout(r, ms)), log = [], zeit = Date.now(), H = (x, y) => S._hin(x, y), R = (x, y) => S._runter(x, y, 'touch');
  const anker = () => S.b.pixel((O.art === 3 ? O.brust.innen : K.gruppe).getWorldPosition(S.b.kam.position.clone()));
  const suche = id => { const r = S.mitteR, l = [], a = anker(); let sx = 0, sy = 0; for (let y = r.y; y < r.y + r.h; y += 12) for (let x = r.x + 20; x < r.x + r.w; x += 12) { S.px = { x, y }; S.hatZeiger = true; S.strahl = S.b.strahl(x, y); if (O._treff()?.id === id) { sx += x; sy += y; l.push([x, y]); } } if (!l.length) return null; sx /= l.length; sy /= l.length; l.sort((p, q) => Math.hypot(p[0] - sx, p[1] - sy) - Math.hypot(q[0] - sx, q[1] - sy)); return { x: l[0][0] - a.x, y: l[0][1] - a.y, n: l.length }; };
  const tippe = async q => { const a = anker(); R(q.x + a.x, q.y + a.y); await warte(25); S._hoch(); await warte(60); };
  let alt = '', t0 = Date.now(); while (S.op === O && O.schritt !== 'fertig' && Date.now() - zeit < 100000) {
    if (O.schritt !== alt) { if (alt) log.push(`${alt} ${((Date.now() - t0) / 1000).toFixed(1)}s → ${O.punkte.toFixed(1)}`); alt = O.schritt; t0 = Date.now(); if (halt === alt) return log; }
    if (O.blutet) { const q = S.b.pixel(O.blutet.ort()); R(q.x, q.y); while (O.blutet) { const p = S.b.pixel(O.blutet.ort()); H(p.x, p.y); await warte(16); } S._hoch(); log.push('gestillt'); continue; }
    if (O.bahn) { const b = O.bahn; let u = b.B.u, q = b.B.ort(O._bahnpx(), u); R(q.x, q.y); let l = performance.now(); while (O.bahn === b && b.B.haelt) { const n = performance.now(); u = Math.min(1, Math.min(b.B.u + 0.05, u + ((n - l) / 1000) * b.B.tempo * eile)); l = n; q = b.B.ort(O._bahnpx(), u); H(q.x, q.y); await warte(8); } S._hoch(); await warte(40); continue; }
    if (O.kurbel) { const k = O.kurbel; let w = 0, m = O._mitte(), l = performance.now(); R(m.x + 60, m.y); while (O.kurbel === k && k.haelt) { const n = performance.now(); w += ((n - l) / 1000) * k.tempo * eile; l = n; m = O._mitte(); H(m.x + 60 * Math.cos(w), m.y + 60 * Math.sin(w)); await warte(8); } S._hoch(); continue; }
    if (O.pumpe) { const p = O.pumpe, q = S.b.pixel(O.brust.herzpunkt()), f = p.t / p.T; if (f > -0.05 && Math.round(f) > p.schlag && Math.abs(f - Math.round(f)) * p.T < p.f * 0.9) { R(q.x, q.y); S._hoch(); } await warte(6); continue; }
    if (O.schritt === 'arbeit') { const falsch = halt === 'falsch', id = falsch ? (O.art === 1 ? 'a_facialis' : O.art === 2 ? 'stirnhirn' : 'cava') : O.auftrag.id; if (falsch && O.auftrag.id === id) O.liste.push(O.liste.shift()); const q = suche(id); if (!q) { log.push('FEHLT ' + id); return log; } while (O.imSchlag || (O.ST.puls && O.herzT / O.T > 0.8) || performance.now() < (O.sperre || 0)) await warte(6); const i = O.i; await tippe(q); if (falsch) return [...log, 'blutet ' + !!O.blutet, 'Fehler ' + O.fehl]; log.push(`${id} ${O.i > i ? 'ok' : 'daneben'} (${q.n})`); await warte(120); continue; }
    await warte(16);
  }
  log.push(`${alt} ${((Date.now() - t0) / 1000).toFixed(1)}s → ${O.punkte.toFixed(1)}`, 'Stiche ' + O.stiche, 'Fehler ' + O.fehl, O.schritt, `gesamt ${((Date.now() - zeit) / 1000).toFixed(1)}s`); return log;
};
