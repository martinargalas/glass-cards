import { WEATHERS } from "../core/house";

/**
 * Rain, snow and fog over a made-up camera's picture, on a canvas of its own above it: as smooth as the
 * screen, while the picture under it stays still. Drops and flakes fall through the camera's own space
 * (it looks down from under the roof), blurred by their speed and by being near the lens, and are lit by
 * the picture behind them – at night by its lamps. All the cameras share one WebGL context.
 */
export interface CameraSky {
  /** the picture under it, which lights it */
  url: string;
  cam: string;
  weather: string;
  night: boolean;
  /** nothing moves: one moment, as in a photo */
  calm: boolean;
}
export type SkyCanvas = HTMLCanvasElement & { sky?: CameraSky };

/** the paving each camera sees, where drops splash: four corners, clockwise from the top left (shares of the picture) */
const PAVING: Record<string, number[]> = {
  front: [0.36, 0.44, 0.7, 0.42, 0.8, 1, 0.1, 1],
  garden: [0.14, 0.62, 0.3, 0.6, 0.47, 1, 0.14, 1],
  terrace: [0.24, 0.36, 0.46, 0.36, 0.9, 1, 0.42, 1],
};
/** the garage camera stands inside: its weather is only behind the window, down to the car (corners) */
const PANES: Record<string, number[]> = { garage: [0.179, 0, 0.282, 0, 0.282, 0.324, 0.228, 0.36, 0.179, 0.405] };
/** how far each camera sees (m): a wall near it stands before the haze */
const FAR: Record<string, number> = { front: 11, terrace: 13 };

