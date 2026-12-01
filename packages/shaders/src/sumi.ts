import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const sumi: ShaderDefinition = {
  name: 'sumi',
  uniforms: {
    speed: { size: 1, default: 0.25 },
    scale: { size: 1, default: 1.6 },
    hue: { size: 1, default: 0.5 },
    sat: { size: 1, default: 0.75 },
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
  let m = (uni.mouse.xy - 0.5) * 0.15 * uni.pointer.z;

  var col = mix(vec3f(0.012, 0.014, 0.02), vec3f(0.96, 0.945, 0.92), uni.tone.x);

  // advect the sample through one warp stage — filaments curl like ink in water
  var p = (uv - vec2f(0.5 * aspect, 0.5) - m) * uni.scale.x;
  let q = p + vec2f(
    fbm(p * 0.8 + vec2f(0.0, t * 0.35)),
    fbm(p * 0.8 + vec2f(5.2, t * 0.28) + 1.3),
  ) * 1.1;
  let n = fbm(q * 1.4);
  // thin ink filaments at the field's mid-ridge, gated sparse so paper shows
  let fil = 1.0 - smoothstep(0.0, 0.09, abs(n - 0.52));
  let mask = smoothstep(0.42, 0.68, fbm(p * 0.6 + vec2f(3.3, t * 0.12)));
  let inkAmt = fil * mask;
  let pal = sk_vivid(sk_palette(uni.hue.x + n * 0.5), uni.sat.x);
  // light: pastel ink wash; dark: additive wisps
  col = mix(col + pal * inkAmt * 0.55,
            mix(col, mix(vec3f(1.0), pal, 0.6), inkAmt * 0.55),
            uni.tone.x);

  // pigment specks — tiny accent droplets scattered across the field
  let g = uv * 30.0;
  let id = floor(g);
  let f = fract(g);
  let h = hash(id);
  let sp = step(0.985, h)
    * (1.0 - smoothstep(0.0, 0.1, length(f - vec2f(hash(id + 1.7), hash(id + 9.3)) * 0.6 + 0.2)));
  let accent = sk_vivid(sk_palette(uni.hue.x + 0.45 + h), uni.sat.x);
  col = mix(col + accent * sp * 0.6,
            mix(col, accent, sp * 0.8),
            uni.tone.x);

  let pal2 = sk_vivid(sk_palette(uni.hue.x + 0.3), uni.sat.x);
  col += pal2 * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.9, 0.3)
    * mix(0.35, -0.25, uni.tone.x);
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
  vec2 m = (u_mouse.xy - 0.5) * 0.15 * u_pointer.z;

  vec3 col = mix(vec3(0.012, 0.014, 0.02), vec3(0.96, 0.945, 0.92), u_tone.x);

  // advect the sample through one warp stage — filaments curl like ink in water
  vec2 p = (uv - vec2(0.5 * aspect, 0.5) - m) * u_scale.x;
  vec2 q = p + vec2(
    fbm(p * 0.8 + vec2(0.0, t * 0.35)),
    fbm(p * 0.8 + vec2(5.2, t * 0.28) + 1.3)
  ) * 1.1;
  float n = fbm(q * 1.4);
  // thin ink filaments at the field's mid-ridge, gated sparse so paper shows
  float fil = 1.0 - smoothstep(0.0, 0.09, abs(n - 0.52));
  float mask = smoothstep(0.42, 0.68, fbm(p * 0.6 + vec2(3.3, t * 0.12)));
  float inkAmt = fil * mask;
  vec3 pal = sk_vivid(sk_palette(u_hue.x + n * 0.5), u_sat.x);
  // light: pastel ink wash; dark: additive wisps
  col = mix(col + pal * inkAmt * 0.55,
            mix(col, mix(vec3(1.0), pal, 0.6), inkAmt * 0.55),
            u_tone.x);

  // pigment specks — tiny accent droplets scattered across the field
  vec2 g = uv * 30.0;
  vec2 id = floor(g);
  vec2 f = fract(g);
  float h = hash(id);
  float sp = step(0.985, h)
    * (1.0 - smoothstep(0.0, 0.1, length(f - vec2(hash(id + 1.7), hash(id + 9.3)) * 0.6 + 0.2)));
  vec3 accent = sk_vivid(sk_palette(u_hue.x + 0.45 + h), u_sat.x);
  col = mix(col + accent * sp * 0.6,
            mix(col, accent, sp * 0.8),
            u_tone.x);

  vec3 pal2 = sk_vivid(sk_palette(u_hue.x + 0.3), u_sat.x);
  col += pal2 * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.9, 0.3)
    * mix(0.35, -0.25, u_tone.x);
  o_color = vec4(col, 1.0);
}
`,
};
