/* Alle Oberflächen: Haut, Augen, Haare, Dinge, Stoff. Jeder Shader gibt fertige Bildschirmfarben aus (aus()),
   deshalb sehen Spiegelbilder in Texturen und das große Bild gleich aus. */
import { LICHT } from './form.js';
export const BEULEN = 30, FALTEN = 9, ROT = 8, GRUPPEN = 48;
const f3 = a => `vec3(${a.map(v => v.toFixed(4)).join(',')})`;

export const GEMEIN = /* glsl */`
precision highp float;
const vec3 LICHT = ${f3(LICHT)};
float h11(float n){ return fract(sin(n)*43758.5453); }
float h31(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
vec3 h33(vec3 p){ p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453); }
float rausch(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float wolke(vec3 p){ return rausch(p)*.55+rausch(p*2.1+3.)*.3+rausch(p*4.3+7.)*.15; }
vec3 lin(vec3 c){ return c*c*(c*.305+.695); }
vec3 aus(vec3 c){ c=max(c,0.); c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(1./2.2)); }
/* Studio: großes weiches Fenster links oben, schmaler Streifen rechts, Farbschein vom Stoff ringsum */
vec3 studio(vec3 r, float rau, vec3 stoff){
  float k=mix(.04,.5,rau), a=smoothstep(-k,k,.36-abs(r.x+.52))*smoothstep(-k,k,.34-abs(r.y-.55))*step(0.,r.z);
  float b=smoothstep(-k,k,.07-abs(r.x-.78))*smoothstep(-k,k,.55-abs(r.y-.1))*step(-.2,r.z);
  return vec3(1.,.97,.92)*a*2.2*(1.-rau*.5)+vec3(.8,.9,1.)*b*1.1*(1.-rau*.4)+stoff*.28*(.6+.4*r.y)+vec3(.05);
}
float ggx(float nh, float r){ float a=r*r,a2=a*a,d=nh*nh*(a2-1.)+1.; return a2/(3.1416*d*d); }
`;

export const VERFORM = /* glsl */`
#define NB ${BEULEN}
uniform vec4 bC[NB]; uniform vec4 bV[NB]; uniform int bN; uniform float kiefer; uniform vec3 wackel; uniform float mundY; uniform float zeit;
vec3 verform(vec3 p, vec3 n, float locker){
  float w0=.03+.5*smoothstep(.18,.6,abs(p.x)), g=(1.-smoothstep(mundY-w0,mundY+w0,p.y))*smoothstep(-.45,.45,p.z)*smoothstep(-1.5,-1.,p.y)*kiefer;
  vec3 q=p+vec3(0.,-g,-.22*g);
  for(int i=0;i<NB;i++){ if(i>=bN) break; vec3 d=p-bC[i].xyz; float t=dot(d,d)/(bC[i].w*bC[i].w); if(t<1.){ float w=(1.-t)*(1.-t); q+=w*(bV[i].xyz+n*bV[i].w); } }
  return q+wackel*locker;
}`;

/* ---------------- Haut ---------------- */
export const HAUT_V = GEMEIN + VERFORM + /* glsl */`
attribute vec4 licht; attribute vec2 mund;
varying vec3 vB, vN, vW; varying vec4 vL; varying vec2 vM;
void main(){
  vec3 p=position,n=normal,t=normalize(cross(n,abs(n.y)<.9?vec3(0,1,0):vec3(1,0,0))),b=cross(n,t); float e=.012;
  vec3 q=verform(p,n,licht.w), qt=verform(p+t*e,n,licht.w), qb=verform(p+b*e,n,licht.w);
  vec3 m=normalize(cross(qt-q,qb-q)); if(dot(m,n)<-.2) m=n;
  vB=p; vL=licht; vM=mund; vN=normalize(mat3(modelMatrix)*m); vec4 w=modelMatrix*vec4(q,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;
}`;

