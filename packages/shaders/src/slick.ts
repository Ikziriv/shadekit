import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const slick: ShaderDefinition = {
  name: 'slick',
  uniforms: {
    speed: { size: 1, default: 0.28 },
    scale: { size: 1, default: 2.5 },
    bands: { size: 1, default: 9.0 },
    hue: { size: 1, default: 0.0 },
    sat: { size: 1, default: 0.92 },
    tone: { size: 1, default: 0.91 },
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
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.07);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.3 * uni.pointer.z;

  // multi-pass curl warp for tight oil-slick eddies and folded ribbons
  let p = (uv + vec2f(m.x, uni.scroll.x * 0.2)) * uni.scale.x;
  let q = vec2f(
    fbm(p + vec2f(0.0, t * 0.22)),
    fbm(p + vec2f(5.2, 1.3) - vec2f(t * 0.18, 0.0)),
  );
  let r = vec2f(
    fbm(p + q * 2.2 + vec2f(1.7, 9.2) + vec2f(t * 0.12, -t * 0.15)),
    fbm(p + q * 2.2 + vec2f(8.3, 2.8) + vec2f(-t * 0.14, t * 0.1)),
  );
  let h = fbm(p + r * 2.4);

  // high-frequency contour rings trace film thickness iso-lines
  let phase = h * uni.bands.x + q.x * 2.0 - t * 0.35;
  let ring = 0.5 + 0.5 * sin(phase * 6.28318);
  let ridge = pow(ring, 2.2);
  // sharp dark border where oil meniscus meets water
  let edge = exp(-pow(abs(ring - 0.5), 2.0) / 0.012);

  // spectral dispersion walks rapidly across each oil contour
  let pal1 = sk_vivid(sk_palette(uni.hue.x + h * 2.2 + r.x * 0.6), uni.sat.x);
  let pal2 = sk_vivid(sk_palette(uni.hue.x + h * 2.2 + 0.38 + q.y * 0.5), uni.sat.x);
  let oil = mix(pal1, pal2, ring);

  var col = mix(vec3f(0.01, 0.012, 0.018), vec3f(0.95, 0.945, 0.935), uni.tone.x);
  // light: cream/silver carrier with vivid oil veins and dark meniscus outlines
  let lightCol = mix(col, oil, ridge * 0.72) - vec3f(0.42, 0.45, 0.5) * edge * 0.35;
  // dark: obsidian slick with luminous iridescent veins
  let darkCol = col + oil * ridge * 0.68 + pal2 * edge * 0.25;
  col = mix(darkCol, lightCol, uni.tone.x);

  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.5), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.15)
    * mix(0.4, -0.3, uni.tone.x);
  return vec4f(col, 1.0);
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.07);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.3 * u_pointer.z;

  // multi-pass curl warp for tight oil-slick eddies and folded ribbons
  vec2 p = (uv + vec2(m.x, u_scroll.x * 0.2)) * u_scale.x;
  vec2 q = vec2(
    fbm(p + vec2(0.0, t * 0.22)),
    fbm(p + vec2(5.2, 1.3) - vec2(t * 0.18, 0.0))
  );
  vec2 r = vec2(
    fbm(p + q * 2.2 + vec2(1.7, 9.2) + vec2(t * 0.12, -t * 0.15)),
    fbm(p + q * 2.2 + vec2(8.3, 2.8) + vec2(-t * 0.14, t * 0.1))
  );
  float h = fbm(p + r * 2.4);

  // high-frequency contour rings trace film thickness iso-lines
  float phase = h * u_bands.x + q.x * 2.0 - t * 0.35;
  float ring = 0.5 + 0.5 * sin(phase * 6.28318);
  float ridge = pow(ring, 2.2);
  // sharp dark border where oil meniscus meets water
  float edge = exp(-pow(abs(ring - 0.5), 2.0) / 0.012);

  // spectral dispersion walks rapidly across each oil contour
  vec3 pal1 = sk_vivid(sk_palette(u_hue.x + h * 2.2 + r.x * 0.6), u_sat.x);
  vec3 pal2 = sk_vivid(sk_palette(u_hue.x + h * 2.2 + 0.38 + q.y * 0.5), u_sat.x);
  vec3 oil = mix(pal1, pal2, ring);

  vec3 col = mix(vec3(0.01, 0.012, 0.018), vec3(0.95, 0.945, 0.935), u_tone.x);
  // light: cream/silver carrier with vivid oil veins and dark meniscus outlines
  vec3 lightCol = mix(col, oil, ridge * 0.72) - vec3(0.42, 0.45, 0.5) * edge * 0.35;
  // dark: obsidian slick with luminous iridescent veins
  vec3 darkCol = col + oil * ridge * 0.68 + pal2 * edge * 0.25;
  col = mix(darkCol, lightCol, u_tone.x);

  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.5), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.15)
    * mix(0.4, -0.3, u_tone.x);
  o_color = vec4(col, 1.0);
}
`,
};
