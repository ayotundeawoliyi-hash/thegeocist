// Film grade for the Yahoo short, after tone mapping + FXAA: slight radial colour fringing, a touch more saturation
// and contrast, warm highlights / cool shadows, a soft dark vignette (stronger top and bottom on 9:16) and fine
// per-frame grain. One convolution effect, so it gets its own EffectPass.
import { Uniform } from "three";
import { BlendFunction, Effect, EffectAttribute } from "postprocessing";

const frag = /* glsl */ `
uniform float seed;
uniform float grain;
uniform float vig;
uniform float ca;
uniform float sepia;
uniform float perc;
uniform float lift;
uniform float roll;
uniform float cine; uniform float clean, toe, midl, knee, deep, calmR, calmB;
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec2 d = uv - 0.5;
  vec2 o = d * ca;
  vec3 c = vec3(texture2D(inputBuffer, uv + o).r, inputColor.g, texture2D(inputBuffer, uv - o).b);
  if (clean > 0.5) {   // bright, clean and crisp: no grain, no fringes, no tint; shadows, midtones and highlights set apart, crisp materials
    vec2 px = 1.0 / resolution; vec3 m = inputColor.rgb; vec3 q = texture2D(inputBuffer, uv + vec2(px.x, 0.0)).rgb + texture2D(inputBuffer, uv - vec2(px.x, 0.0)).rgb + texture2D(inputBuffer, uv + vec2(0.0, px.y)).rgb + texture2D(inputBuffer, uv - vec2(0.0, px.y)).rgb;
    vec3 g = pow(max(m, 0.0), vec3(1.0 / 2.2)), a = pow(max(q * 0.25, 0.0), vec3(1.0 / 2.2)); g += clamp((g - a) * 0.55, -0.06, 0.06) * (1.0 - cine);
    float y = dot(g, vec3(0.2126, 0.7152, 0.0722)); vec2 pw = 7.0 / resolution; vec3 w = texture2D(inputBuffer, uv + pw).rgb + texture2D(inputBuffer, uv - pw).rgb + texture2D(inputBuffer, uv + vec2(pw.x, -pw.y)).rgb + texture2D(inputBuffer, uv + vec2(-pw.x, pw.y)).rgb; float yw = dot(pow(max(w * 0.25, 0.0), vec3(1.0 / 2.2)), vec3(0.2126, 0.7152, 0.0722));
    float y2 = y + clamp((y - yw) * 0.22, -0.035, 0.035) * (1.0 - 0.75 * cine);                                   // clarity: the relief of brick, wood and stone
    y2 -= toe * smoothstep(0.08, 0.3, y) * (1.0 - smoothstep(0.34, 0.6, y));               // shadows: firmer, but never crushed (nothing below 0.08 moves)
    y2 += deep * smoothstep(0.03, 0.09, y) * (1.0 - smoothstep(0.1, 0.32, y));               // the darkest shade opens up; ink lines (below 0.03) stay black
    y2 += midl * smoothstep(0.45, 0.6, y) * (1.0 - smoothstep(0.6, 0.8, y));               // midtones keep their light
    y2 = y2 > 0.84 ? 0.84 + (y2 - 0.84) * knee : y2;                                        // highlights: whites stay clean and keep their detail
    g *= clamp(y2 / max(y, 0.02), 0.6, 1.7); float hi = max(g.r, max(g.g, g.b)), lo = min(g.r, min(g.g, g.b)); g = mix(vec3(dot(g, vec3(0.2126, 0.7152, 0.0722))), g, 1.02 + 0.15 * smoothstep(0.05, 0.2, hi - lo) * (1.0 - smoothstep(0.35, 0.65, hi - lo)));
    float Y = dot(g, vec3(0.2126, 0.7152, 0.0722)), ch = max(g.r, max(g.g, g.b)) - min(g.r, min(g.g, g.b));
    float rb = smoothstep(0.02, 0.12, g.r - g.g) * (1.0 - smoothstep(0.02, 0.1, g.b - g.g)) * smoothstep(0.12, 0.25, Y) * (1.0 - smoothstep(0.55, 0.75, Y)) * (1.0 - smoothstep(0.45, 0.65, ch));   // red-brown midtones (strong reds such as the car stay)
    float bs = smoothstep(0.01, 0.07, g.b - max(g.r, g.g)) * (1.0 - smoothstep(0.25, 0.42, Y)) * (1.0 - smoothstep(0.22, 0.4, ch));                                                              // blue cast in the shade (blue cloth and paint stay)
    g = mix(g, vec3(Y), clamp(calmR * rb + calmB * bs, 0.0, 0.9));
    if (cine > 0.5) {   // a print, not a screen: loud colours fold back, light tones bend over softly, the corners rest, a breath of grain
      float L = dot(g, vec3(0.2126, 0.7152, 0.0722)), C = max(g.r, max(g.g, g.b)) - min(g.r, min(g.g, g.b)); g = mix(vec3(L), g, 1.0 - 0.26 * smoothstep(0.32, 0.8, C));
      vec3 top = max(g - 0.72, 0.0); g = min(g, 0.72) + top / (1.0 + 0.75 * top); g = g * 0.985 + vec3(0.012, 0.010, 0.014);
      vec2 e = d * vec2(0.92, 1.0); g *= 1.0 - 0.17 * smoothstep(0.25, 0.68, length(e)); g += (hash12(floor(uv * resolution / 1.5) + seed * vec2(113.7, 71.3)) - 0.5) * 0.016 * (1.0 - 0.5 * L);
    }
    outputColor = vec4(pow(clamp(g, 0.0, 1.0), vec3(2.2)), inputColor.a); return;
  }
  // perc = 1: grade in display (gamma) space, so saturation/contrast cannot crush dark channels to zero
  if (perc > 0.5) c = pow(max(c, 0.0), vec3(1.0 / 2.2));
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, 1.14);
  c = (c - 0.5) * 1.07 + 0.5;
  c = c * (1.0 - lift - roll) + lift;   // lift the blacks and pull the highlights in (0 = off)
  c += vec3(0.022, 0.004, -0.016) * smoothstep(0.45, 1.0, l) + vec3(-0.012, -0.004, 0.022) * (1.0 - smoothstep(0.0, 0.35, l));
  c = mix(c, vec3(dot(c, vec3(0.30, 0.59, 0.11))) * vec3(1.12, 0.98, 0.78), sepia);
  if (perc > 0.5) c = pow(max(c, 0.0), vec3(2.2));
  float r = length(d * vec2(1.0, 1.18));
  c *= mix(1.0, 1.0 - vig, smoothstep(0.28, 0.78, r));
  float n = hash12(uv * resolution + seed * vec2(113.7, 71.3)) - 0.5;
  c += n * grain * (0.6 + 0.8 * (1.0 - l));
  outputColor = vec4(clamp(c, 0.0, 1.0), inputColor.a);
}`;