export const HAUT_F = GEMEIN + /* glsl */`
#define NF ${FALTEN}
#define NR ${ROT}
varying vec3 vB, vN, vW; varying vec4 vL; varying vec2 vM;
uniform float zeit, dreck, trocken, nurMaske, deckkraft; uniform vec3 haut, haut2, lippe, stoff, maske; uniform sampler2D farbe, material;
uniform vec4 fC[NF]; uniform vec3 fT[NF]; uniform vec3 fB[NF]; uniform vec4 fD[NF]; uniform vec4 rot[NR]; uniform float flecken; uniform mat3 dreh;
vec2 karte(vec3 p){ float a=atan(p.x,p.z)/3.14159265, t=abs(a); return vec2(.5+.5*sign(a)*t*(2.-t),(p.y+1.6)/3.1); }
float falten(vec3 p){
  float h=0.;
  for(int i=0;i<NF;i++){ if(fC[i].w<.01) continue; vec3 d=p-fC[i].xyz; float u=dot(d,fT[i])/fD[i].x, v=dot(d,fB[i])/fD[i].y; if(abs(u)>1.||abs(v)>1.4||dot(d,d)>.4) continue;
    v+=fD[i].w*u*u+.09*sin(u*7.+fD[i].z*3.+float(i)*2.)+.05*sin(u*15.-fD[i].z*4.); float z=v*fD[i].z*.0+v; float s=abs(fract(z*1.5+.5)-.5)*2.;
    h-=fC[i].w*smoothstep(1.,.45,abs(u))*smoothstep(1.25,.8,abs(v))*(1.-smoothstep(0.,.42,s)); }
  return h;
}
void main(){
  vec2 uv=karte(vB); vec4 F=texture2D(farbe,uv); vec4 M=texture2D(material,uv); vec3 N=normalize(vN), V=normalize(cameraPosition-vW); if(dot(N,V)<0.) N=normalize(N+V*(.02-dot(N,V)));
  float mk=smoothstep(.35,.6,M.b); if(nurMaske>.5&&mk<.5) discard;
  float n1=wolke(vB*2.6+5.), n2=rausch(vB*46.), poren=rausch(vB*88.);
  float fh=falten(vB)*(1.-mk); vec3 fg=vec3(0.); if(mk<.99){ const float e=.0035; fg=(vec3(falten(vB+vec3(e,0.,0.)),falten(vB+vec3(0.,e,0.)),falten(vB+vec3(0.,0.,e)))*(1.-mk)-fh)/e; }
  vec3 z=h33(floor(vB*17.)); vec3 zp=(floor(vB*17.)+.25+.5*z)/17.; float mit=step(1.-dreck*.62,h31(floor(vB*17.)+9.))*smoothstep(.0155,.007,length(vB-zp))*smoothstep(.2,.5,vB.z)*step(.004,dreck);
  float h=(n2-.5)*.0022+(poren-.5)*.0014-mit*.005;
  if(mk>.01){ vec3 c=h33(floor(vB*9.)); float riss=1.; for(int i=0;i<8;i++){ vec3 o=vec3(float(i&1),float((i>>1)&1),float((i>>2)&1)); vec3 g=floor(vB*9.-.5)+o; float r=length(vB*9.-g-h33(g)); riss=min(riss,r);} h=mix(h,.02*mk+.006*sin(vB.y*60.+n1*22.)*(1.-trocken)+trocken*.014*smoothstep(.1,.5,riss),mk); }
  vec3 dx=dFdx(vW),dy=dFdy(vW),r1=cross(dy,N),r2=cross(N,dx); float det=dot(dx,r1); vec3 gr=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); vec3 B=normalize(abs(det)*N-gr*(1.+.0*zeit)); if(any(isnan(B))) B=N; fg=dreh*fg*.034; B=normalize(B-(fg-dot(fg,N)*N));

  vec3 c=mix(haut,haut2,smoothstep(.35,.72,n1)*flecken); c=mix(c,c*vec3(1.12,.78,.76),.35*vL.z+.18*smoothstep(.55,.0,length(vB-vec3(0.,-.1,1.05))));
  c=mix(c,lippe,vM.x*.85); c=mix(c,vec3(.20,.02,.035),vM.y);
  float dr=0.; for(int i=0;i<NR;i++){ if(rot[i].w<=0.) continue; float a=length(vB-rot[i].xyz)/.2; dr+=rot[i].w*smoothstep(1.,.15,a+.25*(n2-.5)); } c=mix(c,vec3(.86,.09,.10),clamp(dr,0.,.75)*(1.-vM.y));
  float sch=dreck*smoothstep(.42,.75,wolke(vB*3.7+11.))*smoothstep(-.1,.5,vB.z); c=mix(c,c*vec3(.52,.47,.26),sch*.8); c=mix(c,vec3(.03,.025,.02),mit*.95);
  c*=1.+fh*.5; c=mix(c,c*vec3(1.05,.72,.70),-fh*.35); c=mix(c,lin(F.rgb/max(F.a,.004)),F.a);
  float rau=mix(.46,.36,vM.x)-dreck*.13*smoothstep(.3,.6,n1); rau=mix(rau,.2,M.r*F.a); float glanz=1.+dreck*1.1;
  if(mk>.01){ vec3 mc=mix(maske,maske*1.12+.06,trocken); mc*=.9+.2*n1; c=mix(c,mc,mk); rau=mix(rau,mix(.22,.7,trocken),mk); }

  float ao=mix(vL.x,1.,mk*.25), sha=mix(.35,1.,vL.y), nl=dot(B,LICHT); vec3 wrap=vec3(.42,.17,.12)*(1.-mk*.7); vec3 dif=clamp((nl+wrap)/(1.+wrap),0.,1.); dif*=dif*.35+.65;
  vec3 schatt=mix(vec3(sha*.75+.25,sha,sha),vec3(1.),0.); float oben=.5+.5*B.y, fuell=max(0.,dot(B,normalize(vec3(.9,-.05,.55))));
  vec3 L=vec3(1.,.94,.86)*1.95*dif*schatt+(mix(stoff*.45,vec3(.42,.46,.52),oben)*.55+fuell*vec3(.36,.44,.58)*.42)*ao;
  float rand=pow(1.-max(0.,dot(B,V)),3.);
  vec3 o=c*L*mix(1.,ao,.55)+c*vec3(1.,.28,.16)*vL.z*max(0.,-dot(N,LICHT)*.5+.35)*1.15+stoff*rand*.6*ao;
  vec3 H=normalize(LICHT+V); float nh=max(0.,dot(B,H)), fr=.035+.965*pow(1.-max(0.,dot(V,H)),5.); vec3 R=reflect(-V,B);
  o+=glanz*sha*max(0.,nl)*(ggx(nh,rau)*.05+ggx(nh,rau*.55)*.010)*fr*13.+studio(R,rau,stoff)*(.022+.34*rand)*ao*glanz*mix(.5,1.5,1.-rau);
  if(M.g>.02){ vec3 g=h33(floor(vB*95.)); float fl=pow(max(0.,dot(normalize(g-.5),normalize(B+V*.4))),14.); o+=M.g*(fl*7.+.12)*mix(lin(F.rgb/max(F.a,.004)),vec3(1.),.5); }
  gl_FragColor=vec4(aus(o),deckkraft);
}`;

