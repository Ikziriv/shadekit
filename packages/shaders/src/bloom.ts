import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const bloom: ShaderDefinition = {
  name: 'bloom',
  uniforms: {
    speed: { size: 1, default: 0.3 },
    hue: { size: 1, default: 0.05 },
    sat: { size: 1, default: 0.8 },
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
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.04);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * vec2f(aspect, 1.0) * uni.pointer.z;

  var col = mix(vec3f(0.012, 0.014, 0.02), vec3f(0.96, 0.945, 0.92), uni.tone.x);
  for (var i = 0; i < 4; i++) {
    let fi = f32(i);
    let c = vec2f(
      hash(vec2f(fi, 4.1)) * aspect,
      hash(vec2f(fi, 8.9)),
    ) + vec2f(cos(t * 0.3 + fi * 1.7), sin(t * 0.24 + fi * 2.3)) * 0.1 + m * 0.06;
    // organic wobble on the blot edge + breathing radius (wet bleed expanding)
    let wob = (fbm(uv * 3.0 + vec2f(fi * 4.7, t * 0.15)) - 0.5) * 0.09;
    let r = (0.14 + hash(vec2f(fi, 15.3)) * 0.14) * (1.0 + 0.15 * sin(t * 0.4 + fi));
    let d = distance(uv, c) + wob;
    let core = exp(-d * d / (r * r));
    // tide line — pigment gathers at the drying edge
    let rim = exp(-(d - r * 0.95) * (d - r * 0.95) / (r * r * 0.04));
    let pal = sk_vivid(sk_palette(uni.hue.x + fi * 0.28), uni.sat.x);
    // light: translucent wash + darker tide ring; dark: glow + bright rim
    col = mix(col + pal * core * 0.4,
              mix(col, mix(vec3f(1.0), pal, 0.55), core * 0.45),
              uni.tone.x);
    col += pal * rim * 0.18 * mix(1.0, -0.7, uni.tone.x);
  }
  let pal = sk_vivid(sk_palette(uni.hue.x + 0.4), uni.sat.x);
  col += pal * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.25)
    * mix(0.3, -0.25, uni.tone.x);
  return vec4f(col, 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}
${GLSL_PALETTE}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.04);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * vec2(aspect, 1.0) * u_pointer.z;

  vec3 col = mix(vec3(0.012, 0.014, 0.02), vec3(0.96, 0.945, 0.92), u_tone.x);
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    vec2 c = vec2(
      hash(vec2(fi, 4.1)) * aspect,
      hash(vec2(fi, 8.9))
    ) + vec2(cos(t * 0.3 + fi * 1.7), sin(t * 0.24 + fi * 2.3)) * 0.1 + m * 0.06;
    // organic wobble on the blot edge + breathing radius (wet bleed expanding)
    float wob = (fbm(uv * 3.0 + vec2(fi * 4.7, t * 0.15)) - 0.5) * 0.09;
    float r = (0.14 + hash(vec2(fi, 15.3)) * 0.14) * (1.0 + 0.15 * sin(t * 0.4 + fi));
    float d = distance(uv, c) + wob;
    float core = exp(-d * d / (r * r));
    // tide line — pigment gathers at the drying edge
    float rim = exp(-(d - r * 0.95) * (d - r * 0.95) / (r * r * 0.04));
    vec3 pal = sk_vivid(sk_palette(u_hue.x + fi * 0.28), u_sat.x);
    // light: translucent wash + darker tide ring; dark: glow + bright rim
    col = mix(col + pal * core * 0.4,
              mix(col, mix(vec3(1.0), pal, 0.55), core * 0.45),
              u_tone.x);
    col += pal * rim * 0.18 * mix(1.0, -0.7, u_tone.x);
  }
  vec3 pal = sk_vivid(sk_palette(u_hue.x + 0.4), u_sat.x);
  col += pal * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.25)
    * mix(0.3, -0.25, u_tone.x);
  o_color = vec4(col, 1.0);
}
`,
};
