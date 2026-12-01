import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const ribbon: ShaderDefinition = {
  name: 'ribbon',
  uniforms: {
    speed: { size: 1, default: 0.4 },
    hue: { size: 1, default: 0.0 },
    sat: { size: 1, default: 1.0 },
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
  uv.y += uni.scroll.x * 0.3;
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.2 * uni.pointer.z;

  var col = vec3f(0.006, 0.006, 0.01);
  for (var i = 0; i < 4; i++) {
    let fi = f32(i);
    let sway = fbm(vec2f(uv.x * (1.1 + fi * 0.35), t * (0.25 + fi * 0.07) + fi * 5.0)) - 0.5;
    let cy = 0.5 + (fi - 1.5) * 0.15 + sway * 0.4 - m.y;
    let d = abs(uv.y - cy);
    let w = 0.012 + fi * 0.005;
    let band = exp(-d * d / (w * w));
    let hue = uv.x * 0.55 + fi * 0.22 + t * 0.04 + uni.hue.x;
    let shimmer = 0.7 + 0.3 * sin(uv.x * 4.0 + t * (0.6 + fi * 0.2) + fi);
    col += sk_vivid(sk_palette(hue), uni.sat.x) * band * shimmer;
  }
  col += sk_vivid(sk_palette(uni.hue.x + 0.5), uni.sat.x)
    * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.8, 0.1) * 0.4;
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.06);
  uv.y += u_scroll.x * 0.3;
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.2 * u_pointer.z;

  vec3 col = vec3(0.006, 0.006, 0.01);
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float sway = fbm(vec2(uv.x * (1.1 + fi * 0.35), t * (0.25 + fi * 0.07) + fi * 5.0)) - 0.5;
    float cy = 0.5 + (fi - 1.5) * 0.15 + sway * 0.4 - m.y;
    float d = abs(uv.y - cy);
    float w = 0.012 + fi * 0.005;
    float band = exp(-d * d / (w * w));
    float hue = uv.x * 0.55 + fi * 0.22 + t * 0.04 + u_hue.x;
    float shimmer = 0.7 + 0.3 * sin(uv.x * 4.0 + t * (0.6 + fi * 0.2) + fi);
    col += sk_vivid(sk_palette(hue), u_sat.x) * band * shimmer;
  }
  col += sk_vivid(sk_palette(u_hue.x + 0.5), u_sat.x)
    * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.8, 0.1) * 0.4;
  o_color = vec4(col, 1.0);
}
`,
};
