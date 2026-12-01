import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const meniscus: ShaderDefinition = {
  name: 'meniscus',
  uniforms: {
    speed: { size: 1, default: 0.2 },
    scale: { size: 1, default: 2.6 },
    tension: { size: 1, default: 1.0 },
    hue: { size: 1, default: 0.52 },
    sat: { size: 1, default: 0.9 },
    tone: { size: 1, default: 0.04 },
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
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.06);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.22 * uni.pointer.z;

  // Fluid advection field for surface-tension meniscus veins & oil lacunae
  let p = (uv - vec2f(0.5 * aspect, 0.5) - m) * uni.scale.x + vec2f(0.0, uni.scroll.x * 0.2);
  let q = vec2f(
    fbm(p * 0.9 + vec2f(t * 0.15, -t * 0.11)),
    fbm(p * 0.9 + vec2f(5.1, 2.7) + vec2f(-t * 0.13, t * 0.09)),
  );
  let r = fbm(p * 1.15 + q * 2.1 * uni.tension.x + vec2f(1.4, -t * 0.08));

  // Double-rimmed capillary meniscus boundaries where immiscible fluids separate
  let contour = abs(fract(r * 2.4 + q.x * 0.65) - 0.5);
  let vein = exp(-pow(contour / 0.045, 2.0));
  let halo = exp(-pow(contour / 0.14, 2.0)) * 0.42;

  // Dark suspended oil pockets vs luminous fluid channels
  let pocket = smoothstep(0.42, 0.58, r);
  let microDrop = exp(-pow((fbm(p * 3.8 + q * 1.5) - 0.68) / 0.04, 2.0));

  let palMain = sk_vivid(sk_palette(uni.hue.x + r * 0.25 + q.y * 0.12), uni.sat.x);
  let palAccent = sk_vivid(sk_palette(uni.hue.x + 0.16), uni.sat.x);

  // Dark mode: deep ink-black oil pockets with bioluminescent capillary rims
  let darkBase = vec3f(0.008, 0.008, 0.015);
  let darkCol = darkBase
    + palMain * (vein * 0.95 + halo * 0.55 + (1.0 - pocket) * 0.16)
    + palAccent * microDrop * 0.45
    + vec3f(0.5, 0.75, 0.85) * pow(vein, 3.0) * 0.35;

  // Light mode: crisp porcelain liquid with rich ink-stained meniscus veins
  let lightBase = vec3f(0.95, 0.955, 0.965);
  let lightCol = mix(lightBase, palMain * 0.6, clamp(vein * 0.85 + halo * 0.35, 0.0, 1.0))
    - vec3f(0.15) * pocket * 0.18
    - palAccent * microDrop * 0.22;

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.2), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.9, 0.18)
    * mix(0.4, -0.25, uni.tone.x);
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.06);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.22 * u_pointer.z;

  // Fluid advection field for surface-tension meniscus veins & oil lacunae
  vec2 p = (uv - vec2(0.5 * aspect, 0.5) - m) * u_scale.x + vec2(0.0, u_scroll.x * 0.2);
  vec2 q = vec2(
    fbm(p * 0.9 + vec2(t * 0.15, -t * 0.11)),
    fbm(p * 0.9 + vec2(5.1, 2.7) + vec2(-t * 0.13, t * 0.09))
  );
  float r = fbm(p * 1.15 + q * 2.1 * u_tension.x + vec2(1.4, -t * 0.08));

  // Double-rimmed capillary meniscus boundaries where immiscible fluids separate
  float contour = abs(fract(r * 2.4 + q.x * 0.65) - 0.5);
  float vein = exp(-pow(contour / 0.045, 2.0));
  float halo = exp(-pow(contour / 0.14, 2.0)) * 0.42;

  // Dark suspended oil pockets vs luminous fluid channels
  float pocket = smoothstep(0.42, 0.58, r);
  float microDrop = exp(-pow((fbm(p * 3.8 + q * 1.5) - 0.68) / 0.04, 2.0));

  vec3 palMain = sk_vivid(sk_palette(u_hue.x + r * 0.25 + q.y * 0.12), u_sat.x);
  vec3 palAccent = sk_vivid(sk_palette(u_hue.x + 0.16), u_sat.x);

  // Dark mode: deep ink-black oil pockets with bioluminescent capillary rims
  vec3 darkBase = vec3(0.008, 0.008, 0.015);
  vec3 darkCol = darkBase
    + palMain * (vein * 0.95 + halo * 0.55 + (1.0 - pocket) * 0.16)
    + palAccent * microDrop * 0.45
    + vec3(0.5, 0.75, 0.85) * pow(vein, 3.0) * 0.35;

  // Light mode: crisp porcelain liquid with rich ink-stained meniscus veins
  vec3 lightBase = vec3(0.95, 0.955, 0.965);
  vec3 lightCol = mix(lightBase, palMain * 0.6, clamp(vein * 0.85 + halo * 0.35, 0.0, 1.0))
    - vec3(0.15) * pocket * 0.18
    - palAccent * microDrop * 0.22;

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.2), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.9, 0.18)
    * mix(0.4, -0.25, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
