const p = `#version 300 es
precision highp float; precision highp sampler3D;
`, F = `
const vec2 IMG = vec2(2560., 1780.); const float HZ = @HZ@, FOC = @FOC@, EYE = 1.6;
float hash(float n){ return fract(sin(n)*43758.5453); }
vec2 hash2(vec2 p){ p = vec2(dot(p,vec2(127.1,311.7)), dot(p,vec2(269.5,183.3))); return fract(sin(p)*43758.5453); }
float lum(vec3 c){ return dot(c, vec3(.299,.587,.114)); }
`, L = p + "out vec2 p; void main(){ p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position = vec4(p*2.-1.,0,1); }", I = p + `
in vec2 p; out vec4 o; uniform float uZ;
vec3 h3(vec3 p, float n){ p = mod(p,n); p = vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453); }
float worley(vec3 x, float n){ x*=n; vec3 i=floor(x), f=fract(x); float d=1.;
  for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){ vec3 g=vec3(a,b,c); vec3 r=g+h3(i+g,n)-f; d=min(d,dot(r,r)); } return 1.-sqrt(d); }
float grad(vec3 x, float n){ x*=n; vec3 i=floor(x), f=fract(x), u=f*f*f*(f*(f*6.-15.)+10.);
  #define G(v) dot(h3(i+v,n)*2.-1., f-v)
  return mix(mix(mix(G(vec3(0,0,0)),G(vec3(1,0,0)),u.x),mix(G(vec3(0,1,0)),G(vec3(1,1,0)),u.x),u.y),
             mix(mix(G(vec3(0,0,1)),G(vec3(1,0,1)),u.x),mix(G(vec3(0,1,1)),G(vec3(1,1,1)),u.x),u.y),u.z); }
void main(){ vec3 x=vec3(p,uZ);
  float pf=0., a=.5; for(int i=0;i<5;i++){ pf+=a*grad(x,4.*exp2(float(i))); a*=.5; } pf=clamp(pf*.9+.5,0.,1.);
  float w=worley(x,4.)*.625+worley(x,8.)*.25+worley(x,16.)*.125;
  float d=worley(x,8.)*.55+worley(x,16.)*.3+worley(x,28.)*.15;
  float pw=clamp((pf-(w*-1.+1.)*.55)/(1.-(1.-w)*.55),0.,1.);
  o=vec4(mix(pw,pf,.25),d,pf,1.); }`, D = p + F + `
in vec2 p; out vec4 o;
uniform sampler3D uNoise; uniform sampler2D uMaps, uPrev; uniform vec2 uWind;
uniform float uTime, uCover, uDens, uDark, uNight, uOver, uBlend, uFrame; uniform int uSteps;
const float LO=1300., HI=3100.;
float dens(vec3 q, bool fine){
  float h=(q.y-LO)/(HI-LO); if(h<0.||h>1.) return 0.;
  vec3 w=q+vec3(uWind.x,0.,uWind.y);
  float big=texture(uNoise,vec3(w.xz/19000.,.37)).b, mid=textureLod(uNoise,w/vec3(5200.,4200.,5200.),0.).r;
  float cov=uCover+(big-.5)*mix(1.1,.45,uOver);
  float prof=smoothstep(0.,mix(.10,.22,uOver),h)*(1.-smoothstep(mix(.35,.5,uOver),1.,h));
  float d=mid*.75+.25*big-(1.-cov)*.86; d=d*prof; if(d<=0.) return 0.;
  if(fine){ float e=textureLod(uNoise,w/vec3(1500.)+vec3(0.,-uTime*.0016,0.),0.).g; float e2=textureLod(uNoise,w/vec3(430.),0.).g;
    float e3=textureLod(uNoise,w/vec3(150.),0.).g;
    d-=(1.-(e*.52+e2*.32+e3*.16))*mix(.34,.17,uOver)*(1.-smoothstep(0.,.42,d)); d*=mix(2.6,1.,uOver); }
  return max(d,0.)*uDens; }
float hg(float c,float g){ return (1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.0796; }
void main(){
  vec2 px=vec2(p.x,1.-p.y)*IMG; vec4 prev=texture(uPrev,p);
  if(textureLod(uMaps,px/IMG,2.).r<.004||px.y>HZ-3.){ o=vec4(0,0,0,1); return; }
  vec3 rd=normalize(vec3((px.x-1280.)/FOC,(HZ-px.y)/FOC,1.));
  float t0=LO/rd.y, t1=min(HI/rd.y,t0+16000.); float reach=exp(-t0/21000.);
  vec3 sun=normalize(mix(vec3(.50,.20,.80),vec3(.25,.9,.35),uOver)); float c=dot(rd,sun);
  vec3 sunC=mix(mix(vec3(.92,.70,.50),vec3(.50,.53,.57),uOver),mix(vec3(.10,.125,.19),vec3(.055,.065,.09),uOver),uNight);
  vec3 top=mix(mix(vec3(.66,.71,.80),vec3(.86,.89,.93),uOver),vec3(.13,.17,.27),uNight);
  vec3 bot=mix(mix(vec3(.47,.52,.62),vec3(.47,.51,.565),uOver),mix(vec3(.050,.066,.115),vec3(.062,.070,.098),uOver),uNight)*mix(1.,.56,uDark);
  top*=mix(1.,.72,uDark);
  float ph=mix(hg(c,.62),hg(c,-.15),.45)*mix(4.2,7.,uOver)+.18;
  int n=uSteps; float dt=(t1-t0)/float(n);
  float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uFrame*.61803);
  float T=1., t=t0+dt*j; vec3 L=vec3(0);
  for(int i=0;i<n;i++){ vec3 q=rd*t; float d=dens(q,true);
    if(d>.001){ float tau=0., ls=130.; vec3 s=q; for(int k=0;k<4;k++){ s+=sun*ls; tau+=dens(s,k<1)*ls; ls*=2.; }
      tau*=.011; float h=(q.y-LO)/(HI-LO);
      float li=max(exp(-tau),.55*exp(-tau*.22)); float powder=mix(1.,1.-exp(-d*14.),.45);
      vec3 S=sunC*li*powder*ph+mix(bot,top,clamp(h*1.25+.08,0.,1.))*mix(.80,1.,smoothstep(.0,.35,.35-d));
      float a=exp(-d*dt*.0085); L+=T*(1.-a)*S; T*=a; if(T<.012){T=0.;break;} }
    t+=dt; }
  L=mix(L,1.-exp(-L*1.35),.75*(1.-uOver)*(1.-uNight)); vec4 r=vec4(L*reach,1.-(1.-T)*reach);
  o=mix(prev,r,uBlend); }`, S = p + F + `
in vec2 p; out vec4 o;
uniform sampler2D uPhoto,uFg,uGrey,uSky,uMaps,uClouds,uWinterFg,uWinterSun,uWinterSky,uWinterMaps; uniform sampler3D uNoise; uniform float uWinter;
uniform sampler2D uBase; uniform float uOwn;   // a house of the person's own: where its paving meets the walls, column by column
uniform vec4 uFit; uniform float uTime,uLive,uOver,uDark,uNight,uFog,uWet,uRain,uFlash,uBolt; uniform vec2 uFlashAt; uniform vec2 uFogMove;
float ripples(vec2 g, out vec2 n){ n=vec2(0); float s=0.;
  for(int k=0;k<3;k++){ vec2 q=g*(5.+float(k)*2.3)+float(k)*7.7, i=floor(q), f=fract(q)-.5; vec2 h=hash2(i+float(k)*31.);
    float t=fract(uTime*(1.1+h.x*.5)+h.y); vec2 h2=hash2(i+floor(uTime*(1.1+h.x*.5)+h.y)*3.1); if(h2.x>.25+uRain*.6) continue;
    vec2 d=f-(h2-.5)*.5; float r=length(d), w=sin((r-t*.42)*70.)*smoothstep(.07,.0,abs(r-t*.42))*(1.-t); n+=d/max(r,.01)*w; s+=abs(w); } return s; }
void main(){
  vec2 uv=uFit.xy+vec2(p.x,1.-p.y)*uFit.zw; vec2 px=uv*IMG;
  vec3 orig=texture(uPhoto,uv).rgb;
  vec4 m=texture(uMaps,uv); float dist=30.*m.g/max(1.-m.g,.02);
  float dull=uOver*(1.-uNight); vec3 fg=mix(texture(uFg,uv).rgb,texture(uGrey,uv).rgb,dull);
  // ---- the light of a grey day on a photo taken in the evening sun
  vec3 soft=textureLod(uFg,uv,6.5).rgb; float a=m.r;
  float grass=smoothstep(HZ+265.,HZ+335.,px.y)*(1.-m.b); float sl=mix(lum(soft)/max(1.-textureLod(uMaps,uv,6.5).r,.25),lum(textureLod(uGrey,uv,5.2).rgb),grass);
  vec3 day=fg*mix(1.,pow(mix(.40,.36,grass)/(sl+.10),mix(.42,.30,grass)),uOver*.85);
  float l=lum(day); float warm=clamp((day.r-day.b)*2.2,0.,1.);
  day=mix(day,vec3(l),uOver*(.26+.22*warm)); day=mix(day,day*vec3(.88,.955,1.04),uOver);
  float hi=smoothstep(.45,1.,l); day*=1.-uOver*(.07+.13*hi)-uDark*.17;
  // lamps and windows keep their light at night
  float lampy=smoothstep(.16,.5,fg.r)*smoothstep(.02,.2,fg.r-fg.b);
  vec3 ngt=mix(fg,mix(fg,vec3(lum(fg)),.35)*vec3(.78,.86,.95),uOver*(1.-lampy)*.8);
  vec3 land=mix(day,ngt,uNight);
  // ---- a winter garden: photos of its own, one in the sun, one on a grey day
  if(uWinter>.001){ vec3 w=mix(texture(uWinterSun,uv).rgb,texture(uWinterFg,uv).rgb,uOver); land=mix(land,w*mix(mix(vec3(1.),vec3(.955,.965,.975),uOver)*(1.-uDark*.2),vec3(1.),uNight),uWinter); a=mix(a,texture(uWinterMaps,uv).r,uWinter); }
  // ---- wet ground
  float ground=smoothstep(HZ+225.,HZ+285.,px.y)*(1.-m.b)*(1.-(1.-uOwn)*smoothstep(1400.,1500.,px.y)*(1.-smoothstep(380.,700.,px.x)));
  land*=1.-uWet*(.16*ground+.02);
  if(uWet>.01&&m.b>.01){
    float z=EYE*FOC/max(px.y-HZ,20.); vec2 g=vec2((px.x-1280.)/FOC*z,z);
    vec2 n; ripples(g,n); float pud=smoothstep(.35,.62,texture(uNoise,vec3(g*.11,.2)).b);
    float base=(uOwn>.5?texture(uBase,vec2(uv.x,.5)).r:mix(1290.,1262.,clamp((px.x-465.)/740.,0.,1.)))/IMG.y; vec2 r=vec2(uv.x,2.*base-uv.y)+n*uRain*vec2(.004,.009);
    vec3 rf=vec3(0); for(int i=0;i<6;i++){ float f=(float(i)-2.5)/6.; rf+=textureLod(uFg,r+vec2(0.,f*.05*(1.3-pud)),mix(4.4,2.6,pud)).rgb; } rf/=6.;
    vec3 env=mix(day.rgb*0.+vec3(.62,.66,.70)*(1.-uDark*.4),vec3(.05,.06,.09),uNight);
    rf=mix(rf,env,mix(.30,.18,uNight)); float F=mix(.22,.52,pud);
    vec3 wet=land*mix(.70,.52,pud); wet=wet+rf*F*mix(.85,1.15,uNight)+(n.y*.10)*uRain*mix(vec3(1.),rf*2.+.1,uNight);
    land=mix(land,wet,uWet*m.b); }
  // ---- the sky: the photo's own, greyed over, with the clouds in front
  vec3 sky=texture(uSky,uv).rgb; float el=clamp((HZ-px.y)/HZ,0.,1.);
  vec3 grey=mix(mix(vec3(.80,.82,.84),vec3(.66,.70,.75),el),mix(vec3(.105,.11,.135),vec3(.055,.066,.10),el),uNight)*mix(1.,.70,uDark);
  sky=mix(sky,sky*mix(vec3(.86,.92,.99),vec3(.62,.76,.94),smoothstep(.1,.9,el)),(1.-uNight)*(1.-uOver));
  if(uWinter>.001) sky=mix(sky,texture(uWinterSky,uv).rgb,uWinter*(1.-uNight));
  sky=mix(sky,grey,uOver);
  vec4 cl=textureLod(uClouds,vec2(uv.x,1.-uv.y),0.); vec3 clouds=cl.rgb; clouds=mix(clouds,mix(vec3(lum(clouds)),clouds,.25)*vec3(1.09,1.13,1.19),uWinter*(1.-uOver)*(1.-uNight));   // midday's white, not the evening's gold
  sky=sky*cl.a+clouds;
  vec2 fd=(uv-uFlashAt)*vec2(1.44,1.); float glow=exp(-dot(fd,fd)*9.)*.75+.16;
  float body=lum(clouds); sky+=vec3(.72,.80,1.)*uFlash*glow*(.10+pow(clamp(body*mix(1.6,6.,uNight),0.,1.),1.6)*.75+(texture(uNoise,vec3(uv*1.7,.6)).r-.35)*1.1);
  if(uBolt>.01){ float y=(uv.y-uFlashAt.y+.06)/.42; float s=uFlashAt.x*91.; float x=uFlashAt.x+(texture(uNoise,vec3(s,y*.35,.1)).b-.5)*.16+(texture(uNoise,vec3(s,y*1.6,.4)).b-.5)*.05+(texture(uNoise,vec3(s,y*6.,.7)).b-.5)*.012;
    float d=abs(uv.x-x)*IMG.x; float on=smoothstep(0.,.05,y)*step(uv.y,.60); sky+=uBolt*on*(vec3(1.)*smoothstep(2.4,.6,d)+vec3(.55,.65,1.)*exp(-d*.07)*.35); }
  land+=land*uFlash*vec3(.55,.68,1.)*mix(.35,1.6,uNight)*(1.-lampy*uNight);
  // ---- fog: thicker with distance, in slow banks
  if(uFog>.001){  vec2 b=vec2(px.x/IMG.x*2.2+uFogMove.x,px.y/IMG.y*1.3);
    float bank=texture(uNoise,vec3(b*.55,uTime*.004)).b*.65+texture(uNoise,vec3(b*1.3+uFogMove*.6,.3+uTime*.006)).b*.35;
    float low=mix(1.,.55,smoothstep(0.,1.,el)); vec2 f=clamp(1.-exp(-vec2(min(dist,400.),mix(420.,26.,smoothstep(0.,.30,el)))*uFog*.034*(.45+bank*1.1)*low),0.,1.);
    vec3 fc=mix(mix(vec3(.815,.835,.85),vec3(.72,.75,.785),el),mix(vec3(.115,.125,.150),vec3(.075,.088,.125),el),uNight)*mix(1.,.74,uDark);
    vec3 halo=textureLod(uFg,uv,7.).rgb*.6+textureLod(uFg,uv,8.5).rgb*.7; fc+=uNight*halo*vec3(1.,.86,.66)*.55+uFlash*vec3(.3,.36,.45)*glow;
    land=mix(land,fc*(1.-a),f.x); sky=mix(sky,fc,f.y); }      // things and the sky behind them each in their own fog
  vec3 c=land+sky*a;
  c=mix(orig,c,uLive);
  o=vec4(c+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.,1.); }`, d = p + F + `uniform vec4 uFit; uniform vec2 uRes; uniform sampler2D uMaps,uFg; uniform float uTime,uNight,uDark,uFlash;
vec4 place(vec2 px){ vec2 q=(px/IMG-uFit.xy)/uFit.zw; return vec4(q.x*2.-1.,1.-q.y*2.,0.,1.); }
float reach(vec2 uv){ vec4 m=textureLod(uMaps,uv,0.); return m.r>.5?900.:30.*m.g/max(1.-m.g,.02); }
vec3 lightAt(vec2 uv,float z){ vec3 amb=mix(vec3(.90,.92,.95)*(1.-uDark*.22),vec3(.27,.30,.38),uNight);
  vec3 near=textureLod(uFg,clamp(uv,0.,1.),6.).rgb; return amb+uNight*near*vec3(1.25,1.,.75)*2.4*exp(-abs(z-11.)*.09)+uFlash*vec3(.5,.6,.8); }
`, z = d + `out vec2 q; flat out float vz,vs,vr; flat out vec3 vc; flat out float va; out vec2 vuv; uniform vec2 uGust; uniform float uAmount;
void main(){ float id=float(gl_InstanceID); vec4 h=vec4(hash(id*1.31+.7),hash(id*2.17+3.1),hash(id*3.73+5.9),hash(id*5.11+9.2));
  float z=1.1+38.*pow(h.x,.95); vec2 half_=vec2(1280.,900.)/FOC*z*1.12+.3;
  float v=.85+h.y*.75; float ph=h.w*6.283, w=.7+h.z*1.3;
  float x=h.z*2.*half_.x+uGust.x*(.8+.4*h.w)+.16*sin(uTime*w+ph)+.07*sin(uTime*w*2.3+ph*2.);
  float y=h.w*2.*half_.y+uTime*v+.05*sin(uTime*w*1.7+ph);
  x=mod(x,2.*half_.x)-half_.x; y=mod(y,2.*half_.y)-half_.y;
  vec2 c=vec2(1280.,890.)+vec2(x,y)/z*FOC;
  float k=uRes.x/(uFit.z*IMG.x);                               // screen pixels per photo pixel
  float size=(.0026+.0040*h.y*h.y*h.y)*FOC/z; float coc=abs(1./z-1./10.)*9.;
  float r=size+coc; float minr=.85/k; float shown=max(r,minr);
  va=min(1.,1.75*(size*size)/(r*r)+.05)*min(1.,(r*r)/(shown*shown)*1.6); vs=clamp(coc/r,0.,1.); vr=ph; vz=z;
  vec2 e=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1); q=e*1.15;
  vec2 vel=normalize(vec2(uGust.y+.16*w*cos(uTime*w+ph),v)); float stretch=1.+min(1.2,length(vec2(uGust.y,v))*.007*FOC/z/(shown*2.));
  vec2 off=(e.x*vec2(vel.y,-vel.x)+e.y*vel*stretch)*shown*1.15; vec2 at=c+off; vuv=at/IMG; vc=lightAt(c/IMG,z);
  gl_Position=place(at); }`, G = d + `in vec2 q; flat in float vz,vs,vr,va; flat in vec3 vc; in vec2 vuv; out vec4 o;
void main(){ float r=length(q); float th=atan(q.y,q.x); r*=1.+(1.-vs)*.13*sin(th*3.+vr)+(1.-vs)*.08*sin(th*5.-vr*2.);
  float a=1.-smoothstep(mix(.35,.62,vs),1.,r); a*=va*smoothstep(-.6,.6,reach(vuv)-vz); if(a<.004) discard; o=vec4(vc*a,a); }`, P = d + `out vec2 q; flat out float vz,va; flat out vec3 vc; out vec2 vuv; uniform vec2 uGust; uniform float uAmount;
void main(){ float id=float(gl_InstanceID); vec4 h=vec4(hash(id*1.31+.7),hash(id*2.17+3.1),hash(id*3.73+5.9),hash(id*5.11+9.2));
  float z=2.2+34.*pow(h.x,.9); vec2 half_=vec2(1280.,900.)/FOC*z*1.15+.4; float v=7.2+h.y*2.4;
  float x=mod(h.z*2.*half_.x+uGust.x*(.95+.1*h.w),2.*half_.x)-half_.x, y=mod(h.w*2.*half_.y+uTime*v,2.*half_.y)-half_.y;
  vec2 c=vec2(1280.,890.)+vec2(x,y)/z*FOC; vec2 vel=vec2(uGust.y,v); float k=uRes.x/(uFit.z*IMG.x);
  float len=length(vel)*(.010+.008*h.w)*FOC/z; float w0=(.0006+.0005*h.y)*FOC/z; float coc=abs(1./z-1./9.)*3.2; float w=w0+coc; float shown=max(w,.62/k);
  va=min(1.,w0/shown*1.5)*.46; vz=z; vec2 d=normalize(vel); vec2 e=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1); q=e;
  vec2 at=c+vec2(d.y,-d.x)*e.x*shown+d*e.y*len*.5; vuv=at/IMG; vc=lightAt(c/IMG,z)*mix(1.02,1.35,uNight); gl_Position=place(at); }`, U = d + `in vec2 q; flat in float vz,va; flat in vec3 vc; in vec2 vuv; out vec4 o;
void main(){ float a=(1.-q.x*q.x)*smoothstep(1.,.55,abs(q.y)); a*=va*smoothstep(-.5,.5,reach(vuv)-vz); if(a<.004) discard; o=vec4(vc*a,a); }`, C = d + `out vec2 q; flat out float vt,vz,vh; flat out float va; flat out vec3 vc; uniform float uAmount;
void main(){ float id=float(gl_InstanceID); float per=.16+.10*hash(id*7.7), T=uTime/per+hash(id*3.3); float n=floor(T); vt=fract(T);
  float a1=hash(id*1.9+mod(n,977.)*.713), a2=hash(id*4.3+mod(n,877.)*.391); float z=4.8+13.*a1*a1; float x=(a2-.5)*2.1*1280./FOC*z;
  vec2 c=vec2(1280.+x/z*FOC,HZ+EYE*FOC/z); vec4 m=textureLod(uMaps,c/IMG,0.); float d=30.*m.g/max(1.-m.g,.02);
  bool stone=m.b>.5; float ok=(abs(d-z)<z*.14||stone)?1.:0.; va=ok*(stone?.62:.30); vh=hash(id+n); vz=z;
  float s=(stone?.050:.034)*FOC/z; vec2 e=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1); q=vec2(e.x,e.y*.5+.5); vc=lightAt(c/IMG,z);
  gl_Position=ok>0.?place(c+vec2(e.x*s,-q.y*s)):vec4(2.,2.,0.,1.); }`, W = d + `in vec2 q; flat in float vt,vz,vh,va; flat in vec3 vc; out vec4 o;
void main(){ float a=0.; for(int i=0;i<5;i++){ float h=hash(vh*91.+float(i)*3.7), g=hash(vh*37.+float(i)*8.1); vec2 v=vec2((h-.5)*1.9,.7+g*1.5); vec2 c=vec2(v.x*vt,v.y*vt-2.*vt*vt); a+=smoothstep(.085,.02,length(q-c)); }
  a=min(a,1.)*(1.-vt)*va; if(a<.01) discard; o=vec4(vc*a,a); }`, X = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  CLOUDS: D,
  NOISE: I,
  QUAD: L,
  RAIN_F: U,
  RAIN_V: P,
  SCENE: S,
  SNOW_F: G,
  SNOW_V: z,
  SPLASH_F: W,
  SPLASH_V: C
}, Symbol.toStringTag, { value: "Module" })), w = 2560, x = 1780, O = "glass-house-level", k = [
  [1, 0.2, 20, 8, 0.5],
  [1.25, 0.28, 30, 6, 0.8],
  [1.5, 0.34, 40, 5, 1]
], q = [80, 300, 520, 760, 1040, 1400, 1900], A = 1280;
class H {
  constructor(t, i, s) {
    this._el = t, this._view = i, this._host = s, this._canvas = document.createElement("canvas"), this._wanted = "", this._pass = {}, this._fit = [0, 0, 1, 1], this._level = 2, this._time = 40, this._last = 0, this._raf = 0, this._windX = 0, this._cloudX = 0, this._fogX = 0, this._flash = 0, this._bolt = 0, this._at = [0.7, 0.2], this._strikes = [], this._next = 2, this._strip = 0, this._passes = 0, this._fresh = 12, this._idle = !1, this._dead = !1, this._turn = 0, this._timer = 0, this._count = { n: 0, t: 0, slow: 0 }, this._draw = (a) => {
      if (this._dead) return;
      this._raf = requestAnimationFrame(this._draw);
      const h = this._layers, c = Math.min((a - this._last) / 1e3, 0.1);
      if (this._last = a, !h || this._host.resting()) {
        this._count = { n: 0, t: a, slow: 0 };
        return;
      }
      this._measure(a);
      const r = this._gl, n = this._cur, l = k[this._level], _ = this._view.calm;
      _ || (this._time += c);
      const u = this._host.look(this._view.weather), y = 1 - Math.exp(-c * 2.2);
      let v = 0;
      for (const f of Object.keys(u))
        v = Math.max(v, Math.abs(u[f] - n[f])), n[f] += (u[f] - n[f]) * y;
      if ((_ || this._view.weather === "clear") && v < 4e-3 && !this._fresh) {
        if (this._idle) return;
        this._idle = !0, Object.assign(n, u);
      } else this._idle = !1;
      const g = this._time, E = n.wind * (0.55 + 0.3 * Math.sin(g * 0.31) + 0.22 * Math.sin(g * 0.83 + 1) + 0.12 * Math.sin(g * 1.9));
      if (_ ? this._flash = this._bolt = 0 : (this._windX += E * c, this._cloudX += (5 + n.wind * 7) * c, this._fogX += (4e-3 + n.wind * 4e-3) * c, this._lightning(c)), r.disable(r.BLEND), n.live > 0.01) {
        const f = this._fresh > 0 ? 1 : l[3];
        this._strip >= f && (this._strip = 0), this._strip || (this._pass = {
          uNoise: this._noise,
          uMaps: h.maps,
          uTime: g,
          uNight: h.night,
          uOver: n.over,
          uDark: n.dark,
          uPrev: this._ping.t,
          uWind: [-this._cloudX, this._cloudX * 0.25],
          uCover: n.cover,
          uDens: n.dens,
          uBlend: this._fresh === 12 ? 1 : this._fresh > 0 || v > 0.03 ? 0.35 : 0.22,
          uFrame: ++this._passes % 1024,
          uSteps: l[2]
        });
        const m = this._pong, M = Math.floor(m.w * this._strip / f), N = Math.floor(m.w * (this._strip + 1) / f);
        r.bindFramebuffer(r.FRAMEBUFFER, m.fb), r.viewport(0, 0, m.w, m.h), r.enable(r.SCISSOR_TEST), r.scissor(M, 0, N - M, m.h), this._use(this._P.clouds, this._pass), this._quad(), r.disable(r.SCISSOR_TEST), ++this._strip >= f && ([this._ping, this._pong] = [this._pong, this._ping], this._strip = 0), this._fresh && this._fresh--;
      } else this._fresh = 0;
      this._show();
      const R = this._canvas;
      r.enable(r.BLEND), r.blendFunc(r.ONE, r.ONE_MINUS_SRC_ALPHA);
      const T = { uMaps: h.maps, uFg: h.sun, uTime: g, uNight: h.night, uDark: n.dark, uFlash: this._flash, uFit: this._fit, uRes: [R.width, R.height], uGust: [this._windX, E] }, b = (f) => r.drawArraysInstanced(r.TRIANGLE_STRIP, 0, 4, Math.round(f * l[4]));
      n.rain > 0.01 && (this._use(this._P.splash, T), b(n.rain * 2600), this._use(this._P.rain, T), b(n.rain * 18e3)), n.snow > 0.01 && (this._use(this._P.snow, { ...T, uGust: [this._windX * 0.8, E * 0.8] }), b(n.snow * 17e3));
    };
    const e = this._canvas;
    e.className = "glass-house", e.setAttribute("aria-hidden", "true"), e.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity .8s;pointer-events:none";
    const o = e.getContext("webgl2", { antialias: !1, alpha: !1, powerPreference: "high-performance" });
    if (!o) throw new Error("no WebGL 2");
    this._gl = o, e.addEventListener("webglcontextlost", () => this._dead || this._host.failed("context lost")), this._half = o.getExtension("EXT_color_buffer_float") || o.getExtension("EXT_color_buffer_half_float"), o.bindVertexArray(o.createVertexArray());
    try {
      const a = localStorage.getItem(O);
      a !== null && (this._level = Math.min(2, Math.max(0, Number(a) || 0)));
    } catch {
    }
    this._cur = { ...this._host.look(this._view.weather) };
  }
  async start() {
    const t = this._gl, { horizon: i, focal: s } = this._view.house, e = Object.fromEntries(Object.entries(X).map(([r, n]) => [r, n.replace("@HZ@", i.toFixed(1)).replace("@FOC@", s.toFixed(1))]));
    this._P = {
      clouds: this._program(e.QUAD, e.CLOUDS),
      scene: this._program(e.QUAD, e.SCENE),
      snow: this._program(e.SNOW_V, e.SNOW_F),
      rain: this._program(e.RAIN_V, e.RAIN_F),
      splash: this._program(e.SPLASH_V, e.SPLASH_F)
    };
    const o = 96, a = this._program(e.QUAD, e.NOISE), h = t.createFramebuffer();
    this._noise = t.createTexture(), t.bindTexture(t.TEXTURE_3D, this._noise), t.texStorage3D(t.TEXTURE_3D, 1, t.RGBA8, o, o, o), t.texParameteri(t.TEXTURE_3D, t.TEXTURE_MIN_FILTER, t.LINEAR), t.texParameteri(t.TEXTURE_3D, t.TEXTURE_MAG_FILTER, t.LINEAR), t.bindFramebuffer(t.FRAMEBUFFER, h), t.viewport(0, 0, o, o);
    for (let r = 0; r < o; r++)
      t.framebufferTextureLayer(t.FRAMEBUFFER, t.COLOR_ATTACHMENT0, this._noise, 0, r), this._use(a, { uZ: (r + 0.5) / o }), this._quad();
    t.bindFramebuffer(t.FRAMEBUFFER, null), t.deleteFramebuffer(h);
    const c = this._view.house.wet ?? [0];
    this._wet = t.createTexture(), t.bindTexture(t.TEXTURE_2D, this._wet), t.texImage2D(t.TEXTURE_2D, 0, t.R16F, c.length, 1, 0, t.RED, t.FLOAT, Float32Array.from(c)), this._params(!1), await this._garden(), !this._dead && ((this._el.shadowRoot ?? this._el).append(this._canvas), this._resize(), this._ro = new ResizeObserver(() => this._resize()), this._ro.observe(this._el), this._last = this._count.t = performance.now(), this._raf = requestAnimationFrame(this._draw), this._canvas.offsetWidth, this._canvas.style.opacity = "1", this._stillIn(700));
  }
  /** What to show now: the weather runs over into the new one, another garden or day / night fades in. */
  set(t) {
    const i = this._view;
    this._view = t, t.calm !== i.calm && (this._idle = !1);
    const s = t.garden !== i.garden || t.dark !== i.dark;
    s && this._garden().catch((e) => this._dead || this._host.failed(e)), t.weather !== i.weather && !s && this._follow();
  }
  stop() {
    this._dead = !0, cancelAnimationFrame(this._raf), clearTimeout(this._timer), this._ro?.disconnect(), this._canvas.remove(), this._gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
  // ---- the graphics card
  _program(t, i) {
    const s = this._gl, e = s.createProgram();
    for (const [a, h] of [[s.VERTEX_SHADER, t], [s.FRAGMENT_SHADER, i]]) {
      const c = s.createShader(a);
      if (s.shaderSource(c, h), s.compileShader(c), !s.getShaderParameter(c, s.COMPILE_STATUS)) throw new Error(s.getShaderInfoLog(c) ?? "shader");
      s.attachShader(e, c);
    }
    if (s.linkProgram(e), !s.getProgramParameter(e, s.LINK_STATUS)) throw new Error(s.getProgramInfoLog(e) ?? "program");
    const o = {};
    for (let a = 0; a < s.getProgramParameter(e, s.ACTIVE_UNIFORMS); a++) {
      const h = s.getActiveUniform(e, a);
      o[h.name] = [s.getUniformLocation(e, h.name), h.type];
    }
    return { p: e, u: o };
  }
  _use(t, i) {
    const s = this._gl;
    s.useProgram(t.p);
    let e = 0;
    for (const [o, a] of Object.entries(i)) {
      const h = t.u[o];
      if (!h) continue;
      const [c, r] = h;
      r === s.SAMPLER_2D || r === s.SAMPLER_3D ? (s.activeTexture(s.TEXTURE0 + e), s.bindTexture(r === s.SAMPLER_3D ? s.TEXTURE_3D : s.TEXTURE_2D, a), s.uniform1i(c, e++)) : r === s.INT ? s.uniform1i(c, a) : r === s.FLOAT ? s.uniform1f(c, a) : r === s.FLOAT_VEC2 ? s.uniform2fv(c, a) : s.uniform4fv(c, a);
    }
  }
  _quad() {
    this._gl.drawArrays(this._gl.TRIANGLES, 0, 3);
  }
  _params(t) {
    const i = this._gl;
    i.texParameteri(i.TEXTURE_2D, i.TEXTURE_MIN_FILTER, t ? i.LINEAR_MIPMAP_LINEAR : i.LINEAR), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_MAG_FILTER, i.LINEAR), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_WRAP_S, i.CLAMP_TO_EDGE), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_WRAP_T, i.CLAMP_TO_EDGE);
  }
  async _image(t, i = !0) {
    const s = new Image();
    s.crossOrigin = "anonymous", s.src = await this._host.url(t), await s.decode().catch((a) => {
      throw this._host.missing(`${t}: ${a}`);
    });
    const e = this._gl, o = e.createTexture();
    return e.bindTexture(e.TEXTURE_2D, o), e.texImage2D(e.TEXTURE_2D, 0, e.RGBA8, e.RGBA, e.UNSIGNED_BYTE, s), i && e.generateMipmap(e.TEXTURE_2D), this._params(i), o;
  }
  _target(t, i, s) {
    const e = this._gl, o = e.createTexture(), a = e.createFramebuffer();
    return e.bindTexture(e.TEXTURE_2D, o), e.texStorage2D(e.TEXTURE_2D, 1, s, t, i), this._params(!1), e.bindFramebuffer(e.FRAMEBUFFER, a), e.framebufferTexture2D(e.FRAMEBUFFER, e.COLOR_ATTACHMENT0, e.TEXTURE_2D, o, 0), e.clearColor(0, 0, 0, 1), e.clear(e.COLOR_BUFFER_BIT), { t: o, fb: a, w: t, h: i };
  }
  _drop(t) {
    t && (this._gl.deleteTexture(t.t), this._gl.deleteFramebuffer(t.fb));
  }
  // ---- the photo's layers
  /** The layers of the garden and the time of day wanted; the ones before are let go. */
  async _garden() {
    const { house: t, garden: i, dark: s } = this._view, e = `${i}-${s ? "night" : "day"}`;
    if (this._wanted = e, this._layers?.key === e) return;
    const o = t.files(i, s), [a, h, c, r, n] = await Promise.all([
      o.photo ? this._image(o.photo) : void 0,
      this._image(o.sun),
      o.grey ? this._image(o.grey) : void 0,
      this._image(o.sky, !1),
      this._image(o.maps)
    ]), l = [a, h, c, r, n].filter((u) => !!u);
    if (this._dead || this._wanted !== e) return l.forEach((u) => this._gl.deleteTexture(u));
    const _ = this._layers;
    _ && this._fadeOver(), this._layers = { key: e, garden: i, night: o.night ? 1 : 0, own: a ? 1 : 0, photo: a ?? h, sun: h, grey: c ?? h, sky: r, maps: n, all: l }, _?.all.forEach((u) => this._gl.deleteTexture(u)), this._fresh = 12, this._strip = 0, this._idle = !1, _ && this._follow();
  }
  /** A copy of what is shown fades out over the next picture. */
  _fadeOver() {
    if (!this._ping || !this._layers) return;
    this._show();
    const t = document.createElement("canvas");
    t.width = this._canvas.width, t.height = this._canvas.height, t.getContext("2d").drawImage(this._canvas, 0, 0), t.style.cssText = this._canvas.style.cssText, t.style.opacity = "1", this._canvas.after(t), t.offsetWidth, t.style.opacity = "0", setTimeout(() => t.remove(), 900);
  }
  _resize() {
    this._idle = !1;
    const t = k[this._level], i = this._canvas, s = this._el, e = Math.min(devicePixelRatio || 1, t[0]), o = Math.max(1, Math.round(s.clientWidth * e)), a = Math.max(1, Math.round(s.clientHeight * e));
    (i.width !== o || i.height !== a) && (i.width = o, i.height = a);
    const h = Math.max(o / w, a / x), c = o / (w * h), r = a / (x * h);
    this._fit = [(1 - c) / 2, (1 - r) / 2, c, r];
    const n = Math.round(w * t[1]);
    if (this._ping?.w === n) return;
    this._drop(this._ping), this._drop(this._pong);
    const l = this._half ? this._gl.RGBA16F : this._gl.RGBA8;
    this._ping = this._target(n, Math.round(x * t[1]), l), this._pong = this._target(n, Math.round(x * t[1]), l), this._fresh = 12, this._strip = 0;
  }
  // ---- the still for the cards' glass: the whole scene without what falls, laid as the wallpaper
  _stillIn(t) {
    this._turn++, clearTimeout(this._timer), this._timer = window.setTimeout(() => this._still(A).catch((i) => console.warn("glass-cards: the house's still", i)), t);
  }
  /** While the weather changes the glass changes with it: small stills one after another, a full one at the end. */
  async _follow() {
    this._idle = !1, clearTimeout(this._timer);
    const t = ++this._turn, i = performance.now();
    for (const s of q)
      if (await new Promise((e) => setTimeout(e, Math.max(0, s - (performance.now() - i)))), this._dead || t !== this._turn || (await this._still(384, t).catch(() => {
      }), this._dead || t !== this._turn)) return;
    this._stillIn(900);
  }
  async _still(t, i) {
    const s = this._layers;
    if (this._dead || !this._ping || !s) return;
    const e = t === A, o = this._view;
    if (e && s.own && this._view.weather === "clear") return this._host.still(void 0, void 0, o);
    if (document.hidden || this._fresh) return e ? this._stillIn(500) : void 0;
    const a = this._gl, h = Math.round(t * x / w), c = this._target(t, h, a.RGBA8), r = new Uint8Array(t * h * 4);
    a.disable(a.BLEND), a.viewport(0, 0, t, h), this._scene([0, 0, 1, 1], 0, 0), a.readPixels(0, 0, t, h, a.RGBA, a.UNSIGNED_BYTE, r), a.bindFramebuffer(a.FRAMEBUFFER, null), this._drop(c);
    const n = new ImageData(t, h);
    for (let v = 0; v < h; v++) n.data.set(r.subarray((h - 1 - v) * t * 4, (h - v) * t * 4), v * t * 4);
    const l = document.createElement("canvas");
    l.width = t, l.height = h, l.getContext("2d").putImageData(n, 0, 0);
    const _ = await new Promise((v) => l.toBlob(v, "image/jpeg", 0.92));
    if (!_) return;
    const u = URL.createObjectURL(_), y = new Image();
    y.src = u, await y.decode(), this._dead || i && i !== this._turn ? URL.revokeObjectURL(u) : this._host.still(u, _, e ? o : void 0);
  }
  // ---- drawing
  _scene(t, i, s) {
    const e = this._cur, o = this._layers, a = o.own;
    this._use(this._P.scene, {
      uNoise: this._noise,
      uMaps: o.maps,
      uTime: this._time,
      uNight: o.night,
      uOver: e.over,
      uDark: e.dark,
      uFlash: i,
      uPhoto: o.photo,
      uFg: o.sun,
      uGrey: o.grey,
      uSky: o.sky,
      uWinterFg: o.grey,
      uWinterSun: o.sun,
      uWinterSky: o.sky,
      uWinterMaps: o.maps,
      uWinter: a ? 0 : 1,
      uBase: this._wet,
      uOwn: this._view.house.wet ? 1 : 0,
      uClouds: this._ping.t,
      uFit: t,
      uLive: a ? e.live : 1,
      uFog: e.fog,
      uWet: o.garden === "snow" ? 0 : e.wet,
      uRain: e.rain,
      uBolt: s,
      uFlashAt: this._at,
      uFogMove: [-this._fogX, this._fogX * 0.2]
    }), this._quad();
  }
  _show() {
    const t = this._gl, i = this._canvas;
    t.disable(t.BLEND), t.bindFramebuffer(t.FRAMEBUFFER, null), t.viewport(0, 0, i.width, i.height), this._scene(this._fit, this._flash, this._bolt);
  }
  _lightning(t) {
    if (this._cur.bolts > 0.5 && (this._next -= t) < 0) {
      this._next = 5 + Math.random() * 9, this._at = [0.56 + Math.random() * 0.4, 0.08 + Math.random() * 0.2];
      const i = Math.random() < 0.55;
      let s = 0;
      for (let e = 0, o = 2 + Math.floor(Math.random() * 3); e < o; e++)
        this._strikes.push({ t: s, a: e ? 0.4 + Math.random() * 0.5 : 0.75, bolt: i && e < 2 }), s += 0.05 + Math.random() * 0.13;
    }
    this._flash *= Math.exp(-t * 9), this._bolt *= Math.exp(-t * 13), this._strikes = this._strikes.filter((i) => (i.t -= t) > 0 ? !0 : (this._flash = Math.max(this._flash, i.a), i.bolt && (this._bolt = 1), !1));
  }
  /** Four seconds under 40 frames: one level lower, and so from then on on this device. */
  _measure(t) {
    const i = this._count;
    if (i.n++, t - i.t < 1e3) return;
    const s = i.n * 1e3 / (t - i.t), e = t - i.t > 1500;
    if (i.n = 0, i.t = t, i.slow = !e && s < 40 ? i.slow + 1 : 0, !(i.slow < 4 || !this._level)) {
      if (this._level--, i.slow = 0, this._host.keepLevel)
        try {
          localStorage.setItem(O, String(this._level));
        } catch {
        }
      this._resize();
    }
  }
}
export {
  H as HouseScene
};
