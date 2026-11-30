import type { ShaderDefinition } from '@shadekit/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { WGSL_NOISE, GLSL_NOISE } from './lib/noise.js';

export const contour: ShaderDefinition = {
  name: 'contour',
  uniforms: {
    speed: { size: 1, default: 0.3 },
    scale: { size: 1, default: 2.5 },
    lines: { size: 1, default: 14.0 },
    color: { size: 3, default: [0.7, 0.72, 0.8] },
  },
  wgsl: WGSL_NOISE + WGSL_INTERACT + /* wgsl */ `
@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  uv.x *= uni.resolution.x / uni.resolution.y;
  let t = uni.time.x * uni.speed.x;

  let h = fbm(uv * uni.scale.x + vec2f(t * 0.15, -t * 0.1))
    + 0.3 * (1.0 - smoothstep(0.0, 0.5, distance(in.uv, uni.mouse.xy))) * uni.pointer.z
    + sk_pulse(in.uv, uni.pulse, 0.5, 0.08) * 0.35
    + uni.scroll.x * 0.5;
  let iso = fract(h * uni.lines.x);
  let d = min(iso, 1.0 - iso);
  let line = 1.0 - smoothstep(0.0, 0.045, d);

  var col = vec3f(0.02, 0.02, 0.03);
  col += uni.color.xyz * line * (0.35 + h * 0.4);
  col += uni.color.xyz * h * 0.08;
  return vec4f(col, 1.0);
}
`,
  glsl: GLSL_NOISE + GLSL_INTERACT + /* glsl */ `
void main() {
  vec2 uv = v_uv;
  uv.x *= u_resolution.x / u_resolution.y;
  float t = u_time.x * u_speed.x;

  float h = fbm(uv * u_scale.x + vec2(t * 0.15, -t * 0.1))
    + 0.3 * (1.0 - smoothstep(0.0, 0.5, distance(v_uv, u_mouse.xy))) * u_pointer.z
    + sk_pulse(v_uv, u_pulse, 0.5, 0.08) * 0.35
    + u_scroll.x * 0.5;
  float iso = fract(h * u_lines.x);
  float d = min(iso, 1.0 - iso);
  float line = 1.0 - smoothstep(0.0, 0.045, d);

  vec3 col = vec3(0.02, 0.02, 0.03);
  col += u_color.xyz * line * (0.35 + h * 0.4);
  col += u_color.xyz * h * 0.08;
  o_color = vec4(col, 1.0);
}
`,
};
