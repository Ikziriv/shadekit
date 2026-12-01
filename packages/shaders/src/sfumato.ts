import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';

/**
 * sfumato — anisotropic Gaussian mesh gradient with organic domain warp.
 * Inspired by editorial macro-blur photography: luminous base, sweeping
 * rotated color lobes with zero hard edges, and smooth perceptual mixing.
 */
export const sfumato: ShaderDefinition = {
  name: 'sfumato',
  uniforms: {
    speed: { size: 1, default: 0.24 },
    softness: { size: 1, default: 0.62 },
    warp: { size: 1, default: 0.36 },
    tone: { size: 1, default: 0.94 },
    colorA: { size: 3, default: [1.0, 0.56, 0.08] },
    colorB: { size: 3, default: [0.95, 0.06, 0.34] },
    colorC: { size: 3, default: [0.88, 0.72, 0.86] },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}

fn sk_lobe(uv: vec2f, center: vec2f, angle: f32, radii: vec2f) -> f32 {
  let d = uv - center;
  let ca = cos(angle);
  let sa = sin(angle);
  let r = vec2f(d.x * ca + d.y * sa, -d.x * sa + d.y * ca) / max(radii, vec2f(0.05));
  return exp(-dot(r, r));
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  let aspect = uni.resolution.x / uni.resolution.y;
  var uv = in.uv;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.06);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.22 * uni.pointer.z;

  // Low-frequency organic domain warp so lobes breathe like silk in air
  let w = vec2f(
    fbm(uv * 1.15 + vec2f(t * 0.11, -t * 0.08)),
    fbm(uv * 1.15 + vec2f(4.3, 2.1) + vec2f(-t * 0.09, t * 0.1)),
  ) - 0.5;
  let p = uv + w * uni.warp.x + vec2f(0.0, uni.scroll.x * 0.18);

  let s = max(uni.softness.x, 0.15);
  // Three rotated anisotropic Gaussian lobes + a warm highlight core
  let l1 = sk_lobe(
    p,
    vec2f(0.18 * aspect + 0.14 * sin(t * 0.41), 0.84 + 0.08 * cos(t * 0.37)) + m * 0.5,
    0.45 + 0.2 * sin(t * 0.23),
    vec2f(0.52, 0.36) * s,
  );
  let l2 = sk_lobe(
    p,
    vec2f(0.46 * aspect + 0.16 * cos(t * 0.33), 0.62 + 0.12 * sin(t * 0.29)) - m * 0.4,
    -0.68 + 0.18 * cos(t * 0.19),
    vec2f(0.38, 0.66) * s,
  );
  let l3 = sk_lobe(
    p,
    vec2f(0.84 * aspect + 0.12 * sin(t * 0.27 + 1.8), 0.38 + 0.14 * cos(t * 0.31)) + m * 0.35,
    0.85 + 0.15 * sin(t * 0.21),
    vec2f(0.58, 0.42) * s,
  );
  let l4 = sk_lobe(
    p,
    vec2f(0.58 * aspect + 0.12 * cos(t * 0.36 + 3.1), 0.22 + 0.1 * sin(t * 0.25)),
    -0.32,
    vec2f(0.54, 0.34) * s,
  );

  // Light editorial porcelain vs dark obsidian studio canvas
  let lightBase = vec3f(0.985, 0.945, 0.955);
  let darkBase = vec3f(0.018, 0.015, 0.025);
  let base = mix(darkBase, lightBase, uni.tone.x);

  // Warm cream-gold secondary tint derived from colorA + colorC
  let warmCream = mix(uni.colorA.xyz, vec3f(1.0, 0.94, 0.78), 0.55);

  // Light mode: soft subtractive/pigment blend; dark mode: luminous atmospheric glow
  var lightCol = mix(base, uni.colorC.xyz, clamp(l3 * 0.92, 0.0, 1.0));
  lightCol = mix(lightCol, warmCream, clamp(l4 * 0.78, 0.0, 1.0));
  lightCol = mix(lightCol, uni.colorA.xyz, clamp(l1 * 0.95, 0.0, 1.0));
  lightCol = mix(lightCol, uni.colorB.xyz, clamp(l2 * 0.94, 0.0, 1.0));

  let darkCol = darkBase
    + uni.colorC.xyz * l3 * 0.58
    + warmCream * l4 * 0.42
    + uni.colorA.xyz * l1 * 0.82
    + uni.colorB.xyz * l2 * 0.88;

  var col = mix(darkCol, lightCol, uni.tone.x);
  col += uni.colorB.xyz * sk_pulse(
    uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.8, 0.22,
  ) * mix(0.32, -0.22, uni.tone.x);

  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}

