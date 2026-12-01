import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

/**
 * Overlapping curved architectural acoustic baffles with soft cast penumbra
 * shadows, perspective compression, and crisp rim catchlights.
 */
export const baffle: ShaderDefinition = {
  name: 'baffle',
  uniforms: {
    speed: { size: 1, default: 0.2 },
    slats: { size: 1, default: 16.0 },
    sweep: { size: 1, default: 1.1 },
    hue: { size: 1, default: 0.56 },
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

  // Perspective fan coordinates so fins taper and curve organically
  let persp = 1.0 + (in.uv.x - 0.35) * 0.55 - (in.uv.y - 0.5) * 0.24;
  let p = ((uv - vec2f(0.5 * aspect, 0.5) - m) / max(persp, 0.45))
    + vec2f(0.0, uni.scroll.x * 0.16);

  let curve = sin(p.y * 1.9 * uni.sweep.x - t * 0.35) * 0.22
    + cos(p.x * 1.3 + p.y * 0.8 + t * 0.2) * 0.09
    + (vnoise(p * 1.1 + vec2f(t * 0.08, -t * 0.06)) - 0.5) * 0.12;

  let coord = (p.x * 0.82 + p.y * 0.34 + curve) * uni.slats.x - t * 0.22;
  let f = fract(coord);
  let id = floor(coord);

  // Each baffle blade has a curved face (0..0.85) and a recessed shadow gap (0.85..1.0)
  let bladeGrad = smoothstep(0.0, 0.82, f);
  let gapAO = exp(-pow(f - 0.94, 2.0) / 0.0055);
  let rim = exp(-pow(f - 0.055, 2.0) / 0.0022);

  // Subtle macro studio lighting across the whole baffle array
  let macro = clamp(0.5 + 0.35 * sin(p.y * 1.6 + p.x * 0.9 - t * 0.2) - p.x * 0.22, 0.0, 1.0);
  let bladeTone = mix(0.28, 0.98, bladeGrad) * (0.76 + 0.24 * macro);

  // Soft corner DOF attenuation
  let dof = smoothstep(0.22, 0.85, length(in.uv - vec2f(0.5, 0.48)));
  let rimSharp = mix(rim, rim * 0.4, dof);

  let pal = sk_vivid(sk_palette(uni.hue.x + id * 0.015 + macro * 0.12), uni.sat.x);

  // Light theme: matte plaster / acoustic felt white blades with soft slate shadows
  let lightBase = mix(vec3f(0.80, 0.82, 0.855), vec3f(0.968, 0.972, 0.98), bladeTone);
  let lightCol = mix(lightBase, pal, 0.13)
    - vec3f(0.11, 0.12, 0.14) * gapAO * (1.0 - dof * 0.35)
    + vec3f(0.12, 0.125, 0.13) * rimSharp;

  // Dark theme: architectural anodized graphite blades with crisp silver edge catchlights
  let darkBase = mix(vec3f(0.015, 0.017, 0.024), vec3f(0.075, 0.082, 0.10), bladeTone);
  let darkCol = mix(darkBase, pal * 0.3, uni.sat.x * 0.45)
    - vec3f(0.015) * gapAO
    + mix(pal, vec3f(0.9, 0.93, 0.98), 0.72) * rimSharp * 0.55;

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.32), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.32, -0.2, uni.tone.x);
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

  float persp = 1.0 + (v_uv.x - 0.35) * 0.55 - (v_uv.y - 0.5) * 0.24;
  vec2 p = ((uv - vec2(0.5 * aspect, 0.5) - m) / max(persp, 0.45))
    + vec2(0.0, u_scroll.x * 0.16);

  float curve = sin(p.y * 1.9 * u_sweep.x - t * 0.35) * 0.22
    + cos(p.x * 1.3 + p.y * 0.8 + t * 0.2) * 0.09
    + (vnoise(p * 1.1 + vec2(t * 0.08, -t * 0.06)) - 0.5) * 0.12;

  float coord = (p.x * 0.82 + p.y * 0.34 + curve) * u_slats.x - t * 0.22;
  float f = fract(coord);
  float id = floor(coord);

  float bladeGrad = smoothstep(0.0, 0.82, f);
  float gapAO = exp(-pow(f - 0.94, 2.0) / 0.0055);
  float rim = exp(-pow(f - 0.055, 2.0) / 0.0022);

  float macro = clamp(0.5 + 0.35 * sin(p.y * 1.6 + p.x * 0.9 - t * 0.2) - p.x * 0.22, 0.0, 1.0);
  float bladeTone = mix(0.28, 0.98, bladeGrad) * (0.76 + 0.24 * macro);

  float dof = smoothstep(0.22, 0.85, length(v_uv - vec2(0.5, 0.48)));
  float rimSharp = mix(rim, rim * 0.4, dof);

  vec3 pal = sk_vivid(sk_palette(u_hue.x + id * 0.015 + macro * 0.12), u_sat.x);

  vec3 lightBase = mix(vec3(0.80, 0.82, 0.855), vec3(0.968, 0.972, 0.98), bladeTone);
  vec3 lightCol = mix(lightBase, pal, 0.13)
    - vec3(0.11, 0.12, 0.14) * gapAO * (1.0 - dof * 0.35)
    + vec3(0.12, 0.125, 0.13) * rimSharp;

  vec3 darkBase = mix(vec3(0.015, 0.017, 0.024), vec3(0.075, 0.082, 0.10), bladeTone);
  vec3 darkCol = mix(darkBase, pal * 0.3, u_sat.x * 0.45)
    - vec3(0.015) * gapAO
    + mix(pal, vec3(0.9, 0.93, 0.98), 0.72) * rimSharp * 0.55;

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.32), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.32, -0.2, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
