import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const sweep: ShaderDefinition = {
  name: 'sweep',
  uniforms: {
    speed: { size: 1, default: 0.45 },
    density: { size: 1, default: 5.0 },
    hue: { size: 1, default: 0.0 },
    sat: { size: 1, default: 0.85 },
    tone: { size: 1, default: 0.9 },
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
  let m = (uni.mouse.xy - 0.5) * 0.2 * uni.pointer.z;

  // diagonal streak coordinate + noise shear
  let dd = uv.x * 0.75 - uv.y * 0.65 + m.x * 0.15;
  let shear = fbm(vec2f(dd * 1.5, t * 0.2)) - 0.5;
  let pos = dd * uni.density.x + shear * 2.0 + t * 0.6;
  let eps = 0.35;
  // same dispersion trick as gossamer, on the streak bands
  let fr = vec3f(
    0.5 + 0.5 * sin(pos - eps),
    0.5 + 0.5 * sin(pos),
    0.5 + 0.5 * sin(pos + eps),
  );
  let band = pow(fr, vec3f(2.5));
  let hue = dd * 0.35 + uni.hue.x + uni.scroll.x * 0.2;
  let pal = sk_vivid(sk_palette(hue), uni.sat.x);

  var col = mix(vec3f(0.012, 0.012, 0.018), vec3f(0.94, 0.945, 0.95), uni.tone.x);
  // moving sheen highlight sweeping across the streaks
  let sheen = exp(-pow(fract(dd * 0.5 - t * 0.12) - 0.5, 2.0) * 24.0);
  col += mix(pal * band * 0.5, -(vec3f(1.0) - pal) * band * 0.4, uni.tone.x);
  col += mix(vec3f(sheen * 0.25), vec3f(-sheen * 0.2), uni.tone.x);
  let pal2 = sk_vivid(sk_palette(hue + 0.4), uni.sat.x);
  col += pal2 * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.8, 0.14)
    * mix(0.35, -0.3, uni.tone.x);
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.05);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.2 * u_pointer.z;

  // diagonal streak coordinate + noise shear
  float dd = uv.x * 0.75 - uv.y * 0.65 + m.x * 0.15;
  float shear = fbm(vec2(dd * 1.5, t * 0.2)) - 0.5;
  float pos = dd * u_density.x + shear * 2.0 + t * 0.6;
  float eps = 0.35;
  // same dispersion trick as gossamer, on the streak bands
  vec3 fr = vec3(
    0.5 + 0.5 * sin(pos - eps),
    0.5 + 0.5 * sin(pos),
    0.5 + 0.5 * sin(pos + eps)
  );
  vec3 band = pow(fr, vec3(2.5));
  float hue = dd * 0.35 + u_hue.x + u_scroll.x * 0.2;
  vec3 pal = sk_vivid(sk_palette(hue), u_sat.x);

  vec3 col = mix(vec3(0.012, 0.012, 0.018), vec3(0.94, 0.945, 0.95), u_tone.x);
  // moving sheen highlight sweeping across the streaks
  float sheen = exp(-pow(fract(dd * 0.5 - t * 0.12) - 0.5, 2.0) * 24.0);
  col += mix(pal * band * 0.5, -(vec3(1.0) - pal) * band * 0.4, u_tone.x);
  col += mix(vec3(sheen * 0.25), vec3(-sheen * 0.2), u_tone.x);
  vec3 pal2 = sk_vivid(sk_palette(hue + 0.4), u_sat.x);
  col += pal2 * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.8, 0.14)
    * mix(0.35, -0.3, u_tone.x);
  o_color = vec4(col, 1.0);
}
`,
};
