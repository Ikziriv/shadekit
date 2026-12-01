import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const vapor: ShaderDefinition = {
  name: 'vapor',
  uniforms: {
    speed: { size: 1, default: 0.25 },
    hue: { size: 1, default: 0.0 },
    sat: { size: 1, default: 0.7 },
    tone: { size: 1, default: 0.94 },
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
  let m = (uni.mouse.xy - 0.5) * 0.2 * uni.pointer.z;

  // ultra-low frequency, double-warped — atmosphere, not texture
  var p = (uv + vec2f(m.x, uni.scroll.x * 0.15)) * 0.8;
  p += vec2f(
    fbm(p + vec2f(0.0, t * 0.2)),
    fbm(p + vec2f(4.7, t * 0.17) + 1.3),
  ) * 1.4;
  let n1 = fbm(p * 0.9);
  let n2 = fbm(p * 0.9 + vec2f(9.1, 3.7));

  var col = mix(vec3f(0.012, 0.014, 0.02), vec3f(0.96, 0.96, 0.97), uni.tone.x);
  let c1 = sk_vivid(sk_palette(uni.hue.x + n1 * 0.6), uni.sat.x);
  let c2 = sk_vivid(sk_palette(uni.hue.x + n2 * 0.6 + 0.45), uni.sat.x);
  let w1 = smoothstep(0.3, 0.8, n1);
  let w2 = smoothstep(0.4, 0.85, n2);
  // light: pastel fog layers; dark: additive haze
  col = mix(col + c1 * w1 * 0.45 + c2 * w2 * 0.35,
            mix(mix(col, mix(vec3f(1.0), c1, 0.55), w1 * 0.65),
                mix(vec3f(1.0), c2, 0.5), w2 * 0.4),
            uni.tone.x);
  let pal = sk_vivid(sk_palette(uni.hue.x + 0.5), uni.sat.x);
  col += pal * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.9, 0.3)
    * mix(0.3, -0.2, uni.tone.x);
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.05);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.2 * u_pointer.z;

  // ultra-low frequency, double-warped — atmosphere, not texture
  vec2 p = (uv + vec2(m.x, u_scroll.x * 0.15)) * 0.8;
  p += vec2(
    fbm(p + vec2(0.0, t * 0.2)),
    fbm(p + vec2(4.7, t * 0.17) + 1.3)
  ) * 1.4;
  float n1 = fbm(p * 0.9);
  float n2 = fbm(p * 0.9 + vec2(9.1, 3.7));

  vec3 col = mix(vec3(0.012, 0.014, 0.02), vec3(0.96, 0.96, 0.97), u_tone.x);
  vec3 c1 = sk_vivid(sk_palette(u_hue.x + n1 * 0.6), u_sat.x);
  vec3 c2 = sk_vivid(sk_palette(u_hue.x + n2 * 0.6 + 0.45), u_sat.x);
  float w1 = smoothstep(0.3, 0.8, n1);
  float w2 = smoothstep(0.4, 0.85, n2);
  // light: pastel fog layers; dark: additive haze
  col = mix(col + c1 * w1 * 0.45 + c2 * w2 * 0.35,
            mix(mix(col, mix(vec3(1.0), c1, 0.55), w1 * 0.65),
                mix(vec3(1.0), c2, 0.5), w2 * 0.4),
            u_tone.x);
  vec3 pal = sk_vivid(sk_palette(u_hue.x + 0.5), u_sat.x);
  col += pal * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.9, 0.3)
    * mix(0.3, -0.2, u_tone.x);
  o_color = vec4(col, 1.0);
}
`,
};
