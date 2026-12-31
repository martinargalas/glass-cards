import { RANGE, type GlassShape } from "./glass-text";
import { drawFiltered } from "./canvas-filter";
/**
 * WebGL liquid glass.
 *
 * Instead of backdrop-filter (Chromium-only SVG lens, no dispersion, costs every
 * frame), each glass element gets a <canvas> behind its content into which a small
 * shader renders the *wallpaper* that is behind it: refracted through a convex
 * lens along the edge (signed distance field of the rounded rect), with chromatic
 * dispersion, milky tint, specular rim and inner glow. Rendered only when size or
 * position changes, so idle cost is zero, and it works in every browser with WebGL.
 *
 * The wallpaper is taken from HA's `hui-view-background` (position: fixed, the
 * theme's `lovelace-background`), mirroring its background-size/position exactly
 * so the glass lines up with what is really behind it. A bar over a picture (a
 * room photo) passes that element instead: its background image, placed and
 * filtered (greyscale…) as on screen.
 *
 * Approach inspired by dashersw/liquid-glass-js (MIT), which samples the page via
 * html2canvas; sampling the static wallpaper directly is what makes it cheap here.
 */

/**
 * Refraction model and defaults follow dashersw/liquid-glass-js: the sampling
 * offset (in wallpaper UV) is the sum of an edge term, a sharp rim term, an
 * optional centre warp, a corner boost and a ripple along the edge, each with its
 * own exponential falloff from the edge (distances per px). On top of that: RGB
 * dispersion and a specular highlight from the top left.
 */
export interface GlassParams {
  radius: number;
  edgeIntensity: number;
  rimIntensity: number;
  baseIntensity: number;
  edgeDistance: number;
  rimDistance: number;
  baseDistance: number;
  cornerBoost: number;
  ripple: number;
  /** A lens (a round bead): what is under it magnified this many times towards its middle (1 = off).
   *  The thermostat's knob. */
  lens: number;
  /** A shaped glass (a number): how far its rods bend what is behind them (px at the edge). */
  bend: number;
  tint: number;
  dispersion: number;
  specular: number;
  /** Uniform white edge line: brightness (0 = off) and width in px. */
  rimLight: number;
  rimWidth: number;
  blur: number;
  /** Corner shape as CSS `corner-shape: superellipse(1 + squircle)`: 0 = circular arcs, 1 = squircle, 0.5 ≈ Apple's continuous corner. */
  squircle: number;
  /** 0 = light (milky) glass, 1 = dark (smoky) glass for night. */
  dark: number;
  /** The picture under the glass in shades of grey (0 = as it is, 1 = grey) and its brightness
   *  (1 = as it is): a card greying its photo animates these with it (a filter on the photo
   *  itself would be baked into its blurred copy – once per value). */
  grey: number;
  bright: number;
  /** A drop budding off the glass (CSS px from the element's top left): the body starts
   *  `shapeLeft` px in, the drop is a circle at blobX/blobY, radius blobR (0 = none), melted
   *  into the body over blobK px. Animated by the cards, never set by a theme. */
  shapeLeft: number;
  /** Glass that touches its neighbours (a schedule's blocks): the body ends `shapeRight` px before
   *  the right edge, and where a neighbour's glass follows (neckLeft / neckRight: its width to this
   *  one's, 1 as wide; 0 none) the two melt
   *  over neckK px across the air between them – a neck as between two drops parting. Each draws
   *  its half, up to its own edge (the middle of the air): the halves meet. */
  shapeRight: number;
  neckLeft: number;
  neckRight: number;
  neckK: number;
  /** The melt at the right neck, when it differs from the left's (0: neckK) – one end dragged, the
   *  other kept as it was. */
  neckKRight: number;
  /** 1: the ends and necks above and below, not left and right (a vertical schedule's blocks) */
  shapeAxis: number;
  blobX: number;
  blobY: number;
  blobR: number;
  blobK: number;
  /** A round hole in the middle, its radius (CSS px, 0 = none): the glass bent into a ring (the light card's). */
  hole: number;
  /** Auto legibility over bright wallpaper: 0 = off, 1 = default strength. */
  contrast: number;
  /** Color tint of the glass (0–255 each) and its strength (0–1). */
  tintR?: number;
  tintG?: number;
  tintB?: number;
  tintA?: number;
}

/**
 * Tuned against macOS Control Center: visible lens along the edge, clean centre,
 * subtle colour fringe, no hard white line. (liquid-glass-js defaults were
 * rim 0.05 / 0.8, edge 0.01 / 0.15, base 0.01, ripple 0.1 – too sharp a rim
 * and almost no edge lens for large panels.)
 */
export const GLASS_DEFAULTS: Omit<GlassParams, "radius"> = {
  edgeIntensity: 0.06,
  rimIntensity: 0.06,
  baseIntensity: 0,
  edgeDistance: 0.12,
  rimDistance: 0.3,
  baseDistance: 0.1,
  cornerBoost: 0.03,
  ripple: 0,
  lens: 1,
  bend: 6,
  tint: 0.3,
  dispersion: 0.45,
  specular: 0.3,
  rimLight: 0.45,
  rimWidth: 1.25,
  blur: 6,
  squircle: 0,
  dark: 0,
  grey: 0,
  bright: 1,
  contrast: 1,
  shapeLeft: 0,
  shapeRight: 0,
  neckLeft: 0,
  neckRight: 0,
  neckK: 0,
  neckKRight: 0,
  shapeAxis: 0,
  blobX: 0,
  blobY: 0,
  blobR: 0,
  blobK: 0,
  hole: 0,
};

