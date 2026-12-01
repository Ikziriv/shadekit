import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const catenary: ShaderDefinition = {
  name: 'catenary',
  uniforms: {
    speed: { size: 1, default: 0.2 },
    density: { size: 1, default: 22.0 },
    arch: { size: 1, default: 1.2 },
    hue: { size: 1, default: 0.56 },
    sat: { size: 1, default: 0.15 },
    tone: { size: 1, default: 0.94 },
  },
  wgsl: /* wgsl */ `
${WGSL_INTERACT}
${WGSL_PALETTE}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.05);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.2 * uni.pointer.z;

  let p = uv - vec2f(0.5 * aspect, 0.5) - m;

  // Tensioned catenary / hyperbolic fan radiating from an off-screen anchor
  let anchor = vec2f(-0.42 * aspect, -0.35) + vec2f(sin(t * 0.22), cos(t * 0.18)) * 0.06;
  let rel = p - anchor;
  let r = length(rel);
  let ang = atan2(rel.y, rel.x);

  // Compound catenary sweep: angular fan modulated by hyperbolic sag
  let sag = cosh(clamp(rel.x * 1.1 * uni.arch.x, -2.2, 2.2)) * 0.16;
  let sway = sin(r * 2.8 - t * 0.35 + uni.scroll.x * 0.2) * 0.08;
  let coord = (ang * 1.65 + sag + sway) * uni.density.x;
  let f = fract(coord);

  // Soft studio shading across the tensioned vault
  let vaultShade = clamp(0.55 + 0.45 * sin(ang * 2.2 - r * 1.4 + t * 0.25), 0.0, 1.0);
  let focusDist = length(in.uv - vec2f(0.5, 0.48));
  let dof = smoothstep(0.2, 0.85, focusDist);

  // Crisp luminous rib line + soft underside shadow
  let rib = exp(-pow(f - 0.5, 2.0) / mix(0.0038, 0.012, dof));
  let under = exp(-pow(f - 0.58, 2.0) / 0.025) * (1.0 - dof * 0.5);

  let pal = sk_vivid(sk_palette(uni.hue.x + vaultShade * 0.16 + ang * 0.12), uni.sat.x);

  // Light mode: Calatrava-style white concrete & brushed aluminum vault
  let stone = mix(vec3f(0.82, 0.84, 0.875), vec3f(0.96, 0.965, 0.975), vaultShade);
  let lightCol = mix(stone, pal, 0.15)
    - vec3f(0.06, 0.07, 0.09) * under
    + vec3f(0.12, 0.125, 0.13) * rib * mix(1.0, 0.5, dof);

  // Dark mode: obsidian architectural ribs with luminous silver-tinted crests
  let darkCol = vec3f(0.012, 0.014, 0.02)
    + pal * (vaultShade * 0.14)
    + mix(pal, vec3f(0.9, 0.93, 0.98), 0.74) * rib * mix(0.52, 0.28, dof);

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.32), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.32, -0.2, uni.tone.x);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_INTERACT}
${GLSL_PALETTE}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.05);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.2 * u_pointer.z;

  vec2 p = uv - vec2(0.5 * aspect, 0.5) - m;

  // Tensioned catenary / hyperbolic fan radiating from an off-screen anchor
  vec2 anchor = vec2(-0.42 * aspect, -0.35) + vec2(sin(t * 0.22), cos(t * 0.18)) * 0.06;
  vec2 rel = p - anchor;
  float r = length(rel);
  float ang = atan(rel.y, rel.x);

  // Compound catenary sweep: angular fan modulated by hyperbolic sag
  float sag = cosh(clamp(rel.x * 1.1 * u_arch.x, -2.2, 2.2)) * 0.16;
  float sway = sin(r * 2.8 - t * 0.35 + u_scroll.x * 0.2) * 0.08;
  float coord = (ang * 1.65 + sag + sway) * u_density.x;
  float f = fract(coord);

  // Soft studio shading across the tensioned vault
  float vaultShade = clamp(0.55 + 0.45 * sin(ang * 2.2 - r * 1.4 + t * 0.25), 0.0, 1.0);
  float focusDist = length(v_uv - vec2(0.5, 0.48));
  float dof = smoothstep(0.2, 0.85, focusDist);

  // Crisp luminous rib line + soft underside shadow
  float rib = exp(-pow(f - 0.5, 2.0) / mix(0.0038, 0.012, dof));
  float under = exp(-pow(f - 0.58, 2.0) / 0.025) * (1.0 - dof * 0.5);

  vec3 pal = sk_vivid(sk_palette(u_hue.x + vaultShade * 0.16 + ang * 0.12), u_sat.x);

  // Light mode: Calatrava-style white concrete & brushed aluminum vault
  vec3 stone = mix(vec3(0.82, 0.84, 0.875), vec3(0.96, 0.965, 0.975), vaultShade);
  vec3 lightCol = mix(stone, pal, 0.15)
    - vec3(0.06, 0.07, 0.09) * under
    + vec3(0.12, 0.125, 0.13) * rib * mix(1.0, 0.5, dof);

  // Dark mode: obsidian architectural ribs with luminous silver-tinted crests
  vec3 darkCol = vec3(0.012, 0.014, 0.02)
    + pal * (vaultShade * 0.14)
    + mix(pal, vec3(0.9, 0.93, 0.98), 0.74) * rib * mix(0.52, 0.28, dof);

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.32), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.32, -0.2, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};

