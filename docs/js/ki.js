/* Computer-Gegner: eigenes Gesicht, eigenes Tempo, und ein sehr eigener Geschmack */
import { Gesicht, saat } from './gesicht.js';
import { laenge, BASIS } from './flugplan.js';
import { VORLAUF } from './konfig.js';
/* flug: Tempo gegen eine fehlerfreie Kapsel; op: Sekunden bis zur Naht */
const STUFE = [{ von: 3.4, bis: 5.6, gut: 0.42, pariert: 0.05, flug: 0.78, fein: 0.45, op: 62 }, { von: 2.4, bis: 4.3, gut: 0.6, pariert: 0.14, flug: 0.86, fein: 0.62, op: 62 }, { von: 1.6, bis: 2.9, gut: 0.78, pariert: 0.28, flug: 0.93, fein: 0.78, op: 52 }, { von: 1.2, bis: 2.2, gut: 0.88, pariert: 0.42, flug: 0.985, fein: 0.9, op: 44 }];
export class Bot {
  constructor(id, stufe = 1, z = Math.random) { this.id = id; this.stufe = STUFE[stufe] || STUFE[1]; this.z = z; this.g = new Gesicht(); this.warte = 3; }
  neu(kunde, s) { this.g = Gesicht.neu(kunde, s); this.warte = 1.2 + this.z() * this.stufe.von; }
  /* Liefert die Würfe dieses Augenblicks: ['pickel', …] */
  takt(dt) {
    this.g.taubheit(dt); this.warte -= dt; if (this.warte > 0) return []; const S = this.stufe, z = this.z, g = this.g, l = g.liste(); this.warte = S.von + z() * (S.bis - S.von); if (!l.length) return []; const { art, i } = l[Math.floor(z() * l.length)], gut = z() < S.gut;
    if (!gut && z() < 0.35) { if (z() < 0.5) g.taub[Math.floor(z() * 5)] = 1; else if (g.frei.length < 6) g.frei.push([(z() - 0.5) * 0.9, 0.5 - z(), 0.72, z() < 0.5 ? 0.5 : -0.5]); return []; }
    if (art === 'pickel' || art === 'warze') g.pickel[i] = 0; else if (art === 'dreck' || art === 'zahn') g[art] = 0; else if (art === 'knick') g.knick[i] = gut ? 0 : g.knick[i] * -0.4; else g[art][i] = gut ? 0 : art === 'fett' || art === 'mangel' ? -0.3 : 0; return gut ? [art] : [];
  }
  /* Auch Computer fliegen: grob gerechnet, mit Remplern und guten Serien */
  flugNeu(ST) { this.flug = { t: -VORLAUF, z: 0, soll: BASIS * 1.24 * ST.flug, lang: laenge(ST), w: 0, stau: 0, serie: 0, x: 0, y: 0, ph: this.z() * 9, naechstes: 1.5, wurf: 9 + this.z() * 8 }; }
  flugTakt(dt) {
    const f = this.flug, S = this.stufe; if (!f || f.fertig) return []; f.t += dt; if (f.t < 0) return []; f.stau = Math.max(0, f.stau - dt); f.z += f.soll * S.flug * (f.stau ? 0.35 : 1) * dt; f.x = 0.5 * Math.sin(f.t * 0.9 + f.ph); f.y = 0.4 * Math.sin(f.t * 1.27 + f.ph * 2); f.naechstes -= dt; if (f.naechstes < 0) { f.naechstes = 1 + this.z() * 0.5; if (this.z() < S.fein + 0.12) { f.serie++; f.w += 1.5 * (0.6 + this.z() * 0.8); } else { f.serie = 0; f.stau = 0.7; } }
    if (f.z >= f.lang) { f.z = f.lang; f.fertig = 1; f.w += 2; } f.wurf -= dt; if (f.wurf < 0) { f.wurf = 10 + this.z() * 10; if (this.z() < S.gut) return ['schleim']; } return [];
  }
  flugTeil() { const f = this.flug; return [Math.round((f.z / f.lang) * 1000), Math.min(45, Math.round(f.w)), f.fertig || 0, Math.round(f.x * 100), Math.round(f.y * 100)]; }
  /* Auch Computer operieren: Schnitt, drei Aufträge, Ziehen (oder Kissen und Herz), Naht. Jeder richtige Griff spritzt jemanden voll */
  opNeu(art = 1) { this.op = { t: 0, art, punkte: 0, i: 0, naechste: 9 + this.z() * 3, schlaff: 0, tempo: this.stufe.op / 50, zug: art === 3 ? 15 : 6 }; }
  opTakt(dt) {
    const o = this.op, S = this.stufe, z = this.z; if (!o || o.fertig) return []; o.t += dt / o.tempo; if (!o.auf && o.t > 6) { o.auf = 1; o.punkte += 9 * S.fein; }
    if (o.i < 3) { if (o.t < o.naechste) return []; o.naechste = o.t + 3.4 + z() * 3.4; if (z() < S.gut) { o.i++; o.punkte += 5 * (0.6 + 0.4 * S.fein); if (o.i === 3) o.ab = o.t; return ['blut']; } o.punkte -= 2; if (o.art === 1 && z() < 0.25) o.schlaff = 1; return []; }
    const u = o.t - o.ab; if (!o.zugDa && u > o.zug) { o.zugDa = 1; o.punkte += 9 * S.fein * (0.8 + 0.3 * z()); return ['blut']; } if (u > o.zug + 8) { o.fertig = 1; o.punkte += 12 * S.fein * (0.8 + 0.3 * z()); } return [];
  }
  opTeil() { const o = this.op, k = v => Math.round(Math.max(0, Math.min(1, v)) * 100), u = o.ab ? o.t - o.ab : 0, zu = u - o.zug, kissen = o.art === 3 ? Math.min(2, Math.floor(u / 4.2)) : 0; return [k(o.t / 5), zu > 0 ? k(1 - zu) : k((o.t - 5.5) / 1.5), zu > 1 ? Math.min(9, Math.floor((zu - 1) * 1.35)) : 0, Math.max(0, Math.min(45, Math.round(o.punkte))), o.fertig || 0, o.schlaff, kissen + (o.art === 3 && u > 9 && zu < 0 ? 4 : 0)]; }
  pariert() { return this.z() < this.stufe.pariert; }
  /* Stimmen: [Schönstes, Irrstes]. Schön ist, was glatt ist; irre ist, was viel trägt */
  stimme(andere) { if (!andere.length) return ['', '']; const w = f => { const l = andere.map(a => [a.id, Math.max(0.05, f(a)) * (0.35 + this.z())]).sort((a, b) => b[1] - a[1]); return l[0][0]; }; return [w(a => a.wert / 100), w(a => 0.3 + (a.laenge || 0) / 900 + (a.kram || 0) * 0.25)]; }
}
export { saat };