const VERT = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = vec2((a_pos.x + 1.0) * 0.5, (1.0 - a_pos.y) * 0.5);
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAG = `
precision highp float;
uniform sampler2D u_bg;
uniform vec2 u_size;
uniform vec2 u_origin;
uniform vec4 u_bgRect;
uniform vec4 u_bgPart; // the part of the picture the texture holds (x, y, w, h in its UV)
uniform float u_radius;
uniform float u_px;   // one device pixel in CSS px (1 / devicePixelRatio)
uniform float u_sq;
uniform float u_grey, u_bright;
uniform float u_lens;
uniform float u_edgeI, u_rimI, u_baseI, u_edgeD, u_rimD, u_baseD, u_corner, u_ripple, u_tint, u_disp, u_spec, u_rimL, u_rimW, u_dark, u_shade, u_tintA;
uniform vec3 u_tintC;
uniform vec4 u_blob;  // drop: centre (px from top left), radius (0 = none), melt
uniform float u_hole; // a round hole in the middle (px)
uniform float u_shL;  // body starts this many px from the left
uniform float u_neckKR; // the right neck's melt (px)
uniform vec2 u_neckIn;  // where the neighbours' bodies begin past the left and the right edge (px, < 0: inside this box)
uniform float u_axis;   // 1: "left" / "right" above / below – the shape turned on its side
uniform vec4 u_frame; // the box the light bends about: x, y, w, h (px from the top left) – this one's, or that of two joined bodies
uniform vec4 u_neck;  // body ends this many px before the right; a neighbour's glass left, right (1); their melt (px)
// a shape of its own (core/glass-text: a number in glass): its distance field instead of the rounded rect
uniform sampler2D u_shape;
uniform float u_useShape, u_morph, u_tube, u_bend, u_k;
uniform vec2 u_shapeTex;  // one texel, in UV
varying vec2 v_uv;

float sdRoundRect(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  // corner: |x|^n + |y|^n = 1 with n = 2^(1 + u_sq) – CSS superellipse(1 + u_sq): a circle at 0, a squircle at 1
  vec2 o = max(q, 0.0) / max(r, 1e-3);
  float n = pow(2.0, 1.0 + u_sq);
  float corner = r * pow(pow(o.x, n) + pow(o.y, n), 1.0 / n);
  return min(max(q.x, q.y), 0.0) + corner - r;
}
float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / max(k, 1e-3);
  return min(a, b) - h * h * k * 0.25;
}
// a body far shorter than it is thick (a schedule's half hour) narrower across too: a waist its neighbours
// melt into, drawn the same in its own glass and in theirs
float squeezed(float len, float thick) {
  return thick * mix(0.55, 1.0, clamp(len / (thick * 0.3), 0.0, 1.0));
}
// the glass's outline: the body (from u_shL on), with a drop melted into it while one buds off
float sdShape(vec2 c, vec2 b, float r) {
  // (an end past the box, < 0: the glass runs on into the next one's, its round out of sight)
  if (u_blob.z <= 0.0 && u_shL == 0.0 && u_neck.x == 0.0) return sdRoundRect(c, b, r);
  // on its side: the same outline with the axes swapped (its start and end at the top and bottom)
  if (u_axis > 0.5) {
    c = c.yx;
    b = b.yx;
  }
  vec2 bb = vec2(max(0.5, b.x - (u_shL + u_neck.x) * 0.5), b.y);
  // a body much shorter than it is thick between two neighbours (a schedule's half hour): squeezed
  // across as well – a waist the two melt into, not a flat slab
  if (u_neck.y > 0.0 || u_neck.z > 0.0) bb.y = squeezed(bb.x, b.y);
  // the rounds from the glass's own radius, not from this cell's size: a short cell would round its
  // neighbours' ends tighter than they round them themselves, and the two halves of a neck wouldn't meet
  float R = u_radius;
  float rr = min(R, min(bb.x, bb.y));
  float d = sdRoundRect(c - vec2((u_shL - u_neck.x) * 0.5, 0.0), bb, rr);
  // the neighbours' glass just past the air (as tall as this one, as wide as theirs: u_neck.y / .z
  // their cell's width to this one's), melted into this – a neck between the two, as between drops
  // parting; both halves of it drawn from the same two shapes, so they meet
  if (u_neck.w > 0.0 || u_neckKR > 0.0) {
    float ins = (u_shL + u_neck.x) * 0.5;
    if (u_neck.y > 0.0) {
      vec2 nb = vec2(max(1.0, u_neck.y * b.x - ins), b.y);
      nb.y = squeezed(nb.x, b.y);
      d = smin(d, sdRoundRect(c + vec2(b.x + u_neckIn.x + nb.x, 0.0), nb, min(R, min(nb.x, nb.y))), max(u_neck.w, 1e-3));
    }
    if (u_neck.z > 0.0) {
      vec2 nb = vec2(max(1.0, u_neck.z * b.x - ins), b.y);
      nb.y = squeezed(nb.x, b.y);
      d = smin(d, sdRoundRect(c - vec2(b.x + u_neckIn.y + nb.x, 0.0), nb, min(R, min(nb.x, nb.y))), max(u_neckKR, 1e-3));
    }
  }
  if (u_blob.z > 0.0) d = smin(d, length(c + b - u_blob.xy) - u_blob.z, u_blob.w);
  return d;
}
float sdGlass(vec2 c, vec2 b, float r) {
  float d = sdShape(c, b, r);
  return u_hole > 0.0 ? max(d, u_hole - length(c)) : d;
}
vec4 bg(vec2 uv) {
  vec4 c = texture2D(u_bg, (uv - u_bgPart.xy) / u_bgPart.zw);
  float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
  return vec4(mix(c.rgb, vec3(l), u_grey) * u_bright, c.a);
}
// the shape's distance (screen px, − inside)
float shapeSd(vec2 uv) {
  vec4 t = texture2D(u_shape, uv);
  return (t.r + t.b / 256.0 - 0.50196) * (255.0 / 127.0) * ${RANGE.toFixed(1)} * u_k;
}

// what the glass's edge mirrors: a room's light – brighter above (a ceiling, windows top left and
// right), a little bounce from below – broken up by the things in it as the place along the page changes
float envAt(vec2 dir, vec2 pos) {
  float a = atan(dir.y, dir.x);
  float up = smoothstep(0.3, -1.0, dir.y);
  float w1 = pow(max(dot(dir, normalize(vec2(-0.6, -0.8))), 0.0), 8.0);
  float w2 = pow(max(dot(dir, normalize(vec2(0.92, -0.38))), 0.0), 16.0) * 0.75;
  float w3 = pow(max(dot(dir, normalize(vec2(-0.25, 0.97))), 0.0), 18.0) * 0.4;
  float things = 0.5 + 0.5 * sin(pos.x * 0.043 + pos.y * 0.021 + a * 2.0) * sin(pos.y * 0.057 - pos.x * 0.017 + a);
  return clamp(0.12 + 0.3 * up + 0.95 * w1 + w2 + w3, 0.0, 1.4) * mix(0.45, 1.2, things);
}

// glass rods bent into a shape (a number): each stroke a round tube – it bends what is behind it
// across, catches the light on its top, a bright line all along its edge, a darker one where it
// turns from the light
void glassShape(vec2 coord, vec2 p) {
  float sd = shapeSd(coord);
  float mask = 1.0 - smoothstep(-u_px, u_px, sd);
  if (mask <= 0.0) discard;
  vec2 uv = (u_origin + p - u_bgRect.xy) / u_bgRect.zw;
  // the slope over two texels each way: smooth over the field's 8-bit steps
  vec2 e = u_shapeTex * 2.0;
  vec2 g = vec2(
    shapeSd(coord + vec2(e.x, 0.0)) - shapeSd(coord - vec2(e.x, 0.0)),
    shapeSd(coord + vec2(0.0, e.y)) - shapeSd(coord - vec2(0.0, e.y)));
  vec2 sn = g / max(length(g), 1e-4);                  // outwards
  float d = max(-sd, 0.0);
  float x = clamp(1.0 - d / max(u_tube * texture2D(u_shape, coord).g, 0.5), 0.0, 1.0); // 1 at the edge, 0 along the stroke's spine
  float h = sqrt(max(1.0 - x * x, 0.0));
  vec3 N = normalize(vec3(sn * x, max(h, 0.08)));
  // a rod lens: what lies beside the stroke shows in it, more so towards its edge
  vec2 refr = -sn * x * x * u_bend * u_k / u_bgRect.zw;
  vec3 col = vec3(
    bg(uv + refr * (1.0 + u_disp)).r,
    bg(uv + refr).g,
    bg(uv + refr * (1.0 - u_disp)).b);
  vec3 behind = col;
  float lit = dot(sn, normalize(vec2(-0.55, -0.83)));   // the edge facing the light: 1, away: −1
  // the body: nearly clear – what is behind, a breath lighter where the rod is thick
  col = mix(col, vec3(1.0), mix(0.03, 0.04, u_dark) * h);
  col = mix(col, u_tintC, u_tintA * h);
  // the edge is all of it: the wall turns from the eye and mirrors the room (Fresnel) – windows, a
  // ceiling, the floor – each bit of it as its own direction and place sees them, never one colour
  vec2 pos = u_origin + p;
  float fres = pow(x, 8.0);
  // the light it mirrors takes the hue of what is round it (and the glass's own), never a neutral grey
  vec3 hue = mix(behind, u_tintC, u_tintA * 2.0);
  vec3 tintL = min(hue * 1.15 + 0.42, vec3(1.0));
  // by night the room mirrored shows as light on the dark; by day, on a white card, its dark parts
  // are what show: the edge mirrors dark and light by turns
  float mirrored = envAt(sn, pos);
  vec3 dayRefl = mix(hue * 0.72, tintL, smoothstep(0.2, 0.7, mirrored));
  // by day only where the room is dark does it show dark – patches, never a line all round
  // (strongest where it mirrors something clearly dark or clearly light, faint in between)
  float dayA = 0.45 * (0.35 + 1.3 * abs(mirrored - 0.5));
  col = mix(col, mix(dayRefl, tintL, u_dark), clamp(u_rimL * fres * mix(dayA, mirrored * 0.95, u_dark), 0.0, 1.0));
  // just inside the bright wall, a fine dark line: the edge seen through the glass
  float dline = smoothstep(0.72, 0.8, x) * (1.0 - smoothstep(0.84, 0.92, x));
  col *= 1.0 - dline * 0.08 * u_rimL;
  // the outermost lip: crisp, as bright as what it mirrors
  float lip = 1.0 - smoothstep(u_rimW * 0.3, u_rimW * 0.7 + u_px, d);
  float e2 = envAt(sn, pos + 13.0);
  vec3 lipDay = mix(hue * 0.75, vec3(1.0), smoothstep(0.3, 0.8, e2));
  col = mix(col, mix(lipDay, tintL, u_dark), clamp(u_rimL * lip * mix(0.2 + 0.5 * abs(e2 - 0.5) * 2.0, 0.35 + 0.65 * e2, u_dark), 0.0, 1.0));
  // the light's own gleam on the rod: a fine line along each stroke on its lit side, turning round its
  // ends – what tells a round glass rod from a flat cut-out
  float gleam = pow(max(dot(N, normalize(vec3(-0.45, -0.65, 0.62))), 0.0), 36.0);
  col = mix(col, vec3(1.0), clamp(u_spec * mix(0.45, 0.6, u_dark) * gleam, 0.0, 1.0));
  // light through the rod, gathered on its far side (opposite the light)
  float caustic = smoothstep(0.25, 0.55, x) * (1.0 - smoothstep(0.6, 0.8, x)) * max(-lit, 0.0);
  col = mix(col, vec3(1.0), clamp(u_spec * 0.35 * caustic, 0.0, 1.0));
  gl_FragColor = vec4(min(col, vec3(1.0)) * mask, mask);
}

void main() {
  vec2 coord = v_uv;
  vec2 p = coord * u_size;
  if (u_useShape > 0.5) {
    glassShape(coord, p);
    return;
  }
  vec2 b = u_size * 0.5;
  vec2 c = p - b;
  float r = min(u_radius, min(b.x, b.y));
  float sd = sdGlass(c, b, r);
  // anti-alias over one device pixel only – crisp edge on Retina
  float mask = 1.0 - smoothstep(-u_px, u_px, sd);
  if (mask <= 0.0) discard;

  // page (wallpaper) UV of this pixel
  vec2 uv = (u_origin + p - u_bgRect.xy) / u_bgRect.zw;

  // where in the frame: two bodies still joined bend the light as the one they are
  vec2 at = clamp((p - u_frame.xy) / u_frame.zw, 0.0, 1.0);
  vec2 fb = u_frame.zw * 0.5;
  float d = max(-sd, 0.0);                       // px from the edge
  vec2 n = normalize(at - 0.5 + 1e-5);       // radial normal (as liquid-glass-js)
  // a ring's inner edge bends the other way: towards the middle
  if (u_hole > 0.0 && length(c) < (u_hole + min(fb.x, fb.y)) * 0.5) n = -n;
  float minRes = min(u_frame.z, u_frame.w);

  float baseK = (1.0 - exp(-d * u_baseD)) * u_baseI;
  float edgeK = exp(-d * u_edgeD) * u_edgeI;
  float rimF = exp(-d * u_rimD);
  vec2 refr = n * (baseK + edgeK + rimF * u_rimI);

  float cx = min(at.x, 1.0 - at.x);
  float cy = min(at.y, 1.0 - at.y);
  // corners bend a little more – a rectangle's only: a circle or a pill has none, and the boost
  // at its diagonals would square it off
  float cornered = 1.0 - smoothstep(0.6, 0.95, r / max(min(fb.x, fb.y), 1.0));
  refr += n * exp(-max(cx, cy) * minRes * 0.3) * u_corner * cornered;

  vec2 perp = vec2(-n.y, n.x);
  refr += perp * sin(d / minRes * 25.0) * u_ripple * rimF;
  // the offsets are in picture UV: as many px across as down (a tall picture – a phone – would
  // bend twice as far down as across, and a round button would look taller than wide)
  refr *= sqrt(u_bgRect.z * u_bgRect.w) / u_bgRect.zw;
  // a lens: each pixel shows what lies nearer the middle (magnified), more so towards the rim as a
  // bead bends it – its own px, in picture UV
  if (u_lens > 1.0) {
    vec2 off = at - 0.5;
    float rr = clamp(length(off) * 2.0, 0.0, 1.0);
    float m = u_lens * (1.0 + 0.35 * rr * rr);
    refr -= off * u_frame.zw * (1.0 - 1.0 / m) / u_bgRect.zw;
  }

  // chromatic dispersion: red bends a little more, blue a little less
  vec3 col = vec3(
    bg(uv + refr * (1.0 + u_disp)).r,
    bg(uv + refr).g,
    bg(uv + refr * (1.0 - u_disp)).b);

  // tint: white→grey vertical gradient, then a hint of the wallpaper's own colours.
  // Night (u_dark): no milk – the glass takes the wallpaper's colour behind it,
  // slightly lifted and saturated like macOS, just a touch darker towards the bottom.
  vec2 cuv = (u_origin + u_frame.xy + fb - u_bgRect.xy) / u_bgRect.zw;
  vec2 dy = vec2(0.0, u_frame.w * 0.4 / u_bgRect.w);
  vec3 sampled = at.y < 0.5
    ? mix(bg(cuv - dy).rgb, bg(cuv).rgb, at.y * 2.0)
    : mix(bg(cuv).rgb, bg(cuv + dy).rgb, at.y * 2.0 - 1.0);
  float lum = dot(sampled, vec3(0.299, 0.587, 0.114));
  vec3 vivid = clamp(mix(vec3(lum), sampled, 1.25) * 1.12 + 0.04, 0.0, 1.0);
  vec3 nightGrad = vivid * mix(1.0, 0.82, at.y);
  vec3 grad = mix(mix(vec3(1.0), vec3(0.7), at.y), nightGrad, u_dark);
  col = mix(col, grad, mix(u_tint, 0.35, u_dark));
  col = mix(col, sampled, u_tint * 0.3 * (1.0 - u_dark));
  // bright wallpaper behind: less milk and a slightly deeper glass, so white
  // text keeps its contrast (u_shade, from the wallpaper's luminance)
  col = mix(col, col * vec3(0.74, 0.76, 0.8), u_shade);
  // user color tint: colours the glass, the wallpaper still shows through
  col = mix(col, u_tintC, u_tintA);

  // specular highlight from the top left along the edge (not in liquid-glass-js)
  vec2 sn = normalize(vec2(
    sdGlass(c + vec2(0.75, 0.0), b, r) - sdGlass(c - vec2(0.75, 0.0), b, r),
    sdGlass(c + vec2(0.0, 0.75), b, r) - sdGlass(c - vec2(0.0, 0.75), b, r)) + 1e-5);
  vec2 L = normalize(vec2(-0.55, -0.83));
  float edgeBand = exp(-d * 0.12) * smoothstep(0.0, 3.0, d);
  col += u_spec * edgeBand * (pow(max(dot(sn, L), 0.0), 2.0) * 0.6 + pow(max(dot(sn, -L), 0.0), 2.0) * 0.25);

  // Edge light like macOS. Left/right: a dark (blue) line on the outer edge –
  // the glass thickness – running into the corner arcs and fading out there as
  // the edge turns horizontal. A white line runs just inside it and moves out to
  // the very edge past the corners, where it becomes the top/bottom line:
  // strongest mid-edge with a soft blue tint below it.
  float rimL = u_rimL * mix(1.0, 0.85, u_dark);
  float alongX = 1.0 - smoothstep(0.0, 1.0, abs(at.x - 0.5) * 2.0);
  float alongY = 1.0 - smoothstep(0.0, 1.0, abs(at.y - 0.5) * 2.0);
  float side = smoothstep(0.25, 0.95, abs(sn.x));          // 1 on the sides, 0 top/bottom
  // a circle has no sides: dark sides and light top / bottom would make it read taller than
  // wide (on a light picture the light line vanishes) – the same edge all round
  float circ = (1.0 - cornered) * smoothstep(0.8, 0.98, min(fb.x, fb.y) / max(fb.x, fb.y));
  side = mix(side, 0.5, circ);
  float darkW = u_rimW * 1.0;
  float darkLine = 1.0 - smoothstep(darkW - u_px, darkW + u_px, d);
  float darkShade = exp(-max(d - darkW, 0.0) / 4.0) * (1.0 - darkLine);
  vec3 dark = vec3(0.03, 0.045, 0.08);   // near black
  col = mix(col, dark, clamp(rimL * (0.85 * darkLine + 0.12 * darkShade) * side, 0.0, 1.0));

  // the light line runs along the outer edge through the corner arcs, then slips
  // inside (under) the dark side line and ends there
  float wOff = darkW * smoothstep(0.3, 0.85, abs(sn.x));
  float lineW = u_rimW * 1.5;
  float core = smoothstep(wOff - u_px, wOff + u_px, d) * (1.0 - smoothstep(wOff + lineW - u_px, wOff + lineW + u_px, d));
  float whiteW = mix(mix(0.55, 1.0, alongX) * (1.0 - smoothstep(0.55, 0.98, abs(sn.x))), 0.45, circ);
  float tintBand = exp(-max(d - lineW, 0.0) / 6.0) * (1.0 - core);
  // glow takes its hue from the wallpaper behind, always light (towards white)
  vec3 envG = bg(uv).rgb;
  vec3 glowCol = mix(vec3(1.0), envG / max(max(envG.r, max(envG.g, envG.b)), 0.01), 0.42);
  col = mix(col, glowCol, clamp(rimL * 1.4 * tintBand * abs(sn.y) * alongX, 0.0, 1.0));
  // the line picks up the colours behind it: white over light areas, a bright
  // shade of the wallpaper over saturated ones
  vec3 env = bg(uv).rgb;
  vec3 lineCol = mix(vec3(1.0), min(env * 1.35 + 0.3, vec3(1.0)), 0.55);
  col = mix(col, lineCol, clamp(rimL * 1.6 * core * whiteW, 0.0, 1.0));

  gl_FragColor = vec4(min(col, vec3(1.0)) * mask, mask);
}`;

