import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

/**
 * Stepped architectural coffered vault with recessed sculptural bays,
 * nested bevelled ribs, and soft studio ambient occlusion.
 */
export const coffer: ShaderDefinition = {
  name: 'coffer',
  uniforms: {
    speed: { size: 1, default: 0.16 },
    bays: { size: 1, default: 8.0 },
    depth: { size: 1, default: 1.05 },
    hue: { size: 1, default: 0.57 },
    sat: { size: 1, default: 0.12 },
    tone: { size: 1, default: 0.95 },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}
${WGSL_PALETTE}

fn coffer_step(uv: vec2f, bays: f32, depth: f32, t: f32) -> vec2f {
  let g = uv * bays;
  let f = abs(fract(g) * 2.0 - 1.0);
  let boxD = max(f.x, f.y);
  let step1 = smoothstep(0.76, 0.84, boxD);
  let step2 = smoothstep(0.52, 0.60, boxD);
  let h = (step1 * 0.55 + step2 * 0.45) * depth;
  let rim = exp(-pow(boxD - 0.80, 2.0) / 0.0022) + exp(-pow(boxD - 0.56, 2.0) / 0.0028) * 0.7;
  let drift = sin(uv.x * 1.3 + uv.y * 1.1 + t * 0.25) * 0.05;
  return vec2f(h + drift, rim);
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.045);

  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.2 * uni.pointer.z;

  // Curved barrel-vault perspective projection
  let persp = 1.0 + (in.uv.x - 0.42) * 0.42 + (in.uv.y - 0.45) * 0.36;
  let base = uv - vec2f(0.5 * aspect, 0.5) - m;
  let p = (base / max(persp, 0.46)) + vec2f(t * 0.06, uni.scroll.x * 0.15 - t * 0.04);

  // Subtle barrel-vault warp so coffer grid curves organically across the frame
  let r2 = dot(p, p);
  let vaultUv = p * (1.0 + r2 * 0.14);

  let eps = 0.012;
  let c0 = coffer_step(vaultUv, uni.bays.x, uni.depth.x, t);
  let cx = coffer_step(vaultUv + vec2f(eps, 0.0), uni.bays.x, uni.depth.x, t).x - c0.x;
  let cy = coffer_step(vaultUv + vec2f(0.0, eps), uni.bays.x, uni.depth.x, t).x - c0.x;
  let n = normalize(vec3f(-cx / eps * 0.34, -cy / eps * 0.34, 1.0));

  let lKey = normalize(vec3f(-0.48, 0.62, 0.62));
  let diff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  let spec = pow(clamp(dot(n, normalize(lKey + vec3f(0.0, 0.0, 1.0))), 0.0, 1.0), 20.0);
  let ao = mix(0.84, 1.0, clamp(c0.x / max(uni.depth.x, 0.2), 0.0, 1.0));

  let dof = smoothstep(0.22, 0.85, length(in.uv - vec2f(0.5, 0.48)));
  let rim = clamp(c0.y, 0.0, 1.0) * mix(1.0, 0.45, dof);

  let pal = sk_vivid(sk_palette(uni.hue.x + c0.x * 0.14 + in.uv.y * 0.1), uni.sat.x);

  // Light theme: sculpted white plaster coffers with soft recessed AO
  let alabaster = mix(vec3f(0.82, 0.84, 0.875), vec3f(0.966, 0.972, 0.982), diff) * ao;
  let lightCol = mix(alabaster, pal, 0.12)
    + vec3f(0.095, 0.1, 0.106) * rim
    + vec3f(0.045) * spec;

  // Dark theme: architectural obsidian coffer ceiling with silvered bevels
  let darkCol = vec3f(0.013, 0.015, 0.021)
    + pal * (diff * 0.13 * ao)
    + mix(pal, vec3f(0.92, 0.94, 0.99), 0.72) * rim * 0.46
    + vec3f(0.86, 0.91, 1.0) * spec * 0.16;

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.3), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.35, -0.2, uni.tone.x);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}
${GLSL_PALETTE}

vec2 coffer_step(vec2 uv, float bays, float depth, float t) {
  vec2 g = uv * bays;
  vec2 f = abs(fract(g) * 2.0 - 1.0);
  float boxD = max(f.x, f.y);
  float step1 = smoothstep(0.76, 0.84, boxD);
  float step2 = smoothstep(0.52, 0.60, boxD);
  float h = (step1 * 0.55 + step2 * 0.45) * depth;
  float rim = exp(-pow(boxD - 0.80, 2.0) / 0.0022) + exp(-pow(boxD - 0.56, 2.0) / 0.0028) * 0.7;
  float drift = sin(uv.x * 1.3 + uv.y * 1.1 + t * 0.25) * 0.05;
  return vec2(h + drift, rim);
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.045);

  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.2 * u_pointer.z;

  float persp = 1.0 + (v_uv.x - 0.42) * 0.42 + (v_uv.y - 0.45) * 0.36;
  vec2 base = uv - vec2(0.5 * aspect, 0.5) - m;
  vec2 p = (base / max(persp, 0.46)) + vec2(t * 0.06, u_scroll.x * 0.15 - t * 0.04);

  float r2 = dot(p, p);
  vec2 vaultUv = p * (1.0 + r2 * 0.14);

  float eps = 0.012;
  vec2 c0 = coffer_step(vaultUv, u_bays.x, u_depth.x, t);
  float cx = coffer_step(vaultUv + vec2(eps, 0.0), u_bays.x, u_depth.x, t).x - c0.x;
  float cy = coffer_step(vaultUv + vec2(0.0, eps), u_bays.x, u_depth.x, t).x - c0.x;
  vec3 n = normalize(vec3(-cx / eps * 0.34, -cy / eps * 0.34, 1.0));

  vec3 lKey = normalize(vec3(-0.48, 0.62, 0.62));
  float diff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  float spec = pow(clamp(dot(n, normalize(lKey + vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 20.0);
  float ao = mix(0.84, 1.0, clamp(c0.x / max(u_depth.x, 0.2), 0.0, 1.0));

  float dof = smoothstep(0.22, 0.85, length(v_uv - vec2(0.5, 0.48)));
  float rim = clamp(c0.y, 0.0, 1.0) * mix(1.0, 0.45, dof);

  vec3 pal = sk_vivid(sk_palette(u_hue.x + c0.x * 0.14 + v_uv.y * 0.1), u_sat.x);

  vec3 alabaster = mix(vec3(0.82, 0.84, 0.875), vec3(0.966, 0.972, 0.982), diff) * ao;
  vec3 lightCol = mix(alabaster, pal, 0.12)
    + vec3(0.095, 0.1, 0.106) * rim
    + vec3(0.045) * spec;

  vec3 darkCol = vec3(0.013, 0.015, 0.021)
    + pal * (diff * 0.13 * ao)
    + mix(pal, vec3(0.92, 0.94, 0.99), 0.72) * rim * 0.46
    + vec3(0.86, 0.91, 1.0) * spec * 0.16;

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.3), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.35, -0.2, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
