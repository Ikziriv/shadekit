import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const wash: ShaderDefinition = {
  name: 'wash',
  uniforms: {
    speed: { size: 1, default: 0.3 },
    hue: { size: 1, default: 0.0 },
    sat: { size: 1, default: 0.85 },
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
  let m = (uni.mouse.xy - 0.5) * 0.2 * uni.pointer.z;

  // diagonal wash coordinate + low-freq warp so bands drift organically
  var dd = uv.x * 0.55 - uv.y * 0.85 + m.x * 0.1;
  dd += (fbm(uv * 1.4 + vec2f(0.0, t * 0.15)) - 0.5) * 0.45;
  dd += uni.scroll.x * 0.15;

  var col = mix(vec3f(0.012, 0.012, 0.02), vec3f(0.95, 0.955, 0.96), uni.tone.x);
  // wide overlapping bands — the heavy blur is the look
  for (var i = 0; i < 5; i++) {
    let fi = f32(i);
    let pos = (fi - 2.0) * 0.34 + sin(t * (0.2 + fi * 0.05) + fi * 1.9) * 0.18;
    let d = dd - pos;
    let w = 0.13 + 0.04 * sin(fi * 2.3);
    let band = exp(-d * d / (w * w));
    let pal = sk_vivid(sk_palette(uni.hue.x + dd * 0.35 + fi * 0.14), uni.sat.x);
    // light: blend toward the saturated wash color; dark: additive streak
    col = mix(col + pal * band * 0.45,
              mix(col, mix(vec3f(1.0), pal, 0.9), band * 0.75),
              uni.tone.x);
  }
  let pal = sk_vivid(sk_palette(uni.hue.x + 0.5), uni.sat.x);
  col += pal * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.9, 0.25)
    * mix(0.3, -0.2, uni.tone.x);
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

  // diagonal wash coordinate + low-freq warp so bands drift organically
  float dd = uv.x * 0.55 - uv.y * 0.85 + m.x * 0.1;
  dd += (fbm(uv * 1.4 + vec2(0.0, t * 0.15)) - 0.5) * 0.45;
  dd += u_scroll.x * 0.15;

  vec3 col = mix(vec3(0.012, 0.012, 0.02), vec3(0.95, 0.955, 0.96), u_tone.x);
  // wide overlapping bands — the heavy blur is the look
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float pos = (fi - 2.0) * 0.34 + sin(t * (0.2 + fi * 0.05) + fi * 1.9) * 0.18;
    float d = dd - pos;
    float w = 0.13 + 0.04 * sin(fi * 2.3);
    float band = exp(-d * d / (w * w));
    vec3 pal = sk_vivid(sk_palette(u_hue.x + dd * 0.35 + fi * 0.14), u_sat.x);
    // light: blend toward the saturated wash color; dark: additive streak
    col = mix(col + pal * band * 0.45,
              mix(col, mix(vec3(1.0), pal, 0.9), band * 0.75),
              u_tone.x);
  }
  vec3 pal = sk_vivid(sk_palette(u_hue.x + 0.5), u_sat.x);
  col += pal * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.9, 0.25)
    * mix(0.3, -0.2, u_tone.x);
  o_color = vec4(col, 1.0);
}
`,
};