interface Backdrop {
  url: string;
  /** a playing video (a camera's picture), or a canvas a card keeps drawn (a radar's map):
   *  its current picture is the one under the glass */
  video?: HTMLVideoElement | HTMLCanvasElement;
  rect: { x: number; y: number; w: number; h: number };
  /** CSS filter of the element (a room photo in greyscale), baked into the texture. */
  filter?: string;
}

/**
 * Puts a wallpaper on HA's view background (over the theme's), so a dashboard
 * whose day / night follows the sun can switch it too; undefined = the theme's.
 */
/** a hash of the bundled pictures: only in the website's demo (web/vite.config.ts) */
declare const __PICTURES__: string | undefined;

/**
 * An address of a picture that may come with the cards: `glass:<name>` is one of the bundled
 * wallpapers (wallpaper-<name>.jpg next to the bundle), `glass:<folder>/<file>` any other
 * bundled file (the demo home's photos: glass:demo/laundry.jpg is demo-laundry.jpg); anything
 * else as it is. All of them lie flat beside the bundle: HACS downloads no subfolders.
 */
export function wallpaperUrl(url: string | undefined): string | undefined {
  const m = url?.match(/^glass:([\w-]+(?:\/[\w.-]+)?)$/);
  if (!m) return url;
  // the bundle's own address in a variable: Vite would turn `new URL(…, import.meta.url)` into a lookup of files beside the source
  const bundle = import.meta.url;
  const u = new URL(m[1].includes("/") ? `./${m[1].replace("/", "-")}` : `./wallpaper-${m[1]}.jpg`, bundle);
  // the bundle's own ?v= / ?hacstag= on its files too: a new version's pictures, not the cached ones
  // (the website's demo has no ?v=: there it is a hash of the pictures, web/vite.config.ts)
  u.search = new URL(bundle).search || (typeof __PICTURES__ === "undefined" ? "" : `?v=${__PICTURES__}`);
  return u.href;
}
export const assetUrl = wallpaperUrl;

