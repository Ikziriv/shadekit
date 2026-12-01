import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

/**
 * Doubly-curved parametric diagrid / lamella shell with primary structural
 * ribs, subtle cross-seams, analytical dome normals, and studio rim light.
 */
export const lamella: ShaderDefinition = {
  name: 'lamella',
  uniforms: {
    speed: { size: 1, default: 0.18 },
    ribs: { size: 1, default: 14.0 },
    cross: { size: 1, default: 0.45 },
    hue: { size: 1, default: 0.57 },
    sat: { size: 1, default: 0.14 },
    tone: { size: 1, default: 0.94 },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}
${WGSL_PALETTE}

fn lamella_h(p: vec2f, t: f32) -> f32 {
  let r2 = dot(p, p);
  let dome = exp(-r2 * 0.65) * 0.72;
  let wave = sin(p.x * 1.45 + p.y * 0.95 - t * 0.25) * 0.22
    + cos(p.y * 1.5 - p.x * 0.8 + t * 0.18) * 0.16;
  let n = (vnoise(p * 0.95 + vec2f(t * 0.06, -t * 0.05)) - 0.5) * 0.14;
  return dome + wave + n;
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.045);

  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.22 * uni.pointer.z;

  let persp = 1.0 + (in.uv.x - 0.45) * 0.38 + (in.uv.y - 0.45) * 0.38;
  let p = ((uv - vec2f(0.5 * aspect, 0.5) - m) / max(persp, 0.48))
    + vec2f(0.0, uni.scroll.x * 0.15);

  let eps = 0.018;
  let h0 = lamella_h(p, t);
  let hx = lamella_h(p + vec2f(eps, 0.0), t) - h0;
  let hy = lamella_h(p + vec2f(0.0, eps), t) - h0;
  let n = normalize(vec3f(-hx / eps * 0.42, -hy / eps * 0.42, 1.0));

  let lKey = normalize(vec3f(-0.46, 0.64, 0.61));
  let diff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  let spec = pow(clamp(dot(n, normalize(lKey + vec3f(0.0, 0.0, 1.0))), 0.0, 1.0), 20.0);
  let fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.3);

  // Two geodesic-like rib families curving across the shell
  let uCoord = (p.x * 0.86 + p.y * 0.5 + h0 * 0.38) * uni.ribs.x - t * 0.2;
  let vCoord = (p.x * 0.38 - p.y * 0.92 + h0 * 0.34) * (uni.ribs.x * 0.85) + t * 0.14;

  let uf = fract(uCoord);
  let vf = fract(vCoord);
  let uSeam = exp(-pow(uf - 0.5, 2.0) / 0.0042);
  let vSeam = exp(-pow(vf - 0.5, 2.0) / 0.005) * uni.cross.x;
  let uTrough = exp(-pow(uf - 0.55, 2.0) / 0.018);

  let dof = smoothstep(0.2, 0.84, length(in.uv - vec2f(0.5, 0.48)));
  let seam = clamp(uSeam + vSeam * 0.72, 0.0, 1.0) * mix(1.0, 0.45, dof);

  let pal = sk_vivid(sk_palette(uni.hue.x + h0 * 0.16 + in.uv.y * 0.1), uni.sat.x);

  // Light theme: sculpted porcelain diagrid shell
  let alabaster = mix(vec3f(0.83, 0.85, 0.885), vec3f(0.96, 0.966, 0.976), diff);
  let lightCol = mix(alabaster, pal, 0.13)
    - vec3f(0.055, 0.062, 0.08) * uTrough * (1.0 - dof * 0.45)
    + vec3f(0.11, 0.115, 0.12) * seam
    + vec3f(0.048) * (spec + fres * 0.4);

  // Dark theme: architectural carbon-slate diagrid with silver/tinted seams
  let darkCol = vec3f(0.014, 0.016, 0.022)
    + pal * (diff * 0.13 + fres * 0.15)
    + mix(pal, vec3f(0.91, 0.94, 0.98), 0.72) * seam * 0.5
    + vec3f(0.86, 0.91, 1.0) * spec * 0.17;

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

float lamella_h(vec2 p, float t) {
  float r2 = dot(p, p);
  float dome = exp(-r2 * 0.65) * 0.72;
  float wave = sin(p.x * 1.45 + p.y * 0.95 - t * 0.25) * 0.22
    + cos(p.y * 1.5 - p.x * 0.8 + t * 0.18) * 0.16;
  float n = (vnoise(p * 0.95 + vec2(t * 0.06, -t * 0.05)) - 0.5) * 0.14;
  return dome + wave + n;
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.045);

  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.22 * u_pointer.z;

  float persp = 1.0 + (v_uv.x - 0.45) * 0.38 + (v_uv.y - 0.45) * 0.38;
  vec2 p = ((uv - vec2(0.5 * aspect, 0.5) - m) / max(persp, 0.48))
    + vec2(0.0, u_scroll.x * 0.15);

  float eps = 0.018;
  float h0 = lamella_h(p, t);
  float hx = lamella_h(p + vec2(eps, 0.0), t) - h0;
  float hy = lamella_h(p + vec2(0.0, eps), t) - h0;
  vec3 n = normalize(vec3(-hx / eps * 0.42, -hy / eps * 0.42, 1.0));

  vec3 lKey = normalize(vec3(-0.46, 0.64, 0.61));
  float diff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  float spec = pow(clamp(dot(n, normalize(lKey + vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 20.0);
  float fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.3);

  float uCoord = (p.x * 0.86 + p.y * 0.5 + h0 * 0.38) * u_ribs.x - t * 0.2;
  float vCoord = (p.x * 0.38 - p.y * 0.92 + h0 * 0.34) * (u_ribs.x * 0.85) + t * 0.14;

  float uf = fract(uCoord);
  float vf = fract(vCoord);
  float uSeam = exp(-pow(uf - 0.5, 2.0) / 0.0042);
  float vSeam = exp(-pow(vf - 0.5, 2.0) / 0.005) * u_cross.x;
  float uTrough = exp(-pow(uf - 0.55, 2.0) / 0.018);

  float dof = smoothstep(0.2, 0.84, length(v_uv - vec2(0.5, 0.48)));
  float seam = clamp(uSeam + vSeam * 0.72, 0.0, 1.0) * mix(1.0, 0.45, dof);

  vec3 pal = sk_vivid(sk_palette(u_hue.x + h0 * 0.16 + v_uv.y * 0.1), u_sat.x);

  vec3 alabaster = mix(vec3(0.83, 0.85, 0.885), vec3(0.96, 0.966, 0.976), diff);
  vec3 lightCol = mix(alabaster, pal, 0.13)
    - vec3(0.055, 0.062, 0.08) * uTrough * (1.0 - dof * 0.45)
    + vec3(0.11, 0.115, 0.12) * seam
    + vec3(0.048) * (spec + fres * 0.4);

  vec3 darkCol = vec3(0.014, 0.016, 0.022)
    + pal * (diff * 0.13 + fres * 0.15)
    + mix(pal, vec3(0.91, 0.94, 0.98), 0.72) * seam * 0.5
    + vec3(0.86, 0.91, 1.0) * spec * 0.17;

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.3), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.35, -0.2, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