const HEAD = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uTime, uNight, uWind; uniform sampler2D uPic;
const float FOC = .92, SIN = .36, COS = .933, EYE = 2.9;
float hash(float n){ return fract(sin(n)*43758.5453); }
vec4 hash4(float n){ return vec4(hash(n*1.31+.7),hash(n*2.17+3.1),hash(n*3.73+5.9),hash(n*5.11+9.2)); }
float lum(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
// the camera's space (x right, y down, z ahead) to the picture (0-1); z = the distance
vec3 see(vec3 p){ float z=p.y*SIN+p.z*COS; return vec3(.5+p.x/z*FOC, .5+(p.y*COS-p.z*SIN)/z*FOC*uRes.x/uRes.y, z); }
vec4 at(vec2 q){ return vec4(q.x*2.-1.,1.-q.y*2.,0.,1.); }
`;
const FALL_V = `${HEAD}
uniform float uSnow; out vec2 q; flat out vec4 c; flat out float soft;
void main(){
  vec4 h=hash4(float(gl_InstanceID)); vec2 e=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1); q=e;
  float z=mix(1.3,uSnow>.5?13.:17.,pow(h.x,.8)), tall=9.;
  float v=uSnow>.5?.9+h.y*.7:7.6+h.y*2.;
  float run=h.w*tall+uTime*v, turn=floor(run/tall); float y=run-turn*tall-tall+EYE;
  // another place each time it falls
  float wide=z*.75+1.6; float x=(hash(h.z*91.7+turn*.137)*2.-1.)*wide;
  vec3 way=vec3(uWind*(uSnow>.5?.5:1.),v,0.);
  if(uSnow>.5){ float w=.7+h.z*1.2, ph=h.w*6.283; x+=.16*sin(uTime*w+ph)+.06*sin(uTime*w*2.3+ph*2.); way.x+=.16*w*cos(uTime*w+ph); }
  x+=way.x*(y-EYE)/v;
  vec3 p=vec3(x,y,z); float shut=uSnow>.5?.012:.0085+.004*h.y;            // the shutter: how far it falls in one frame
  vec3 a=see(p-way*shut*.5), b=see(p+way*shut*.5);
  if(min(a.z,b.z)<.55){ gl_Position=vec4(2.,2.,0.,1.); return; }
  vec2 A=a.xy*uRes, B=b.xy*uRes, M=(A+B)*.5; float d=(a.z+b.z)*.5; vec2 dir=B-A; float L=length(dir); dir=L>.001?dir/L:vec2(0.,1.);
  float px=FOC*uRes.x/d;
  float r=(uSnow>.5?.0044+.0056*h.y*h.y:.0013+.0009*h.y)*px;              // its own half width
  float coc=abs(1./d-1./6.)*(uSnow>.5?.0062:.0024)*FOC*uRes.x;              // out of focus near the lens
  float w=r+coc, shown=max(w,uSnow>.5?.75:.55);
  soft=clamp(coc/w,0.,1.);
  vec2 off=vec2(-dir.y,dir.x)*e.x*shown+dir*e.y*(L*.5+shown);
  vec2 mid=M/uRes; vec3 back=textureLod(uPic,clamp(mid,0.,1.),4.).rgb, glow=textureLod(uPic,clamp(mid,0.,1.),5.5).rgb;
  float B0=lum(back);
  vec3 day=mix(back,vec3(.86,.895,.93),uSnow>.5?.92:.72); vec3 dark=glow*1.9+vec3(.05,.058,.075);
  float seen=uSnow>.5?1.:mix(1.15,.28,smoothstep(.25,.85,B0));              // rain shows against what is dark
  float k=uSnow>.5?min(1.,1.5*r*r/(shown*shown)+.06):min(1.,1.6*r/shown)*.85;
  k*=mix(1.,smoothstep(17.,9.,d)*.6+.4,.7);
  c=vec4(mix(day,dark,uNight),1.)*k*seen; 
  gl_Position=at((M+off)/uRes);
}`;
const FALL_F = `${HEAD}
uniform float uSnow; in vec2 q; flat in vec4 c; flat in float soft; out vec4 o;
void main(){ float a=uSnow>.5?1.-smoothstep(mix(.35,.55,soft),1.,length(q)):exp(-q.x*q.x*3.2)*(1.-q.x*q.x)*smoothstep(1.,.25,abs(q.y)); o=c*a; }`;
// a drop landing on the paving: a flat ring that spreads and fades, and a few droplets thrown up
const SPLASH_V = `${HEAD}
uniform vec2 uPave[4]; out vec2 q; flat out float t, seed; flat out vec4 c;
void main(){
  float id=float(gl_InstanceID); vec2 e=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1); q=e;
  float per=.26+.16*hash(id*7.7), T=uTime/per+hash(id*3.3), n=floor(T); t=fract(T);
  float u=hash(id*1.9+mod(n,977.)*.713), v=pow(hash(id*4.3+mod(n,877.)*.391),.75); seed=hash(id+n);
  vec2 g=mix(mix(uPave[0],uPave[1],u),mix(uPave[3],uPave[2],u),v);
  // how far that ground is, from the row it is on
  float s=(g.y-.5)*uRes.y/uRes.x/FOC; float z=EYE/max(s*COS+SIN,.12); 
  float r=.05*FOC*uRes.x/z; vec3 back=textureLod(uPic,g,3.5).rgb, glow=textureLod(uPic,g,5.5).rgb;
  c=vec4(mix(mix(back,vec3(.9,.93,.96),.75),glow*2.+.04,uNight),1.)*min(1.,r/3.)*mix(1.,.35,smoothstep(.5,.9,lum(back)));
  gl_Position=at(g+e*vec2(r,r)/uRes);
}`;
const SPLASH_F = `${HEAD}
in vec2 q; flat in float t, seed; flat in vec4 c; out vec4 o;
void main(){ float d=length(q*vec2(1.,2.4)); float ring=smoothstep(.16,0.,abs(d-t*.85))*(1.-t)*.22; float a=ring;
  for(int i=0;i<4;i++){ float h=hash(seed*91.+float(i)*3.7), g=hash(seed*37.+float(i)*8.1); vec2 p=vec2((h-.5)*1.5*t,-(.6+g*1.5)*t+2.*t*t); a+=smoothstep(.17,.02,length(q-p))*(1.-t)*.6; }
  o=c*min(a,1.)*.8; }`;
// the haze, thicker the farther the camera sees, in slow banks; a dark sky's shade; the light of a flash
const AIR_V = `${HEAD} out vec2 p; void main(){ p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=at(p); }`;
const AIR_F = `${HEAD}
uniform float uFog,uShade,uFlash,uFar; in vec2 p; out vec4 o;
float h2(vec2 v){ return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 v){ vec2 i=floor(v), f=fract(v); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 v){ return noise(v)*.5+noise(v*2.03+7.)*.27+noise(v*4.1+3.)*.15+noise(v*8.3)*.08; }
void main(){
  float s=(p.y-.5)*uRes.y/uRes.x/FOC; float dist=min(EYE/max(s*COS+SIN,.03),uFar);
  float bank=fbm(vec2(p.x*2.6-uTime*.035,p.y*4.2+uTime*.008))*.65+fbm(vec2(p.x*5.+uTime*.022,p.y*7.))*.35;
  float f=1.-exp(-dist*uFog*.062*(.35+bank*1.3));
  vec3 glow=textureLod(uPic,p,6.).rgb; vec3 fc=mix(vec3(.80,.82,.838),vec3(.055,.062,.08)+glow*.95,uNight);
  vec4 r=vec4(vec3(.055,.07,.095),1.)*uShade; r=vec4(fc,1.)*f+r*(1.-f);
  vec3 lit=textureLod(uPic,p,0.).rgb*1.5+vec3(.10,.12,.16); r=vec4(min(lit,1.),1.)*uFlash+r*(1.-uFlash);
  r.rgb+=(h2(gl_FragCoord.xy)-.5)/255.*r.a; o=r; }`;

type GL = WebGL2RenderingContext;
type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation> };
interface Pen {
  cv: HTMLCanvasElement;
  gl: GL;
  fall: Prog;
  splash: Prog;
  air: Prog;
  pics: Map<string, WebGLTexture | null>;
}
let pen: Pen | null | undefined;

function program(gl: GL, v: string, f: string): Prog {
  const p = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as [number, string][]) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "shader");
  const u: Prog["u"] = {};
  for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
    const n = gl.getActiveUniform(p, i)!.name;
    u[n.replace("[0]", "")] = gl.getUniformLocation(p, n)!;
  }
  return { p, u };
}
function getPen(): Pen | null {
  if (pen !== undefined) return pen;
  pen = null;
  try {
    const cv = document.createElement("canvas");
    const gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
    if (gl) {
      pen = { cv, gl, fall: program(gl, FALL_V, FALL_F), splash: program(gl, SPLASH_V, SPLASH_F), air: program(gl, AIR_V, AIR_F), pics: new Map() };
      gl.bindVertexArray(gl.createVertexArray());
      // a lost context: the pictures stay without weather until the next one is asked for
      cv.addEventListener("webglcontextlost", () => (pen = undefined), { once: true });
    }
  } catch (e) {
    console.warn("glass-cards: no weather over the demo's cameras", e);
  }
  return pen;
}
/** The picture as a texture; undefined until it has come. */
function picture(p: Pen, url: string): WebGLTexture | undefined {
  const t = p.pics.get(url);
  if (t !== undefined) return t ?? undefined;
  p.pics.set(url, null);
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    const { gl } = p;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    p.pics.set(url, tex);
    // no more than the cameras need by day and at night
    if (p.pics.size > 10) {
      const [old, x] = p.pics.entries().next().value!;
      if (x) gl.deleteTexture(x);
      p.pics.delete(old);
    }
    wake();
  };
  img.src = url;
  return undefined;
}

/** Does this weather draw anything over the picture? */
export const skyFalls = (weather: string) => {
  const l = WEATHERS[weather]?.look;
  return !!l && (l.rain > 0 || l.snow > 0 || l.fog > 0.1);
};

const all = new Map<SkyCanvas, { seen: boolean; drawn?: string }>();
const eyes = new IntersectionObserver((es) => {
  for (const e of es) {
    const s = all.get(e.target as SkyCanvas);
    if (s) s.seen = e.isIntersecting;
  }
  wake();
});
/** The canvases on the page now; each is drawn while it is seen. */
export function watchSky(list: Iterable<SkyCanvas>) {
  for (const cv of list)
    if (!all.has(cv)) {
      all.set(cv, { seen: false });
      eyes.observe(cv);
    }
  wake();
}

let raf = 0;
let last = 0;
let slow = 0;
/** on a slow device fewer drops, never fewer frames */
let share = 1;
function wake() {
  if (!raf) raf = requestAnimationFrame(tick);
}
function tick(now: number) {
  raf = 0;
  const dt = now - last;
  last = now;
  slow = dt > 34 && dt < 200 ? slow + 1 : Math.max(0, slow - 1);
  if (slow > 45 && share > 0.4) {
    share *= 0.6;
    slow = 0;
  }
  const p = getPen();
  if (!p) return;
  let on = false;
  for (const [cv, s] of all) {
    if (!cv.isConnected) {
      // it may come back (its page of the dashboard): the card watches it again when it does
      eyes.unobserve(cv);
      all.delete(cv);
      continue;
    }
    if (s.seen && cv.sky && draw(p, cv, s, now / 1000)) on = true;
  }
  if (on) wake();
}

/** One camera's weather; true = to be drawn again with the next frame. */
function draw(p: Pen, cv: SkyCanvas, s: { drawn?: string }, now: number): boolean {
  const sky = cv.sky!;
  const pic = picture(p, sky.url);
  const box = cv.clientWidth && cv.clientHeight ? Math.max(cv.clientWidth, (cv.clientHeight * 16) / 9) : 0;
  if (!pic || !box) return false;
  // the whole picture, as large as it is on the screen (the canvas is cut like the picture under it)
  const w = Math.min(1280, Math.round(box * Math.min(2, devicePixelRatio || 1)));
  const h = Math.round((w * 9) / 16);
  const key = `${JSON.stringify(sky)}${w}`;
  if (sky.calm && s.drawn === key) return false;
  s.drawn = key;
  if (cv.width !== w || cv.height !== h) {
    cv.width = w;
    cv.height = h;
  }
  const { gl } = p;
  if (p.cv.width < w || p.cv.height < h) {
    p.cv.width = Math.max(p.cv.width, w);
    p.cv.height = Math.max(p.cv.height, h);
  }
  const look = WEATHERS[sky.weather].look;
  // each camera at another moment: no two show the same drops
  const t = (sky.calm ? 40 : now % 3600) + sky.cam.charCodeAt(sky.cam.length - 1) * 3.1;
  const n = sky.night ? 1 : 0;
  const gust = look.wind * (0.5 + 0.25 * Math.sin(now * 0.31) + 0.15 * Math.sin(now * 0.83 + 1));
  gl.viewport(0, 0, w, h);
  gl.enable(gl.SCISSOR_TEST);
  gl.scissor(0, 0, w, h);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, pic);
  const use = (g: Prog, more: Record<string, number>) => {
    gl.useProgram(g.p);
    gl.uniform2f(g.u.uRes, w, h);
    for (const [k, v] of Object.entries({ uTime: t, uNight: n, uWind: gust, ...more })) if (g.u[k]) gl.uniform1f(g.u[k], v);
  };
  use(p.air, { uFog: look.fog * (look.rain ? 0.6 : 0.8), uFar: FAR[sky.cam] ?? 60, uShade: n ? 0 : Math.max(0, look.dark - 0.2) * 0.32, uFlash: look.bolts && !sky.calm ? flash(now) : 0 });
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  const many = (k: number) => gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(k * share));
  if (look.rain > 0) {
    if (PAVING[sky.cam]) {
      use(p.splash, {});
      gl.uniform2fv(p.splash.u.uPave, PAVING[sky.cam]);
      many(60 + look.rain * 260);
    }
    use(p.fall, { uSnow: 0 });
    many(900 + look.rain * 7600);
  }
  if (look.snow > 0) {
    use(p.fall, { uSnow: 1 });
    many(look.snow * 6000);
  }
  const ctx = cv.getContext("2d")!;
  ctx.clearRect(0, 0, w, h);
  const pane = PANES[sky.cam];
  if (pane) {
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < pane.length; i += 2) ctx.lineTo(pane[i] * w, pane[i + 1] * h);
    ctx.clip();
  }
  ctx.drawImage(p.cv, 0, p.cv.height - h, w, h, 0, 0, w, h);
  if (pane) ctx.restore();
  return !sky.calm;
}

/** Lightning, the same moment on all the cameras: two quick flashes once in a while. */
function flash(t: number): number {
  const n = Math.floor(t / 11);
  const v = Math.sin(n * 127.1) * 43758.5453;
  const s = t - n * 11 - 1 - (v - Math.floor(v)) * 8;
  return s < 0 ? 0 : s < 0.09 ? 0.55 : s < 0.17 ? 0.12 : s < 0.6 ? 0.6 * (1 - (s - 0.17) / 0.43) ** 2 : 0;
}
