/* Die Bühne: ein Bild, ein Takt. Vorhang, Kopf, Tuch; darüber die Handspiegel der anderen; ganz vorn Werkzeug, Würfe, Spritzer.
   Handspiegel sind Ausschnitte desselben Bilds: Die Seite sagt, wo ein .glas-Element sitzt, die Bühne malt genau dorthin. */
import * as T from './extern/three.module.min.js';
import * as SH from './shader.js';
import { farbeLin } from './kopf.js';
import { dingMaterial, werkzeugGeo, wurfGeo } from './dinge.js';
import { ZEUG, TUCH_OP } from './konfig.js';

const V3 = (a = 0, b = 0, c = 0) => new T.Vector3(a, b, c), KIPP = 26, TAN = Math.tan((KIPP * Math.PI) / 360), MAXF = 520;
const voll = (f, u, extra) => { const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ vertexShader: 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, ...extra })); m.frustumCulled = false; return m; };
const OVAL = 'float oval(vec2 p, vec2 r){ float k=length(p/r), g=length(p/(r*r)); return k*(k-1.)/max(g,1e-4); }';
export class Buehne {
  constructor(canvas) {
    this.c = canvas; const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false }); r.autoClear = false; r.setClearColor(0x062e26, 1); this.dichte = Math.min(2, globalThis.devicePixelRatio || 1); this.szene = new T.Scene(); this.vorn = new T.Scene(); this.kam = new T.PerspectiveCamera(KIPP, 1, 0.1, 60); this.zeit = 0;
    this.vorhang = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ vertexShader: SH.VORHANG_V, fragmentShader: SH.VORHANG_F, depthWrite: false, uniforms: { zeit: { value: 3 }, glanz: { value: 0.2 }, bild: { value: 1 }, stoss: { value: 0 }, farbton: { value: farbeLin(TUCH_OP) } } })); this.vorhang.frustumCulled = false; this.vorhang.renderOrder = -10; this.szene.add(this.vorhang); this.stoffZiel = farbeLin(TUCH_OP); this.glanzZiel = 0.2;
    this.rz = { s: 200, x: 0, y: 0 }; this.ri = null; this.beben = 0; this.stoss = 0; this.ruhig = false; this.glaeser = new Set(); this.fluege = []; this._glasbau(); this._funkenbau(); this._ringe();
    this.zeug = new T.Group(); this.zeug.visible = false; this.vorn.add(this.zeug); this.zeugM = new Map(); this.w = 0; this.zp = V3(); this.zr = new T.Euler(); this.schlag = 0; this.groesse(); this.bilder = 0; this.lang = 0;
  }
  groesse() { const w = this.c.clientWidth || innerWidth, h = this.c.clientHeight || innerHeight; if (w === this.W && h === this.H && this.dA === this.dichte) return false; this.W = w; this.H = h; this.dA = this.dichte; this.r.setPixelRatio(this.dichte); this.r.setSize(w, h, false); this.kam.aspect = w / h; this.vorhang.material.uniforms.bild.value = w / h; return true; }
  /* Freier Platz für den Kopf in CSS-Pixeln */
  rahmen({ x, y, w, h }, { breit = 2.5, hoch = 3.05, sofort = false } = {}) { this.rz = { s: Math.min(w / breit, h / hoch), x: x + w / 2, y: y + h / 2 }; if (sofort || !this.ri) this.ri = { ...this.rz }; }
  stoff(hex, glanz = 1, sofort) { this.stoffZiel.set(hex); this.glanzZiel = glanz; if (sofort) { this.vorhang.material.uniforms.farbton.value.copy(this.stoffZiel); this.vorhang.material.uniforms.glanz.value = glanz; } }
  get umgebung() { return this.vorhang.material.uniforms.farbton.value; }
  ruettle(st) { this.beben = Math.min(1, this.beben + st); }
  strahl(x, y) { const r = this._ray ||= new T.Raycaster(); r.setFromCamera(new T.Vector2((x / this.W) * 2 - 1, 1 - (y / this.H) * 2), this.kam); return r.ray; }
  pixel(v) { const p = v.clone().project(this.kam); return { x: ((p.x + 1) / 2) * this.W, y: ((1 - p.y) / 2) * this.H }; }
  welt(x, y, z = 1.2) { const s = this.strahl(x, y), t = (z - s.origin.z) / s.direction.z; return s.origin.clone().addScaledVector(s.direction, t); }

  /* ---------- Handspiegel ---------- */
  _glasbau() {
    const S = this.gs = new T.Scene(); this.gk = new T.PerspectiveCamera(KIPP, 0.8, 0.1, 60); const u = this.gu = { bild: { value: 0.8 }, farbton: { value: new T.Color() }, stoff: { value: new T.Color() }, wach: { value: 0 }, zeit: { value: 0 } };
    this.gm = voll(OVAL + 'varying vec2 vU; void main(){ if(oval(vU,vec2(.86,.89))<0.) discard; gl_FragColor=vec4(0.); }', u, { depthTest: true, depthWrite: true, colorWrite: false }); this.gm.material.vertexShader = 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=vec4(position.xy,-1.,1.); }'; this.gm.renderOrder = -20;
    this.gh = voll('varying vec2 vU; uniform vec3 stoff; void main(){ float f=.5+.5*sin(vU.x*13.+sin(vU.y*2.+vU.x*3.)); vec3 c=stoff*(.55+.75*f*f)*(1.1-.45*length(vU)); c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.); gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.); }', u, { depthTest: true }); this.gh.material.vertexShader = 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=vec4(position.xy,.9999,1.); }'; this.gh.renderOrder = -19;
    this.gr = voll(OVAL + `varying vec2 vU; uniform vec3 farbton; uniform float bild, wach, zeit; void main(){ float d=oval(vU,vec2(.86,.89)), b=.115; if(d<-.006||d>b+.02) discard; float t=clamp(d/b,0.,1.), n=t*2.-1.; vec2 g=normalize(vU*vec2(1.,.9)); vec3 N=normalize(vec3(g*n,sqrt(max(.02,1.-n*n)))), L=normalize(vec3(-.45,.7,.6)); float nl=max(0.,dot(N,L)), s=pow(max(0.,dot(N,normalize(L+vec3(0.,0.,1.)))),46.);
      vec3 c=farbton*(.16+.95*nl)+s*1.1+.18*pow(1.-N.z,3.); float p=.5+.5*sin(atan(vU.y,vU.x)*2.+zeit*5.); c=mix(c,vec3(1.,.93,.7)*(.7+.6*p),wach*.75); c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.); gl_FragColor=vec4(pow(c,vec3(1./2.2)),smoothstep(b+.02,b,d)*smoothstep(-.006,.004,d)); }`, u, { transparent: true }); this.gr.renderOrder = 50; S.add(this.gm, this.gh, this.gr);
  }
  /* o: { el, dinge: [Object3D], farbe, stoff?, zoom?, y?, ohne? , wach? } */
  glas(o) { this.glaeser.add(o); return () => this.glaeser.delete(o); }
  _maleGlaeser() {
    const r = this.r, c0 = this.c.getBoundingClientRect(); for (const g of this.glaeser) { if (!g.el.isConnected) continue; const b = g.el.getBoundingClientRect(), x = b.left - c0.left, y = b.top - c0.top, w = b.width, h = b.height; if (w < 4 || h < 4 || x + w < 0 || y + h < 0 || x > this.W || y > this.H) continue;
      r.setViewport(x, this.H - y - h, w, h); r.setScissor(x, this.H - y - h, w, h); r.setScissorTest(true); r.clearDepth(); const u = this.gu, z = g.zoom || 1; u.bild.value = w / h; u.farbton.value.set(g.farbe || '#888'); if (g.stoff) u.stoff.value.set(g.stoff); else u.stoff.value.copy(this.umgebung); u.wach.value = this.ruhig ? (g.wach ? 1 : 0) : g.wach || 0; u.zeit.value = this.zeit; this.gm.visible = this.gh.visible = this.gr.visible = !g.ohne;
      const k = this.gk; k.aspect = w / h; const hoch = (g.hoch || 3.1) / z, D = Math.max(hoch, (g.breit || 2.5) / z / k.aspect) / (2 * TAN); k.position.set(0, g.y ?? -0.08, D); k.updateProjectionMatrix(); const altN = g.dinge.map(d => d.parent); for (const d of g.dinge) this.gs.add(d); r.render(this.gs, k); g.dinge.forEach((d, i) => { if (altN[i]) altN[i].add(d); else this.gs.remove(d); }); }
    r.setScissorTest(false); r.setViewport(0, 0, this.W, this.H);
  }

  /* ---------- Spritzer, Funken, Konfetti ---------- */
  _funkenbau() { const g = new T.BufferGeometry(); this.fP = new Float32Array(MAXF * 4); this.fC = new Float32Array(MAXF * 4); g.setAttribute('position', new T.BufferAttribute(new Float32Array(MAXF * 3), 3)); g.setAttribute('punkt', new T.BufferAttribute(this.fP, 4)); g.setAttribute('pfarbe', new T.BufferAttribute(this.fC, 4)); this.fu = { mass: { value: 1 } }; const m = new T.Points(g, new T.ShaderMaterial({ vertexShader: SH.FUNKE_V, fragmentShader: SH.FUNKE_F, uniforms: this.fu, transparent: true, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 30; this.vorn.add(m); this.fm = m; this.F = []; }
  funken(p, { n = 12, farben = ['#fff'], tempo = 2, gross = 0.09, dauer = 0.7, schwer = 5, stern = false, hin, streu = 1 } = {}) { if (this.ruhig) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { if (this.F.length >= MAXF) this.F.shift(); const c = new T.Color(farben[(Math.random() * farben.length) | 0]).convertLinearToSRGB(), a = Math.random() * 6.283, b = Math.random() * 2 - 1, s = Math.sqrt(1 - b * b), v = tempo * (0.35 + Math.random() * 0.8); this.F.push({ x: p.x, y: p.y, z: p.z, u: (Math.cos(a) * s * streu + (hin?.x || 0)) * v, v: (Math.sin(a) * s * streu + (hin?.y ?? 0.35)) * v, w: (Math.abs(b) * 0.6 * streu + (hin?.z || 0)) * v, t: 0, d: dauer * (0.6 + Math.random() * 0.8), g: gross * (0.5 + Math.random()), s: schwer, c: [c.r, c.g, c.b], stern }); } }
  konfetti(p, farben, n = 90) { this.funken(p, { n, farben, tempo: 4.6, gross: 0.1, dauer: 1.9, schwer: 3.4, streu: 1, hin: { x: 0, y: 0.9, z: 0.1 } }); }
  _funkentakt(dt) { const F = this.F; for (let i = F.length - 1; i >= 0; i--) { const f = F[i]; f.t += dt; if (f.t >= f.d) { F.splice(i, 1); continue; } f.v -= f.s * dt; const w = Math.exp(-dt * 1.4); f.u *= w; f.v *= w; f.w *= w; f.x += f.u * dt; f.y += f.v * dt; f.z += f.w * dt; } F.forEach((f, i) => { const u = f.t / f.d; this.fP.set([f.x, f.y, f.z, f.g * (f.stern ? Math.sin(Math.min(1, u * 1.1) * 3.14) * 3 : 1 - u * 0.45)], i * 4); this.fC.set([...f.c, f.stern ? 2 : u > 0.7 ? (1 - u) * 1.6 : 0.5], i * 4); }); const g = this.fm.geometry; g.setDrawRange(0, F.length); g.attributes.punkt.needsUpdate = g.attributes.pfarbe.needsUpdate = true; this.fm.visible = F.length > 0; this.fu.mass.value = (this.H * this.dichte) / (2 * TAN); }

  /* ---------- Würfe ---------- */
  /* von/nach: Funktionen, die CSS-Pixel liefern */
  wirf({ art, von, nach, dauer = 0.7, groesse = 1, beiEnde, farbe = '#fff', bogen = 1 }) { const m = new T.Mesh(wurfGeo(art), dingMaterial()); m.material.uniforms.stoff.value = this.umgebung; if (art === 'knick') groesse *= 0.5; this.vorn.add(m); const f = { m, von: von(), nach, t: 0, dauer, groesse, beiEnde, art, farbe, seite: (Math.random() - 0.5) * 2 * bogen, dreh: V3(Math.random() * 6 - 3, Math.random() * 6 - 3, Math.random() * 8 - 4), px: von() }; this.fluege.push(f); return f; }
  brich(f) { const i = this.fluege.indexOf(f); if (i < 0) return; this.fluege.splice(i, 1); f.m.removeFromParent(); f.m.material.dispose(); }
  _flugtakt(dt) { for (const f of [...this.fluege]) { f.t += dt / f.dauer; const u = Math.min(1, f.t), z = f.nach(), e = u * u * (3 - 2 * u), dx = z.x - f.von.x, dy = z.y - f.von.y, b = Math.sin(u * Math.PI) * 0.22; f.px = { x: f.von.x + dx * e - dy * b * f.seite, y: f.von.y + dy * e + dx * b * f.seite - Math.sin(u * Math.PI) * 40 }; f.m.position.copy(this.welt(f.px.x, f.px.y, 1.5)); f.m.rotation.set(f.dreh.x * f.t * 2, f.dreh.y * f.t * 2, f.dreh.z * f.t * 2); f.m.scale.setScalar(f.groesse * (0.7 + 0.9 * Math.sin(u * Math.PI))); if (Math.random() < dt * 40) this.funken(f.m.position, { n: 1, farben: [f.farbe], tempo: 0.3, gross: 0.06, dauer: 0.4, schwer: 0 }); if (u >= 1) { this.brich(f); f.beiEnde?.(); } } }

  /* ---------- Zielringe: hier wartet Arbeit ---------- */
  _ringe() { const g = new T.PlaneGeometry(2, 2); this.ru = { zeit: { value: 0 }, st: { value: 0 } }; const m = new T.ShaderMaterial({ vertexShader: 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vU; uniform float zeit, st; void main(){ float r=length(vU), a=atan(vU.y,vU.x); float q=smoothstep(.10,.055,abs(r-.86)); q*=smoothstep(-.1,.15,sin(a*8.+zeit*2.2)); gl_FragColor=vec4(1.,.98,.92,q*st); }', uniforms: this.ru, transparent: true, depthTest: false, depthWrite: false }); this.ringe = Array.from({ length: 24 }, () => { const o = new T.Mesh(g, m); o.visible = false; o.renderOrder = 5; this.vorn.add(o); return o; }); }
  zeigeRinge(liste, st) { this.ru.st.value += (st - this.ru.st.value) * 0.15; this.ringe.forEach((o, i) => { const z = liste[i]; o.visible = !!z && this.ru.st.value > 0.02; if (z) { o.position.copy(z.p); o.scale.setScalar(z.r * (1 + 0.06 * Math.sin(this.zeit * 4 + i))); } }); }

  /* ---------- Werkzeug ---------- */
  werkzeug(i, geo) { const id = geo || ZEUG[i].id; this.w = i; if (!this.zeugM.has(id)) { const m = new T.Mesh(werkzeugGeo(id), dingMaterial()); m.material.uniforms.stoff.value = this.umgebung; this.zeugM.set(id, m); this.zeug.add(m); } for (const [k, m] of this.zeugM) m.visible = k === id; }
  /* p: Weltpunkt der Spitze; o: { n, druck, u, seite, haelt } */
  fuehre(p, o = {}, dt = 0.016) {
    this.zeug.visible = !!p; if (!p) return; const a = 1 - Math.exp(-dt * (o.haelt ? 40 : 22)), w = this.w; this.zp.lerp(p, this.frischZ ? 1 : a); this.frischZ = false; const s = o.seite || 1; let rx = 0.5, ry = -0.15 * s, rz = -0.72 * s, vor = o.haelt ? 0 : 0.14; this.schlag = Math.max(0, this.schlag - dt * 6);
    if (w === 5) { const u = o.haelt ? o.u || 0 : 0, h = Math.sin(this.schlag * Math.PI); rz = s * (-1.25 - u * 0.95 + h * 1.35); rx = 0.15; vor = 0.12; } else if (w === 7) { rz = -1.25; rx = 0.1; vor = 0.02; } else if (w === 6) { rz = -0.6 * s; rx = 0.75; } else if (w === 3) { rx = 0.95; rz = -0.35 * s; vor = o.haelt ? 0 : 0.18; } else if (w === 0) { rx = 0.35; rz = -0.42 * s; }
    const m = this.zeug; m.rotation.x += (rx - m.rotation.x) * a; m.rotation.y += (ry - m.rotation.y) * a; m.rotation.z += (rz - m.rotation.z) * (w === 5 ? 1 - Math.exp(-dt * 45) : a); m.position.copy(this.zp); if (o.n) m.position.addScaledVector(o.n, vor - (o.druck || 0) * 0.03); else m.position.z += vor; if (o.haelt && (w === 3 || w === 0)) m.position.x += Math.sin(this.zeit * 70) * 0.006 * (o.u || 0); m.scale.setScalar(o.gross || 0.9);
  }
  /* Kleine Bilder für die Leisten: dieselben Dinge, einmal fotografiert */
  bildchen(geo, farbe = '#fff', { rx = 0.35, ry = -0.5, rz = -0.75, px = 128 } = {}) {
    const m = new T.Mesh(geo, dingMaterial(farbe)); m.material.uniforms.stoff.value = farbeLin('#ffffff'); m.rotation.set(rx, ry, rz); const G = new T.Group(); G.add(m); m.updateMatrixWorld(); const b = new T.Box3().setFromObject(m, true), c = b.getCenter(V3()), g = b.getSize(V3()), h = Math.max(g.x, g.y) * 0.56, k = new T.OrthographicCamera(-h, h, h, -h, 0.1, 60); k.position.set(c.x, c.y, 20); const S = new T.Scene(); S.add(G); const z = new T.WebGLRenderTarget(px, px, { samples: 4 }), r = this.r; r.setRenderTarget(z); r.setClearColor(0, 0); r.clear(); r.render(S, k); const d = new Uint8Array(px * px * 4); r.readRenderTargetPixels(z, 0, 0, px, px, d); r.setRenderTarget(null); r.setClearColor(0x062e26, 1); z.dispose(); m.material.dispose();
    const cv = document.createElement('canvas'); cv.width = cv.height = px; const x = cv.getContext('2d'), I = x.createImageData(px, px); for (let y = 0; y < px; y++) I.data.set(d.subarray((px - 1 - y) * px * 4, (px - y) * px * 4), y * px * 4); x.putImageData(I, 0, 0); return cv.toDataURL('image/png');
  }

  takt(dt) {
    this.zeit += dt; this.groesse(); const U = this.vorhang.material.uniforms, a = 1 - Math.exp(-dt * 3.2); U.farbton.value.lerp(this.stoffZiel, a); U.glanz.value += (this.glanzZiel - U.glanz.value) * a; U.zeit.value += this.ruhig ? 0 : dt; this.stoss *= Math.exp(-dt * 2.2); U.stoss.value = this.stoss; const z = this.rz, i = this.ri ||= { ...z }, b = 1 - Math.exp(-dt * 6); for (const k of ['s', 'x', 'y']) i[k] += (z[k] - i[k]) * b;
    this.beben = Math.max(0, this.beben - dt * 1.9); const q = this.ruhig ? 0 : this.beben * this.beben, t = this.zeit * 34, k = this.kam; k.position.set(0, -0.1, this.H / i.s / (2 * TAN)); k.rotation.z = q * 0.03 * Math.sin(t * 1.3); k.setViewOffset(this.W, this.H, this.W / 2 - i.x + q * 16 * Math.sin(t), this.H / 2 - i.y + q * 16 * Math.sin(t * 1.21 + 2), this.W, this.H); k.updateMatrixWorld(); this._flugtakt(dt); this._funkentakt(dt); this.ru.zeit.value = this.zeit;
  }
  male(danach) {
    const r = this.r; r.setViewport(0, 0, this.W, this.H); r.clear(); if (this.flug) r.render(this.flug.szene, this.flug.kam); else r.render(this.szene, this.kam); if (this.glaeser.size) this._maleGlaeser(); r.clearDepth(); r.render(this.vorn, this.kam); danach?.();
  }
  /* Zu langsam? Dann lieber weniger Bildpunkte als Ruckeln */
  miss(ms) { this.bilder++; if (this.bilder < 40) return; this.lang = this.lang * 0.95 + ms * 0.05; if (this.bilder % 45 === 0 && this.lang > 24 && this.dichte > 1) { this.dichte = Math.max(1, this.dichte - 0.35); this.lang = 16; } }
}