float sk_lobe(vec2 uv, vec2 center, float angle, vec2 radii) {
  vec2 d = uv - center;
  float ca = cos(angle);
  float sa = sin(angle);
  vec2 r = vec2(d.x * ca + d.y * sa, -d.x * sa + d.y * ca) / max(radii, vec2(0.05));
  return exp(-dot(r, r));
}

void main() {
  float aspect = u_resolution.x / u_resolution.y;
  vec2 uv = v_uv;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.06);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.22 * u_pointer.z;

  // Low-frequency organic domain warp so lobes breathe like silk in air
  vec2 w = vec2(
    fbm(uv * 1.15 + vec2(t * 0.11, -t * 0.08)),
    fbm(uv * 1.15 + vec2(4.3, 2.1) + vec2(-t * 0.09, t * 0.1))
  ) - 0.5;
  vec2 p = uv + w * u_warp.x + vec2(0.0, u_scroll.x * 0.18);

  float s = max(u_softness.x, 0.15);
  // Three rotated anisotropic Gaussian lobes + a warm highlight core
  float l1 = sk_lobe(
    p,
    vec2(0.18 * aspect + 0.14 * sin(t * 0.41), 0.84 + 0.08 * cos(t * 0.37)) + m * 0.5,
    0.45 + 0.2 * sin(t * 0.23),
    vec2(0.52, 0.36) * s
  );
  float l2 = sk_lobe(
    p,
    vec2(0.46 * aspect + 0.16 * cos(t * 0.33), 0.62 + 0.12 * sin(t * 0.29)) - m * 0.4,
    -0.68 + 0.18 * cos(t * 0.19),
    vec2(0.38, 0.66) * s
  );
  float l3 = sk_lobe(
    p,
    vec2(0.84 * aspect + 0.12 * sin(t * 0.27 + 1.8), 0.38 + 0.14 * cos(t * 0.31)) + m * 0.35,
    0.85 + 0.15 * sin(t * 0.21),
    vec2(0.58, 0.42) * s
  );
  float l4 = sk_lobe(
    p,
    vec2(0.58 * aspect + 0.12 * cos(t * 0.36 + 3.1), 0.22 + 0.1 * sin(t * 0.25)),
    -0.32,
    vec2(0.54, 0.34) * s
  );

  // Light editorial porcelain vs dark obsidian studio canvas
  vec3 lightBase = vec3(0.985, 0.945, 0.955);
  vec3 darkBase = vec3(0.018, 0.015, 0.025);
  vec3 base = mix(darkBase, lightBase, u_tone.x);

  // Warm cream-gold secondary tint derived from colorA + colorC
  vec3 warmCream = mix(u_colorA.xyz, vec3(1.0, 0.94, 0.78), 0.55);

  // Light mode: soft subtractive/pigment blend; dark mode: luminous atmospheric glow
  vec3 lightCol = mix(base, u_colorC.xyz, clamp(l3 * 0.92, 0.0, 1.0));
  lightCol = mix(lightCol, warmCream, clamp(l4 * 0.78, 0.0, 1.0));
  lightCol = mix(lightCol, u_colorA.xyz, clamp(l1 * 0.95, 0.0, 1.0));
  lightCol = mix(lightCol, u_colorB.xyz, clamp(l2 * 0.94, 0.0, 1.0));

  vec3 darkCol = darkBase
    + u_colorC.xyz * l3 * 0.58
    + warmCream * l4 * 0.42
    + u_colorA.xyz * l1 * 0.82
    + u_colorB.xyz * l2 * 0.88;

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  col += u_colorB.xyz * sk_pulse(
    uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.8, 0.22
  ) * mix(0.32, -0.22, u_tone.x);

  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
