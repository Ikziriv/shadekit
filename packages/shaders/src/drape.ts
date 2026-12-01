import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

/**
 * Tensioned architectural membrane / draped facade with sweeping S-curve
 * folds, hairline tension seams, and photographic depth-of-field.
 */
export const drape: ShaderDefinition = {
  name: 'drape',
  uniforms: {
    speed: { size: 1, default: 0.18 },
    seams: { size: 1, default: 20.0 },
    tension: { size: 1, default: 1.2 },
    hue: { size: 1, default: 0.58 },
    sat: { size: 1, default: 0.14 },
    tone: { size: 1, default: 0.95 },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}
${WGSL_PALETTE}

fn drape_h(p: vec2f, t: f32, tension: f32) -> f32 {
  let sCurve = sin(p.x * 1.45 * tension + sin(p.y * 1.25 + t * 0.22) * 1.15) * 0.52;
  let fold = cos(p.y * 1.85 - p.x * 0.7 - t * 0.16) * 0.28;
  let n = (vnoise(p * 0.9 + vec2f(-t * 0.06, t * 0.05)) - 0.5) * 0.15;
  return sCurve + fold + n;
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.045);

  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.2 * uni.pointer.z;

  // Perspective-foreshortened tensioned membrane
  let persp = 1.0 + (in.uv.x - 0.36) * 0.52 + (0.52 - in.uv.y) * 0.28;
  let p = ((uv - vec2f(0.48 * aspect, 0.5) - m) / max(persp, 0.44))
    + vec2f(0.0, uni.scroll.x * 0.16);

  let eps = 0.016;
  let h0 = drape_h(p, t, uni.tension.x);
  let hx = drape_h(p + vec2f(eps, 0.0), t, uni.tension.x) - h0;
  let hy = drape_h(p + vec2f(0.0, eps), t, uni.tension.x) - h0;
  let n = normalize(vec3f(-hx / eps * 0.44, -hy / eps * 0.44, 1.0));

  let lKey = normalize(vec3f(-0.5, 0.6, 0.62));
  let diff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  let spec = pow(clamp(dot(n, normalize(lKey + vec3f(0.0, 0.0, 1.0))), 0.0, 1.0), 22.0);
  let fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.4);

  // Flowing tension seams following the S-curve drape
  let seamCoord = (p.x * 0.62 - p.y * 0.78 + h0 * 0.44) * uni.seams.x + t * 0.24;
  let f = fract(seamCoord);

  let focusDist = length(in.uv - vec2f(0.52, 0.46));
  let dof = smoothstep(0.16, 0.82, focusDist);
  let seam = exp(-pow(f - 0.5, 2.0) / mix(0.0038, 0.013, dof));
  let trough = exp(-pow(f - 0.55, 2.0) / 0.019) * (1.0 - dof * 0.48);

  let pal = sk_vivid(sk_palette(uni.hue.x + h0 * 0.15 + in.uv.y * 0.1), uni.sat.x);

  // Light theme: sculpted matte architectural membrane in alabaster & cool slate
  let alabaster = mix(vec3f(0.825, 0.845, 0.88), vec3f(0.964, 0.968, 0.978), diff);
  let lightCol = mix(alabaster, pal, 0.13)
    - vec3f(0.06, 0.068, 0.088) * trough
    + vec3f(0.112, 0.118, 0.124) * seam * mix(1.0, 0.44, dof)
    + vec3f(0.048) * (spec + fres * 0.42);

  // Dark theme: deep charcoal membrane with luminous silver tension seams
  let darkCol = vec3f(0.013, 0.015, 0.021)
    + pal * (diff * 0.12 + fres * 0.16)
    + mix(pal, vec3f(0.92, 0.95, 0.99), 0.74) * seam * mix(1.0, 0.44, dof) * 0.52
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

float drape_h(vec2 p, float t, float tension) {
  float sCurve = sin(p.x * 1.45 * tension + sin(p.y * 1.25 + t * 0.22) * 1.15) * 0.52;
  float fold = cos(p.y * 1.85 - p.x * 0.7 - t * 0.16) * 0.28;
  float n = (vnoise(p * 0.9 + vec2(-t * 0.06, t * 0.05)) - 0.5) * 0.15;
  return sCurve + fold + n;
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.045);

  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.2 * u_pointer.z;

  float persp = 1.0 + (v_uv.x - 0.36) * 0.52 + (0.52 - v_uv.y) * 0.28;
  vec2 p = ((uv - vec2(0.48 * aspect, 0.5) - m) / max(persp, 0.44))
    + vec2(0.0, u_scroll.x * 0.16);

  float eps = 0.016;
  float h0 = drape_h(p, t, u_tension.x);
  float hx = drape_h(p + vec2(eps, 0.0), t, u_tension.x) - h0;
  float hy = drape_h(p + vec2(0.0, eps), t, u_tension.x) - h0;
  vec3 n = normalize(vec3(-hx / eps * 0.44, -hy / eps * 0.44, 1.0));

  vec3 lKey = normalize(vec3(-0.5, 0.6, 0.62));
  float diff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  float spec = pow(clamp(dot(n, normalize(lKey + vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 22.0);
  float fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.4);

  float seamCoord = (p.x * 0.62 - p.y * 0.78 + h0 * 0.44) * u_seams.x + t * 0.24;
  float f = fract(seamCoord);

  float focusDist = length(v_uv - vec2(0.52, 0.46));
  float dof = smoothstep(0.16, 0.82, focusDist);
  float seam = exp(-pow(f - 0.5, 2.0) / mix(0.0038, 0.013, dof));
  float trough = exp(-pow(f - 0.55, 2.0) / 0.019) * (1.0 - dof * 0.48);

  vec3 pal = sk_vivid(sk_palette(u_hue.x + h0 * 0.15 + v_uv.y * 0.1), u_sat.x);

  // Light theme: sculpted matte architectural membrane in alabaster & cool slate
  vec3 alabaster = mix(vec3(0.825, 0.845, 0.88), vec3(0.964, 0.968, 0.978), diff);
  vec3 lightCol = mix(alabaster, pal, 0.13)
    - vec3(0.06, 0.068, 0.088) * trough
    + vec3(0.112, 0.118, 0.124) * seam * mix(1.0, 0.44, dof)
    + vec3(0.048) * (spec + fres * 0.42);

  // Dark theme: deep charcoal membrane with luminous silver tension seams
  vec3 darkCol = vec3(0.013, 0.015, 0.021)
    + pal * (diff * 0.12 + fres * 0.16)
    + mix(pal, vec3(0.92, 0.95, 0.99), 0.74) * seam * mix(1.0, 0.44, dof) * 0.52
    + vec3(0.88, 0.92, 1.0) * spec * 0.18;

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.3), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.35, -0.2, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
