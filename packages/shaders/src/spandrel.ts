import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

/**
 * Sweeping parabolic arch ribs & fanned architectural spandrel canopy
 * radiating from an off-center pier with grazing studio light and soffit shadow.
 */
export const spandrel: ShaderDefinition = {
  name: 'spandrel',
  uniforms: {
    speed: { size: 1, default: 0.18 },
    arches: { size: 1, default: 16.0 },
    sweep: { size: 1, default: 1.0 },
    hue: { size: 1, default: 0.59 },
    sat: { size: 1, default: 0.13 },
    tone: { size: 1, default: 0.95 },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}
${WGSL_PALETTE}

fn spandrel_z(p: vec2f, t: f32, sweep: f32) -> f32 {
  let r = length(p);
  let ang = atan2(p.y, p.x);
  let arch = exp(-r * 0.55) * 0.65 + sin(ang * 2.5 - t * 0.2) * 0.22 * sweep;
  let n = (vnoise(p * 0.9 + vec2f(t * 0.06, -t * 0.05)) - 0.5) * 0.12;
  return arch + n;
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.045);

  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.22 * uni.pointer.z;

  // Off-center architectural pier anchor in lower-left
  let pier = vec2f(-0.18 * aspect + sin(t * 0.18) * 0.05, -0.14 + cos(t * 0.15) * 0.04) + m;
  let p = uv - pier + vec2f(0.0, uni.scroll.x * 0.18);

  let eps = 0.016;
  let h0 = spandrel_z(p, t, uni.sweep.x);
  let hx = spandrel_z(p + vec2f(eps, 0.0), t, uni.sweep.x) - h0;
  let hy = spandrel_z(p + vec2f(0.0, eps), t, uni.sweep.x) - h0;
  let n = normalize(vec3f(-hx / eps * 0.42, -hy / eps * 0.42, 1.0));

  let lKey = normalize(vec3f(-0.52, 0.58, 0.62));
  let diff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  let spec = pow(clamp(dot(n, normalize(lKey + vec3f(0.0, 0.0, 1.0))), 0.0, 1.0), 22.0);
  let fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.4);

  // Parabolic fan ribs radiating from pier
  let r = length(p);
  let ang = atan2(p.y, p.x);
  let fanPhase = (ang / 1.5707963 * 0.72 + r * 0.18 * uni.sweep.x + h0 * 0.28) * uni.arches.x - t * 0.16;
  let f = fract(fanPhase);
  let seam = exp(-pow(f - 0.5, 2.0) / 0.0036);
  let trough = exp(-pow(f - 0.55, 2.0) / 0.018);

  // Secondary arch ring & cast soffit shadow
  let archBound = r - (1.05 + sin(ang * 2.0 + t * 0.22) * 0.12 * uni.sweep.x);
  let soffitShadow = exp(-max(0.0, archBound) * 8.5) * step(0.0, archBound) * 0.22;

  let dof = smoothstep(0.18, 0.86, length(in.uv - vec2f(0.48, 0.48)));
  let seamSharp = mix(seam, seam * 0.44, dof);

  let pal = sk_vivid(sk_palette(uni.hue.x + h0 * 0.14 + in.uv.y * 0.1), uni.sat.x);

  // Light theme: sculpted alabaster spandrel vault
  let alabaster = mix(vec3f(0.825, 0.845, 0.88), vec3f(0.968, 0.972, 0.982), diff);
  let lightCol = (mix(alabaster, pal, 0.12)
    - vec3f(0.06, 0.068, 0.085) * trough * (1.0 - dof * 0.45)
    + vec3f(0.115, 0.12, 0.125) * seamSharp
    + vec3f(0.045) * (spec + fres * 0.4)) * (1.0 - soffitShadow);

  // Dark theme: monumental dark slate spandrel with luminous fanned ribs
  let darkCol = (vec3f(0.013, 0.015, 0.021)
    + pal * (diff * 0.13 + fres * 0.15)
    + mix(pal, vec3f(0.92, 0.95, 0.99), 0.74) * seamSharp * 0.52
    + vec3f(0.88, 0.92, 1.0) * spec * 0.18) * (1.0 - soffitShadow * 0.7);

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

float spandrel_z(vec2 p, float t, float sweep) {
  float r = length(p);
  float ang = atan(p.y, p.x);
  float arch = exp(-r * 0.55) * 0.65 + sin(ang * 2.5 - t * 0.2) * 0.22 * sweep;
  float n = (vnoise(p * 0.9 + vec2(t * 0.06, -t * 0.05)) - 0.5) * 0.12;
  return arch + n;
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.045);

  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.22 * u_pointer.z;

  vec2 pier = vec2(-0.18 * aspect + sin(t * 0.18) * 0.05, -0.14 + cos(t * 0.15) * 0.04) + m;
  vec2 p = uv - pier + vec2(0.0, u_scroll.x * 0.18);

  float eps = 0.016;
  float h0 = spandrel_z(p, t, u_sweep.x);
  float hx = spandrel_z(p + vec2(eps, 0.0), t, u_sweep.x) - h0;
  float hy = spandrel_z(p + vec2(0.0, eps), t, u_sweep.x) - h0;
  vec3 n = normalize(vec3(-hx / eps * 0.42, -hy / eps * 0.42, 1.0));

  vec3 lKey = normalize(vec3(-0.52, 0.58, 0.62));
  float diff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  float spec = pow(clamp(dot(n, normalize(lKey + vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 22.0);
  float fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.4);

  float r = length(p);
  float ang = atan(p.y, p.x);
  float fanPhase = (ang / 1.5707963 * 0.72 + r * 0.18 * u_sweep.x + h0 * 0.28) * u_arches.x - t * 0.16;
  float f = fract(fanPhase);
  float seam = exp(-pow(f - 0.5, 2.0) / 0.0036);
  float trough = exp(-pow(f - 0.55, 2.0) / 0.018);

  float archBound = r - (1.05 + sin(ang * 2.0 + t * 0.22) * 0.12 * u_sweep.x);
  float soffitShadow = exp(-max(0.0, archBound) * 8.5) * step(0.0, archBound) * 0.22;

  float dof = smoothstep(0.18, 0.86, length(v_uv - vec2(0.48, 0.48)));
  float seamSharp = mix(seam, seam * 0.44, dof);

  vec3 pal = sk_vivid(sk_palette(u_hue.x + h0 * 0.14 + v_uv.y * 0.1), u_sat.x);

  vec3 alabaster = mix(vec3(0.825, 0.845, 0.88), vec3(0.968, 0.972, 0.982), diff);
  vec3 lightCol = (mix(alabaster, pal, 0.12)
    - vec3(0.06, 0.068, 0.085) * trough * (1.0 - dof * 0.45)
    + vec3(0.115, 0.12, 0.125) * seamSharp
    + vec3(0.045) * (spec + fres * 0.4)) * (1.0 - soffitShadow);

  vec3 darkCol = (vec3(0.013, 0.015, 0.021)
    + pal * (diff * 0.13 + fres * 0.15)
    + mix(pal, vec3(0.92, 0.95, 0.99), 0.74) * seamSharp * 0.52
    + vec3(0.88, 0.92, 1.0) * spec * 0.18) * (1.0 - soffitShadow * 0.7);

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.3), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.35, -0.2, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
