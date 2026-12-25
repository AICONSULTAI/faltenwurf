/* Verbindungen. Jedes Gerät veröffentlicht nur, was ihm gehört, in benannten Teilen (setze(teil, wert)); der jeweils neueste
   Stand jedes Teils kommt bei allen an. Drei Wege, eine Schnittstelle:
   - Stern über WebSocket: eigener Server (server/local.mjs im WLAN, server/worker.js bei Cloudflare)
   - Stern über WebRTC: rein statische Seite (GitHub Pages); nur zum Finden dient der öffentliche Vermittler von PeerJS
   - Claude-Raum: wenn die Seite als Artefakt bei claude.ai läuft
   Schlüssel eines Teils: 'partie' (nur der Gastgeber) oder '<art>_<platz>'. Ein Platz gehört dem Gerät, dessen Kennung er trägt. */
export const CODE_ZEICHEN = 'BCDFGHJKLMNPRSTVWXZ';                     // keine Vokale (keine Wörter), nichts Verwechselbares
export const neuerCode = () => Array.from({ length: 4 }, () => CODE_ZEICHEN[(Math.random() * CODE_ZEICHEN.length) | 0]).join('');
export const saubererCode = s => String(s ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
export const kennung = (n = 10) => { const b = new Uint8Array(n); globalThis.crypto.getRandomValues(b); return Array.from(b, v => (v % 36).toString(36)).join(''); };
const MAX_LEITUNGEN = 9, MAX_TEXT = 12000, TEXT = {
  server: 'Der Spielserver antwortet nicht. Versuch es gleich noch einmal.', serverWeg: 'Die Verbindung zum Spielserver ist weg.', vermittlung: 'Die Verbindung kommt gerade nicht zustande. Versuch es gleich noch einmal.',
  baustein: 'Online spielen geht gerade nicht. Lade die Seite neu.', browser: 'Dieser Browser kann keine Direktverbindung aufbauen. Nimm einen aktuellen Browser.', fehlt: 'Unter diesem Code ist kein Raum offen. Stimmen die vier Buchstaben?', voll: 'Der Raum ist voll.', weg: 'Wer den Raum eröffnet hat, ist weg. Damit ist die Runde zu Ende.', raum: 'Hier darfst du nur zuschauen. Lass dir auf der Seite Schreibrecht geben oder spiel allein.',
};
const fehler = (text, art) => Object.assign(new Error(text), { art });

let _server = null;
export function eigenerServer() {
  const o = globalThis.location; if (!o || !/^http/.test(o.protocol) || o.hostname.endsWith('.github.io') || globalThis.claude) return Promise.resolve(false);
  return (_server ??= fetch(o.origin + '/ws/da', { cache: 'no-store' }).then(r => r.ok && r.json()).then(j => (j?.faltenwurf === 1 ? j : false)).catch(() => false).then(j => { if (!j) _server = null; return j; }));
}

/* ---------- Leitungen: beiAuf(von), beiPaket(von, objekt), beiWeg(von), beiAus(text), beiFehlt() ---------- */
class Leitung { constructor() { this.beiAuf = this.beiPaket = this.beiWeg = this.beiAus = this.beiFehlt = () => {}; this.zu = false; } }
export class SocketLeitung extends Leitung {
  static auf(code, { gastgeber, geheim } = {}) { return new Promise((ok, no) => { const L = new SocketLeitung(); L.code = code; L.frage = gastgeber ? '?h=' + geheim : ''; L.versuche = 0; L._waehle(() => ok(L), no); }); }
  _waehle(ok, no) {
    const o = globalThis.location; let ws; try { ws = new WebSocket(`${o.protocol === 'https:' ? 'wss' : 'ws'}://${o.host}/ws/${this.code}${this.frage}`); } catch { no?.(fehler(TEXT.server)); return; } this.ws = ws; let da = false; const wecker = setTimeout(() => ws.close(), 8000);
    ws.onmessage = m => { if (this.ws !== ws) return; let d; try { d = JSON.parse(m.data); } catch { return; } if (!d || typeof d !== 'object') return;
      if (d.x) { clearTimeout(wecker); this.zu = true; const f = d.x === 'belegt' ? fehler('Der Code ist schon vergeben.', 'belegt') : fehler(TEXT.voll, 'voll'); if (no) no(f); else this.beiAus(f.message); ok = no = null; return; }
      if (d.id) { clearTimeout(wecker); da = true; this.versuche = 0; const leer = !this.frage && d.h === 0; if (ok) { ok(); setTimeout(() => (leer ? this.beiFehlt() : this.beiAuf('h')), 0); } else if (leer) this.beiFehlt(); else this.beiAuf('h'); ok = no = null; } else if (d.d) this.beiPaket(d.f || 'h', d.d); else if (d.l) this.beiWeg(d.l); };
    ws.onclose = () => { clearTimeout(wecker); if (this.zu || this.ws !== ws) return; if (!da && no) { this.zu = true; no(fehler(TEXT.server)); return; } if (++this.versuche > 9) { this.beiAus(TEXT.serverWeg); return; } setTimeout(() => { if (!this.zu) this._waehle(); }, Math.min(3000, 200 * 2 ** this.versuche)); }; ws.onerror = () => {};
  }
  sende(o) { if (this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); }
  schliesse() { this.zu = true; try { this.ws.close(); } catch { /* war schon zu */ } }
}
export class PeerLeitung extends Leitung {
  static async auf(code, { gastgeber } = {}) {
    if (!globalThis.Peer) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('./extern/peerjs.min.js', import.meta.url).href; s.onload = ok; s.onerror = () => { s.remove(); no(fehler(TEXT.baustein)); }; document.head.append(s); });
    const L = new PeerLeitung(); L.gastgeber = !!gastgeber; L.ziel = 'faltenwurf-' + code.toLowerCase(); L.leitungen = new Map();
    await new Promise((ok, no) => {
      const o = { debug: 0, ...globalThis.FW_PEER }, p = L.p = gastgeber ? new globalThis.Peer(L.ziel, o) : new globalThis.Peer(o), wecker = setTimeout(() => { p.destroy(); no(fehler(TEXT.vermittlung)); }, 12000);
      p.on('open', id => { clearTimeout(wecker); L.id = id; ok(); });
      p.on('error', e => { if (e.type === 'peer-unavailable') { L.versuch = null; L.beiFehlt(); return; } if (L.id) return; clearTimeout(wecker); p.destroy(); no(e.type === 'unavailable-id' ? fehler('Der Code ist schon vergeben.', 'belegt') : fehler(e.type === 'browser-incompatible' ? TEXT.browser : TEXT.vermittlung)); });
      p.on('disconnected', () => { if (!L.zu && !p.destroyed) setTimeout(() => { if (!L.zu && !p.destroyed && p.disconnected) p.reconnect(); }, 1500); });       // bestehende Leitungen laufen weiter, nur Neue fänden den Raum nicht
      p.on('connection', c => { if (gastgeber) L._verdrahte(c); else c.close(); });
    });
    if (!gastgeber) { L.takt = setInterval(() => L._waehle(), 1000); setTimeout(() => L._waehle(), 0); } return L;
  }
  _waehle() { if (this.zu || this.leitungen.size || this.p.disconnected) return; const t = Date.now(); if (this.versuch) { if (t - this.seit < 8000) return; this.versuch.close(); } this.seit = t; this._verdrahte(this.versuch = this.p.connect(this.ziel, { reliable: true, serialization: 'json' })); }
  _verdrahte(c) {
    if (this.gastgeber && this.leitungen.size >= MAX_LEITUNGEN) { c.on('open', () => c.close()); return; } const von = this.gastgeber ? c.connectionId : 'h';
    c.on('open', () => { if (this.zu) { c.close(); return; } this.leitungen.set(von, c); if (this.versuch === c) this.versuch = null; this.beiAuf(von); }); c.on('data', d => { if (d && typeof d === 'object' && this.leitungen.get(von) === c) this.beiPaket(von, d); });
    const ende = () => { if (this.versuch === c) this.versuch = null; if (this.leitungen.get(von) !== c) return; this.leitungen.delete(von); if (!this.zu) this.beiWeg(von); }; c.on('close', ende); c.on('error', ende);
  }
  sende(o) { for (const c of this.leitungen.values()) if (c.open && (c.dataChannel?.bufferedAmount || 0) < 400000) c.send(o); }
  schliesse() { this.zu = true; clearInterval(this.takt); this.p.destroy(); }
}