export class GradeEffect extends Effect {
  constructor({ grain = 0.045, vig = 0.42, ca = 0.004, perc = 0, lift = 0, roll = 0 } = {}) {
    super("GradeEffect", frag, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.CONVOLUTION,
      uniforms: new Map<string, Uniform>([["seed", new Uniform(0)], ["grain", new Uniform(grain)], ["vig", new Uniform(vig)], ["ca", new Uniform(ca)], ["sepia", new Uniform(0)], ["perc", new Uniform(perc)], ["lift", new Uniform(lift)], ["roll", new Uniform(roll)], ["clean", new Uniform(0)], ["cine", new Uniform(0)], ["toe", new Uniform(0.036)], ["midl", new Uniform(0.012)], ["knee", new Uniform(0.82)], ["deep", new Uniform(0)], ["calmR", new Uniform(0)], ["calmB", new Uniform(0)]]),
    });
  }
  set seed(v: number) { this.uniforms.get("seed")!.value = v; }
  /** tone curve in three separate zones: shadows down, midtones up, highlight slope */ zones(toe: number, mid: number, knee: number, deep = 0, calmR = 0, calmB = 0) { this.uniforms.get("calmR")!.value = calmR; this.uniforms.get("calmB")!.value = calmB; this.uniforms.get("deep")!.value = deep; this.uniforms.get("toe")!.value = toe; this.uniforms.get("midl")!.value = mid; this.uniforms.get("knee")!.value = knee; }
  /** film finish on top of `clean`: no sharpening, folded colours, soft highlights, grain */ set cine(v: number) { this.uniforms.get("cine")!.value = v; }
  set clean(v: number) { this.uniforms.get("clean")!.value = v; }
  set sepia(v: number) { this.uniforms.get("sepia")!.value = v; }
}
