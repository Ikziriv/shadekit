import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

/**
 * chiffon — sheer layered silk-chiffon curtains with out-of-focus depth.
 * Sweeping translucent S-curve veils with warm-cool temperature shifts
 * and soft rim illumination along each fold crest.
 */
export const chiffon: ShaderDefinition = {
  name: 'chiffon',
  uniforms: {
    speed: { size: 1, default: 0.26 },
    drape: { size: 1, default: 1.35 },
    blur: { size: 1, default: 0.24 },
    hue: { size: 1, default: 0.94 },
    sat: { size: 1, default: 0.92 },
    tone: { size: 1, default: 0.93 },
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
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.055);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.2 * uni.pointer.z;

  let p = uv + m + vec2f(0.0, uni.scroll.x * 0.2);
  let n = fbm(p * 1.1 + vec2f(t * 0.12, -t * 0.09));

  let lightBase = vec3f(0.985, 0.96, 0.965);
  let darkBase = vec3f(0.015, 0.014, 0.024);
  var col = mix(darkBase, lightBase, uni.tone.x);

  let b = max(uni.blur.x, 0.04);
  // Four overlapping sheer chiffon veils at staggered angles and depth blurs
  for (var i = 0; i < 4; i++) {
    let fi = f32(i);
    let ang = 0.55 + fi * 0.34 + sin(t * 0.18 + fi * 1.4) * 0.08;
    let ca = cos(ang);
    let sa = sin(ang);
    let rot = vec2f(p.x * ca + p.y * sa, -p.x * sa + p.y * ca);

    let wave = sin(rot.y * uni.drape.x * (1.2 + fi * 0.22) + t * (0.3 + fi * 0.07) + n * 2.4 + fi * 1.7);
    let curve = rot.x - (0.38 * aspect + fi * 0.14) - wave * 0.26;

    // Soft-focus veil body + luminous fold crest
    let veilBlur = b * (0.85 + fi * 0.28);
    let veil = smoothstep(veilBlur, -veilBlur, curve);
    let crest = exp(-(curve * curve) / (veilBlur * veilBlur * 0.45));

    let layerHue = uni.hue.x + fi * 0.11 + rot.y * 0.12 + n * 0.08;
    let tint = sk_vivid(sk_palette(layerHue), uni.sat.x);
    let rim = mix(tint, vec3f(1.0, 0.95, 0.88), 0.55);

    let lightLayer = mix(tint, rim, crest * 0.45);
    let darkLayer = tint * (0.38 + 0.45 * veil) + rim * crest * 0.32;
    col = mix(
      col + darkLayer * veil * 0.48,
      mix(col, lightLayer, veil * (0.42 + 0.16 * crest)),
      uni.tone.x,
    );
  }

  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.35), uni.sat.x);
  col += pulseCol * sk_pulse(
    uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.82, 0.2,
  ) * mix(0.32, -0.22, uni.tone.x);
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.055);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.2 * u_pointer.z;

  vec2 p = uv + m + vec2(0.0, u_scroll.x * 0.2);
  float n = fbm(p * 1.1 + vec2(t * 0.12, -t * 0.09));

  vec3 lightBase = vec3(0.985, 0.96, 0.965);
  vec3 darkBase = vec3(0.015, 0.014, 0.024);
  vec3 col = mix(darkBase, lightBase, u_tone.x);

  float b = max(u_blur.x, 0.04);
  // Four overlapping sheer chiffon veils at staggered angles and depth blurs
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float ang = 0.55 + fi * 0.34 + sin(t * 0.18 + fi * 1.4) * 0.08;
    float ca = cos(ang);
    float sa = sin(ang);
    vec2 rot = vec2(p.x * ca + p.y * sa, -p.x * sa + p.y * ca);

    float wave = sin(rot.y * u_drape.x * (1.2 + fi * 0.22) + t * (0.3 + fi * 0.07) + n * 2.4 + fi * 1.7);
    float curve = rot.x - (0.38 * aspect + fi * 0.14) - wave * 0.26;

    // Soft-focus veil body + luminous fold crest
    float veilBlur = b * (0.85 + fi * 0.28);
    float veil = smoothstep(veilBlur, -veilBlur, curve);
    float crest = exp(-(curve * curve) / (veilBlur * veilBlur * 0.45));

    float layerHue = u_hue.x + fi * 0.11 + rot.y * 0.12 + n * 0.08;
    vec3 tint = sk_vivid(sk_palette(layerHue), u_sat.x);
    vec3 rim = mix(tint, vec3(1.0, 0.95, 0.88), 0.55);

    vec3 lightLayer = mix(tint, rim, crest * 0.45);
    vec3 darkLayer = tint * (0.38 + 0.45 * veil) + rim * crest * 0.32;
    col = mix(
      col + darkLayer * veil * 0.48,
      mix(col, lightLayer, veil * (0.42 + 0.16 * crest)),
      u_tone.x
    );
  }

  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.35), u_sat.x);
  col += pulseCol * sk_pulse(
    uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.82, 0.2
  ) * mix(0.32, -0.22, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
