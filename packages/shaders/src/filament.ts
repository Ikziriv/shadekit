import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const filament: ShaderDefinition = {
  name: 'filament',
  uniforms: {
    speed: { size: 1, default: 0.24 },
    density: { size: 1, default: 26.0 },
    scale: { size: 1, default: 1.5 },
    hue: { size: 1, default: 0.58 },
    sat: { size: 1, default: 0.25 },
    tone: { size: 1, default: 0.93 },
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
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.05);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.22 * uni.pointer.z;

  // two-stage domain warp bends the groove field into a flowing sweep
  let p = (uv - vec2f(0.5 * aspect, 0.5) - m) * uni.scale.x;
  p.y += uni.scroll.x * 0.22;
  let q = vec2f(
    fbm(p * 1.2 + vec2f(t * 0.16, -t * 0.11)),
    fbm(p * 1.2 + vec2f(5.2, 1.3) + vec2f(-t * 0.12, t * 0.09)),
  );
  let r = fbm(p * 1.5 + q * 1.7 + vec2f(1.9, -t * 0.07));

  // grooved lamella field — hairline channels sweeping diagonally
  let coord = uv.x * 0.32 + uv.y * 0.95 + q.x * 1.6 + (r - 0.5) * 0.9 - t * 0.22;
  let ribWave = sin(coord * uni.density.x * 3.14159);
  let rib = 0.5 + 0.5 * ribWave;
  let groove = exp(-pow(ribWave + 0.7, 2.0) / 0.12);
  let lip = exp(-pow(ribWave - 0.92, 2.0) / 0.05);

  // soft undulating surface luminance + studio gradient falloff
  let relief = (r - 0.5) * 0.22 + (q.y - 0.5) * 0.12;
  let grad = smoothstep(-0.4, 1.15, in.uv.y + (q.x - 0.5) * 0.4);

  let pal = sk_vivid(sk_palette(uni.hue.x + r * 0.28 + q.x * 0.12), uni.sat.x);

  // light theme: matte alabaster with cool-grey incisions and lit ridge lips
  let paper = mix(vec3f(0.9, 0.905, 0.915), vec3f(0.96, 0.955, 0.95), grad) + relief;
  let lightCol = mix(paper, pal, 0.22)
    - vec3f(0.16, 0.18, 0.2) * groove * 0.6
    + vec3f(0.05) * lip;

  // dark theme: obsidian relief with faint tinted groove catchlights
  let darkBase = vec3f(0.016, 0.016, 0.022) + relief * 0.35;
  let darkCol = darkBase
    + mix(pal, vec3f(0.9, 0.92, 0.95), 0.5) * lip * 0.5
    + pal * rib * 0.06;

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.3), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
    * mix(0.35, -0.25, uni.tone.x);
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.05);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.22 * u_pointer.z;

  // two-stage domain warp bends the groove field into a flowing sweep
  vec2 p = (uv - vec2(0.5 * aspect, 0.5) - m) * u_scale.x;
  p.y += u_scroll.x * 0.22;
  vec2 q = vec2(
    fbm(p * 1.2 + vec2(t * 0.16, -t * 0.11)),
    fbm(p * 1.2 + vec2(5.2, 1.3) + vec2(-t * 0.12, t * 0.09))
  );
  float r = fbm(p * 1.5 + q * 1.7 + vec2(1.9, -t * 0.07));

  // grooved lamella field — hairline channels sweeping diagonally
  float coord = uv.x * 0.32 + uv.y * 0.95 + q.x * 1.6 + (r - 0.5) * 0.9 - t * 0.22;
  float ribWave = sin(coord * u_density.x * 3.14159);
  float rib = 0.5 + 0.5 * ribWave;
  float groove = exp(-pow(ribWave + 0.7, 2.0) / 0.12);
  float lip = exp(-pow(ribWave - 0.92, 2.0) / 0.05);

  // soft undulating surface luminance + studio gradient falloff
  float relief = (r - 0.5) * 0.22 + (q.y - 0.5) * 0.12;
  float grad = smoothstep(-0.4, 1.15, v_uv.y + (q.x - 0.5) * 0.4);

  vec3 pal = sk_vivid(sk_palette(u_hue.x + r * 0.28 + q.x * 0.12), u_sat.x);

  // light theme: matte alabaster with cool-grey incisions and lit ridge lips
  vec3 paper = mix(vec3(0.9, 0.905, 0.915), vec3(0.96, 0.955, 0.95), grad) + relief;
  vec3 lightCol = mix(paper, pal, 0.22)
    - vec3(0.16, 0.18, 0.2) * groove * 0.6
    + vec3(0.05) * lip;

  // dark theme: obsidian relief with faint tinted groove catchlights
  vec3 darkBase = vec3(0.016, 0.016, 0.022) + relief * 0.35;
  vec3 darkCol = darkBase
    + mix(pal, vec3(0.9, 0.92, 0.95), 0.5) * lip * 0.5
    + pal * rib * 0.06;

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.3), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
    * mix(0.35, -0.25, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
