import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const nova: ShaderDefinition = {
  name: 'nova',
  uniforms: {
    speed: { size: 1, default: 0.4 },
    rays: { size: 1, default: 10.0 },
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
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * vec2f(aspect, 1.0) * uni.pointer.z;

  // chromatic burst center trails the pointer
  let c = uv - vec2f(0.5 * aspect, 0.55) - m * 0.1;
  let r = length(c) + 0.001;
  let a = atan2(c.y, c.x);
  let flick = fbm(vec2f(a * 1.5 + t * 0.2, r * 3.0 - t * 0.4));
  let rays_ = sin(a * uni.rays.x + flick * 3.0 - log(r) * 3.5 - t * 1.3 + uni.pointer.x * 1.2);
  let band = smoothstep(0.15, 0.95, rays_) * exp(-r * 1.5);
  let hue = a / 6.2831 + r * 0.45 + uni.hue.x - uni.scroll.x * 0.2;

  var col = vec3f(0.008, 0.008, 0.014);
  col += sk_vivid(sk_palette(hue), uni.sat.x) * band * 0.9;
  col += sk_vivid(sk_palette(hue + 0.2), uni.sat.x) * exp(-r * 2.5) * 0.3;
  col += sk_vivid(sk_palette(hue + 0.5), uni.sat.x)
    * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.9, 0.1) * 0.4;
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
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * vec2(aspect, 1.0) * u_pointer.z;

  // chromatic burst center trails the pointer
  vec2 c = uv - vec2(0.5 * aspect, 0.55) - m * 0.1;
  float r = length(c) + 0.001;
  float a = atan(c.y, c.x);
  float flick = fbm(vec2(a * 1.5 + t * 0.2, r * 3.0 - t * 0.4));
  float rays_ = sin(a * u_rays.x + flick * 3.0 - log(r) * 3.5 - t * 1.3 + u_pointer.x * 1.2);
  float band = smoothstep(0.15, 0.95, rays_) * exp(-r * 1.5);
  float hue = a / 6.2831 + r * 0.45 + u_hue.x - u_scroll.x * 0.2;

  vec3 col = vec3(0.008, 0.008, 0.014);
  col += sk_vivid(sk_palette(hue), u_sat.x) * band * 0.9;
  col += sk_vivid(sk_palette(hue + 0.2), u_sat.x) * exp(-r * 2.5) * 0.3;
  col += sk_vivid(sk_palette(hue + 0.5), u_sat.x)
    * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.9, 0.1) * 0.4;
  o_color = vec4(col, 1.0);
}
`,
};
