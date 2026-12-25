/* Das Tuch der Titelseite. Unter dem Satin liegt der Schriftzug: Auf der Grafikkarte spannt sich das Tuch über die Buchstaben
   (Hindernisproblem: jeder Punkt so hoch wie der Mittelwert der Nachbarn, aber nie tiefer als das, was darunter liegt).
   Unter dem Zeiger wandert etwas mit. Beim Scrollen wird das Tuch nach oben weggezogen. */
import * as T from './extern/three.module.min.js';
import * as SH from './shader.js';

const V = /* glsl */`varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const ENTSPANN = /* glsl */`precision highp float; varying vec2 vU; uniform sampler2D h, o; uniform vec2 px; uniform vec4 finger; uniform float bild, faellt;
void main(){ float a=texture2D(h,vU+vec2(px.x,0.)).r+texture2D(h,vU-vec2(px.x,0.)).r+texture2D(h,vU+vec2(0.,px.y)).r+texture2D(h,vU-vec2(0.,px.y)).r; vec2 d=(vU-finger.xy)*vec2(bild,1.); float f=finger.z*exp(-dot(d,d)/(finger.w*finger.w)); float u=max(texture2D(o,vU).r,f); gl_FragColor=vec4(max(u,a*.25-faellt),0.,0.,1.); }`;
const ZEIG = SH.GEMEIN + SH.SATIN + /* glsl */`varying vec2 vU; uniform sampler2D h; uniform vec2 px; uniform float bild, zeit, hub, dunkel; uniform vec3 farbton;
float falten(vec2 p, float ho){ float y=p.y+hub*1.6; vec2 zu=vec2(.35,2.4); vec2 q=p-zu; float w=atan(q.x,-q.y), l=length(q); float zug=smoothstep(0.,.5,hub); float x=mix(p.x*1.05+.16*sin(y*1.7+p.x), w*2.2, .35+.5*zug)+.03*sin(zeit*.4+y*2.);
  float ruhig=1.-smoothstep(.02,.5,ho)*.82; return (.050*sin(x*7.+1.4*sin(y*1.1))+.030*sin(x*17.+2.+sin(y*2.+x*3.))+.014*sin(x*34.+3.*sin(x*2.)))*ruhig*(1.+zug*1.5)+.012*sin(l*7.-w*9.)*ruhig; }
