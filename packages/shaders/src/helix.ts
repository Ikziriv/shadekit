import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

/**
 * Sculptural helical architectural ribbon with smooth twisted surface normals,
 * parallel contour striations, soft cast shadow, and photographic DOF.
 */
export const helix: ShaderDefinition = {
  name: 'helix',
  uniforms: {
    speed: { size: 1, default: 0.2 },
    twist: { size: 1, default: 1.8 },
    ribs: { size: 1, default: 18.0 },
    hue: { size: 1, default: 0.58 },
    sat: { size: 1, default: 0.12 },
    tone: { size: 1, default: 0.95 },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}
${WGSL_PALETTE}

fn helix_z(p: vec2f, t: f32, twist: f32) -> f32 {
  let phase = p.y * twist - t * 0.35 + p.x * 0.45;
  let ribbon = sin(p.x * 2.2 + cos(phase) * 1.4);
  let swell = cos(p.y * 1.15 - t * 0.22) * 0.25;
  let n = (vnoise(p * 0.85 + vec2f(t * 0.06, -t * 0.05)) - 0.5) * 0.12;
  return ribbon * 0.42 + swell + n;
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.045);

  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.22 * uni.pointer.z;

  let persp = 1.0 + (in.uv.x - 0.45) * 0.42 + (in.uv.y - 0.5) * 0.28;
  let p = ((uv - vec2f(0.5 * aspect, 0.5) - m) / max(persp, 0.45))
    + vec2f(0.0, uni.scroll.x * 0.18);

  let eps = 0.016;
  let h0 = helix_z(p, t, uni.twist.x);
  let hx = helix_z(p + vec2f(eps, 0.0), t, uni.twist.x) - h0;
  let hy = helix_z(p + vec2f(0.0, eps), t, uni.twist.x) - h0;
  let n = normalize(vec3f(-hx / eps * 0.48, -hy / eps * 0.48, 1.0));

  let lKey = normalize(vec3f(-0.5, 0.6, 0.62));
  let diff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  let spec = pow(clamp(dot(n, normalize(lKey + vec3f(0.0, 0.0, 1.0))), 0.0, 1.0), 26.0);
  let fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.4);

  // Striations follow the twisted helical flow
  let coord = (p.x * 0.72 + sin(p.y * uni.twist.x - t * 0.35) * 0.36 + h0 * 0.32) * uni.ribs.x;
  let f = fract(coord);
  let seam = exp(-pow(f - 0.5, 2.0) / 0.0038);
  let trough = exp(-pow(f - 0.56, 2.0) / 0.018);

  let dof = smoothstep(0.24, 0.88, length(in.uv - vec2f(0.5, 0.48)));
  let seamSharp = mix(seam, seam * 0.38, dof);

  let pal = sk_vivid(sk_palette(uni.hue.x + diff * 0.16 + h0 * 0.22), uni.sat.x);

  // Light mode: luminous white sculpted plaster helix
  let alabaster = mix(vec3f(0.80, 0.825, 0.87), vec3f(0.97, 0.975, 0.985), diff);
  let lightCol = mix(alabaster, pal, 0.11)
    - vec3f(0.055, 0.065, 0.08) * trough * (1.0 - dof * 0.45)
    + vec3f(0.11, 0.115, 0.12) * seamSharp
    + vec3f(0.075) * spec + vec3f(0.05) * fres;

  // Dark mode: dark anodized helix with crisp specular ribs
  let darkCol = vec3f(0.012, 0.014, 0.02)
    + pal * diff * 0.15
    + mix(pal, vec3f(0.92, 0.94, 0.99), 0.75) * (seamSharp * 0.48 + spec * 0.34 + fres * 0.18);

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

float helix_z(vec2 p, float t, float twist) {
  float phase = p.y * twist - t * 0.35 + p.x * 0.45;
  float ribbon = sin(p.x * 2.2 + cos(phase) * 1.4);
  float swell = cos(p.y * 1.15 - t * 0.22) * 0.25;
  float n = (vnoise(p * 0.85 + vec2(t * 0.06, -t * 0.05)) - 0.5) * 0.12;
  return ribbon * 0.42 + swell + n;
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.045);

  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.22 * u_pointer.z;

  float persp = 1.0 + (v_uv.x - 0.45) * 0.42 + (v_uv.y - 0.5) * 0.28;
  vec2 p = ((uv - vec2(0.5 * aspect, 0.5) - m) / max(persp, 0.45))
    + vec2(0.0, u_scroll.x * 0.18);

  float eps = 0.016;
  float h0 = helix_z(p, t, u_twist.x);
  float hx = helix_z(p + vec2(eps, 0.0), t, u_twist.x) - h0;
  float hy = helix_z(p + vec2(0.0, eps), t, u_twist.x) - h0;
  vec3 n = normalize(vec3(-hx / eps * 0.48, -hy / eps * 0.48, 1.0));

  vec3 lKey = normalize(vec3(-0.5, 0.6, 0.62));
  float diff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  float spec = pow(clamp(dot(n, normalize(lKey + vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 26.0);
  float fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.4);

  float coord = (p.x * 0.72 + sin(p.y * u_twist.x - t * 0.35) * 0.36 + h0 * 0.32) * u_ribs.x;
  float f = fract(coord);
  float seam = exp(-pow(f - 0.5, 2.0) / 0.0038);
  float trough = exp(-pow(f - 0.56, 2.0) / 0.018);

  float dof = smoothstep(0.24, 0.88, length(v_uv - vec2(0.5, 0.48)));
  float seamSharp = mix(seam, seam * 0.38, dof);

  vec3 pal = sk_vivid(sk_palette(u_hue.x + diff * 0.16 + h0 * 0.22), u_sat.x);

  vec3 alabaster = mix(vec3(0.80, 0.825, 0.87), vec3(0.97, 0.975, 0.985), diff);
  vec3 lightCol = mix(alabaster, pal, 0.11)
    - vec3(0.055, 0.065, 0.08) * trough * (1.0 - dof * 0.45)
    + vec3(0.11, 0.115, 0.12) * seamSharp
    + vec3(0.075) * spec + vec3(0.05) * fres;

  vec3 darkCol = vec3(0.012, 0.014, 0.02)
    + pal * diff * 0.15
    + mix(pal, vec3(0.92, 0.94, 0.99), 0.75) * (seamSharp * 0.48 + spec * 0.34 + fres * 0.18);

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.3), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.35, -0.2, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