/** `top`: a picture taller than the screen keeps its top (a phone's own one), else its middle. */
export function setWallpaper(url: string | undefined, top = false) {
  url = wallpaperUrl(url);
  const el = deepFind(document, "hui-view-background") as HTMLElement | null;
  if (!el) return false;
  // the whole picture's placing too: the theme is only a plain colour (no flash of the day picture)
  const fit: [string, string][] = [
    ["background-size", "cover"],
    ["background-position", top ? "center top" : "center"],
    ["background-repeat", "no-repeat"],
    ["background-attachment", "fixed"],
  ];
  if (url) {
    el.style.setProperty("background-image", `url("${url}")`, "important");
    for (const [k, v] of fit) el.style.setProperty(k, v, "important");
  } else {
    el.style.removeProperty("background-image");
    for (const [k] of fit) el.style.removeProperty(k);
  }
  return true;
}

/** Another picture on the wallpaper's element, laid the same (a still of the house's weather); `instead`: only of that one – another dashboard may have put its own there. */
export function swapWallpaper(el: HTMLElement, url: string, instead?: string) {
  if (instead && !el.style.backgroundImage.includes(instead)) return;
  el.style.setProperty("background-image", `url("${url}")`, "important");
}

/** HA's wallpaper element – as `under` for glass that sits on the wallpaper but is nested (a compact room strip). */
export const wallpaperElement = () => deepFind(document, "hui-view-background");

/** Finds the wallpaper element HA paints behind the view and maps its image into viewport px. */
function findBackdrop(): Backdrop | undefined {
  const el = deepFind(document, "hui-view-background");
  return el ? backdropOf(el) : undefined;
}

/** The editor preview's own wallpaper when `el` sits in one, else HA's. */
export function backdropFor(el: Element): Backdrop | undefined {
  for (let n: Node | null = el; n; n = n instanceof ShadowRoot ? n.host : n.parentNode) {
    if (n instanceof HTMLElement && n.classList.contains("pv-frame")) return n.classList.contains("bg") ? backdropOf(n) : findBackdrop();
  }
  return findBackdrop();
}

/** An element's background image (cover / contain / natural size, background-position), in viewport px. */
/** Boxes read at most twice a second while glass follows a video's frames: reading layout after
 *  the page changed (a player's time ticking) costs a page-wide layout pass each time. */
const boxes = new WeakMap<Element, { r: DOMRect; fit?: string; at: number }>();
export let framesMode = false;
export function setFramesMode(on: boolean) {
  framesMode = on;
}
function boxOf(el: Element, fit = false): { r: DOMRect; fit?: string } {
  const now = performance.now();
  const c = boxes.get(el);
  if (framesMode && c && now - c.at < 500) return c;
  const n = { r: el.getBoundingClientRect(), fit: fit ? getComputedStyle(el).objectFit : undefined, at: now };
  boxes.set(el, n);
  return n;
}

/** Bump after drawing into a canvas that lies under glass: its picture is uploaded again. */
export function canvasChanged(c: HTMLCanvasElement) {
  gens.set(c, (gens.get(c) ?? 0) + 1);
}
const gens = new WeakMap<HTMLCanvasElement, number>();
const ids = new WeakMap<HTMLCanvasElement, number>();
let nextId = 0;
const canvasId = (c: HTMLCanvasElement) => ids.get(c) ?? (ids.set(c, ++nextId), nextId);

function backdropOf(el: Element): Backdrop | undefined {
  if (el instanceof HTMLCanvasElement) {
    if (!el.width || !el.height) return undefined;
    const { r: box } = boxOf(el);
    if (!box.width) return undefined;
    return { url: "", video: el, rect: { x: box.x, y: box.y, w: box.width, h: box.height } };
  }
  if (el instanceof HTMLVideoElement) {
    const { r: box, fit } = boxOf(el, true);
    const vw = el.videoWidth;
    const vh = el.videoHeight;
    if (!vw || !vh || !box.width) return undefined;
    // where the frame lies: object-fit cover (default for camera pictures) or contain
    const k = fit === "contain" ? Math.min(box.width / vw, box.height / vh) : fit === "fill" ? 0 : Math.max(box.width / vw, box.height / vh);
    const w = k ? vw * k : box.width;
    const h = k ? vh * k : box.height;
    return { url: "", video: el, rect: { x: box.x + (box.width - w) / 2, y: box.y + (box.height - h) / 2, w, h } };
  }
  const s = getComputedStyle(el);
  const m = s.backgroundImage.match(/url\(["']?(.*?)["']?\)/);
  if (!m) return undefined;
  const box = el.getBoundingClientRect();
  const img = images.get(m[1])?.img;
  if (!img || !img.naturalWidth) return { url: m[1], rect: { x: box.x, y: box.y, w: box.width, h: box.height } };
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  let w = iw;
  let h = ih;
  const size = s.backgroundSize;
  if (size === "cover" || size === "contain") {
    const k = size === "cover" ? Math.max(box.width / iw, box.height / ih) : Math.min(box.width / iw, box.height / ih);
    w = iw * k;
    h = ih * k;
  }
  const [px, py] = s.backgroundPosition.split(" ").map((v) => (v.endsWith("%") ? parseFloat(v) / 100 : NaN));
  const x = box.x + (Number.isNaN(px) ? 0.5 : px) * (box.width - w);
  const y = box.y + (Number.isNaN(py) ? 0.5 : py) * (box.height - h);
  // data-lg-own-filter: the card greys the glass itself (--glass-liquid-grey / -bright), smoothly
  const filter = s.filter && s.filter !== "none" && !(el as HTMLElement).dataset?.lgOwnFilter ? s.filter : undefined;
  // data-lg-multiply="r,g,b": the light the card lays over the picture (a room's lamps)
  const lamp = (el as HTMLElement).dataset?.lgMultiply;
  return { url: m[1], rect: { x, y, w, h }, filter: lamp && lamp !== "255,255,255" ? `multiply(${lamp}) ${filter ?? ""}`.trim() : filter };
}

let cachedBg: Element | null = null;
function deepFind(root: Document | ShadowRoot, tag: string): Element | null {
  if (cachedBg?.isConnected) return cachedBg;
  const stack: (Document | ShadowRoot)[] = [root];
  while (stack.length) {
    const r = stack.pop()!;
    const hit = r.querySelector(tag);
    if (hit) return (cachedBg = hit);
    r.querySelectorAll("*").forEach((e) => e.shadowRoot && stack.push(e.shadowRoot));
  }
  return null;
}

const images = new Map<string, { img: HTMLImageElement; ready: Promise<void> }>();

/** 48×48 copy of a picture (filtered as on screen), for averaging colours under an element. */
const thumbs = new Map<string, Uint8ClampedArray>();
function thumbOf(img: HTMLImageElement, filter?: string): Uint8ClampedArray {
  const key = `${img.src}|${filter ?? ""}`;
  let d = thumbs.get(key);
  if (!d) {
    const t = document.createElement("canvas");
    t.width = t.height = 48;
    const ctx = t.getContext("2d", { willReadFrequently: true })!;
    drawFiltered(ctx, img, 0, 0, 48, 48, filter);
    d = ctx.getImageData(0, 0, 48, 48).data;
    // still coming in (its size is known before its pixels): black for now, not to be kept
    if (img.complete) thumbs.set(key, d);
    // (a picture fading through many shades: the oldest let go)
    if (thumbs.size > 200) thumbs.delete(thumbs.keys().next().value!);
  }
  return d;
}
function loadImage(url: string) {
  let entry = images.get(url);
  if (!entry) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const ready = new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = rej;
    });
    img.src = url;
    entry = { img, ready };
    images.set(url, entry);
  }
  return entry;
}

