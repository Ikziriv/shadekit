import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const iridescent: ShaderDefinition = {
  name: 'iridescent',
  uniforms: {
    speed: { size: 1, default: 0.3 },
    scale: { size: 1, default: 3.0 },
    hue: { size: 1, default: 0.0 },
    sat: { size: 1, default: 0.85 },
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
  let m = (uni.mouse.xy - 0.5) * 0.35 * uni.pointer.z;

  // thin-film: a warped field modulates both hue and interference bands
  let p = uv * uni.scale.x + m;
  let warp = fbm(p + vec2f(t * 0.15, -t * 0.1));
  let n = fbm(p + vec2f(warp, warp * 0.6) * 1.2 + vec2f(-t * 0.07, t * 0.04));
  let film = sin(n * 14.0 + warp * 4.0 + t * 0.4);
  let sheen = smoothstep(-0.4, 1.0, film);
  let hue = n * 1.4 + warp * 0.5 + uni.hue.x + uni.scroll.x * 0.3;

  var col = vec3f(0.01, 0.01, 0.016);
  col += sk_vivid(sk_palette(hue), uni.sat.x) * sheen * 0.55;
  col += sk_vivid(sk_palette(hue + 0.15), uni.sat.x) * n * 0.15;
  col *= 1.0 + sk_glow(uv, sk_mouse(aspect), 0.3) * 0.25 * uni.pointer.z;
  col += sk_vivid(sk_palette(hue + 0.5), uni.sat.x)
    * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.8, 0.14) * 0.35;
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
  vec2 m = (u_mouse.xy - 0.5) * 0.35 * u_pointer.z;

  // thin-film: a warped field modulates both hue and interference bands
  vec2 p = uv * u_scale.x + m;
  float warp = fbm(p + vec2(t * 0.15, -t * 0.1));
  float n = fbm(p + vec2(warp, warp * 0.6) * 1.2 + vec2(-t * 0.07, t * 0.04));
  float film = sin(n * 14.0 + warp * 4.0 + t * 0.4);
  float sheen = smoothstep(-0.4, 1.0, film);
  float hue = n * 1.4 + warp * 0.5 + u_hue.x + u_scroll.x * 0.3;

  vec3 col = vec3(0.01, 0.01, 0.016);
  col += sk_vivid(sk_palette(hue), u_sat.x) * sheen * 0.55;
  col += sk_vivid(sk_palette(hue + 0.15), u_sat.x) * n * 0.15;
  col *= 1.0 + sk_glow(uv, sk_mouse(aspect), 0.3) * 0.25 * u_pointer.z;
  col += sk_vivid(sk_palette(hue + 0.5), u_sat.x)
    * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.8, 0.14) * 0.35;
  o_color = vec4(col, 1.0);
}
`,
};
