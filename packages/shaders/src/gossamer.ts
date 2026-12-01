import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const gossamer: ShaderDefinition = {
  name: 'gossamer',
  uniforms: {
    speed: { size: 1, default: 0.4 },
    hue: { size: 1, default: 0.0 },
    sat: { size: 1, default: 0.9 },
    tone: { size: 1, default: 0.92 },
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
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.04);
  uv.y += uni.scroll.x * 0.2;
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.15 * uni.pointer.z;
  let mid = 0.5 * aspect;

  var col = mix(vec3f(0.012, 0.012, 0.018), vec3f(0.94, 0.945, 0.95), uni.tone.x);
  for (var i = 0; i < 3; i++) {
    let fi = f32(i);
    let sway = fbm(vec2f(uv.x * (0.9 + fi * 0.3), t * (0.2 + fi * 0.06) + fi * 7.0)) - 0.5;
    let cy = 0.5 + (fi - 1.0) * 0.16 + sway * 0.35 + (uv.x - mid) * (fi - 1.0) * 0.22 - m.y;
    let d = uv.y - cy;
    let w = 0.02 + fi * 0.008;
    let eps = w * 0.9;
    // chromatic dispersion: fringe sampled at per-channel offsets along the normal
    let fr = vec3f(
      exp(-(d - eps) * (d - eps) / (w * w)),
      exp(-d * d / (w * w)),
      exp(-(d + eps) * (d + eps) / (w * w)),
    );
    let spine = exp(-d * d / (w * w * 0.25));
    let hue = uv.x * 0.4 + fi * 0.25 + uni.hue.x + t * 0.02;
    let pal = sk_vivid(sk_palette(hue), uni.sat.x);
    // dark theme: additive colored glow; light theme: subtractive inked fringe
    col += mix(pal * fr * 0.55, -(vec3f(1.0) - pal) * fr.y * 0.55, uni.tone.x);
    // spine: bright core on dark, thin ink line on light
    col += mix(vec3f(spine * 0.3), vec3f(-spine * 0.4), uni.tone.x);
  }
  let pal = sk_vivid(sk_palette(uni.hue.x + 0.5), uni.sat.x);
  col += pal * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.8, 0.12)
    * mix(0.4, -0.35, uni.tone.x);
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.04);
  uv.y += u_scroll.x * 0.2;
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.15 * u_pointer.z;
  float mid = 0.5 * aspect;

  vec3 col = mix(vec3(0.012, 0.012, 0.018), vec3(0.94, 0.945, 0.95), u_tone.x);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float sway = fbm(vec2(uv.x * (0.9 + fi * 0.3), t * (0.2 + fi * 0.06) + fi * 7.0)) - 0.5;
    float cy = 0.5 + (fi - 1.0) * 0.16 + sway * 0.35 + (uv.x - mid) * (fi - 1.0) * 0.22 - m.y;
    float d = uv.y - cy;
    float w = 0.02 + fi * 0.008;
    float eps = w * 0.9;
    // chromatic dispersion: fringe sampled at per-channel offsets along the normal
    vec3 fr = vec3(
      exp(-(d - eps) * (d - eps) / (w * w)),
      exp(-d * d / (w * w)),
      exp(-(d + eps) * (d + eps) / (w * w))
    );
    float spine = exp(-d * d / (w * w * 0.25));
    float hue = uv.x * 0.4 + fi * 0.25 + u_hue.x + t * 0.02;
    vec3 pal = sk_vivid(sk_palette(hue), u_sat.x);
    // dark theme: additive colored glow; light theme: subtractive inked fringe
    col += mix(pal * fr * 0.55, -(vec3(1.0) - pal) * fr.y * 0.55, u_tone.x);
    // spine: bright core on dark, thin ink line on light
    col += mix(vec3(spine * 0.3), vec3(-spine * 0.4), u_tone.x);
  }
  vec3 pal = sk_vivid(sk_palette(u_hue.x + 0.5), u_sat.x);
  col += pal * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.8, 0.12)
    * mix(0.4, -0.35, u_tone.x);
  o_color = vec4(col, 1.0);
}
`,
};
