import type { ShaderDefinition } from '@shadekit/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { WGSL_NOISE, GLSL_NOISE } from './lib/noise.js';

export const halftone: ShaderDefinition = {
  name: 'halftone',
  uniforms: {
    speed: { size: 1, default: 0.4 },
    density: { size: 1, default: 30.0 },
    color: { size: 3, default: [0.85, 0.85, 0.88] },
  },
  wgsl: WGSL_NOISE + WGSL_INTERACT + /* wgsl */ `
@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  let aspect = uni.resolution.x / uni.resolution.y;
  var uv = in.uv;
  uv.x *= aspect;
  let t = uni.time.x * uni.speed.x;

  let rot = 0.2618;
  let p = mat2x2f(cos(rot), -sin(rot), sin(rot), cos(rot)) * uv;
  let cell = p * uni.density.x;
  let gv = fract(cell) - 0.5;

  let lum = fbm(uv * 3.0 + vec2f(t * 0.4, -t * 0.2))
    + 0.35 * (1.0 - smoothstep(0.0, 0.45, distance(in.uv, uni.mouse.xy))) * uni.pointer.z
    + sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.8, 0.18) * 0.5;
  let r = clamp(lum, 0.0, 1.0) * 0.42;
  let dot_ = 1.0 - smoothstep(r - 0.06, r, length(gv));

  var col = vec3f(0.03, 0.03, 0.045);
  col += uni.color.xyz * dot_ * 0.9;
  return vec4f(col, 1.0);
}
`,
  glsl: GLSL_NOISE + GLSL_INTERACT + /* glsl */ `
void main() {
  float aspect = u_resolution.x / u_resolution.y;
  vec2 uv = v_uv;
  uv.x *= aspect;
  float t = u_time.x * u_speed.x;

  float rot = 0.2618;
  vec2 p = mat2(cos(rot), -sin(rot), sin(rot), cos(rot)) * uv;
  vec2 cell = p * u_density.x;
  vec2 gv = fract(cell) - 0.5;

  float lum = fbm(uv * 3.0 + vec2(t * 0.4, -t * 0.2))
    + 0.35 * (1.0 - smoothstep(0.0, 0.45, distance(v_uv, u_mouse.xy))) * u_pointer.z
    + sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.8, 0.18) * 0.5;
  float r = clamp(lum, 0.0, 1.0) * 0.42;
  float dot_ = 1.0 - smoothstep(r - 0.06, r, length(gv));

  vec3 col = vec3(0.03, 0.03, 0.045);
  col += u_color.xyz * dot_ * 0.9;
  o_color = vec4(col, 1.0);
}
`,
};
