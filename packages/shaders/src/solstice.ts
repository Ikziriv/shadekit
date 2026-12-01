import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

/**
 * solstice — radiant solar-chroma atmospheric diffusion.
 * A glowing warm core bleeding outward through chromatic dispersion
 * into pastel mist (light) or deep velvet studio space (dark).
 */
export const solstice: ShaderDefinition = {
  name: 'solstice',
  uniforms: {
    speed: { size: 1, default: 0.22 },
    bloom: { size: 1, default: 0.95 },
    dispersion: { size: 1, default: 0.28 },
    hue: { size: 1, default: 0.96 },
    sat: { size: 1, default: 0.94 },
    tone: { size: 1, default: 0.94 },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}
${WGSL_PALETTE}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  let aspect = uni.resolution.x / uni.resolution.y;
  var uv = in.uv;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.06);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.25 * uni.pointer.z;

  // Off-center luminous solar anchor with slow convection drift
  let center = vec2f(
    0.34 * aspect + 0.14 * sin(t * 0.35),
    0.66 + 0.1 * cos(t * 0.29),
  ) + m * 0.6 + vec2f(0.0, uni.scroll.x * 0.16);

  let w = vec2f(
    fbm(uv * 1.25 + vec2f(t * 0.12, -t * 0.09)),
    fbm(uv * 1.25 + vec2f(3.7, 6.1) + vec2f(-t * 0.1, t * 0.08)),
  ) - 0.5;
  let delta = (uv - center) + w * 0.24;

  // Elliptical atmospheric falloff + subtle chromatic fringe
  let r = length(delta * vec2f(0.82, 1.05));
  let b = max(uni.bloom.x, 0.2);
  let core = exp(-r * r / (0.14 * b * b));
  let halo = exp(-r * r / (0.48 * b * b));
  let outer = exp(-r * r / (1.15 * b * b));

  let angle = atan2(delta.y, delta.x);
  let disp = uni.dispersion.x;
  let hueCore = uni.hue.x + 0.05 * sin(t * 0.25);
  let hueMid = hueCore + disp * 0.45 + 0.08 * sin(angle * 2.0 + t * 0.2);
  let hueRim = hueCore + disp * 0.95 + r * 0.18;

  let colCore = sk_vivid(sk_palette(hueCore), uni.sat.x);
  let colMid = sk_vivid(sk_palette(hueMid), uni.sat.x);
  let colRim = sk_vivid(sk_palette(hueRim), uni.sat.x * 0.85);

  let lightPaper = vec3f(0.99, 0.965, 0.955);
  let darkVoid = vec3f(0.014, 0.013, 0.022);

  // Light mode: luminous pastel diffusion with saturated coral/amber heart
  var lightCol = mix(lightPaper, mix(lightPaper, colRim, 0.55), outer * 0.85);
  lightCol = mix(lightCol, colMid, halo * 0.72);
  lightCol = mix(lightCol, colCore, core * 0.88);

  // Dark mode: radiant eclipse bloom in obsidian studio
  let darkCol = darkVoid
    + colRim * outer * 0.35
    + colMid * halo * 0.55
    + colCore * core * 0.78;

  var col = mix(darkCol, lightCol, uni.tone.x);
  col += colMid * sk_pulse(
    uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.22,
  ) * mix(0.35, -0.22, uni.tone.x);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}
${GLSL_PALETTE}

void main() {
  float aspect = u_resolution.x / u_resolution.y;
  vec2 uv = v_uv;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.06);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.25 * u_pointer.z;

  // Off-center luminous solar anchor with slow convection drift
  vec2 center = vec2(
    0.34 * aspect + 0.14 * sin(t * 0.35),
    0.66 + 0.1 * cos(t * 0.29)
  ) + m * 0.6 + vec2(0.0, u_scroll.x * 0.16);

  vec2 w = vec2(
    fbm(uv * 1.25 + vec2(t * 0.12, -t * 0.09)),
    fbm(uv * 1.25 + vec2(3.7, 6.1) + vec2(-t * 0.1, t * 0.08))
  ) - 0.5;
  vec2 delta = (uv - center) + w * 0.24;

  // Elliptical atmospheric falloff + subtle chromatic fringe
  float r = length(delta * vec2(0.82, 1.05));
  float b = max(u_bloom.x, 0.2);
  float core = exp(-r * r / (0.14 * b * b));
  float halo = exp(-r * r / (0.48 * b * b));
  float outer = exp(-r * r / (1.15 * b * b));

  float angle = atan(delta.y, delta.x);
  float disp = u_dispersion.x;
  float hueCore = u_hue.x + 0.05 * sin(t * 0.25);
  float hueMid = hueCore + disp * 0.45 + 0.08 * sin(angle * 2.0 + t * 0.2);
  float hueRim = hueCore + disp * 0.95 + r * 0.18;

  vec3 colCore = sk_vivid(sk_palette(hueCore), u_sat.x);
  vec3 colMid = sk_vivid(sk_palette(hueMid), u_sat.x);
  vec3 colRim = sk_vivid(sk_palette(hueRim), u_sat.x * 0.85);

  vec3 lightPaper = vec3(0.99, 0.965, 0.955);
  vec3 darkVoid = vec3(0.014, 0.013, 0.022);

  // Light mode: luminous pastel diffusion with saturated coral/amber heart
  vec3 lightCol = mix(lightPaper, mix(lightPaper, colRim, 0.55), outer * 0.85);
  lightCol = mix(lightCol, colMid, halo * 0.72);
  lightCol = mix(lightCol, colCore, core * 0.88);

  // Dark mode: radiant eclipse bloom in obsidian studio
  vec3 darkCol = darkVoid
    + colRim * outer * 0.35
    + colMid * halo * 0.55
    + colCore * core * 0.78;

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  col += colMid * sk_pulse(
    uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.22
  ) * mix(0.35, -0.22, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
