import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const streak: ShaderDefinition = {
  name: 'streak',
  uniforms: {
    speed: { size: 1, default: 0.25 },
    density: { size: 1, default: 48.0 },
    angle: { size: 1, default: 1.05 },
    flare: { size: 1, default: 1.0 },
    hue: { size: 1, default: 0.04 },
    sat: { size: 1, default: 0.92 },
    tone: { size: 1, default: 0.04 },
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
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.055);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.22 * uni.pointer.z;

  // Rotate into streak-aligned coordinates (along, across)
  let center = vec2f(0.5 * aspect, 0.5);
  let d = uv - center - m * 0.45;
  let ca = cos(uni.angle.x);
  let sa = sin(uni.angle.x);
  let along = d.x * ca + d.y * sa + uni.scroll.x * 0.25;
  let across = -d.x * sa + d.y * ca;

  // Multi-scale anisotropic fiber field — stretched along the streak axis
  let dens = uni.density.x;
  let coarse = fbm(vec2f(across * dens * 0.22, along * 0.38 - t * 0.16));
  let fine = vnoise(vec2f(across * dens * 1.35 + coarse * 1.8, along * 0.72 - t * 0.3));
  let hair = vnoise(vec2f(across * dens * 3.4 - fine * 0.9, along * 1.45 - t * 0.46));

  let fiberRaw = clamp(coarse * 0.45 + fine * 0.38 + hair * 0.25, 0.0, 1.0);
  let fiber = pow(fiberRaw, 2.2);
  let needle = pow(clamp(fine * 0.58 + hair * 0.54, 0.0, 1.0), 5.0);

  // Two asymmetric drifting flare pockets elongated along the streak axis
  let p1 = vec2f(0.28 + sin(t * 0.17) * 0.06, 0.36 + cos(t * 0.13) * 0.04);
  let p2 = vec2f(-0.32 + cos(t * 0.15) * 0.06, -0.34 + sin(t * 0.19) * 0.04);

  let q1 = vec2f((along - p1.x) * 1.35, (across - p1.y) * 5.2);
  let q2 = vec2f((along - p2.x) * 1.45, (across - p2.y) * 5.6);

  let env1 = exp(-dot(q1, q1) * 1.9);
  let env2 = exp(-dot(q2, q2) * 2.1);
  let env = clamp((env1 + env2 * 0.88) * uni.flare.x, 0.0, 1.6);

  // Shatter flare edges into crisp incandescent filaments & sparks
  let flareStreak = env * (0.28 + fiber * 0.95 + needle * 2.1);
  let flareCore = pow(max(env - 0.18, 0.0), 1.65) * (0.45 + needle * 1.8 + fiber * 0.65);

  // Dual-temperature palette: cool abyssal base + incandescent flare
  let basePal = sk_vivid(sk_palette(uni.hue.x + 0.54 + coarse * 0.06), uni.sat.x * 0.85);
  let flarePal = sk_vivid(sk_palette(uni.hue.x + fiber * 0.05), uni.sat.x);
  let coreWhite = vec3f(1.0, 0.96, 0.88);

  // Dark theme: deep midnight brushed streaks with white-hot ember bursts
  var darkCol = vec3f(0.007, 0.013, 0.023);
  darkCol += basePal * (0.06 + fiber * 0.42 + needle * 0.28);
  darkCol += flarePal * flareStreak * 1.25;
  darkCol += coreWhite * flareCore * 1.2;
  // Filmic highlight roll-off
  darkCol = darkCol / (vec3f(1.0) + darkCol * 0.25);

  // Light theme: editorial porcelain with brushed mineral & burnished accent streaks
  var lightCol = vec3f(0.962, 0.958, 0.95);
  let inkBase = mix(basePal, vec3f(0.12, 0.16, 0.22), 0.45);
  lightCol = mix(lightCol, inkBase, clamp(fiber * 0.32 + needle * 0.18, 0.0, 0.55));
  lightCol = mix(lightCol, flarePal * 0.95, clamp(flareStreak * 0.52, 0.0, 0.78));
  lightCol += vec3f(0.12, 0.1, 0.08) * flareCore;

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.12), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * (0.3 + needle * 0.7) * mix(0.45, -0.3, uni.tone.x);

  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.055);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.22 * u_pointer.z;

  // Rotate into streak-aligned coordinates (along, across)
  vec2 center = vec2(0.5 * aspect, 0.5);
  vec2 d = uv - center - m * 0.45;
  float ca = cos(u_angle.x);
  float sa = sin(u_angle.x);
  float along = d.x * ca + d.y * sa + u_scroll.x * 0.25;
  float across = -d.x * sa + d.y * ca;

  // Multi-scale anisotropic fiber field — stretched along the streak axis
  float dens = u_density.x;
  float coarse = fbm(vec2(across * dens * 0.22, along * 0.38 - t * 0.16));
  float fine = vnoise(vec2(across * dens * 1.35 + coarse * 1.8, along * 0.72 - t * 0.3));
  float hair = vnoise(vec2(across * dens * 3.4 - fine * 0.9, along * 1.45 - t * 0.46));

  float fiberRaw = clamp(coarse * 0.45 + fine * 0.38 + hair * 0.25, 0.0, 1.0);
  float fiber = pow(fiberRaw, 2.2);
  float needle = pow(clamp(fine * 0.58 + hair * 0.54, 0.0, 1.0), 5.0);

  // Two asymmetric drifting flare pockets elongated along the streak axis
  vec2 p1 = vec2(0.28 + sin(t * 0.17) * 0.06, 0.36 + cos(t * 0.13) * 0.04);
  vec2 p2 = vec2(-0.32 + cos(t * 0.15) * 0.06, -0.34 + sin(t * 0.19) * 0.04);

  vec2 q1 = vec2((along - p1.x) * 1.35, (across - p1.y) * 5.2);
  vec2 q2 = vec2((along - p2.x) * 1.45, (across - p2.y) * 5.6);

  float env1 = exp(-dot(q1, q1) * 1.9);
  float env2 = exp(-dot(q2, q2) * 2.1);
  float env = clamp((env1 + env2 * 0.88) * u_flare.x, 0.0, 1.6);

  // Shatter flare edges into crisp incandescent filaments & sparks
  float flareStreak = env * (0.28 + fiber * 0.95 + needle * 2.1);
  float flareCore = pow(max(env - 0.18, 0.0), 1.65) * (0.45 + needle * 1.8 + fiber * 0.65);

  // Dual-temperature palette: cool abyssal base + incandescent flare
  vec3 basePal = sk_vivid(sk_palette(u_hue.x + 0.54 + coarse * 0.06), u_sat.x * 0.85);
  vec3 flarePal = sk_vivid(sk_palette(u_hue.x + fiber * 0.05), u_sat.x);
  vec3 coreWhite = vec3(1.0, 0.96, 0.88);

  // Dark theme: deep midnight brushed streaks with white-hot ember bursts
  vec3 darkCol = vec3(0.007, 0.013, 0.023);
  darkCol += basePal * (0.06 + fiber * 0.42 + needle * 0.28);
  darkCol += flarePal * flareStreak * 1.25;
  darkCol += coreWhite * flareCore * 1.2;
  // Filmic highlight roll-off
  darkCol = darkCol / (vec3(1.0) + darkCol * 0.25);

  // Light theme: editorial porcelain with brushed mineral & burnished accent streaks
  vec3 lightCol = vec3(0.962, 0.958, 0.95);
  vec3 inkBase = mix(basePal, vec3(0.12, 0.16, 0.22), 0.45);
  lightCol = mix(lightCol, inkBase, clamp(fiber * 0.32 + needle * 0.18, 0.0, 0.55));
  lightCol = mix(lightCol, flarePal * 0.95, clamp(flareStreak * 0.52, 0.0, 0.78));
  lightCol += vec3(0.12, 0.1, 0.08) * flareCore;

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.12), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * (0.3 + needle * 0.7) * mix(0.45, -0.3, u_tone.x);

  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
