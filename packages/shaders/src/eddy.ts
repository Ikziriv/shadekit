import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';

export const eddy: ShaderDefinition = {
  name: 'eddy',
  uniforms: {
    speed: { size: 1, default: 0.16 },
    scale: { size: 1, default: 1.5 },
    swirl: { size: 1, default: 1.4 },
    tone: { size: 1, default: 0.0 },
    colorA: { size: 3, default: [0.07, 0.54, 0.58] },
    colorB: { size: 3, default: [0.85, 0.32, 0.18] },
    colorC: { size: 3, default: [0.76, 0.14, 0.28] },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}

// Finite-difference curl of 2D FBM potential for divergence-free fluid eddies
fn sk_curl(p: vec2f, t: f32) -> vec2f {
  let eps = 0.04;
  let n1 = fbm(p + vec2f(0.0, eps) + vec2f(t * 0.1, -t * 0.08));
  let n2 = fbm(p - vec2f(0.0, eps) + vec2f(t * 0.1, -t * 0.08));
  let n3 = fbm(p + vec2f(eps, 0.0) + vec2f(t * 0.1, -t * 0.08));
  let n4 = fbm(p - vec2f(eps, 0.0) + vec2f(t * 0.1, -t * 0.08));
  return vec2f((n1 - n2) / (2.0 * eps), -(n3 - n4) / (2.0 * eps));
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.09);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.25 * uni.pointer.z;

  var p = (uv - vec2f(0.5 * aspect, 0.5) - m) * uni.scale.x;
  p.y += uni.scroll.x * 0.2;

  // Two-step curl advection creates delicate swirling pigment filaments
  let c1 = sk_curl(p * 1.15, t);
  let p1 = p + c1 * 0.35 * uni.swirl.x;
  let c2 = sk_curl(p1 * 1.65 + vec2f(2.4, -1.7), -t * 0.85);
  let p2 = p1 + c2 * 0.24 * uni.swirl.x;

  let dens = fbm(p2 * 1.6 + vec2f(t * 0.08, -t * 0.06));
  let vort = length(c1 + c2 * 0.6);
  let filament = exp(-abs(sin((p2.x + p2.y) * 3.5 + dens * 5.0)) / 0.18);

  // Dark void mask with swirling tendrils
  let voidMask = smoothstep(0.24, 0.66, dens + vort * 0.18);

  var pigment = mix(uni.colorA.xyz, uni.colorB.xyz, smoothstep(0.25, 0.78, dens + c2.x * 0.25));
  pigment = mix(pigment, uni.colorC.xyz, smoothstep(0.45, 0.95, vort * 0.45) * 0.75);
  let paint = pigment * (0.48 + 0.68 * filament) + mix(uni.colorB.xyz, vec3f(1.0), 0.25) * filament * 0.28;

  let darkBg = vec3f(0.012, 0.013, 0.018);
  let lightBg = vec3f(0.955, 0.95, 0.942);
  let darkCol = mix(darkBg, paint, voidMask);
  let lightCol = mix(lightBg, mix(lightBg, pigment, 0.74), voidMask)
    - vec3f(0.12) * filament * voidMask * 0.3;
  var col = mix(darkCol, lightCol, uni.tone.x);

  col += uni.colorA.xyz * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.45, -0.28, uni.tone.x);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}

// Finite-difference curl of 2D FBM potential for divergence-free fluid eddies
vec2 sk_curl(vec2 p, float t) {
  float eps = 0.04;
  float n1 = fbm(p + vec2(0.0, eps) + vec2(t * 0.1, -t * 0.08));
  float n2 = fbm(p - vec2(0.0, eps) + vec2(t * 0.1, -t * 0.08));
  float n3 = fbm(p + vec2(eps, 0.0) + vec2(t * 0.1, -t * 0.08));
  float n4 = fbm(p - vec2(eps, 0.0) + vec2(t * 0.1, -t * 0.08));
  return vec2((n1 - n2) / (2.0 * eps), -(n3 - n4) / (2.0 * eps));
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.09);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.25 * u_pointer.z;

  vec2 p = (uv - vec2(0.5 * aspect, 0.5) - m) * u_scale.x;
  p.y += u_scroll.x * 0.2;

  // Two-step curl advection creates delicate swirling pigment filaments
  vec2 c1 = sk_curl(p * 1.15, t);
  vec2 p1 = p + c1 * 0.35 * u_swirl.x;
  vec2 c2 = sk_curl(p1 * 1.65 + vec2(2.4, -1.7), -t * 0.85);
  vec2 p2 = p1 + c2 * 0.24 * u_swirl.x;

  float dens = fbm(p2 * 1.6 + vec2(t * 0.08, -t * 0.06));
  float vort = length(c1 + c2 * 0.6);
  float filament = exp(-abs(sin((p2.x + p2.y) * 3.5 + dens * 5.0)) / 0.18);

  // Dark void mask with swirling tendrils
  float voidMask = smoothstep(0.24, 0.66, dens + vort * 0.18);

  vec3 pigment = mix(u_colorA.xyz, u_colorB.xyz, smoothstep(0.25, 0.78, dens + c2.x * 0.25));
  pigment = mix(pigment, u_colorC.xyz, smoothstep(0.45, 0.95, vort * 0.45) * 0.75);
  vec3 paint = pigment * (0.48 + 0.68 * filament) + mix(u_colorB.xyz, vec3(1.0), 0.25) * filament * 0.28;

  vec3 darkBg = vec3(0.012, 0.013, 0.018);
  vec3 lightBg = vec3(0.955, 0.95, 0.942);
  vec3 darkCol = mix(darkBg, paint, voidMask);
  vec3 lightCol = mix(lightBg, mix(lightBg, pigment, 0.74), voidMask)
    - vec3(0.12) * filament * voidMask * 0.3;
  vec3 col = mix(darkCol, lightCol, u_tone.x);

  col += u_colorA.xyz * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.45, -0.28, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
