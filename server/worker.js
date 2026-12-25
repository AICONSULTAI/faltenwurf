/* Faltenwurf auf Cloudflare: statische Dateien und je Raumcode ein Durable Object.
   Der Raum rechnet nichts. Er reicht weiter: Gastgeber → alle, Mitspieler → nur Gastgeber. */

const MAX_LEITUNGEN = 16, MAX_BYTES = 64 * 1024, MAX_JE_SEKUNDE = 150;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/ws/da') return Response.json({ faltenwurf: 1 }, { headers: { 'cache-control': 'no-store' } });
    const m = url.pathname.match(/^\/ws\/([A-Z]{4})$/);
    if (m) {
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket erwartet', { status: 426 });
      const herkunft = request.headers.get('Origin');
      try { if (herkunft && new URL(herkunft).host !== url.host) return new Response('Fremde Seite', { status: 403 }); } catch { return new Response('Fremde Seite', { status: 403 }); }
      return env.RAUM.get(env.RAUM.idFromName(m[1])).fetch(request);
    }
    return env.ASSETS.fetch(request);
  },
};

export class Raum {
  constructor() { this.geheim = null; this.chef = null; this.leute = new Map(); }

  async fetch(request) {
    const h = new URL(request.url).searchParams.get('h'), geheim = h && /^[a-z0-9]{6,40}$/.test(h) ? h : null;
    const [client, ws] = Object.values(new WebSocketPair()); ws.accept();
    const antwort = new Response(null, { status: 101, webSocket: client });
    const absage = x => { ws.send(JSON.stringify({ x })); ws.close(1000, x); return antwort; };
    const id = geheim ? 'h' : crypto.randomUUID().slice(0, 8), ich = { ws, sek: 0, n: 0 };
    if (geheim) {
      if (this.geheim && this.geheim !== geheim) return absage('belegt');
      this.geheim = geheim; const alt = this.chef; this.chef = ich; if (alt) try { alt.ws.close(1000, 'abgeloest'); } catch { /* schon zu */ }
    } else { if (this.leute.size >= MAX_LEITUNGEN) return absage('voll'); this.leute.set(id, ich); }
    ws.send(JSON.stringify({ id, h: this.chef ? 1 : 0 }));

    ws.addEventListener('message', ev => {
      const s = Math.floor(Date.now() / 1000); if (ich.sek !== s) { ich.sek = s; ich.n = 0; }
      if (++ich.n > MAX_JE_SEKUNDE || typeof ev.data !== 'string' || ev.data.length > MAX_BYTES) return;
      try { JSON.parse(ev.data); } catch { return; }
      if (!geheim) this.sag(this.chef, `{"f":"${id}","d":${ev.data}}`); else if (this.chef === ich) for (const p of this.leute.values()) this.sag(p, `{"d":${ev.data}}`);
    });
    const tschuess = () => {
      if (geheim) { if (this.chef === ich) { this.chef = null; for (const p of this.leute.values()) this.sag(p, '{"l":"h"}'); } } else if (this.leute.delete(id)) this.sag(this.chef, JSON.stringify({ l: id }));
      if (!this.chef && !this.leute.size) this.geheim = null;
    };
    ws.addEventListener('close', tschuess); ws.addEventListener('error', tschuess);
    return antwort;
  }

  sag(p, text) { if (p) try { p.ws.send(text); } catch { /* Abschied kommt über close */ } }
}
