/* Computer-Gegner: eigenes Gesicht, eigenes Tempo, und ein sehr eigener Geschmack */
import { Gesicht, saat } from './gesicht.js';
const STUFE = [{ von: 3.4, bis: 5.6, gut: 0.42, pariert: 0.05 }, { von: 2.4, bis: 4.3, gut: 0.6, pariert: 0.14 }, { von: 1.6, bis: 2.9, gut: 0.78, pariert: 0.28 }];
export class Bot {
  constructor(id, stufe = 1, z = Math.random) { this.id = id; this.stufe = STUFE[stufe] || STUFE[1]; this.z = z; this.g = new Gesicht(); this.warte = 3; }
  neu(kunde, s) { this.g = Gesicht.neu(kunde, s); this.warte = 1.2 + this.z() * this.stufe.von; }
  /* Liefert die Würfe dieses Augenblicks: ['pickel', …] */
  takt(dt) {
    this.g.taubheit(dt); this.warte -= dt; if (this.warte > 0) return []; const S = this.stufe, z = this.z, g = this.g, l = g.liste(); this.warte = S.von + z() * (S.bis - S.von); if (!l.length) return []; const { art, i } = l[Math.floor(z() * l.length)], gut = z() < S.gut;
    if (!gut && z() < 0.35) { if (z() < 0.5) g.taub[Math.floor(z() * 5)] = 1; else if (g.frei.length < 6) g.frei.push([(z() - 0.5) * 0.9, 0.5 - z(), 0.72, z() < 0.5 ? 0.5 : -0.5]); return []; }
    if (art === 'pickel' || art === 'warze') g.pickel[i] = 0; else if (art === 'dreck' || art === 'zahn') g[art] = 0; else if (art === 'knick') g.knick[i] = gut ? 0 : g.knick[i] * -0.4; else g[art][i] = gut ? 0 : art === 'fett' || art === 'mangel' ? -0.3 : 0; return gut ? [art] : [];
  }
  pariert() { return this.z() < this.stufe.pariert; }
  /* Stimmen: [Schönstes, Irrstes]. Schön ist, was glatt ist; irre ist, was viel trägt */
  stimme(andere) { if (!andere.length) return ['', '']; const w = f => { const l = andere.map(a => [a.id, Math.max(0.05, f(a)) * (0.35 + this.z())]).sort((a, b) => b[1] - a[1]); return l[0][0]; }; return [w(a => a.wert / 100), w(a => 0.3 + (a.laenge || 0) / 900 + (a.kram || 0) * 0.25)]; }
}
export { saat };
