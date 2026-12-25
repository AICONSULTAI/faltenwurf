/* Der Ablauf einer Partie. Läuft nur beim Gastgeber und kennt keine Grafik: bekommt die Teile aller Spieler, gibt einen Stand heraus.
   lobby → ansage → behandlung → op → schminke → enthuellung → urteil → ergebnis → … → finale */
import { ZEITEN, CFG, PROTO, MAX_SPIELER, KUNDEN, KI_NAMEN, FARBEN } from './konfig.js';
import { Gesicht } from './gesicht.js';
import { Bot } from './ki.js';
import { klemme } from './form.js';

export const saubererName = s => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16);
export const punkteAus = (wert, stimmen) => Math.round(wert / 2) + 25 * stimmen;
export class Partie {
  constructor({ uid, name, farbe, cfg = {}, bots = true, z = Math.random }) { this.uid = uid; this.z = z; this.cfg = { ...CFG, ...cfg }; this.mitBots = bots; this.sp = [{ id: uid, name, farbe, bot: 0, punkte: 0, da: 1 }]; this.ph = 'lobby'; this.n = 1; this.rest = 0; this.r = 0; this.k = 0; this.s = 1; this.erg = {}; this.i = 0; this.folge = []; this.teile = new Map(); this.bots = new Map(); this.beiWurf = () => {}; this.neuerStand = true; this.botNr = 0; }
  spieler(id) { return this.sp.find(p => p.id === id); }
  _farbe(wunsch, ausser) { const weg = new Set(this.sp.filter(p => p.id !== ausser).map(p => p.farbe)); if (Number.isInteger(wunsch) && FARBEN[wunsch] && !weg.has(wunsch)) return wunsch; return FARBEN.findIndex((_, i) => !weg.has(i)); }
  /* Ein Teil eines Gastes. Gibt false zurück, wenn kein Platz ist */
  teil(uid, k, v) {
    this.teile.set(k, v); if (k !== 'p_' + uid || !v || typeof v !== 'object') return; let p = this.spieler(uid); if (!p) { if (this.sp.length >= MAX_SPIELER) { const b = this.sp.find(q => q.bot && q.id.startsWith('ki')); if (!b) return false; this._botWeg(b.id); } else if (this.ph !== 'lobby') { const b = this.sp.find(q => q.bot && q.id.startsWith('ki')); if (b) this._botWeg(b.id); } p = { id: uid, name: '', farbe: this._farbe(v.f), bot: 0, punkte: 0, da: 1 }; this.sp.push(p); this.neuerStand = true; }
    if (p.bot) { p.bot = 0; p.da = 1; this.bots.delete(uid); this.neuerStand = true; } const name = saubererName(v.n) || 'Gast'; if (name !== p.name) { p.name = name; this.neuerStand = true; } if (this.ph === 'lobby' && v.f !== p.farbe) { const f = this._farbe(v.f, uid); if (f === v.f) { p.farbe = f; this.neuerStand = true; } } return true;
  }
  /* Wer mitten in der Partie geht, wird vom Computer weitergespielt */
  weg(uid) { const p = this.spieler(uid); if (!p || uid === this.uid) return; this.neuerStand = true; if (this.ph === 'lobby' || this.ph === 'finale') { this.sp = this.sp.filter(q => q !== p); return; } p.bot = 1; p.da = 0; const b = new Bot(uid, this.cfg.staerke, this.z), g = this.teile.get('g_' + uid); try { b.g = Gesicht.lies(g[1]); } catch { b.neu(this.k, this.s); } if (this.ph === 'op') b.opNeu(); this.bots.set(uid, b); }
  _botWeg(id) { this.sp = this.sp.filter(p => p.id !== id); this.bots.delete(id); this.neuerStand = true; }
  setze(cfg) { Object.assign(this.cfg, cfg); this.neuerStand = true; }
  start() {
    if (this.ph !== 'lobby') return; this.sp = this.sp.filter(p => !p.id.startsWith('ki')); this.bots.clear(); const n = Math.min(MAX_SPIELER - this.sp.length, this.sp.length === 1 ? Math.max(1, this.cfg.gegner) : this.cfg.gegner), namen = [...KI_NAMEN].sort(() => this.z() - 0.5); for (let i = 0; i < n; i++) { const id = 'ki' + ++this.botNr; this.sp.push({ id, name: namen[i % namen.length], farbe: this._farbe(-1), bot: 1, punkte: 0, da: 1 }); this.bots.set(id, new Bot(id, this.cfg.staerke, this.z)); }
    for (const p of this.sp) p.punkte = 0; this.r = 0; this.folge = KUNDEN.map((_, i) => i).sort(() => this.z() - 0.5); this._runde();
  }
  _runde() { this.r++; this.k = this.cfg.kunde >= 0 ? this.cfg.kunde % KUNDEN.length : this.folge[(this.r - 1) % this.folge.length]; this.s = 1 + Math.floor(this.z() * 9e5); this.erg = {}; for (const b of this.bots.values()) b.neu(this.k, this.s); this._phase('ansage', ZEITEN.ansage); }
  _phase(ph, rest) { this.ph = ph; this.rest = rest; this.n++; this.neuerStand = true; this.feierabend = false; }
  wert(id) { const b = this.bots.get(id); if (b) return b.g.wert(); const g = this.teile.get('g_' + id); try { return (g?.[0] === this.r ? Gesicht.lies(g[1]) : Gesicht.neu(this.k, this.s)).wert(); } catch { return 0; } }
  gesicht(id) { const b = this.bots.get(id); if (b) return b.g; const g = this.teile.get('g_' + id); try { return Gesicht.lies(g[1]); } catch { return null; } }
  /* Stand einer Operation: [Runde, Schnitt, offen, Stiche, Punkte, fertig, schlaff] */
  opStand(id) { const b = this.bots.get(id); if (b?.op) return [this.r, ...b.opTeil()]; const o = this.teile.get('o_' + id); return Array.isArray(o) && o[0] === this.r ? [0, 1, 2, 3, 4, 5, 6].map(i => +o[i] || 0) : [this.r, 0, 0, 0, 0, 0, 0]; }
  /* Ziel eines Computers: meist wer vorn liegt */
  _opfer(id) { const l = this.sp.filter(p => p.id !== id).map(p => [p.id, this.wert(p.id) + this.z() * 45]).sort((a, b) => b[1] - a[1]); return l[0]?.[0]; }
  wurfAnBot(id, art) { const b = this.bots.get(id); if (!b || this.ph !== 'behandlung') return; if (b.pariert()) { const z = this._opfer(id); if (z) this.beiWurf(id, z, art); } else b.g.nimm(art, this.z); }
  stimmen() { const s = {}; for (const p of this.sp) { const u = this.botStimmen?.[p.id] || (this.teile.get('p_' + p.id)?.u); if (!Array.isArray(u) || u[0] !== this.r) continue; for (const j of [1, 2]) if (u[j] && u[j] !== p.id && this.spieler(u[j])) (s[u[j]] ||= [0, 0])[j - 1]++; } return s; }
  menschen() { return this.sp.filter(p => !p.bot); }
  takt(dt) {
    if (this.ph === 'lobby' || this.ph === 'finale') return; this.rest -= dt;
    if (this.ph === 'behandlung') { for (const [id, b] of this.bots) for (const art of b.takt(dt)) { const z = this._opfer(id); if (z) this.beiWurf(id, z, art); } if (!this.feierabend && this.rest > ZEITEN.feierabend) { const f = this.sp.find(p => (p.bot ? this.bots.get(p.id)?.g : this._frisch(p.id))?.makellos()); if (f) { this.feierabend = f.id; this.rest = ZEITEN.feierabend; this.neuerStand = true; } } }
    if (this.ph === 'op') { this.opZeit += dt; for (const [id, b] of this.bots) for (const art of b.opTakt(dt)) { const z = this._opfer(id); if (z) this.beiWurf(id, z, art); } for (const p of this.sp) if (!this.fertig.includes(p.id) && this.opStand(p.id)[5]) { this.fertig.push(p.id); this.neuerStand = true; } if (this.fertig.length && this.rest > ZEITEN.opSchluss) this.rest = ZEITEN.opSchluss; if (this.rest > 1.6 && this.menschen().every(p => this.fertig.includes(p.id))) this.rest = 1.6; }
    if (this.ph === 'schminke' && this.rest > 1.5 && this.menschen().length && this.menschen().every(p => { const t = this.teile.get('p_' + p.id); return t?.ok === this.r; })) this.rest = 1.5;
    if (this.ph === 'urteil' && this.rest > 1.2 && this.menschen().every(p => { const u = this.teile.get('p_' + p.id)?.u; return Array.isArray(u) && u[0] === this.r && u[1] && u[2]; })) this.rest = 1.2;
    if (this.rest > 0) return;
    switch (this.ph) {
      case 'ansage': this._phase('behandlung', ZEITEN.behandlung); break;
      case 'behandlung': for (const p of this.sp) this.erg[p.id] = [this.wert(p.id), 0, 0, 0, 0]; if (!this.cfg.op) { this._phase('schminke', ZEITEN.schminke); break; } this.fertig = []; this.opZeit = 0; for (const b of this.bots.values()) b.opNeu(); this._phase('op', ZEITEN.op); break;
      case 'op': for (const p of this.sp) { const o = this.opStand(p.id), i = this.fertig.indexOf(p.id); this.erg[p.id][4] = Math.round(klemme(o[4], 0, 45)) + (i < 0 ? 0 : [10, 6, 3][i] || 0); } this._phase('schminke', ZEITEN.schminke); break;
      case 'schminke': this.i = 0; this.sp.sort((a, b) => (a.id < b.id ? -1 : 1)); this._phase('enthuellung', ZEITEN.enthuellung + 0.6); break;
      case 'enthuellung': if (++this.i < this.sp.length) this._phase('enthuellung', ZEITEN.enthuellung); else { this.botStimmen = {}; for (const [id, b] of this.bots) this.botStimmen[id] = [this.r, ...b.stimme(this.sp.filter(p => p.id !== id).map(p => ({ id: p.id, wert: this.wert(p.id), laenge: String(this.teile.get('s_' + p.id)?.f || '').length || (p.bot ? 260 : 0), kram: this.teile.get('s_' + p.id)?.k?.length || 1 })))]; this._phase('urteil', ZEITEN.urteil); } break;
      case 'urteil': { const s = this.stimmen(); for (const p of this.sp) { const e = this.erg[p.id] ||= [this.wert(p.id), 0, 0, 0, 0], v = s[p.id] || [0, 0]; e[1] = v[0]; e[2] = v[1]; e[3] = punkteAus(e[0], v[0] + v[1]) + (e[4] || 0); p.punkte += e[3]; } this._phase('ergebnis', ZEITEN.ergebnis); break; }
      case 'ergebnis': if (this.r >= this.cfg.runden) this._phase('finale', 0); else this._runde(); break;
    }
  }
  _frisch(id) { const g = this.teile.get('g_' + id); try { return g[0] === this.r ? Gesicht.lies(g[1]) : null; } catch { return null; } }
  zurueck() { this.sp = this.sp.filter(p => !p.id.startsWith('ki') && p.da); for (const p of this.sp) { p.bot = 0; p.punkte = 0; } this.bots.clear(); this._phase('lobby', 0); }
  stand() { return { v: PROTO, g: this.uid, n: this.n, ph: this.ph, t: Math.max(0, Math.round(this.rest * 10) / 10), r: this.r, k: this.k, s: this.s, i: this.i, c: [this.cfg.runden, this.cfg.gegner, this.cfg.staerke, this.cfg.kunde, this.cfg.op], sp: this.sp.map(p => [p.id, p.name, p.farbe, p.bot, p.punkte]), e: this.erg, f: this.feierabend || 0 }; }
}
export const liesStand = d => { if (!d || d.v !== PROTO || !Array.isArray(d.sp)) return null; return { ...d, c: { runden: d.c[0], gegner: d.c[1], staerke: d.c[2], kunde: d.c[3], op: d.c[4] }, sp: d.sp.slice(0, MAX_SPIELER).map(([id, name, farbe, bot, punkte]) => ({ id: String(id), name: saubererName(name) || 'Gast', farbe: Math.min(FARBEN.length - 1, Math.max(0, farbe | 0)), bot: !!bot, punkte: punkte | 0 })) }; };
