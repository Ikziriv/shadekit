import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

/**
 * Overlapping sculpted architectural scallop scales arranged in a staggered
 * undulating wave field, with soft crescent cast shadows and pearlescent rims.
 */
export const scallop: ShaderDefinition = {
  name: 'scallop',
  uniforms: {
    speed: { size: 1, default: 0.18 },
    scales: { size: 1, default: 10.0 },
    relief: { size: 1, default: 1.0 },
    hue: { size: 1, default: 0.56 },
    sat: { size: 1, default: 0.14 },
    tone: { size: 1, default: 0.95 },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}
${WGSL_PALETTE}

fn scallop_cell(p: vec2f, t: f32) -> vec3f {
  let colId = floor(p.x);
  let rowOff = (colId - floor(colId * 0.5) * 2.0) * 0.5;
  let q = vec2f(fract(p.x) - 0.5, fract(p.y + rowOff) - 0.5);
  let r = length(q);
  let bowl = max(0.0, 1.0 - r * r * 1.85);
  let lip = exp(-pow(r - 0.48, 2.0) / 0.0035);
  let sway = sin(p.x * 0.45 + p.y * 0.35 - t * 0.24) * 0.12;
  return vec3f(bowl + sway, lip, r);
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.045);

  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.2 * uni.pointer.z;

  // Gently tilted perspective field of overlapping plaster scallops
  let persp = 1.0 + (in.uv.x - 0.4) * 0.44 + (in.uv.y - 0.45) * 0.34;
  let base = uv - vec2f(0.5 * aspect, 0.5) - m;
  let p = ((base / max(persp, 0.46)) + vec2f(t * 0.05, uni.scroll.x * 0.16 - t * 0.06)) * uni.scales.x;

  let eps = 0.028;
  let s0 = scallop_cell(p, t);
  let sx = scallop_cell(p + vec2f(eps, 0.0), t).x - s0.x;
  let sy = scallop_cell(p + vec2f(0.0, eps), t).x - s0.x;
  let n = normalize(vec3f(-sx / eps * 0.38 * uni.relief.x, -sy / eps * 0.38 * uni.relief.x, 1.0));

  let lKey = normalize(vec3f(-0.5, 0.62, 0.61));
  let diff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  let spec = pow(clamp(dot(n, normalize(lKey + vec3f(0.0, 0.0, 1.0))), 0.0, 1.0), 22.0);
  let fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.3);

  let dof = smoothstep(0.2, 0.86, length(in.uv - vec2f(0.5, 0.48)));
  let lip = s0.y * mix(1.0, 0.45, dof);
  let ao = mix(0.86, 1.0, clamp(s0.x, 0.0, 1.0));

  let pal = sk_vivid(sk_palette(uni.hue.x + s0.x * 0.14 + in.uv.y * 0.1), uni.sat.x);

  // Light theme: sculpted porcelain scallop reliefs with soft crescent AO
  let alabaster = mix(vec3f(0.825, 0.845, 0.88), vec3f(0.966, 0.972, 0.982), diff) * ao;
  let lightCol = mix(alabaster, pal, 0.12)
    + vec3f(0.095, 0.1, 0.106) * lip
    + vec3f(0.048) * (spec + fres * 0.4);

  // Dark theme: architectural obsidian scallop tiles with luminous pearlescent rims
  let darkCol = vec3f(0.013, 0.015, 0.021)
    + pal * (diff * 0.13 + fres * 0.15) * ao
    + mix(pal, vec3f(0.92, 0.95, 0.99), 0.74) * lip * 0.48
    + vec3f(0.88, 0.92, 1.0) * spec * 0.18;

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

vec3 scallop_cell(vec2 p, float t) {
  float colId = floor(p.x);
  float rowOff = (colId - floor(colId * 0.5) * 2.0) * 0.5;
  vec2 q = vec2(fract(p.x) - 0.5, fract(p.y + rowOff) - 0.5);
  float r = length(q);
  float bowl = max(0.0, 1.0 - r * r * 1.85);
  float lip = exp(-pow(r - 0.48, 2.0) / 0.0035);
  float sway = sin(p.x * 0.45 + p.y * 0.35 - t * 0.24) * 0.12;
  return vec3(bowl + sway, lip, r);
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.045);

  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.2 * u_pointer.z;

  float persp = 1.0 + (v_uv.x - 0.4) * 0.44 + (v_uv.y - 0.45) * 0.34;
  vec2 base = uv - vec2(0.5 * aspect, 0.5) - m;
  vec2 p = ((base / max(persp, 0.46)) + vec2(t * 0.05, u_scroll.x * 0.16 - t * 0.06)) * u_scales.x;

  float eps = 0.028;
  vec3 s0 = scallop_cell(p, t);
  float sx = scallop_cell(p + vec2(eps, 0.0), t).x - s0.x;
  float sy = scallop_cell(p + vec2(0.0, eps), t).x - s0.x;
  vec3 n = normalize(vec3(-sx / eps * 0.38 * u_relief.x, -sy / eps * 0.38 * u_relief.x, 1.0));

  vec3 lKey = normalize(vec3(-0.5, 0.62, 0.61));
  float diff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  float spec = pow(clamp(dot(n, normalize(lKey + vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 22.0);
  float fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.3);

  float dof = smoothstep(0.2, 0.86, length(v_uv - vec2(0.5, 0.48)));
  float lip = s0.y * mix(1.0, 0.45, dof);
  float ao = mix(0.86, 1.0, clamp(s0.x, 0.0, 1.0));

  vec3 pal = sk_vivid(sk_palette(u_hue.x + s0.x * 0.14 + v_uv.y * 0.1), u_sat.x);

  vec3 alabaster = mix(vec3(0.825, 0.845, 0.88), vec3(0.966, 0.972, 0.982), diff) * ao;
  vec3 lightCol = mix(alabaster, pal, 0.12)
    + vec3(0.095, 0.1, 0.106) * lip
    + vec3(0.048) * (spec + fres * 0.4);

  vec3 darkCol = vec3(0.013, 0.015, 0.021)
    + pal * (diff * 0.13 + fres * 0.15) * ao
    + mix(pal, vec3(0.92, 0.95, 0.99), 0.74) * lip * 0.48
    + vec3(0.88, 0.92, 1.0) * spec * 0.18;

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.3), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.35, -0.2, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
