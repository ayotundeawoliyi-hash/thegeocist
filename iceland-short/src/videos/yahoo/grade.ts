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
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec2 d = uv - 0.5;
  vec2 o = d * ca;
  vec3 c = vec3(texture2D(inputBuffer, uv + o).r, inputColor.g, texture2D(inputBuffer, uv - o).b);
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
      uniforms: new Map<string, Uniform>([["seed", new Uniform(0)], ["grain", new Uniform(grain)], ["vig", new Uniform(vig)], ["ca", new Uniform(ca)], ["sepia", new Uniform(0)], ["perc", new Uniform(perc)], ["lift", new Uniform(lift)], ["roll", new Uniform(roll)]]),
    });
  }
  set seed(v: number) { this.uniforms.get("seed")!.value = v; }
  set sepia(v: number) { this.uniforms.get("sepia")!.value = v; }
}