/** Lets a picture go that will not be shown again (a still of the house's weather). */
export function forgetPicture(url: string) {
  images.delete(url);
  for (const k of thumbs.keys()) if (k.startsWith(`${url}|`)) thumbs.delete(k);
}

/** The wallpaper's colour behind an element, on average; undefined while it loads or without a wallpaper. */
export function wallpaperUnder(el: Element): [number, number, number] | undefined {
  const bd = backdropFor(el);
  if (!bd?.url || !bd.rect.w || !bd.rect.h) return undefined;
  const { img } = loadImage(bd.url);
  if (!img.complete || !img.naturalWidth) return undefined;
  const d = thumbOf(img, bd.filter);
  const r = el.getBoundingClientRect();
  const cell = (v: number, from: number, size: number) => Math.min(47, Math.max(0, Math.floor(((v - from) / size) * 48)));
  const x1 = cell(r.right, bd.rect.x, bd.rect.w);
  const y1 = cell(r.bottom, bd.rect.y, bd.rect.h);
  const sum = [0, 0, 0];
  let n = 0;
  for (let y = cell(r.top, bd.rect.y, bd.rect.h); y <= y1; y++)
    for (let x = cell(r.left, bd.rect.x, bd.rect.w); x <= x1; x++, n++) for (let i = 0; i < 3; i++) sum[i] += d[(y * 48 + x) * 4 + i];
  return n ? (sum.map((v) => Math.round(v / n)) as [number, number, number]) : undefined;
}

/**
 * Light glass: the wallpaper (as `el` sees it) blurred once into a small picture, and where
 * that picture lies in viewport px – the element shows it under its frosted fill instead of
 * blurring live. Undefined while it loads or without a wallpaper.
 */
const blurredPics = new Map<string, string | null>();
export function blurredBackdrop(el: Element, done: () => void): { url: string; rect: { x: number; y: number; w: number; h: number } } | undefined {
  const bd = backdropFor(el);
  if (!bd) return undefined;
  const key = `${bd.url}|${bd.filter ?? ""}`;
  const pic = blurredPics.get(key);
  if (pic) return { url: pic, rect: bd.rect };
  if (pic === undefined) {
    blurredPics.set(key, null);
    const { img, ready } = loadImage(bd.url);
    ready
      .then(() => {
        // small: it is blurred anyway – a 30 px blur over a viewport-wide picture
        const w = 480;
        const h = Math.max(1, Math.round((w * img.naturalHeight) / img.naturalWidth));
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d")!;
        const f = `${bd.filter ?? ""} blur(${Math.round((w / Math.max(1, bd.rect.w)) * 30)}px) saturate(120%)`.trim();
        // drawn a little larger, so the blur does not fade out at the edges
        const m = w * 0.04;
        drawFiltered(ctx, img, -m, -m * (h / w), w + 2 * m, h + 2 * m * (h / w), f);
        c.toBlob((b) => {
          if (!b) return;
          blurredPics.set(key, URL.createObjectURL(b));
          done();
        });
      })
      .catch(() => blurredPics.delete(key));
  }
  return undefined;
}

class Renderer {
  private canvas = document.createElement("canvas");
  private gl: WebGLRenderingContext | null = null;
  private prog?: WebGLProgram;
  /** Uploaded pictures (the wallpaper, room photos), each pre-blurred and filtered once. */
  private texs = new Map<string, { tex: WebGLTexture; thumb: Uint8ClampedArray }>();
  /** 48×48 copy of the current picture for averaging colours under an element. */
  private thumb?: Uint8ClampedArray;
  private loc: Record<string, WebGLUniformLocation | null> = {};
  /** each shaped glass's field on the GPU, and which one it is */
  private shapeTex = new WeakMap<HTMLElement, { tex: WebGLTexture; key: string }>();

  constructor() {
    this.open();
    // back from the background, where phones take contexts away: a lost one is looked after at once
    document.addEventListener("visibilitychange", () => !document.hidden && this.lost && this.reviveIn(300));
  }

  /** the GPU took the context away: nothing is drawn (what was drawn last stays) until it is back */
  private lost = false;
  private reviveTimer?: number;
  private revives = 0;

  /** A canvas and its context, watched for being lost. False when there is none to be had. */
  private open(): boolean {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
    if (!gl) return false;
    this.canvas = canvas;
    this.gl = gl;
    canvas.addEventListener("webglcontextlost", (e) => {
      if (canvas !== this.canvas) return;
      e.preventDefault(); // else the browser never gives it back
      this.lost = true;
      this.revives = 0;
      this.reviveIn(1500);
    });
    canvas.addEventListener("webglcontextrestored", () => canvas === this.canvas && this.revive());
    return this.init(gl);
  }

  /** Not given back by then (Safari may never do it): a new canvas instead – a few tries, further and further apart. */
  private reviveIn(ms: number) {
    clearTimeout(this.reviveTimer);
    this.reviveTimer = window.setTimeout(() => {
      // in the background it would only be taken again: once the page shows (visibilitychange)
      if (!this.lost || document.hidden) return;
      this.forget();
      if (this.open() && !this.gl!.isContextLost()) this.revived();
      else if (++this.revives < 6) this.reviveIn(1500 * 2 ** this.revives);
    }, ms);
  }

  /** The browser gave the context back, empty: the program and the pictures go up again. */
  private revive() {
    this.forget();
    if (this.init(this.gl!)) this.revived();
    else this.reviveIn(1500);
  }

  private revived() {
    clearTimeout(this.reviveTimer);
    this.lost = false;
    scheduleAll();
  }

  /** What lay on the lost GPU context. */
  private forget() {
    this.texs.clear();
    this.ctex.clear();
    this.shapeTex = new WeakMap();
    this.vtex = undefined;
    this.vkey = "";
  }

  get ok() {
    return !!this.gl && !!this.prog;
  }

