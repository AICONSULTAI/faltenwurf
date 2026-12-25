/* Zwischenfälle während der Behandlung. Art und Zeitpunkt folgen aus der Saat, also trifft es alle gleichzeitig */
import { saat } from './gesicht.js';
import { spiele, brumm } from './ton.js';
import { el } from './zeichen.js';
const ARTEN = ['niesen', 'fliegen', 'stuhl', 'licht'], FLIEGE = '<svg viewBox="-24 -20 48 40"><g class="fluegel" fill="#DDF3F5" fill-opacity=".8" stroke="#1E1118"><ellipse cx="-11" cy="-7" rx="11" ry="6" transform="rotate(24 -11 -7)"/><ellipse cx="11" cy="-7" rx="11" ry="6" transform="rotate(-24 11 -7)"/></g><ellipse cy="3" rx="7" ry="11" fill="#1E1118"/><circle cx="-4" cy="-8" r="4.4" fill="#C40F3C"/><circle cx="4" cy="-8" r="4.4" fill="#C40F3C"/></svg>';
export const plan = (s, n) => { const z = saat(s * 31 + 7), o = [...ARTEN].sort(() => z() - 0.5); return Array.from({ length: n }, (_, i) => ({ art: o[i % o.length], t: 7 + (i + 0.6 * z()) * (47 / n) })); };
export class Vorfaelle {
  constructor(S, s, n) { this.S = S; this.liste = plan(s, n); this.t = 0; this.jetzt = null; this.fliegen = []; this.rolle = 0; }
  takt(dt) {
    this.t += dt; const S = this.S, j = this.jetzt; if (!j && this.liste.length && this.t > this.liste[0].t) { this.jetzt = { ...this.liste.shift(), u: 0 }; this['an_' + this.jetzt.art](); } if (j) { j.u += dt; if (this[j.art === 'fliegen' ? 'schwarm' : j.art](j, dt)) { this.jetzt = null; this.rolle = 0; } }
    this.fliegen.forEach(f => { f.t += dt; const r = S.mitteR, x = r.x + r.w * (0.5 + 0.4 * Math.sin(f.t * 1.5 + f.a) * Math.cos(f.t * 0.6 + f.a * 2)), y = r.y + r.h * (0.45 + 0.36 * Math.sin(f.t * 1.9 + f.a * 3)); f.x = x; f.y = y; f.e.style.transform = `translate(${x}px, ${y}px) rotate(${(Math.cos(f.t * 1.7 + f.a) * 50).toFixed(0)}deg)`; });
  }
  an_niesen() { this.S._sage('Hände weg, er niest gleich!', 'boese'); this.S._rede('Ha … haaa …'); }
  niesen(j) {
    const S = this.S, K = S.kopf; K.schau.y -= 0.4 * Math.min(1, j.u / 1.5); K.miene.kiefer = 0.16; if (j.u < 1.6) return false; spiele.hatschi(); brumm([40, 20, 90]); S.b.ruettle(0.7); K.schubs(0, 9, 0); S._rede('Hatschi!'); S.b.funken(K.weltpunkt([0, K.F.mundY + 0.2, 1]), { n: 34, farben: ['#A8D62B', '#DDF0A0'], hin: { x: 0, y: -0.3, z: 1 }, tempo: 3, gross: 0.09 });
    if (S.hand.unten || S.hand.akt) { S.hand.abbruch(); S._fleck(4, 'schleim'); S._zaehl('nieser'); if (S.g.nimm('pickel')) S._sage('Volle Ladung. Und ein neuer Pickel.', 'boese'); S._dock(); } else S._sage('Gesundheit!'); return true;
  }
  an_licht() { spiele.knacks(); this.S._sage('Stromausfall. Taschenlampe an!', 'boese'); this.S.dunkelUI.classList.add('da'); }
  licht(j) { const S = this.S, p = S.px || { x: S.b.W / 2, y: S.b.H / 2 }; S.dunkelUI.style.setProperty('--x', p.x + 'px'); S.dunkelUI.style.setProperty('--y', p.y + 'px'); if (j.u < 6) return false; S.dunkelUI.classList.remove('da'); spiele.klack(); return true; }
  an_stuhl() { spiele.kurbel(); this.S._sage('Der Stuhl dreht durch!', 'boese'); }
  stuhl(j) { const st = Math.min(1, j.u, Math.max(0, 6 - j.u)); this.rolle = st; this.S.kopf.schau.z = 0.42 * st * Math.sin(j.u * 1.9); return j.u > 6 && !(this.S.kopf.schau.z = 0); }
  an_fliegen() { spiele.summ(); this.S._sage('Fliegen im OP! Antippen.', 'boese'); for (let i = 0; i < 3; i++) { const e = el('span.fliege', { html: FLIEGE }); this.S.fahne.append(e); this.fliegen.push({ e, t: 0, a: i * 2.1, x: -99, y: -99 }); } }
  fliegen_weg() { for (const f of this.fliegen) f.e.remove(); this.fliegen = []; }
  tippe(x, y) { const S = this.S, i = this.fliegen.findIndex(f => Math.hypot(f.x - x, f.y - y) < (S.grobZeiger ? 40 : 28)); if (i < 0) return false; const [f] = this.fliegen.splice(i, 1); f.e.remove(); spiele.platsch(); brumm(20); S._wortPx(f, this.fliegen.length ? 'Klatsch' : 'Alle weg', 'gut'); S._zaehl('fliege'); if (!this.fliegen.length) S._wirf('dreck', null, null, f); return true; }
  ende() { this.fliegen_weg(); this.S.dunkelUI.classList.remove('da'); if (this.S.kopf) this.S.kopf.schau.z = 0; }
  schwarm(j) {if (!this.fliegen.length) return true; if (j.u < 8) return false; this.fliegen_weg(); if (this.S.g.nimm('dreck')) this.S._sage('Zu spät: Fliegendreck.', 'boese'); this.S._dock(); return true; }
}
