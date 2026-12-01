import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const ferro: ShaderDefinition = {
  name: 'ferro',
  uniforms: {
    speed: { size: 1, default: 0.14 },
    scale: { size: 1, default: 1.35 },
    contrast: { size: 1, default: 1.15 },
    flake: { size: 1, default: 0.75 },
    hue: { size: 1, default: 0.61 },
    sat: { size: 1, default: 0.92 },
    tone: { size: 1, default: 0.0 },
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
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.08);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.22 * uni.pointer.z;

  let p = (uv - vec2f(0.5 * aspect, 0.5) - m) * uni.scale.x + vec2f(0.0, uni.scroll.x * 0.2);

  // three-stage viscous domain warp for deep obsidian voids & sweeping mineral currents
  let q = vec2f(
    fbm(p + vec2f(t * 0.12, -t * 0.09)),
    fbm(p + vec2f(5.2, 1.3) + vec2f(-t * 0.1, t * 0.08)),
  );
  let r = vec2f(
    fbm(p * 1.18 + q * 2.35 + vec2f(1.7, 9.2) + vec2f(t * 0.07, -t * 0.05)),
    fbm(p * 1.18 + q * 2.35 + vec2f(8.3, 2.8) + vec2f(-t * 0.06, t * 0.07)),
  );
  let f = fbm(p * 1.12 + r * 2.4);

  // signed fold coordinate: negative = deep obsidian void, positive = pigment eddies
  let fold = (r.x - r.y) * 1.55 + (f - 0.5) * 0.95;
  let c = max(uni.contrast.x, 0.25);
  let bodyMask = smoothstep(-0.18 / c, 0.24 / c, fold);
  let ridge = exp(-abs(fold) / max(0.028 / c, 0.01));

  // dual-material pigment: electric primary vein + cool metallic mineral silver-slate
  let primary = sk_vivid(sk_palette(uni.hue.x + r.x * 0.12), uni.sat.x);
  let accent = sk_vivid(sk_palette(uni.hue.x + 0.08 + q.y * 0.14), uni.sat.x);
  let mineralBase = mix(vec3f(0.72, 0.77, 0.84), accent, 0.18);
  let mineralZone = smoothstep(0.15, 0.72, r.y * 0.75 + (1.0 - in.uv.y) * 0.42 - q.x * 0.2);
  let pigment = mix(mix(primary, accent, smoothstep(0.3, 0.75, f)), mineralBase, mineralZone * 0.82);

  // stippled metallic mica / iron-oxide granulation along flow boundaries
  let warpUv = p + r * 0.65;
  let stipple = vnoise(warpUv * 88.0) * 0.6 + hash(floor(warpUv * 170.0)) * 0.4;
  let flakeBand = smoothstep(0.18, 0.85, bodyMask) * (0.35 + 0.65 * mineralZone);
  let metallicGrain = (stipple - 0.45) * uni.flake.x * flakeBand;

  // suspended micro-droplets scattered in obsidian voids & vein edges
  let cellGrid = (uv + q * 0.14) * 32.0;
  let cellId = floor(cellGrid);
  let cellF = fract(cellGrid);
  let cellH = hash(cellId);
  let dropPos = vec2f(hash(cellId + vec2f(2.1, 0.0)), hash(cellId + vec2f(7.4, 3.3))) * 0.55 + 0.22;
  let droplet = step(0.968, cellH)
    * (1.0 - smoothstep(0.03, 0.11, length(cellF - dropPos)))
    * (1.0 - bodyMask * 0.55);

  let streaks = smoothstep(0.28, 0.82, f);
  let paint = pigment * (0.38 + 0.78 * streaks) + vec3f(metallicGrain * 0.55) + accent * ridge * 0.5;

  let darkBg = vec3f(0.008, 0.011, 0.018);
  let lightBg = vec3f(0.955, 0.952, 0.946);
  let darkCol = mix(darkBg, paint, bodyMask)
    + mix(accent, vec3f(0.85, 0.92, 1.0), 0.35) * (ridge * 0.24 + droplet * 0.75);
  let lightCol = mix(lightBg, mix(lightBg, pigment, 0.74), bodyMask)
    - vec3f(0.16) * ridge * 0.32
    - accent * droplet * 0.45
    + vec3f(metallicGrain * 0.22);
  var col = mix(darkCol, lightCol, uni.tone.x);

  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.06), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.45, -0.3, uni.tone.x);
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.08);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.22 * u_pointer.z;

  vec2 p = (uv - vec2(0.5 * aspect, 0.5) - m) * u_scale.x + vec2(0.0, u_scroll.x * 0.2);

  // three-stage viscous domain warp for deep obsidian voids & sweeping mineral currents
  vec2 q = vec2(
    fbm(p + vec2(t * 0.12, -t * 0.09)),
    fbm(p + vec2(5.2, 1.3) + vec2(-t * 0.1, t * 0.08))
  );
  vec2 r = vec2(
    fbm(p * 1.18 + q * 2.35 + vec2(1.7, 9.2) + vec2(t * 0.07, -t * 0.05)),
    fbm(p * 1.18 + q * 2.35 + vec2(8.3, 2.8) + vec2(-t * 0.06, t * 0.07))
  );
  float f = fbm(p * 1.12 + r * 2.4);

  // signed fold coordinate: negative = deep obsidian void, positive = pigment eddies
  float fold = (r.x - r.y) * 1.55 + (f - 0.5) * 0.95;
  float c = max(u_contrast.x, 0.25);
  float bodyMask = smoothstep(-0.18 / c, 0.24 / c, fold);
  float ridge = exp(-abs(fold) / max(0.028 / c, 0.01));

  // dual-material pigment: electric primary vein + cool metallic mineral silver-slate
  vec3 primary = sk_vivid(sk_palette(u_hue.x + r.x * 0.12), u_sat.x);
  vec3 accent = sk_vivid(sk_palette(u_hue.x + 0.08 + q.y * 0.14), u_sat.x);
  vec3 mineralBase = mix(vec3(0.72, 0.77, 0.84), accent, 0.18);
  float mineralZone = smoothstep(0.15, 0.72, r.y * 0.75 + (1.0 - v_uv.y) * 0.42 - q.x * 0.2);
  vec3 pigment = mix(mix(primary, accent, smoothstep(0.3, 0.75, f)), mineralBase, mineralZone * 0.82);

  // stippled metallic mica / iron-oxide granulation along flow boundaries
  vec2 warpUv = p + r * 0.65;
  float stipple = vnoise(warpUv * 88.0) * 0.6 + hash(floor(warpUv * 170.0)) * 0.4;
  float flakeBand = smoothstep(0.18, 0.85, bodyMask) * (0.35 + 0.65 * mineralZone);
  float metallicGrain = (stipple - 0.45) * u_flake.x * flakeBand;

  // suspended micro-droplets scattered in obsidian voids & vein edges
  vec2 cellGrid = (uv + q * 0.14) * 32.0;
  vec2 cellId = floor(cellGrid);
  vec2 cellF = fract(cellGrid);
  float cellH = hash(cellId);
  vec2 dropPos = vec2(hash(cellId + vec2(2.1, 0.0)), hash(cellId + vec2(7.4, 3.3))) * 0.55 + 0.22;
  float droplet = step(0.968, cellH)
    * (1.0 - smoothstep(0.03, 0.11, length(cellF - dropPos)))
    * (1.0 - bodyMask * 0.55);

  float streaks = smoothstep(0.28, 0.82, f);
  vec3 paint = pigment * (0.38 + 0.78 * streaks) + vec3(metallicGrain * 0.55) + accent * ridge * 0.5;

  vec3 darkBg = vec3(0.008, 0.011, 0.018);
  vec3 lightBg = vec3(0.955, 0.952, 0.946);
  vec3 darkCol = mix(darkBg, paint, bodyMask)
    + mix(accent, vec3(0.85, 0.92, 1.0), 0.35) * (ridge * 0.24 + droplet * 0.75);
  vec3 lightCol = mix(lightBg, mix(lightBg, pigment, 0.74), bodyMask)
    - vec3(0.16) * ridge * 0.32
    - accent * droplet * 0.45
    + vec3(metallicGrain * 0.22);
  vec3 col = mix(darkCol, lightCol, u_tone.x);

  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.06), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.45, -0.3, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