  private init(gl: WebGLRenderingContext): boolean {
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      return s;
    };
    try {
      const p = gl.createProgram()!;
      gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("link");
      gl.useProgram(p);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(p, "a_pos");
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      for (const u of ["u_bg", "u_size", "u_origin", "u_bgRect", "u_bgPart", "u_radius", "u_edgeI", "u_rimI", "u_baseI", "u_edgeD", "u_rimD", "u_baseD", "u_corner", "u_ripple", "u_lens", "u_tint", "u_disp", "u_spec", "u_rimL", "u_rimW", "u_px", "u_dark", "u_shade", "u_tintA", "u_tintC", "u_sq", "u_blob", "u_hole", "u_shL", "u_neck", "u_neckKR", "u_neckIn", "u_frame", "u_axis", "u_grey", "u_bright", "u_shape", "u_useShape", "u_morph", "u_tube", "u_bend", "u_k", "u_shapeTex"]) {
        this.loc[u] = gl.getUniformLocation(p, u);
      }
      this.prog = p;
      return true;
    } catch (e) {
      console.warn("glass-cards: WebGL liquid glass unavailable", e);
      return false;
    }
  }

  /** Uploads a picture, pre-blurred (blur in viewport px → image px) and filtered once, and binds it. */
  private texture(img: HTMLImageElement, bgW: number, blur: number, filter?: string) {
    const gl = this.gl!;
    const maxSide = 2048;
    const k = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * k);
    const h = Math.round(img.naturalHeight * k);
    const blurPx = Math.max(0, (blur * w) / bgW);
    const key = `${img.src}|${w}|${blurPx.toFixed(1)}|${filter ?? ""}`;
    let entry = this.texs.get(key);
    if (!entry) {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d")!;
      const f = [blurPx > 0.3 ? `blur(${blurPx}px)` : "", filter ?? ""].join(" ").trim();
      drawFiltered(ctx, img, 0, 0, w, h, f);
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      entry = { tex, thumb: thumbOf(img, filter) };
      this.texs.set(key, entry);
      // a few wallpapers and room photos (on / off / night each) – drop the oldest beyond that
      if (this.texs.size > 40) {
        const [old, e] = this.texs.entries().next().value!;
        gl.deleteTexture(e.tex);
        this.texs.delete(old);
      }
    }
    gl.bindTexture(gl.TEXTURE_2D, entry.tex);
    this.thumb = entry.thumb;
  }

  /** A video's current frame, blurred, as the picture under the glass – uploaded once per frame
   *  however many glass parts lie over it. False when the frame can't be read. */
  private styled = new WeakMap<HTMLElement, { at: number; shade: number }>();
  private vtex?: WebGLTexture;
  private vkey = "";
  private vcanvas = document.createElement("canvas");
  /** a card's canvas, scaled down and blurred (on the CPU) */
  private ccanvas = document.createElement("canvas");
  /** a card's canvas scaled down: its blur */
  private bcanvas = document.createElement("canvas");
  private vthumb = document.createElement("canvas");
  private vthumbAt = 0;
  private vblank = false;
  /** cards' canvases under glass (core/under-canvas): texture and colours per picture and blur */
  private ctex = new Map<string, { tex: WebGLTexture; thumb: Uint8ClampedArray; big?: number }>();
  /** the part of the picture in the texture bound now (UV: x, y, w, h) */
  private part: [number, number, number, number] = [0, 0, 1, 1];
  /** `need`: the part of it the glass shows (UV: left, top, right, bottom) */
  private frame(video: HTMLVideoElement | HTMLCanvasElement, bgW: number, blur: number, need: [number, number, number, number]): boolean {
    this.part = [0, 0, 1, 1];
    const gl = this.gl!;
    const isVideo = video instanceof HTMLVideoElement;
    const sw = isVideo ? video.videoWidth : video.width;
    const sh = isVideo ? video.videoHeight : video.height;
    // the picture's width here (tiny: scaling a frame down this far blurs it as much as the glass
    // wants, on the GPU) and the blur over it in its px – in half px steps: a card scaling in (its
    // entrance) is a few % smaller each frame, and every one of those would be a new picture
    // clear glass (no blur – a lens, a number in glass) shows what is under it sharp: the picture at
    // up to 1024 px across, not scaled down
    const w = Math.min(!isVideo && blur <= 0 ? 1024 : 160, sw);
    const h = Math.max(1, Math.round((w * sh) / Math.max(1, sw)));
    const px = Math.round(((blur * w) / Math.max(1, bgW)) * 2) / 2;
    // a sharp picture is big and its glass small (a dial's lens, a number): only the part under it is scaled and
    // sent to the GPU – a dial turning paints a new one every frame. In whole steps of 32 px, so glass moving a
    // little over the same picture keeps its texture
    let [cx, cy, cw, ch] = [0, 0, w, h];
    if (!isVideo && w > 160 && px <= 0.3) {
      const lo = (v: number, n: number) => Math.min(n - 32, Math.max(0, Math.floor((v * n - 2) / 32) * 32));
      const hi = (v: number, n: number) => Math.min(n, Math.max(32, Math.ceil((v * n + 2) / 32) * 32));
      const [x0, y0, x1, y1] = [lo(need[0], w), lo(need[1], h), hi(need[2], w), hi(need[3], h)];
      if (x0 >= 0 && y0 >= 0 && x1 > x0 && y1 > y0 && (x1 - x0) * (y1 - y0) < w * h * 0.7) {
        [cx, cy, cw, ch] = [x0, y0, x1 - x0, y1 - y0];
        this.part = [x0 / w, y0 / h, cw / w, ch / h];
      }
    }
    const cut = cw < w || ch < h;
    // each canvas its own key: two cards' canvases of one size are two pictures, not one
    const key = isVideo ? `${video.currentTime}|${sw}` : `canvas${canvasId(video)}.${gens.get(video) ?? 0}|${sw}x${sh}|${px}|${cut ? [cx, cy, cw, ch] : ""}`;
    // a card's canvas: kept with its own texture and colours – a page of cards drawn one after
    // another doesn't scale, blur and read each one back again (reading pixels back is slow)
    if (!isVideo) {
      const hit = this.ctex.get(key);
      if (hit) {
        // most recently used last (the oldest go first)
        this.ctex.delete(key);
        this.ctex.set(key, hit);
        gl.bindTexture(gl.TEXTURE_2D, hit.tex);
        this.thumb = hit.thumb;
        return true;
      }
    }
    if (!isVideo || key !== this.vkey || !this.vtex) {
      // a card's canvas on the CPU throughout (its own drawn there too – core/under-canvas): reading
      // its colours back and uploading it waits for no GPU (10–30 ms each from a GPU canvas)
      const c = isVideo ? this.vcanvas : this.ccanvas;
      if (c.width !== cw) c.width = cw;
      if (c.height !== ch) c.height = ch;
      const ctx = c.getContext("2d", isVideo ? undefined : { willReadFrequently: true })!;
      try {
        if (isVideo) ctx.drawImage(video, 0, 0, w, h);
        else {
          // a card's canvas (drawn once, not every frame): blurred as much as a photo under the
          // glass is (texture()) – scaling down alone leaves a cut-out device sharp in the lens.
          // Sharp first, the blur over it: the edges keep their colour instead of fading out
          ctx.clearRect(0, 0, cw, ch);
          if (cut) ctx.drawImage(video, (cx * sw) / w, (cy * sh) / h, (cw * sw) / w, (ch * sh) / h, 0, 0, cw, ch);
          else ctx.drawImage(video, 0, 0, w, h);
          if (px > 0.3) {
            // the blur by scaling: down to a few px per blur radius and back up, smoothed – a
            // canvas filter blur costs 10+ ms each (a card's switch coming in held up its frame)
            const t = this.bcanvas;
            const tw = Math.max(2, Math.round(w / (px * 1.6)));
            const th = Math.max(2, Math.round(h / (px * 1.6)));
            if (t.width !== tw) t.width = tw;
            if (t.height !== th) t.height = th;
            const tg = t.getContext("2d", { willReadFrequently: true })!;
            tg.imageSmoothingQuality = "high";
            tg.clearRect(0, 0, tw, th);
            tg.drawImage(video, 0, 0, tw, th);
            ctx.imageSmoothingQuality = "high";
            ctx.drawImage(t, 0, 0, w, h);
          }
        }
        // the colours behind (edge light, legibility) twice a second: reading pixels back is slow
        const now = performance.now();
        // a video: twice a second; a card's canvas: whenever it is uploaded (another card's, or
        // repainted) – else its edge light and shading would follow the last canvas drawn
        if (!this.thumb || !isVideo || now - this.vthumbAt > 450) {
          const t = this.vthumb;
          t.width = t.height = 48;
          const tc = t.getContext("2d", { willReadFrequently: true })!;
          tc.drawImage(cut ? video : c, 0, 0, 48, 48);
          this.thumb = tc.getImageData(0, 0, 48, 48).data;
          this.vthumbAt = now;
          // a frame drawn as nothing at all (no pixel opaque): a browser that won't hand over the
          // stream's pictures (Safari on a phone, some streams) – no glass rather than a black one
          const d = this.thumb;
          let seen = false;
          for (let i = 3; i < d.length; i += 4 * 47) if (d[i]) { seen = true; break; }
          this.vblank = isVideo && !seen;
        }
        if (this.vblank) return false;
      } catch {
        return false; // a picture from another origin: it can't be read
      }
      let tex: WebGLTexture;
      if (isVideo) tex = this.vtex ??= gl.createTexture()!;
      else {
        tex = gl.createTexture()!;
        this.ctex.set(key, { tex, thumb: this.thumb!, big: w > 160 ? cw * ch : 0 });
        // the cards' parts on the screen (a few dozen): the longest unused let go – a canvas
        // repainted (a picture fading to grey) leaves its old pictures to go this way; of the sharp
        // (big) ones only a few are kept – a scale turning paints a new one every frame
        let big = 0;
        for (const v of this.ctex.values()) big += v.big ?? 0;
        const room = 4 * 1024 * 1024; // px
        for (const [oc, oe] of this.ctex) {
          if (this.ctex.size <= 64 && big <= room) break;
          if (this.ctex.size <= 64 && !oe.big) continue;
          if (oc === key) continue;
          big -= oe.big ?? 0;
          gl.deleteTexture(oe.tex);
          this.ctex.delete(oc);
        }
      }
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      // (the shared slot holds a video's frame only: a canvas's texture is its own)
      if (isVideo) this.vkey = key;
    } else gl.bindTexture(gl.TEXTURE_2D, this.vtex);
    return true;
  }

  /**
   * Sets --glass-edge-light on `target` from the wallpaper colour behind it: its
   * hue at full brightness, well over half-way to white. Nested tiles and controls inherit
   * it for their CSS edge glow.
   */
  private edgeLight(target: HTMLElement, r: DOMRect, bg: { x: number; y: number; w: number; h: number }): number {
    const d = this.thumb;
    if (!d) return 0;
    const x0 = Math.max(0, Math.floor(((r.left - bg.x) / bg.w) * 48));
    const x1 = Math.min(47, Math.ceil(((r.right - bg.x) / bg.w) * 48));
    const y0 = Math.max(0, Math.floor(((r.top - bg.y) / bg.h) * 48));
    const y1 = Math.min(47, Math.ceil(((r.bottom - bg.y) / bg.h) * 48));
    let R = 0, G = 0, B = 0, n = 0;
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const i = (y * 48 + x) * 4;
        R += d[i];
        G += d[i + 1];
        B += d[i + 2];
        n++;
      }
    if (!n) return 0;
    const m = Math.max(R, G, B, 1);
    const c = [R, G, B].map((v) => Math.round(255 * (0.58 + (0.42 * v) / m)));
    target.style.setProperty("--glass-edge-light", c.join(", "));
    return (0.299 * R + 0.587 * G + 0.114 * B) / (n * 255);
  }

  /**
   * Legibility over bright wallpaper: from the luminance behind `target`, a
   * 0…1 shade (0 below ~55 %, 1 from ~85 %), and a stronger text / icon shadow
   * for everything inside (inherited --glass-text-shadow / --glass-icon-shadow).
   */
  contrast(target: HTMLElement, lum: number, strength: number): number {
    const t = Math.min(1, Math.max(0, (lum - 0.55) / 0.3));
    const k = t * t * (3 - 2 * t) * strength;
    if (k < 0.02) {
      target.style.removeProperty("--glass-text-shadow");
      target.style.removeProperty("--glass-icon-shadow");
      return 0;
    }
    const a = (x: number) => x.toFixed(3);
    target.style.setProperty(
      "--glass-text-shadow",
      `0 1px 2px rgba(0, 0, 0, ${a(0.16 + 0.22 * k)}), 0 0 ${Math.round(12 + 10 * k)}px rgba(0, 0, 0, ${a(0.08 + 0.22 * k)})`,
    );
    target.style.setProperty("--glass-icon-shadow", `drop-shadow(0 2px ${Math.round(6 + 4 * k)}px rgba(0, 0, 0, ${a(0.35 + 0.2 * k)}))`);
    return k;
  }

  /** Contrast only (no glass), for transparent panels such as the date header. */
  legibility(target: HTMLElement, strength = 1) {
    const bd = backdropFor(target);
    if (!bd) return;
    // the wallpaper's colours, not the last room photo's
    const entry = images.get(bd.url);
    if (!entry?.img.complete || !entry.img.naturalWidth) return;
    this.thumb = thumbOf(entry.img);
    const r = target.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const d = this.thumb;
    const x0 = Math.max(0, Math.floor(((r.left - bd.rect.x) / bd.rect.w) * 48));
    const x1 = Math.min(47, Math.ceil(((r.right - bd.rect.x) / bd.rect.w) * 48));
    const y0 = Math.max(0, Math.floor(((r.top - bd.rect.y) / bd.rect.h) * 48));
    const y1 = Math.min(47, Math.ceil(((r.bottom - bd.rect.y) / bd.rect.h) * 48));
    let L = 0, n = 0;
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const i = (y * 48 + x) * 4;
        L += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        n++;
      }
    if (n) this.contrast(target, L / (n * 255), strength);
  }

  /** How far round the glass it can bend the picture in, screen px – the most the shader's `refr` comes to. */
  private reach(target: HTMLElement, r: DOMRect, bg: { w: number; h: number }, p: GlassParams, under?: Element): number {
    const disp = 1 + Math.abs(p.dispersion);
    const own = shapes.get(target);
    const k = target.offsetWidth ? r.width / target.offsetWidth : 1;
    if (own) return 2 + Math.abs(p.bend ?? 0) * (own.fit ? r.width / (own.w / own.scale) : k) * disp;
    const half = Math.min(r.width, r.height) / 2;
    // (a round glass has no corners to bend more)
    const q = Math.min(1, Math.max(0, (Math.min(p.radius * k, half) / Math.max(half, 1) - 0.6) / 0.35));
    const corner = Math.abs(p.cornerBoost) * (1 - q * q * (3 - 2 * q));
    let most = 0;
    for (let d = 0; d <= half + 1; d += 0.5)
      most = Math.max(most, (1 - Math.exp(-d * p.baseDistance)) * Math.abs(p.baseIntensity) + Math.exp(-d * p.edgeDistance) * Math.abs(p.edgeIntensity) + Math.exp(-d * p.rimDistance) * Math.abs(p.rimIntensity));
    const wall = (under ? backdropFor(target)?.rect.w : undefined) ?? bg.w;
    return 2 + ((most + corner) * (wall / bg.w) + Math.abs(p.ripple)) * Math.sqrt(bg.w * bg.h) * disp;
  }

  /**
   * Renders the glass for `target` into `out` – over the wallpaper, or over `under`'s
   * background image (a room photo). Returns false when it can't (no picture yet…).
   */
  render(target: HTMLElement, out: HTMLCanvasElement, p: GlassParams, under?: Element): boolean {
    // (lost a moment ago, its event still to come: asked too)
    if (!this.ok || this.lost || this.gl!.isContextLost()) return false;
    // glass straight on the wallpaper (a compact room, people, the dock) passes HA's wallpaper:
    // in the editor preview that is the preview's own one
    if (under && under === wallpaperElement()) under = undefined;
    const bd = under ? backdropOf(under) : backdropFor(target);
    if (!bd) return false;
    const entry = bd.video ? undefined : loadImage(bd.url);
    if (entry && (!entry.img.complete || !entry.img.naturalWidth)) {
      entry.ready.then(() => scheduleAll()).catch(() => {});
      return false;
    }
    if (bd.video instanceof HTMLVideoElement && bd.video.readyState < 2) return false;
    const gl = this.gl!;
    let r = bd.video ? boxOf(target).r : target.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    // scaled ancestors (HA edit mode, editor preview zoom): the shape is drawn in
    // screen px, so CSS-px sizes (corner radius, rim width) scale with it
    const k = bd.video ? 1 : target.offsetWidth ? r.width / target.offsetWidth : 1;
    const flow = flows.get(target);
    if (flow) {
      p = { ...p, ...flow };
      const [t, right, b, l] = flow.ext;
      r = new DOMRect(r.x - l * k, r.y - t * k, r.width + (l + right) * k, r.height + (t + b) * k);
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = Math.round(r.width * dpr);
    const H = Math.round(r.height * dpr);
    if (bd.video) {
      const far = this.reach(target, r, bd.rect, p, under);
      const at = (v: number, from: number, size: number) => (v - from) / size;
      const need: [number, number, number, number] = [at(r.left - far, bd.rect.x, bd.rect.w), at(r.top - far, bd.rect.y, bd.rect.h), at(r.right + far, bd.rect.x, bd.rect.w), at(r.bottom + far, bd.rect.y, bd.rect.h)];
      if (!this.frame(bd.video, bd.rect.w, (p.blur / 2) ** 2, need)) return false;
    } else {
      this.part = [0, 0, 1, 1];
      this.texture(entry!.img, bd.rect.w, (p.blur / 2) ** 2, bd.filter);
    }
    // over a video the colours behind change every frame: its edge light and text shadow (inline
    // styles – a page-wide style pass each) follow twice a second, not with every frame
    let shade: number;
    const last = this.styled.get(target);
    // (a card's canvas changes only when repainted – a switch flipped: at once, not half a second late)
    if (bd.video instanceof HTMLVideoElement && last && performance.now() - last.at < 500) shade = last.shade;
    else {
      shade = this.contrast(target, this.edgeLight(target, r, bd.rect) ?? 0, p.contrast);
      this.styled.set(target, { at: performance.now(), shade });
    }
    shades.set(target, shade);
    if (flow?.peer) shade += ((shades.get(flow.peer) ?? shade) - shade) * (flow.share ?? 0) * (flow.join ?? 0);
    // the GL canvas only grows: resizing it reallocates its buffer and waits for the GPU – for
    // every element, every frame – so each draws into its bottom-left corner instead
    if (this.canvas.width < W) this.canvas.width = W;
    if (this.canvas.height < H) this.canvas.height = H;
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1i(this.loc.u_bg, 0);
    gl.uniform2f(this.loc.u_size, r.width, r.height);
    gl.uniform2f(this.loc.u_origin, r.x, r.y);
    gl.uniform4f(this.loc.u_bgRect, bd.rect.x, bd.rect.y, bd.rect.w, bd.rect.h);
    gl.uniform4f(this.loc.u_bgPart, ...this.part);
    const set = (name: string, v: number) => gl.uniform1f(this.loc[name], v);
    // the lens offsets are in picture UV: over a picture smaller than the wallpaper, scale
    // them so the glass bends as many px as a panel's over the wallpaper
    const wall = under ? backdropFor(target)?.rect.w : undefined;
    const bend = wall ? wall / bd.rect.w : 1;
    set("u_radius", p.radius * k);
    set("u_edgeI", p.edgeIntensity * bend);
    set("u_rimI", p.rimIntensity * bend);
    set("u_baseI", p.baseIntensity * bend);
    set("u_edgeD", p.edgeDistance);
    set("u_rimD", p.rimDistance);
    set("u_baseD", p.baseDistance);
    set("u_corner", p.cornerBoost * bend);
    set("u_ripple", p.ripple);
    set("u_lens", p.lens ?? 1);
    set("u_tint", p.tint);
    // the colour fringe is the same px as on a panel, but a smooth wallpaper hides it where a
    // detailed photo shows every edge as a rainbow – a third of it over a picture
    set("u_disp", p.dispersion * (under && under !== wallpaperElement() ? 0.3 : 1));
    set("u_spec", p.specular);
    set("u_rimL", p.rimLight);
    set("u_rimW", p.rimWidth * k);
    set("u_dark", p.dark);
    set("u_sq", p.squircle);
    set("u_grey", p.grey);
    set("u_bright", p.bright);
    set("u_hole", p.hole * k);
    set("u_shL", p.shapeLeft * k);
    set("u_axis", p.shapeAxis);
    gl.uniform4f(this.loc.u_neck, p.shapeRight * k, p.neckLeft, p.neckRight, p.neckK * k);
    gl.uniform1f(this.loc.u_neckKR, (p.neckKRight || p.neckK) * k);
    const f = flow?.frame;
    if (f) gl.uniform4f(this.loc.u_frame, (f[0] + flow!.ext[3]) * k, (f[1] + flow!.ext[0]) * k, f[2] * k, f[3] * k);
    else gl.uniform4f(this.loc.u_frame, 0, 0, r.width, r.height);
    gl.uniform2f(this.loc.u_neckIn, (flow?.neckInLeft ?? p.shapeLeft) * k, (flow?.neckInRight ?? p.shapeRight) * k);
    gl.uniform4f(this.loc.u_blob, p.blobX * k, p.blobY * k, p.blobR * k, p.blobK * k);
    set("u_shade", shade);
    set("u_tintA", p.tintA ?? 0);
    gl.uniform3f(this.loc.u_tintC, (p.tintR ?? 255) / 255, (p.tintG ?? 255) / 255, (p.tintB ?? 255) / 255);
    set("u_px", 1 / dpr);
    // a shape of its own (a number in glass): its field on unit 1, uploaded when it changed
    const sh = shapes.get(target);
    set("u_useShape", sh ? 1 : 0);
    gl.uniform1i(this.loc.u_shape, 1);
    if (sh) {
      gl.activeTexture(gl.TEXTURE1);
      const own = this.shapeTex.get(target);
      if (!own || own.key !== sh.key) {
        const tex = own?.tex ?? gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, sh.w, sh.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, sh.data);
        // the pictures' uploads as before
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
        this.shapeTex.set(target, { tex, key: sh.key });
      } else gl.bindTexture(gl.TEXTURE_2D, own.tex);
      gl.activeTexture(gl.TEXTURE0);
      set("u_morph", sh.morph ?? 0);
      // drawn bigger than its field was made (sh.fit – a clock across a whole screen): the field's px on the screen
      const fk = sh.fit ? r.width / (sh.w / sh.scale) : k;
      set("u_tube", sh.tube * fk);
      set("u_bend", p.bend ?? 0);
      set("u_k", fk);
      gl.uniform2f(this.loc.u_shapeTex, 1 / sh.w, 1 / sh.h);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    // lost while drawing: the last picture stays rather than an empty one
    if (gl.isContextLost()) return false;
    if (out.width !== W) out.width = W;
    if (out.height !== H) out.height = H;
    const ctx = out.getContext("2d")!;
    ctx.clearRect(0, 0, W, H);
    // GL's (0, 0) is the canvas's bottom-left: that corner, W × H
    ctx.drawImage(this.canvas, 0, this.canvas.height - H, W, H, 0, 0, W, H);
    return true;
  }
}