/* Kleinteile auf der Haut (Pickel, Warzen, Haare, Zähne): hängen mit ihrer Wurzel am verformten Kopf */
export const AUF_V = GEMEIN + VERFORM + /* glsl */`
#define NG ${GRUPPEN}
attribute vec3 wurzel, wnormale; attribute vec4 daten; /* Gruppe, Länge entlang 0–1, Farbton, locker */ uniform vec4 gr[NG]; /* Größe, Druck, Reife, Zug */ uniform vec3 zug;
varying vec3 vN, vW; varying float vT, vF, vR;
void main(){
  int k=int(daten.x+.5); vec4 g=gr[k]; vec3 w=verform(wurzel,wnormale,daten.w), o=(position-wurzel)*g.x; float hoch=dot(o,wnormale); o=o-wnormale*hoch+wnormale*hoch*(1.+g.y); o*=1.-.18*g.y*(1.-daten.y);
  vec3 q=w+o; q+=zug*g.w*daten.y; if(g.x<.02) q=vec3(0.,0.,-99.);
  vN=normalize(mat3(modelMatrix)*normal); vT=daten.y; vF=daten.z; vR=g.z; vec4 W=modelMatrix*vec4(q,1.); vW=W.xyz; gl_Position=projectionMatrix*viewMatrix*W;
}`;
export const PICKEL_F = GEMEIN + /* glsl */`
varying vec3 vN, vW; varying float vT, vF, vR; uniform vec3 haut, stoff;
void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vW); vec3 rosa=mix(haut,vec3(.80,.10,.10),.62+.25*vR), gelb=mix(vec3(.96,.86,.52),vec3(1.,.97,.80),vR), braun=haut*vec3(.42,.30,.28);
  vec3 c=vF<.5?mix(rosa,gelb,smoothstep(.70-.12*vR,.86-.1*vR,vT)):braun*(.8+.5*rausch(vW*40.)); float nl=dot(N,LICHT); vec3 w=vec3(.45,.2,.15); vec3 d=clamp((nl+w)/(1.+w),0.,1.);
  vec3 H=normalize(LICHT+V); float r=vF<.5?.22:.5; vec3 o=c*(d*1.9+.32+stoff*.2)+ggx(max(0.,dot(N,H)),r)*.35*max(0.,nl)+studio(reflect(-V,N),r,stoff)*.09; gl_FragColor=vec4(aus(o),1.); }`;
