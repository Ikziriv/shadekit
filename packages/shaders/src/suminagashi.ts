import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const suminagashi: ShaderDefinition = {
  name: 'suminagashi',
  uniforms: {
    speed: { size: 1, default: 0.22 },
    rings: { size: 1, default: 18.0 },
    hue: { size: 1, default: 0.55 },
    sat: { size: 1, default: 0.85 },
    tone: { size: 1, default: 0.93 },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}
${WGSL_PALETTE}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.05);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.22 * uni.pointer.z;

  // combed fluid displacement — multi-scale curl folding concentric ink rings
  var p = uv - vec2f(0.5 * aspect, 0.5) - m;
  let w1 = vec2f(
    fbm(p * 1.5 + vec2f(t * 0.18, -t * 0.14)),
    fbm(p * 1.5 + vec2f(4.8, 2.1) + vec2f(-t * 0.15, t * 0.19)),
  ) - 0.5;
  let w2 = vec2f(
    fbm((p + w1 * 0.65) * 3.2 + vec2f(1.9, t * 0.12)),
    fbm((p + w1 * 0.65) * 3.2 + vec2f(7.4, -t * 0.11)),
  ) - 0.5;
  let warped = p + w1 * 0.55 + w2 * 0.24 + vec2f(0.0, uni.scroll.x * 0.18);

  // two drifting ink drop centers whose nested rings merge and shear
  let c1 = vec2f(-0.14 * aspect, 0.06) + vec2f(cos(t * 0.2), sin(t * 0.17)) * 0.08;
  let c2 = vec2f(0.16 * aspect, -0.08) + vec2f(sin(t * 0.16), cos(t * 0.21)) * 0.08;
  let d = smin(length(warped - c1), length(warped - c2), 0.28);

  let phase = d * uni.rings.x - t * 0.45;
  let wave = 0.5 + 0.5 * sin(phase * 6.28318);
  // sharp combed ink edge + softer pigment wash band
  let inkBand = smoothstep(0.38, 0.72, wave);
  let hairline = 1.0 - smoothstep(0.0, 0.08, abs(fract(phase) - 0.5));
  let ringIdx = floor(phase);

  // alternate rings between primary pigment, warm gold-amber vein, and paper
  let palA = sk_vivid(sk_palette(uni.hue.x + ringIdx * 0.07 + w1.x * 0.35), uni.sat.x);
  let palB = sk_vivid(sk_palette(uni.hue.x + 0.12 + w2.y * 0.4), uni.sat.x);
  let ringSelect = fract(ringIdx * 0.37 + hNoise(ringIdx));
  let pigment = mix(palA, palB, smoothstep(0.3, 0.7, ringSelect));

  let paper = mix(vec3f(0.012, 0.014, 0.02), vec3f(0.955, 0.948, 0.935), uni.tone.x);
  var col = paper;

  // light: marbled pigment bands + crisp dark sumi hairlines; dark: luminous combed rings
  let lightCol = mix(paper, pigment * 0.82, inkBand * 0.58)
    - vec3f(0.32, 0.34, 0.38) * hairline * 0.55;
  let darkCol = paper + pigment * (inkBand * 0.55 + hairline * 0.45);
  col = mix(darkCol, lightCol, uni.tone.x);

  let palPulse = sk_vivid(sk_palette(uni.hue.x + 0.45), uni.sat.x);
  col += palPulse * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
    * mix(0.4, -0.3, uni.tone.x);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}

fn smin(a: f32, b: f32, k: f32) -> f32 {
  let h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

fn hNoise(n: f32) -> f32 {
  return fract(sin(n * 91.7) * 43758.5453);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}
${GLSL_PALETTE}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float hNoise(float n) {
  return fract(sin(n * 91.7) * 43758.5453);
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.05);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.22 * u_pointer.z;

  // combed fluid displacement — multi-scale curl folding concentric ink rings
  vec2 p = uv - vec2(0.5 * aspect, 0.5) - m;
  vec2 w1 = vec2(
    fbm(p * 1.5 + vec2(t * 0.18, -t * 0.14)),
    fbm(p * 1.5 + vec2(4.8, 2.1) + vec2(-t * 0.15, t * 0.19))
  ) - 0.5;
  vec2 w2 = vec2(
    fbm((p + w1 * 0.65) * 3.2 + vec2(1.9, t * 0.12)),
    fbm((p + w1 * 0.65) * 3.2 + vec2(7.4, -t * 0.11))
  ) - 0.5;
  vec2 warped = p + w1 * 0.55 + w2 * 0.24 + vec2(0.0, u_scroll.x * 0.18);

  // two drifting ink drop centers whose nested rings merge and shear
  vec2 c1 = vec2(-0.14 * aspect, 0.06) + vec2(cos(t * 0.2), sin(t * 0.17)) * 0.08;
  vec2 c2 = vec2(0.16 * aspect, -0.08) + vec2(sin(t * 0.16), cos(t * 0.21)) * 0.08;
  float d = smin(length(warped - c1), length(warped - c2), 0.28);

  float phase = d * u_rings.x - t * 0.45;
  float wave = 0.5 + 0.5 * sin(phase * 6.28318);
  // sharp combed ink edge + softer pigment wash band
  float inkBand = smoothstep(0.38, 0.72, wave);
  float hairline = 1.0 - smoothstep(0.0, 0.08, abs(fract(phase) - 0.5));
  float ringIdx = floor(phase);

  // alternate rings between primary pigment, warm gold-amber vein, and paper
  vec3 palA = sk_vivid(sk_palette(u_hue.x + ringIdx * 0.07 + w1.x * 0.35), u_sat.x);
  vec3 palB = sk_vivid(sk_palette(u_hue.x + 0.12 + w2.y * 0.4), u_sat.x);
  float ringSelect = fract(ringIdx * 0.37 + hNoise(ringIdx));
  vec3 pigment = mix(palA, palB, smoothstep(0.3, 0.7, ringSelect));

  vec3 paper = mix(vec3(0.012, 0.014, 0.02), vec3(0.955, 0.948, 0.935), u_tone.x);
  vec3 col = paper;

  // light: marbled pigment bands + crisp dark sumi hairlines; dark: luminous combed rings
  vec3 lightCol = mix(paper, pigment * 0.82, inkBand * 0.58)
    - vec3(0.32, 0.34, 0.38) * hairline * 0.55;
  vec3 darkCol = paper + pigment * (inkBand * 0.55 + hairline * 0.45);
  col = mix(darkCol, lightCol, u_tone.x);

  vec3 palPulse = sk_vivid(sk_palette(u_hue.x + 0.45), u_sat.x);
  col += palPulse * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
    * mix(0.4, -0.3, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