float H(vec2 u){ float a=texture2D(h,u).r; vec2 p=vec2((u.x*2.-1.)*bild,u.y*2.-1.); return a*.42+falten(p,a); }
void main(){ vec2 u=vU; float welle=.05*sin(vU.x*9.+hub*14.)+.03*sin(vU.x*21.-hub*9.); float kante=-.12+hub*1.42+(welle+.22*(vU.x-.62)*(vU.x-.62))*smoothstep(0.,.15,hub);
  float drunter=kante-vU.y; if(drunter>0.){ float s=exp(-drunter*9.)*.75*smoothstep(0.,.06,hub); gl_FragColor=vec4(0.,0.,0.,s); return; }
  u.y-=hub*1.15; vec2 e=px*1.2; vec2 g=vec2(H(u+vec2(e.x,0.))-H(u-vec2(e.x,0.)),H(u+vec2(0.,e.y))-H(u-vec2(0.,e.y)))/(4.*e*vec2(bild,1.));
  float saum=smoothstep(.0,.012,-drunter)*(1.-smoothstep(.0,.004,abs(-drunter-.026))*0.); vec3 N=normalize(vec3(-g*1.35,1.)); vec2 p=vec2((vU.x*2.-1.)*bild,vU.y*2.-1.); vec3 Vv=normalize(vec3(-p*.22,1.)); vec3 Tt=normalize(vec3(-N.y*N.x,1.,-N.y));
  vec3 o=satin(farbton,N,Tt,Vv,1.); float hh=H(u); o*=.62+.55*smoothstep(-.1,.42,hh); o*=.55+.55*smoothstep(2.1,.2,length(p*vec2(.62,.8)-vec2(-.1,.15))); if(-drunter<.03) o*=mix(.62,1.,smoothstep(.022,.03,-drunter)); o*=mix(.5,1.,saum); o*=1.-dunkel*smoothstep(.55,.0,vU.y); gl_FragColor=vec4(aus(o),1.); }`;

export class Relief {
  constructor(renderer, farbe) {
    this.r = renderer; this.geht = !!(renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float')); this.szene = new T.Scene(); this.kam = new T.Camera(); const u = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]));
    this.mE = new T.ShaderMaterial({ vertexShader: V, fragmentShader: ENTSPANN, depthTest: false, depthWrite: false, uniforms: u({ h: null, o: null, px: new T.Vector2(), finger: new T.Vector4(0.5, 0.5, 0, 0.13), bild: 1, faellt: 0.0034 }) });
    this.mZ = new T.ShaderMaterial({ vertexShader: V, fragmentShader: ZEIG, depthTest: false, depthWrite: false, transparent: true, uniforms: u({ h: null, px: new T.Vector2(), bild: 1, zeit: 0, hub: 0, dunkel: 0.45, farbton: new T.Color(farbe) }) });
    this.netz = new T.Mesh(new T.PlaneGeometry(2, 2), this.mZ); this.netz.frustumCulled = false; this.szene.add(this.netz); this.finger = { x: 0.5, y: 0.5, st: 0, z: 0 };
  }
  /* zeilen: [{ text, x, y, groesse }] in CSS-Pixeln (Grundlinie), w/h: Fenster */
  setze(w, h, zeilen, schrift) {
    if (!this.geht) return; const N = 720, W = w >= h ? N : Math.round((N * w) / h), H = w >= h ? Math.round((N * h) / w) : N, m = W / w, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; for (const z of zeilen) { x.font = `${z.groesse * m}px ${schrift}`; x.fillText(z.text, z.x * m, z.y * m); }
    const d = x.getImageData(0, 0, W, H).data; let a = new Float32Array(W * H); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] / 255; const kasten = (q, r) => { const t = new Float32Array(q.length), o = new Float32Array(q.length), n = 2 * r + 1; for (let y = 0; y < H; y++) { let s = 0; for (let i = -r; i <= r; i++) s += q[y * W + Math.min(W - 1, Math.max(0, i))]; for (let i = 0; i < W; i++) { t[y * W + i] = s / n; s += q[y * W + Math.min(W - 1, i + r + 1)] - q[y * W + Math.max(0, i - r)]; } } for (let i = 0; i < W; i++) { let s = 0; for (let y = -r; y <= r; y++) s += t[Math.min(H - 1, Math.max(0, y)) * W + i]; for (let y = 0; y < H; y++) { o[y * W + i] = s / n; s += t[Math.min(H - 1, y + r + 1) * W + i] - t[Math.max(0, y - r) * W + i]; } } return o; };
    const gr = Math.max(...zeilen.map(z => z.groesse)) * m, r1 = Math.max(1, Math.round(gr * 0.012)), r2 = Math.max(2, Math.round(gr * 0.05)), s = kasten(kasten(a, r1), r1), b = kasten(kasten(a, r2), r2), daten = new Uint16Array(W * H * 4); const start = new Uint16Array(W * H * 4); const weit = kasten(kasten(a, r2 * 3), r2 * 3); for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) { const q = y * W + i, z = ((H - 1 - y) * W + i) * 4, v = s[q] * (0.42 + 0.5 * Math.sqrt(b[q])); daten[z] = T.DataUtils.toHalfFloat(v); start[z] = T.DataUtils.toHalfFloat(Math.max(v, weit[q] * 0.2)); daten[z + 3] = start[z + 3] = 15360; }
    const tex = q => { const t = new T.DataTexture(q, W, H, T.RGBAFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; }; this.hindernis?.dispose(); this.hindernis = tex(daten); for (const t of this.ziele || []) t.dispose(); this.ziele = [0, 1].map(() => new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false })); this.start = tex(start); this.frisch = true;
    this.mE.uniforms.o.value = this.hindernis; for (const q of [this.mE, this.mZ]) { q.uniforms.px.value.set(1 / W, 1 / H); q.uniforms.bild.value = w / h; } this.w = w; this.h = h; this.warm = 60;
  }
  zeiger(x, y, st) { this.finger.x = x / this.w; this.finger.y = 1 - y / this.h; this.finger.z = st; }
  male(dt, hub) {
    if (!this.geht || !this.ziele || hub > 1.02) return; const r = this.r, f = this.finger, U = this.mE.uniforms, alt = r.getRenderTarget(); f.st += (f.z - f.st) * (1 - Math.exp(-dt * 7)); const v = U.finger.value; v.x += (f.x - v.x) * (1 - Math.exp(-dt * 9)); v.y += (f.y - v.y) * (1 - Math.exp(-dt * 9)); v.z = f.st * 0.7;
    this.netz.material = this.mE; const n = this.warm > 0 ? 16 : 8; if (this.warm > 0) this.warm--; for (let i = 0; i < n; i++) { U.h.value = this.frisch ? this.start : this.ziele[0].texture; this.frisch = false; r.setRenderTarget(this.ziele[1]); r.render(this.szene, this.kam); this.ziele.reverse(); } r.setRenderTarget(alt); this.netz.material = this.mZ; const Z = this.mZ.uniforms; Z.h.value = this.ziele[0].texture; Z.zeit.value += dt; Z.hub.value = hub; r.render(this.szene, this.kam);
  }
}