export const HAAR_F = GEMEIN + /* glsl */`
varying vec3 vN, vW; varying float vT, vF, vR; uniform vec3 haar, stoff;
void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vW),H=normalize(LICHT+V); vec3 c=haar*(.65+.7*vF)*(.55+.6*vT); float nl=.5+.5*dot(N,LICHT);
  vec3 o=c*(nl*1.8+.25)+stoff*c*.4+pow(max(0.,dot(N,H)),22.)*.4*(haar+.25); gl_FragColor=vec4(aus(o),1.); }`;
export const ZAHN_F = GEMEIN + /* glsl */`
varying vec3 vN, vW; varying float vT, vF, vR; uniform float gelb; uniform vec3 stoff;
void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vW); float n=wolke(vW*9.+vF*9.); vec3 c;
  if(vF<-.5) c=vec3(.72,.16,.20)*(.8+.4*n); else { c=mix(vec3(.93,.92,.86),mix(vec3(.74,.55,.14),vec3(.30,.19,.05),smoothstep(.45,.75,n)),gelb); c=mix(c,vec3(.06,.03,.02),gelb*step(.93,h11(floor(vF*37.)))); c*=mix(.72,1.,vT); }
  float nl=dot(N,LICHT); vec3 o=c*(clamp(nl*.7+.3,0.,1.)*1.7+.32)+studio(reflect(-V,N),.12+gelb*.5,stoff)*(.16-.1*gelb); gl_FragColor=vec4(aus(o*.8),1.); }`;