/** Glass on its way from one shape to another (a dock's capsule parting): its settings for this frame over the element's own,
 *  drawn `ext` px past the element's box (top, right, bottom, left) – the page's layout stays as it is meanwhile. */
export type GlassFlow = Partial<GlassParams> & { ext: [number, number, number, number]; neckInLeft?: number; neckInRight?: number;
  /** the box its light bends about (x, y, w, h – px from the element's top left) */
  frame?: [number, number, number, number];
  /** joined with another's glass (0–1): shaded as the two together, `share` of it the other's */
  peer?: HTMLElement; join?: number; share?: number };
const shades = new WeakMap<HTMLElement, number>();
const flows = new WeakMap<HTMLElement, GlassFlow>();
export function setGlassFlow(el: HTMLElement, flow: GlassFlow | undefined) {
  if (flow) flows.set(el, flow);
  else flows.delete(el);
}

/** Glass shaped as something of its own (core/glass-text): set on the element, read when it draws. */
const shapes = new WeakMap<HTMLElement, GlassShape & { morph?: number }>();
export function setGlassShape(el: HTMLElement, shape: (GlassShape & { morph?: number }) | undefined) {
  if (shape) shapes.set(el, shape);
  else shapes.delete(el);
}

let renderer: Renderer | undefined;
export function getRenderer(): Renderer | undefined {
  renderer ??= new Renderer();
  return renderer.ok ? renderer : undefined;
}

