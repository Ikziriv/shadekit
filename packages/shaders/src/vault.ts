import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

/**
 * Converging ribbed architectural vault receding toward an off-center
 * vanishing point with grazing studio key light and crisp luminous seams.
 */
export const vault: ShaderDefinition = {
  name: 'vault',
  uniforms: {
    speed: { size: 1, default: 0.2 },
    ribs: { size: 1, default: 24.0 },
    depth: { size: 1, default: 1.1 },
    hue: { size: 1, default: 0.59 },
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
  let m = (uni.mouse.xy - 0.5) * 0.2 * uni.pointer.z;

  // Off-center architectural vanishing anchor with gentle breathing drift
  let anchor = vec2f(aspect * 1.12 + sin(t * 0.25) * 0.08, 0.62 + cos(t * 0.2) * 0.06) + m;
  let rel = uv - anchor;
  let r = length(rel);
  let ang = atan2(rel.y, rel.x);

  // Radial + logarithmic perspective projection along the vaulted ceiling
  let depthCoord = log(max(r, 0.06)) * uni.depth.x - t * 0.18 + uni.scroll.x * 0.25;
  let sway = sin(depthCoord * 2.4 + ang * 2.0) * 0.065
    + (vnoise(vec2f(depthCoord * 1.6, ang * 2.0 + t * 0.1)) - 0.5) * 0.045;

  let ribCoord = (ang / 3.14159265 * 0.5 + sway) * uni.ribs.x;
  let f = fract(ribCoord);
  let seam = exp(-pow(f - 0.5, 2.0) / 0.0036);
  let trough = exp(-pow(f - 0.55, 2.0) / 0.016);

  // Subtle transverse arch rings receding into depth
  let ringF = fract(depthCoord * 2.2);
  let ringSeam = exp(-pow(ringF - 0.5, 2.0) / 0.004) * 0.35;

  // Grazing studio light across the vault curvature
  let vaultShade = smoothstep(0.08, 1.35, r) * (0.68 + 0.32 * sin(ang * 1.5 + 0.9));
  let dof = smoothstep(0.35, 1.25, r);
  let seamSharp = mix(seam, seam * 0.42, 1.0 - dof);

  let pal = sk_vivid(sk_palette(uni.hue.x + depthCoord * 0.12 + vaultShade * 0.1), uni.sat.x);

  // Light theme: sculpted white concrete / plaster vault
  let alabaster = mix(vec3f(0.81, 0.83, 0.87), vec3f(0.968, 0.972, 0.98), vaultShade);
  let lightCol = mix(alabaster, pal, 0.12)
    - vec3f(0.06, 0.068, 0.085) * trough * dof
    + vec3f(0.115, 0.12, 0.125) * clamp(seamSharp + ringSeam, 0.0, 1.0);

  // Dark theme: monumental dark slate vault with luminous converging ribs
  let darkCol = vec3f(0.012, 0.014, 0.02)
    + pal * vaultShade * 0.14
    + mix(pal, vec3f(0.92, 0.94, 0.99), 0.74) * clamp(seamSharp + ringSeam * 0.8, 0.0, 1.0) * 0.52;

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

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.045);

  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.2 * u_pointer.z;

  vec2 anchor = vec2(aspect * 1.12 + sin(t * 0.25) * 0.08, 0.62 + cos(t * 0.2) * 0.06) + m;
  vec2 rel = uv - anchor;
  float r = length(rel);
  float ang = atan(rel.y, rel.x);

  float depthCoord = log(max(r, 0.06)) * u_depth.x - t * 0.18 + u_scroll.x * 0.25;
  float sway = sin(depthCoord * 2.4 + ang * 2.0) * 0.065
    + (vnoise(vec2(depthCoord * 1.6, ang * 2.0 + t * 0.1)) - 0.5) * 0.045;

  float ribCoord = (ang / 3.14159265 * 0.5 + sway) * u_ribs.x;
  float f = fract(ribCoord);
  float seam = exp(-pow(f - 0.5, 2.0) / 0.0036);
  float trough = exp(-pow(f - 0.55, 2.0) / 0.016);

  float ringF = fract(depthCoord * 2.2);
  float ringSeam = exp(-pow(ringF - 0.5, 2.0) / 0.004) * 0.35;

  float vaultShade = smoothstep(0.08, 1.35, r) * (0.68 + 0.32 * sin(ang * 1.5 + 0.9));
  float dof = smoothstep(0.35, 1.25, r);
  float seamSharp = mix(seam, seam * 0.42, 1.0 - dof);

  vec3 pal = sk_vivid(sk_palette(u_hue.x + depthCoord * 0.12 + vaultShade * 0.1), u_sat.x);

  vec3 alabaster = mix(vec3(0.81, 0.83, 0.87), vec3(0.968, 0.972, 0.98), vaultShade);
  vec3 lightCol = mix(alabaster, pal, 0.12)
    - vec3(0.06, 0.068, 0.085) * trough * dof
    + vec3(0.115, 0.12, 0.125) * clamp(seamSharp + ringSeam, 0.0, 1.0);

  vec3 darkCol = vec3(0.012, 0.014, 0.02)
    + pal * vaultShade * 0.14
    + mix(pal, vec3(0.92, 0.94, 0.99), 0.74) * clamp(seamSharp + ringSeam * 0.8, 0.0, 1.0) * 0.52;

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.3), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.35, -0.2, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
