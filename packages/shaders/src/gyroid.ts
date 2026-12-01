import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

/**
 * Triply-periodic minimal-surface (gyroid) sculptural plaster relief with
 * analytical finite-difference normals, ridge contour seams, and studio rim light.
 */
export const gyroid: ShaderDefinition = {
  name: 'gyroid',
  uniforms: {
    speed: { size: 1, default: 0.18 },
    scale: { size: 1, default: 3.2 },
    contour: { size: 1, default: 8.0 },
    hue: { size: 1, default: 0.58 },
    sat: { size: 1, default: 0.12 },
    tone: { size: 1, default: 0.95 },
  },
  wgsl: /* wgsl */ `
${WGSL_INTERACT}
${WGSL_PALETTE}

fn gyroid_f(p: vec2f, t: f32, scale: f32) -> f32 {
  let q = vec3f(p * scale, t * 0.32);
  let g1 = sin(q.x) * cos(q.y) + sin(q.y) * cos(q.z) + sin(q.z) * cos(q.x);
  let q2 = q * 0.52 + vec3f(1.3, -0.7, t * 0.14);
  let g2 = sin(q2.x) * cos(q2.y) + sin(q2.y) * cos(q2.z) + sin(q2.z) * cos(q2.x);
  return g1 * 0.65 + g2 * 0.35;
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.045);

  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.22 * uni.pointer.z;

  let persp = 1.0 + (in.uv.x - 0.42) * 0.35 + (in.uv.y - 0.48) * 0.25;
  let p = ((uv - vec2f(0.5 * aspect, 0.5) - m) / max(persp, 0.48))
    + vec2f(0.0, uni.scroll.x * 0.16);

  let eps = 0.015;
  let h0 = gyroid_f(p, t, uni.scale.x);
  let hx = gyroid_f(p + vec2f(eps, 0.0), t, uni.scale.x) - h0;
  let hy = gyroid_f(p + vec2f(0.0, eps), t, uni.scale.x) - h0;
  let n = normalize(vec3f(-hx / eps * 0.36, -hy / eps * 0.36, 1.0));

  let lKey = normalize(vec3f(-0.46, 0.64, 0.61));
  let diff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  let spec = pow(clamp(dot(n, normalize(lKey + vec3f(0.0, 0.0, 1.0))), 0.0, 1.0), 22.0);
  let fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.5);

  // Fine topographic contour seams across the minimal surface
  let f = fract(h0 * uni.contour.x);
  let seam = exp(-pow(f - 0.5, 2.0) / 0.0036);
  let trough = exp(-pow(f - 0.56, 2.0) / 0.018);

  let dof = smoothstep(0.24, 0.88, length(in.uv - vec2f(0.5, 0.48)));
  let seamSharp = mix(seam, seam * 0.36, dof);

  let pal = sk_vivid(sk_palette(uni.hue.x + diff * 0.16 + h0 * 0.14), uni.sat.x);

  // Light mode: matte porcelain / sculpted alabaster minimal surface
  let porcelain = mix(vec3f(0.81, 0.83, 0.87), vec3f(0.97, 0.975, 0.985), diff);
  let lightCol = mix(porcelain, pal, 0.11)
    - vec3f(0.05, 0.06, 0.075) * trough * (1.0 - dof * 0.45)
    + vec3f(0.10, 0.105, 0.11) * seamSharp
    + vec3f(0.07) * spec + vec3f(0.05) * fres;

  // Dark mode: dark ceramic gyroid with luminous contour lines
  let darkCol = vec3f(0.012, 0.014, 0.02)
    + pal * diff * 0.15
    + mix(pal, vec3f(0.92, 0.94, 0.99), 0.74) * (seamSharp * 0.45 + spec * 0.32 + fres * 0.18);

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.3), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.35, -0.2, uni.tone.x);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_INTERACT}
${GLSL_PALETTE}

float gyroid_f(vec2 p, float t, float scale) {
  vec3 q = vec3(p * scale, t * 0.32);
  float g1 = sin(q.x) * cos(q.y) + sin(q.y) * cos(q.z) + sin(q.z) * cos(q.x);
  vec3 q2 = q * 0.52 + vec3(1.3, -0.7, t * 0.14);
  float g2 = sin(q2.x) * cos(q2.y) + sin(q2.y) * cos(q2.z) + sin(q2.z) * cos(q2.x);
  return g1 * 0.65 + g2 * 0.35;
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.045);

  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.22 * u_pointer.z;

  float persp = 1.0 + (v_uv.x - 0.42) * 0.35 + (v_uv.y - 0.48) * 0.25;
  vec2 p = ((uv - vec2(0.5 * aspect, 0.5) - m) / max(persp, 0.48))
    + vec2(0.0, u_scroll.x * 0.16);

  float eps = 0.015;
  float h0 = gyroid_f(p, t, u_scale.x);
  float hx = gyroid_f(p + vec2(eps, 0.0), t, u_scale.x) - h0;
  float hy = gyroid_f(p + vec2(0.0, eps), t, u_scale.x) - h0;
  vec3 n = normalize(vec3(-hx / eps * 0.36, -hy / eps * 0.36, 1.0));

  vec3 lKey = normalize(vec3(-0.46, 0.64, 0.61));
  float diff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  float spec = pow(clamp(dot(n, normalize(lKey + vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 22.0);
  float fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.5);

  float f = fract(h0 * u_contour.x);
  float seam = exp(-pow(f - 0.5, 2.0) / 0.0036);
  float trough = exp(-pow(f - 0.56, 2.0) / 0.018);

  float dof = smoothstep(0.24, 0.88, length(v_uv - vec2(0.5, 0.48)));
  float seamSharp = mix(seam, seam * 0.36, dof);

  vec3 pal = sk_vivid(sk_palette(u_hue.x + diff * 0.16 + h0 * 0.14), u_sat.x);

  vec3 porcelain = mix(vec3(0.81, 0.83, 0.87), vec3(0.97, 0.975, 0.985), diff);
  vec3 lightCol = mix(porcelain, pal, 0.11)
    - vec3(0.05, 0.06, 0.075) * trough * (1.0 - dof * 0.45)
    + vec3(0.10, 0.105, 0.11) * seamSharp
    + vec3(0.07) * spec + vec3(0.05) * fres;

  vec3 darkCol = vec3(0.012, 0.014, 0.02)
    + pal * diff * 0.15
    + mix(pal, vec3(0.92, 0.94, 0.99), 0.74) * (seamSharp * 0.45 + spec * 0.32 + fres * 0.18);

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.3), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.35, -0.2, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