export const webglAvailable = (() => {
  try {
    return !!document.createElement("canvas").getContext("webgl");
  } catch {
    return false;
  }
})();

/**
 * How light the picture behind `el` is where it lies (0 dark … 1 light): the wallpaper (or
 * `under`'s picture) as the glass bends it – for text over the glass that follows it as the
 * page scrolls. Undefined until the picture is loaded, or over a video.
 */
export function lightnessBehind(el: Element, under?: Element, pad = 0): number | undefined {
  const bd = under && under !== wallpaperElement() ? backdropOf(under) : backdropFor(el);
  if (!bd || bd.video) return undefined;
  const entry = images.get(bd.url);
  if (!entry?.img.complete || !entry.img.naturalWidth) return undefined;
  const d = thumbOf(entry.img, bd.filter);
  const b = el.getBoundingClientRect();
  if (!b.width || !b.height || !bd.rect.w || !bd.rect.h) return undefined;
  // `pad` px around it too: the glass blurs in what lies near
  const r = { left: b.left - pad, right: b.right + pad, top: b.top - pad, bottom: b.bottom + pad };
  const x0 = Math.max(0, Math.floor(((r.left - bd.rect.x) / bd.rect.w) * 48));
  const x1 = Math.min(47, Math.ceil(((r.right - bd.rect.x) / bd.rect.w) * 48));
  const y0 = Math.max(0, Math.floor(((r.top - bd.rect.y) / bd.rect.h) * 48));
  const y1 = Math.min(47, Math.ceil(((r.bottom - bd.rect.y) / bd.rect.h) * 48));
  let L = 0, n = 0;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const i = (y * 48 + x) * 4;
      L += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      n++;
    }
  return n ? L / (n * 255) : undefined;
}

/* ── global re-render scheduling (resize, scroll, wallpaper load) ─────────── */
/** A job is told `moved` when only a scroll ran since: things moved, nothing was resized or loaded. */
const jobs = new Set<(moved: boolean) => void>();
let frame = 0;
let full = false;
function schedule() {
  if (frame) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    const moved = !full;
    full = false;
    jobs.forEach((j) => j(moved));
  });
}
/** Everything drawn anew (a resize, a picture loaded). */
export function scheduleAll() {
  full = true;
  schedule();
}
/** Glass moved with nothing resized (a card on its way elsewhere): as after a scroll. */
export const scheduleMoved = () => schedule();
const onScroll = () => schedule();
export function registerJob(job: (moved: boolean) => void) {
  if (!jobs.size) {
    window.addEventListener("resize", scheduleAll, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
  }
  jobs.add(job);
  return () => {
    jobs.delete(job);
    if (!jobs.size) {
      window.removeEventListener("resize", scheduleAll);
      window.removeEventListener("scroll", onScroll, { capture: true });
    }
  };
}
