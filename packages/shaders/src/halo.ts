import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const halo: ShaderDefinition = {
  name: 'halo',
  uniforms: {
    speed: { size: 1, default: 0.3 },
    hue: { size: 1, default: 0.05 },
    sat: { size: 1, default: 0.8 },
    tone: { size: 1, default: 0.92 },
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
  let m = (uni.mouse.xy - 0.5) * 0.25 * uni.pointer.z;

  // light source drifting off-center — the photo's hot spot
  let c = vec2f(0.35 * aspect, 0.62)
    + vec2f(cos(t * 0.22), sin(t * 0.16)) * 0.1 + m * 0.15;
  let wob = (fbm(uv * 2.0 + vec2f(0.0, t * 0.2)) - 0.5) * 0.08;
  let d = distance(uv, c) + wob;

  // chromatic falloff: tight white core, warm mid, wide colored fringe
  let core = exp(-d * d / 0.015);
  let mid = exp(-d * d / 0.09);
  let wide = exp(-d * d / 0.45);
  let glow = wide * 0.3 + mid * 0.5 + core * 0.9;
  let pal = sk_vivid(sk_palette(uni.hue.x + d * 0.4 + uni.scroll.x * 0.2), uni.sat.x);

  var col = mix(vec3f(0.012, 0.014, 0.02), vec3f(0.94, 0.945, 0.95), uni.tone.x);
  // dark: additive bloom; light: push toward white + tinted fringe ring
  let addCol = col + pal * glow * 0.6;
  let lightCol = mix(col, vec3f(1.0), clamp(glow, 0.0, 1.0) * 0.75)
    + pal * max(wide - mid, 0.0) * 0.2;
  col = mix(addCol, lightCol, uni.tone.x);
  let pal2 = sk_vivid(sk_palette(uni.hue.x + 0.45), uni.sat.x);
  col += pal2 * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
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
  vec2 m = (u_mouse.xy - 0.5) * 0.25 * u_pointer.z;

  // light source drifting off-center — the photo's hot spot
  vec2 c = vec2(0.35 * aspect, 0.62)
    + vec2(cos(t * 0.22), sin(t * 0.16)) * 0.1 + m * 0.15;
  float wob = (fbm(uv * 2.0 + vec2(0.0, t * 0.2)) - 0.5) * 0.08;
  float d = distance(uv, c) + wob;

  // chromatic falloff: tight white core, warm mid, wide colored fringe
  float core = exp(-d * d / 0.015);
  float mid = exp(-d * d / 0.09);
  float wide = exp(-d * d / 0.45);
  float glow = wide * 0.3 + mid * 0.5 + core * 0.9;
  vec3 pal = sk_vivid(sk_palette(u_hue.x + d * 0.4 + u_scroll.x * 0.2), u_sat.x);

  vec3 col = mix(vec3(0.012, 0.014, 0.02), vec3(0.94, 0.945, 0.95), u_tone.x);
  // dark: additive bloom; light: push toward white + tinted fringe ring
  vec3 addCol = col + pal * glow * 0.6;
  vec3 lightCol = mix(col, vec3(1.0), clamp(glow, 0.0, 1.0) * 0.75)
    + pal * max(wide - mid, 0.0) * 0.2;
  col = mix(addCol, lightCol, u_tone.x);
  vec3 pal2 = sk_vivid(sk_palette(u_hue.x + 0.45), u_sat.x);
  col += pal2 * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
    * mix(0.35, -0.25, u_tone.x);
  o_color = vec4(col, 1.0);
}
`,
};
