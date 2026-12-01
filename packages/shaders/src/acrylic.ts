import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const acrylic: ShaderDefinition = {
  name: 'acrylic',
  uniforms: {
    speed: { size: 1, default: 0.18 },
    scale: { size: 1, default: 1.45 },
    contrast: { size: 1, default: 1.0 },
    hue: { size: 1, default: 0.54 },
    sat: { size: 1, default: 0.92 },
    tone: { size: 1, default: 0.0 },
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
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.08);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.25 * uni.pointer.z;

  let p = (uv - vec2f(0.5 * aspect, 0.5) - m) * uni.scale.x;
  p.y += uni.scroll.x * 0.22;

  // three-stage viscous domain warp for folded acrylic paint interfaces
  let q = vec2f(
    fbm(p + vec2f(t * 0.14, -t * 0.1)),
    fbm(p + vec2f(5.2, 1.3) + vec2f(-t * 0.11, t * 0.09)),
  );
  let r = vec2f(
    fbm(p * 1.15 + q * 2.1 + vec2f(1.7, 9.2) + vec2f(t * 0.08, -t * 0.06)),
    fbm(p * 1.15 + q * 2.1 + vec2f(8.3, 2.8) + vec2f(-t * 0.07, t * 0.08)),
  );
  let f = fbm(p * 1.1 + r * 2.25);

  // signed fold coordinate: negative = obsidian void, positive = pigment pools
  let fold = (r.x - r.y) * 1.45 + (f - 0.48) * 0.9;
  let ridge = exp(-abs(fold) / max(0.035 / uni.contrast.x, 0.012));

  // complementary dual-pool palette: electric cyan/cerulean vs warm tangerine/coral
  let coolPool = sk_vivid(sk_palette(uni.hue.x + r.x * 0.14), uni.sat.x);
  let warmPool = sk_vivid(sk_palette(uni.hue.x + 0.48 + r.y * 0.16), uni.sat.x);
  let bleedMix = smoothstep(-0.18, 0.24, r.x - 0.45 + (q.y - 0.5) * 0.35);
  let pigment = mix(coolPool, warmPool, bleedMix);

  // deep obsidian chiaroscuro voids vs saturated paint body
  let bodyMask = smoothstep(-0.22 / uni.contrast.x, 0.22 / uni.contrast.x, fold);
  let streaks = smoothstep(0.32, 0.78, f);
  let paint = pigment * (0.42 + 0.72 * streaks) + mix(warmPool, vec3f(1.0), 0.3) * ridge * 0.55;

  let darkBg = vec3f(0.012, 0.014, 0.02);
  let lightBg = vec3f(0.955, 0.95, 0.942);
  let darkCol = mix(darkBg, paint, bodyMask) + warmPool * ridge * 0.22;
  let lightCol = mix(lightBg, mix(lightBg, pigment, 0.72), bodyMask) - vec3f(0.18) * ridge * 0.35;
  var col = mix(darkCol, lightCol, uni.tone.x);

  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.45), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.45, -0.3, uni.tone.x);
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.08);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.25 * u_pointer.z;

  vec2 p = (uv - vec2(0.5 * aspect, 0.5) - m) * u_scale.x;
  p.y += u_scroll.x * 0.22;

  // three-stage viscous domain warp for folded acrylic paint interfaces
  vec2 q = vec2(
    fbm(p + vec2(t * 0.14, -t * 0.1)),
    fbm(p + vec2(5.2, 1.3) + vec2(-t * 0.11, t * 0.09))
  );
  vec2 r = vec2(
    fbm(p * 1.15 + q * 2.1 + vec2(1.7, 9.2) + vec2(t * 0.08, -t * 0.06)),
    fbm(p * 1.15 + q * 2.1 + vec2(8.3, 2.8) + vec2(-t * 0.07, t * 0.08))
  );
  float f = fbm(p * 1.1 + r * 2.25);

  // signed fold coordinate: negative = obsidian void, positive = pigment pools
  float fold = (r.x - r.y) * 1.45 + (f - 0.48) * 0.9;
  float ridge = exp(-abs(fold) / max(0.035 / u_contrast.x, 0.012));

  // complementary dual-pool palette: electric cyan/cerulean vs warm tangerine/coral
  vec3 coolPool = sk_vivid(sk_palette(u_hue.x + r.x * 0.14), u_sat.x);
  vec3 warmPool = sk_vivid(sk_palette(u_hue.x + 0.48 + r.y * 0.16), u_sat.x);
  float bleedMix = smoothstep(-0.18, 0.24, r.x - 0.45 + (q.y - 0.5) * 0.35);
  vec3 pigment = mix(coolPool, warmPool, bleedMix);

  // deep obsidian chiaroscuro voids vs saturated paint body
  float bodyMask = smoothstep(-0.22 / u_contrast.x, 0.22 / u_contrast.x, fold);
  float streaks = smoothstep(0.32, 0.78, f);
  vec3 paint = pigment * (0.42 + 0.72 * streaks) + mix(warmPool, vec3(1.0), 0.3) * ridge * 0.55;

  vec3 darkBg = vec3(0.012, 0.014, 0.02);
  vec3 lightBg = vec3(0.955, 0.95, 0.942);
  vec3 darkCol = mix(darkBg, paint, bodyMask) + warmPool * ridge * 0.22;
  vec3 lightCol = mix(lightBg, mix(lightBg, pigment, 0.72), bodyMask) - vec3(0.18) * ridge * 0.35;
  vec3 col = mix(darkCol, lightCol, u_tone.x);

  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.45), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.45, -0.3, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