/* ---------- Kanäle: beiTeil(uid, teil, wert), beiDa(uid), beiWeg(uid), beiAus(text) ---------- */
const eigentum = (uid, teil) => teil !== 'partie' && typeof teil === 'string' && teil.length < 24 && teil.endsWith('_' + uid);
export class SternKanal {
  constructor(leitung, { gastgeber, uid }) {
    this.l = leitung; this.gastgeber = gastgeber; this.uid = uid; this.meins = new Map(); this.stand = new Map(); this.wer = new Map(); this.puls = new Map(); this.beiTeil = this.beiDa = this.beiWeg = this.beiAus = () => {}; this.zu = false; this.offen = new Set(); this.hatte = false; this.fehlt = 0;
    leitung.beiPaket = (von, d) => { try { gastgeber ? this._host(von, d) : this._gast(d); } catch { /* kaputtes Paket */ } };
    leitung.beiAuf = von => { if (!gastgeber) this._hallo(); else void von; }; leitung.beiAus = t => this._aus(t); leitung.beiFehlt = () => { if (this.hatte ? ++this.fehlt > 12 : ++this.fehlt > 1) this._aus(this.hatte ? TEXT.weg : TEXT.fehlt); else if (leitung instanceof SocketLeitung) setTimeout(() => { if (!this.zu && !this.da) leitung.beiFehlt(); }, 1500); };
    leitung.beiWeg = von => { if (gastgeber) { const u = this.wer.get(von); this.wer.delete(von); if (u && ![...this.wer.values()].includes(u)) this.beiWeg(u); } else { this.da = false; this.wegSeit = Date.now(); } };
    this.takt = setInterval(() => this._takt(), 1000);
  }
  _aus(t) { if (this.zu) return; this.schliesse(); this.beiAus(t); }
  _hallo() { this.l.sende({ u: this.uid, hallo: 1, t: Object.fromEntries(this.meins) }); this.offen.clear(); }
  _takt() {
    const t = Date.now(); if (this.gastgeber) { this.l.sende({ p: 1 }); for (const [u, s] of this.puls) if (t - s > 9000 && [...this.wer.values()].includes(u)) { for (const [k, v] of this.wer) if (v === u) this.wer.delete(k); this.beiWeg(u); } }
    else { this.l.sende({ u: this.uid, p: 1 }); if (this.hatte && !this.da && t - (this.wegSeit || t) > 14000) this._aus(TEXT.weg); if (this.da && t - this.gehoert > 9000) { this.da = false; this.wegSeit = t; } }
  }
  _host(von, d) {
    const u = d.u; if (typeof u !== 'string' || !/^[a-z0-9]{6,16}$/.test(u) || u === this.uid) return; const alt = this.wer.get(von); if (alt && alt !== u) return; const neu = !alt; if (neu) this.wer.set(von, u); this.puls.set(u, Date.now());
    const nimm = (k, v) => { if (!eigentum(u, k) || JSON.stringify(v ?? null).length > MAX_TEXT) return; this.stand.set(k, [u, v]); this.beiTeil(u, k, v); this.l.sende({ u, k, v }); };
    if (d.hallo) { for (const [k, v] of Object.entries(d.t || {}).slice(0, 6)) nimm(k, v); for (const [k, [w, v]] of this.stand) if (w !== u) this.l.sende({ u: w, k, v }); for (const [k, v] of this.meins) this.l.sende({ u: this.uid, k, v }); this.beiDa(u); } else if (neu) this.beiDa(u); if (d.k) nimm(d.k, d.v);
  }
  _gast(d) { this.da = this.hatte = true; this.fehlt = 0; this.gehoert = Date.now(); if (d.ende) { this._aus(TEXT.weg); return; } if (d.k && d.u !== this.uid && typeof d.k === 'string') this.beiTeil(d.u, d.k, d.v); }
  setze(k, v) { this.meins.set(k, v); this.l.sende({ u: this.uid, k, v }); }
  loesche(k) { this.meins.delete(k); this.stand.delete(k); }
  schliesse() { if (this.zu) return; this.zu = true; clearInterval(this.takt); if (this.gastgeber) this.l.sende({ ende: 1 }); setTimeout(() => this.l.schliesse(), 200); }
}
/* Claude-Raum: jeder zeigt seine Teile als Anwesenheit, alle sehen alle. Höchstens 4 KB je Gerät. */
export class RaumKanal {
  static async auf(code, { gastgeber, uid }) {
    const room = await globalThis.claude.use('room'); if (!room) throw fehler(TEXT.raum); let r; try { r = await room.join('faltenwurf-' + code.toLowerCase()); } catch (e) { throw fehler(e?.code === 'not_permitted' || e?.code === 'not_granted' ? TEXT.raum : TEXT.vermittlung); }
    const K = new RaumKanal(); Object.assign(K, { r, gastgeber, uid, alt: new Map(), zu: false }); K.beiTeil = K.beiDa = K.beiWeg = K.beiAus = () => {}; await r.presence({ u: uid, h: gastgeber ? 1 : 0 }).catch(() => {}); const t0 = Date.now(); let gesehen = false, wegSeit = 0;
    K.ab = r.onPeers(c => { for (const p of c.left) { K.alt.delete(p.peer); if (!p.sameTab && typeof p.presence.u === 'string') K.beiWeg(p.presence.u); } for (const p of c.peers) K._lies(p); }, () => K._aus(TEXT.vermittlung));
    if (!gastgeber) K.takt = setInterval(() => { const da = r.peers().some(p => p.presence.h === 1 && !p.sameTab); if (da) { gesehen = true; wegSeit = 0; } else if (!gesehen && Date.now() - t0 > 7000) K._aus(TEXT.fehlt); else if (gesehen) { wegSeit ||= Date.now(); if (Date.now() - wegSeit > 12000) K._aus(TEXT.weg); } }, 1000);
    return K;
  }
  _lies(p) { if (p.sameTab) return; const u = p.presence.u, a = this.alt.get(p.peer) || {}; if (typeof u !== 'string' || !/^[a-z0-9]{6,16}$/.test(u)) return; if (!this.alt.has(p.peer)) this.beiDa(u); this.alt.set(p.peer, p.presence); for (const k in p.presence) { if (k === 'u' || k === 'h') continue; const v = p.presence[k]; if (v === a[k] || JSON.stringify(v) === JSON.stringify(a[k])) continue; if (p.presence.h === 1 || eigentum(u, k)) this.beiTeil(u, k, v); } }
  _aus(t) { if (this.zu) return; this.schliesse(); this.beiAus(t); }
  setze(k, v) { if (!this.zu) this.r.presence({ [k]: v }).catch(() => {}); }
  loesche(k) { if (!this.zu) this.r.presence({ [k]: null }).catch(() => {}); }
  schliesse() { if (this.zu) return; this.zu = true; clearInterval(this.takt); this.ab?.(); this.r.leave().catch(() => {}); }
}

export const imArtefakt = () => typeof globalThis.claude?.use === 'function';
export async function oeffneKanal(code, o) {
  if (imArtefakt()) return RaumKanal.auf(code, o);
  return new SternKanal(await ((await eigenerServer()) ? SocketLeitung : PeerLeitung).auf(code, { ...o, geheim: kennung(20) }), o);
}