/* Augenlider: Haut, die den Lidschatten aus derselben Farbkarte liest */
export const LID_V = GEMEIN + /* glsl */`uniform mat4 lokal; varying vec3 vN,vW,vB; varying float vK; void main(){ vB=(lokal*vec4(position,1.)).xyz; vK=uv.y; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const LID_F = GEMEIN + /* glsl */`varying vec3 vN,vW,vB; varying float vK; uniform vec3 haut, haut2, stoff; uniform sampler2D farbe, material;
vec2 karte(vec3 p){ float a=atan(p.x,p.z)/3.14159265, t=abs(a); return vec2(.5+.5*sign(a)*t*(2.-t),(p.y+1.6)/3.1); }
void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vW); if(dot(N,V)<0.) N=-N; vec2 uv=karte(vB); vec4 F=texture2D(farbe,uv),M=texture2D(material,uv); vec3 c=mix(haut,haut2,.55)*vec3(.98,.86,.86); float adr=smoothstep(.55,.72,wolke(vB*13.)); c=mix(c,c*vec3(.86,.62,.72),adr*.5); c=mix(c,lin(F.rgb/max(F.a,.004)),F.a);
  float nl=dot(N,LICHT); vec3 w=vec3(.42,.17,.12); vec3 d=clamp((nl+w)/(1.+w),0.,1.); vec3 H=normalize(LICHT+V); vec3 o=c*(d*1.85+.32+stoff*.16)+ggx(max(0.,dot(N,H)),.4)*.16*max(0.,nl)+studio(reflect(-V,N),.45,stoff)*.05; if(M.g>.02){ vec3 g=h33(floor(vB*95.)); o+=M.g*(pow(max(0.,dot(normalize(g-.5),normalize(N+V*.4))),14.)*7.); } gl_FragColor=vec4(aus(o),1.); }`;

/* ---------------- Auge ---------------- */
export const AUGE_V = GEMEIN + /* glsl */`varying vec3 vP,vN,vW; void main(){ vP=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const AUGE_F = GEMEIN + /* glsl */`
varying vec3 vP,vN,vW; uniform vec3 iris, stoff; uniform float pupille, adern, lidschatten;
void main(){ vec3 p=normalize(vP),N=normalize(vN),V=normalize(cameraPosition-vW); float r=acos(clamp(p.z,-1.,1.)), a=atan(p.y,p.x);
  vec3 c=vec3(.93,.91,.88); float ad=pow(abs(sin(a*9.+rausch(p*7.)*7.)),18.)*smoothstep(.62,1.25,r); c=mix(c,vec3(.78,.12,.10),clamp(ad*adern*1.6+smoothstep(.8,1.5,r)*.45*adern,0.,.85));
  float R=.52; if(r<R+.03){ float s=rausch(vec3(a*9.,r*5.,1.))*.5+rausch(vec3(a*22.,r*9.,3.))*.5; vec3 i=mix(iris*1.35,iris*.45,smoothstep(.2,R,r)+.25*(s-.5)); i=mix(i,iris*1.9+.08,.5*smoothstep(.62,.2,abs(r-pupille*R-.10)*6.)); i*=1.-.75*smoothstep(R-.10,R,r); c=mix(i,c,smoothstep(R-.02,R+.03,r)); c=mix(vec3(.012),c,smoothstep(pupille*R-.025,pupille*R+.025,r)); }
  float nl=dot(N,LICHT); vec3 o=c*(clamp(nl*.65+.35,0.,1.)*1.45+.22); vec3 yy=N; o*=mix(1.,.42,smoothstep(.25,.95,N.y+lidschatten)*.9)*mix(1.,.6,smoothstep(-.5,-1.,N.y));
  o+=studio(reflect(-V,N),.02,stoff)*vec3(.5); vec3 H=normalize(LICHT+V); o+=pow(max(0.,dot(N,H)),420.)*5.; gl_FragColor=vec4(aus(o),1.); }`;

/* ---------------- Dinge: Werkzeuge, Perücken, Kram. Farbe, Glanz und Metall stecken in den Punkten ---------------- */
export const DING_V = GEMEIN + /* glsl */`attribute vec3 ton; attribute vec2 stoffart; varying vec3 vN,vW,vC,vP; varying vec2 vS; uniform float dehnung;
void main(){ vC=ton; vS=stoffart; vP=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const DING_F = GEMEIN + /* glsl */`varying vec3 vN,vW,vC,vP; varying vec2 vS; uniform vec3 stoff, farbton; uniform float deckkraft, mischung;
void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vW),H=normalize(LICHT+V); if(dot(N,V)<0.) N=-N; float rau=1.-vS.x, me=vS.y; vec3 c=vC; if(me<0.){ c*=farbton; me=0.; }
  float nl=dot(N,LICHT); vec3 d=c*(1.-me*.85)*(clamp((nl+.25)/1.25,0.,1.)*1.9+.28*(.6+.4*N.y)+stoff*.22); float fr=pow(1.-max(0.,dot(N,V)),4.);
  vec3 s=studio(reflect(-V,N),rau*.8,stoff)*mix(vec3(.06+.5*fr),c*1.6,me)*(1.2-rau*.7)+ggx(max(0.,dot(N,H)),max(.12,rau))*max(0.,nl)*mix(vec3(.05),c*.4,me)*2.;
  gl_FragColor=vec4(aus(d+s),deckkraft); }`;

/* ---------------- Stoff: Satin und OP-Tuch ---------------- */
export const TUCH_V = GEMEIN + /* glsl */`varying vec3 vN,vW,vT; varying vec2 vU; attribute vec3 faden; void main(){ vU=uv; vN=normalize(mat3(modelMatrix)*normal); vT=normalize(mat3(modelMatrix)*faden); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const SATIN = /* glsl */`
vec3 satin(vec3 c, vec3 N, vec3 T, vec3 V, float glanz){
  float nl=dot(N,LICHT), nv=max(.001,dot(N,V)); vec3 H=normalize(LICHT+V); float th=dot(T,H), st=sqrt(max(0.,1.-th*th)), nh=max(0.,dot(N,H));
  vec3 tief=c*c*.75; vec3 o=mix(tief,c,smoothstep(-.25,.85,nl))*(clamp(nl*.8+.2,0.,1.)*1.35+.14);
  vec3 hell=mix(c,vec3(1.),.20)+c*.35+.02; o+=glanz*hell*(pow(st,46.)*pow(nh,3.)*.85+pow(nh,30.)*.40)*smoothstep(-.15,.35,nl);
  vec3 H2=normalize(normalize(vec3(.95,.25,.35))+V); o+=glanz*hell*pow(max(0.,dot(N,H2)),16.)*.22; o+=c*pow(1.-nv,2.5)*(.35+.4*glanz); return o; }`;
export const TUCH_F = GEMEIN + SATIN + /* glsl */`varying vec3 vN,vW,vT; varying vec2 vU; uniform vec3 farbton; uniform float glanz, deckkraft;
void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vW); if(dot(N,V)<0.) N=-N; vec3 c=farbton; float saum=smoothstep(.0,.004,min(min(vU.x,1.-vU.x),min(vU.y,1.-vU.y))-.022); c*=mix(.72,1.,max(saum,step(min(min(vU.x,1.-vU.x),min(vU.y,1.-vU.y)),.018)));
  gl_FragColor=vec4(aus(satin(c,N,normalize(vT),V,glanz)),deckkraft); }`;
/* Vorhang hinter allem: hängende Bahnen, rein gerechnet */
export const VORHANG_V = /* glsl */`varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=vec4(position.xy,.9999,1.); }`;
export const VORHANG_F = GEMEIN + SATIN + /* glsl */`varying vec2 vU; uniform float zeit, glanz, bild, stoss; uniform vec3 farbton;
float hoehe(vec2 p){ float y=p.y, s=.05*sin(zeit*.35+p.x*1.2)+stoss*.12*sin(p.x*9.-zeit*16.); float x=p.x+s*(1.1-y)*.5+.10*sin(y*1.1+p.x*.8); float w=.16*sin(x*4.1+.5*sin(y*.9))+.10*sin(x*9.3+1.7+.7*sin(y*1.3+x))+.045*sin(x*19.+y*1.1+2.*sin(x*2.))+.02*sin(x*37.+3.*sin(y*.7+x*3.));
  float zug=.05*sin((x*3.+y*5.)+2.*sin(x*2.-y))*smoothstep(1.2,-1.,y); return w+zug; }
void main(){ vec2 p=vec2(vU.x*bild,vU.y); float e=.004,h=hoehe(p); vec3 N=normalize(vec3(-(hoehe(p+vec2(e,0.))-h)/e*.62,-(hoehe(p+vec2(0.,e))-h)/e*.62,1.)); vec3 V=normalize(vec3(-p*.25,1.)),T=normalize(vec3(-N.y*.1,1.,-N.y)); vec3 c=farbton;
  float web=mix(1.,.94+.12*h31(floor(vec3(vU*vec2(bild,1.)*420.,1.))),1.-glanz); vec3 o=satin(c,N,T,V,glanz)*web; o*=.42+.62*smoothstep(1.9,.15,length(p*vec2(.8,.95)-vec2(-.15,.2))); o*=.80+.28*smoothstep(-.32,.22,h); gl_FragColor=vec4(aus(o*.92),1.); }`;
/* Kleine Leuchtpunkte und Spritzer */
export const FUNKE_V = /* glsl */`attribute vec4 punkt; attribute vec4 pfarbe; varying vec4 vC; uniform float mass; void main(){ vC=pfarbe; vec4 m=viewMatrix*vec4(punkt.xyz,1.); gl_Position=projectionMatrix*m; gl_PointSize=punkt.w*mass/max(.1,-m.z); }`;
export const FUNKE_F = /* glsl */`precision highp float; varying vec4 vC; void main(){ vec2 p=gl_PointCoord*2.-1.; float r=length(p); if(vC.a>1.5){ float s=max(0.,1.-abs(p.x)*abs(p.y)*26.-r); if(s<=0.) discard; gl_FragColor=vec4(vC.rgb,min(1.,s*2.)*(vC.a-1.5)*2.); } else { if(r>1.) discard; float l=smoothstep(.55,.1,length(p-vec2(-.3,-.35))); gl_FragColor=vec4(mix(vC.rgb*(1.-.35*r*r),vec3(1.),l*.7),min(1.,vC.a*2.)*smoothstep(1.,.86,r)); } }`;
