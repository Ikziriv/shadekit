import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

/**
 * Off-center stacked elliptical architectural oculus / skylight tiers with
 * soft cast penumbra shadows, crisp inner bevels, and breathing parallax.
 */
export const oculus: ShaderDefinition = {
  name: 'oculus',
  uniforms: {
    speed: { size: 1, default: 0.18 },
    rings: { size: 1, default: 14.0 },
    tilt: { size: 1, default: 1.25 },
    hue: { size: 1, default: 0.58 },
    sat: { size: 1, default: 0.12 },
    tone: { size: 1, default: 0.95 },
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
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.045);

  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.22 * uni.pointer.z;

  // Off-center museum skylight focal point with gentle breathing drift
  let center = vec2f(aspect * 0.62 + sin(t * 0.22) * 0.06, 0.56 + cos(t * 0.18) * 0.05) + m;
  var rel = uv - center;
  rel = vec2f(rel.x * 0.86 - rel.y * 0.25, rel.x * 0.25 + rel.y * uni.tilt.x);

  let r = length(rel);
  let ang = atan2(rel.y, rel.x);

  // Subtle organic stone/plaster undulation on the stepped tiers
  let ripple = sin(ang * 2.0 + r * 2.5 - t * 0.3) * 0.025
    + (vnoise(rel * 1.4 + vec2f(t * 0.06, -t * 0.05)) - 0.5) * 0.03;

  let coord = (r + ripple) * uni.rings.x - t * 0.25 + uni.scroll.x * 0.22;
  let f = fract(coord);

  // Stepped bevel profile: smooth sunlit riser + crisp lip + soft recessed shadow
  let riser = smoothstep(0.0, 0.78, f);
  let lip = exp(-pow(f - 0.06, 2.0) / 0.0022);
  let recessAO = exp(-pow(f - 0.92, 2.0) / 0.0065);

  // Directional skylight gradient across the oculus
  let skyGrad = clamp(0.65 + 0.35 * sin(ang + 0.85) - r * 0.22, 0.0, 1.0);
  let dof = smoothstep(0.25, 0.9, length(in.uv - vec2f(0.52, 0.5)));
  let lipSharp = mix(lip, lip * 0.42, dof);

  let pal = sk_vivid(sk_palette(uni.hue.x + skyGrad * 0.15 + r * 0.12), uni.sat.x);

  // Light mode: sunlit alabaster & limestone stepped oculus
  let baseTone = mix(0.35, 0.98, riser) * (0.76 + 0.24 * skyGrad);
  let alabaster = mix(vec3f(0.79, 0.815, 0.86), vec3f(0.975, 0.978, 0.988), baseTone);
  let lightCol = mix(alabaster, pal, 0.11)
    - vec3f(0.065, 0.075, 0.09) * recessAO
    + vec3f(0.11, 0.115, 0.12) * lipSharp;

  // Dark mode: architectural slate rings with luminous inner rim catchlights
  let darkCol = vec3f(0.012, 0.014, 0.02)
    + pal * skyGrad * (0.08 + 0.12 * riser) * (1.0 - recessAO * 0.5)
    + mix(pal, vec3f(0.92, 0.94, 0.99), 0.74) * lipSharp * 0.54;

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.28), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.35, -0.2, uni.tone.x);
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.045);

  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.22 * u_pointer.z;

  vec2 center = vec2(aspect * 0.62 + sin(t * 0.22) * 0.06, 0.56 + cos(t * 0.18) * 0.05) + m;
  vec2 rel = uv - center;
  rel = vec2(rel.x * 0.86 - rel.y * 0.25, rel.x * 0.25 + rel.y * u_tilt.x);

  float r = length(rel);
  float ang = atan(rel.y, rel.x);

  float ripple = sin(ang * 2.0 + r * 2.5 - t * 0.3) * 0.025
    + (vnoise(rel * 1.4 + vec2(t * 0.06, -t * 0.05)) - 0.5) * 0.03;

  float coord = (r + ripple) * u_rings.x - t * 0.25 + u_scroll.x * 0.22;
  float f = fract(coord);

  float riser = smoothstep(0.0, 0.78, f);
  float lip = exp(-pow(f - 0.06, 2.0) / 0.0022);
  float recessAO = exp(-pow(f - 0.92, 2.0) / 0.0065);

  float skyGrad = clamp(0.65 + 0.35 * sin(ang + 0.85) - r * 0.22, 0.0, 1.0);
  float dof = smoothstep(0.25, 0.9, length(v_uv - vec2(0.52, 0.5)));
  float lipSharp = mix(lip, lip * 0.42, dof);

  vec3 pal = sk_vivid(sk_palette(u_hue.x + skyGrad * 0.15 + r * 0.12), u_sat.x);

  float baseTone = mix(0.35, 0.98, riser) * (0.76 + 0.24 * skyGrad);
  vec3 alabaster = mix(vec3(0.79, 0.815, 0.86), vec3(0.975, 0.978, 0.988), baseTone);
  vec3 lightCol = mix(alabaster, pal, 0.11)
    - vec3(0.065, 0.075, 0.09) * recessAO
    + vec3(0.11, 0.115, 0.12) * lipSharp;

  vec3 darkCol = vec3(0.012, 0.014, 0.02)
    + pal * skyGrad * (0.08 + 0.12 * riser) * (1.0 - recessAO * 0.5)
    + mix(pal, vec3(0.92, 0.94, 0.99), 0.74) * lipSharp * 0.54;

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.28), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.35, -0.2, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
