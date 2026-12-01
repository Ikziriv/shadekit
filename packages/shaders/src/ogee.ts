import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

/**
 * Sweeping S-curve ogee-arch ribs across a foreshortened plaster shell,
 * with grazing studio key light, soft trough AO, and photographic DOF.
 */
export const ogee: ShaderDefinition = {
  name: 'ogee',
  uniforms: {
    speed: { size: 1, default: 0.18 },
    ribs: { size: 1, default: 22.0 },
    curve: { size: 1, default: 1.1 },
    hue: { size: 1, default: 0.58 },
    sat: { size: 1, default: 0.13 },
    tone: { size: 1, default: 0.95 },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}
${WGSL_PALETTE}

fn ogee_h(p: vec2f, t: f32, curve: f32) -> f32 {
  let s = sin(p.x * 1.45 - p.y * 0.85 + t * 0.22) * 0.32 * curve;
  let inflect = tanh(p.x * 1.2 + p.y * 0.9) * 0.28 * curve;
  let swell = cos(p.y * 1.65 + p.x * 0.65 - t * 0.18) * 0.16;
  let n = (vnoise(p * 0.85 + vec2f(t * 0.06, -t * 0.05)) - 0.5) * 0.14;
  return s + inflect + swell + n;
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.045);

  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.22 * uni.pointer.z;

  // Foreshortened camera plane compressing ribs smoothly toward upper-right
  let persp = 1.0 + (in.uv.x - 0.35) * 0.52 + (in.uv.y - 0.45) * 0.32;
  let base = uv - vec2f(0.48 * aspect, 0.5) - m;
  let p = (base / max(persp, 0.44)) + vec2f(0.0, uni.scroll.x * 0.16);

  let eps = 0.016;
  let h0 = ogee_h(p, t, uni.curve.x);
  let hx = ogee_h(p + vec2f(eps, 0.0), t, uni.curve.x) - h0;
  let hy = ogee_h(p + vec2f(0.0, eps), t, uni.curve.x) - h0;
  let n = normalize(vec3f(-hx / eps * 0.44, -hy / eps * 0.44, 1.0));

  let lKey = normalize(vec3f(-0.5, 0.6, 0.62));
  let diff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  let spec = pow(clamp(dot(n, normalize(lKey + vec3f(0.0, 0.0, 1.0))), 0.0, 1.0), 22.0);
  let fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.4);

  // Sweeping S-curve ogee rib coordinates
  let sBend = sin(p.y * 2.1 + h0 * 1.4 - t * 0.2) * 0.22 * uni.curve.x;
  let ribPhase = (p.x * 0.82 - p.y * 0.46 + sBend + h0 * 0.42) * uni.ribs.x - t * 0.22;
  let f = fract(ribPhase);
  let seam = exp(-pow(f - 0.5, 2.0) / 0.0036);
  let trough = exp(-pow(f - 0.56, 2.0) / 0.018);

  // Photographic depth-of-field: crisp in mid-foreground, soft in far corners
  let dof = smoothstep(0.18, 0.84, length(in.uv - vec2f(0.5, 0.46)));
  let seamSharp = mix(seam, seam * 0.42, dof);

  let pal = sk_vivid(sk_palette(uni.hue.x + h0 * 0.15 + in.uv.y * 0.1), uni.sat.x);

  // Light theme: museum-grade alabaster & pearl-slate studio gradient
  let alabaster = mix(vec3f(0.825, 0.845, 0.88), vec3f(0.966, 0.972, 0.982), diff);
  let lightCol = mix(alabaster, pal, 0.12)
    - vec3f(0.06, 0.068, 0.086) * trough * (1.0 - dof * 0.45)
    + vec3f(0.115, 0.12, 0.126) * seamSharp
    + vec3f(0.046) * (spec + fres * 0.4);

  // Dark theme: architectural obsidian shell with luminous hairline ribs
  let darkCol = vec3f(0.013, 0.015, 0.021)
    + pal * (diff * 0.13 + fres * 0.15)
    + mix(pal, vec3f(0.92, 0.95, 0.99), 0.74) * seamSharp * 0.52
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

float ogee_h(vec2 p, float t, float curve) {
  float s = sin(p.x * 1.45 - p.y * 0.85 + t * 0.22) * 0.32 * curve;
  float inflect = tanh(p.x * 1.2 + p.y * 0.9) * 0.28 * curve;
  float swell = cos(p.y * 1.65 + p.x * 0.65 - t * 0.18) * 0.16;
  float n = (vnoise(p * 0.85 + vec2(t * 0.06, -t * 0.05)) - 0.5) * 0.14;
  return s + inflect + swell + n;
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.045);

  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.22 * u_pointer.z;

  float persp = 1.0 + (v_uv.x - 0.35) * 0.52 + (v_uv.y - 0.45) * 0.32;
  vec2 base = uv - vec2(0.48 * aspect, 0.5) - m;
  vec2 p = (base / max(persp, 0.44)) + vec2(0.0, u_scroll.x * 0.16);

  float eps = 0.016;
  float h0 = ogee_h(p, t, u_curve.x);
  float hx = ogee_h(p + vec2(eps, 0.0), t, u_curve.x) - h0;
  float hy = ogee_h(p + vec2(0.0, eps), t, u_curve.x) - h0;
  vec3 n = normalize(vec3(-hx / eps * 0.44, -hy / eps * 0.44, 1.0));

  vec3 lKey = normalize(vec3(-0.5, 0.6, 0.62));
  float diff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  float spec = pow(clamp(dot(n, normalize(lKey + vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 22.0);
  float fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.4);

  float sBend = sin(p.y * 2.1 + h0 * 1.4 - t * 0.2) * 0.22 * u_curve.x;
  float ribPhase = (p.x * 0.82 - p.y * 0.46 + sBend + h0 * 0.42) * u_ribs.x - t * 0.22;
  float f = fract(ribPhase);
  float seam = exp(-pow(f - 0.5, 2.0) / 0.0036);
  float trough = exp(-pow(f - 0.56, 2.0) / 0.018);

  float dof = smoothstep(0.18, 0.84, length(v_uv - vec2(0.5, 0.46)));
  float seamSharp = mix(seam, seam * 0.42, dof);

  vec3 pal = sk_vivid(sk_palette(u_hue.x + h0 * 0.15 + v_uv.y * 0.1), u_sat.x);

  vec3 alabaster = mix(vec3(0.825, 0.845, 0.88), vec3(0.966, 0.972, 0.982), diff);
  vec3 lightCol = mix(alabaster, pal, 0.12)
    - vec3(0.06, 0.068, 0.086) * trough * (1.0 - dof * 0.45)
    + vec3(0.115, 0.12, 0.126) * seamSharp
    + vec3(0.046) * (spec + fres * 0.4);

  vec3 darkCol = vec3(0.013, 0.015, 0.021)
    + pal * (diff * 0.13 + fres * 0.15)
    + mix(pal, vec3(0.92, 0.95, 0.99), 0.74) * seamSharp * 0.52
    + vec3(0.88, 0.92, 1.0) * spec * 0.18;

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.3), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.35, -0.2, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
