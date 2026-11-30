import type { ShaderDefinition } from '@shadekit/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';

export const grid: ShaderDefinition = {
  name: 'grid',
  uniforms: {
    speed: { size: 1, default: 1.0 },
    density: { size: 1, default: 26.0 },
    radius: { size: 1, default: 0.28 },
    color: { size: 3, default: [0.4, 1.0, 0.8] },
  },
  wgsl: /* wgsl */ `
${WGSL_INTERACT}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  let aspect = uni.resolution.x / uni.resolution.y;
  var uv = in.uv;
  uv.x *= aspect;
  let t = uni.time.x * uni.speed.x;
  let m = vec2f(uni.mouse.x * aspect, uni.mouse.y);

  let cell = uv * uni.density.x;
  let id = floor(cell);
  let gv = fract(cell) - 0.5;

  let wave = sin(t * 1.6 + id.x * 0.35 + id.y * 0.22) * 0.5 + 0.5;
  let hover = (1.0 - smoothstep(0.0, uni.radius.x * uni.density.x * 1.4, length(m * uni.density.x - id))) * uni.pointer.z;
  let ring = sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.9, 0.1);
  let size = 0.08 + wave * 0.16 + hover * 0.22 + ring * 0.25;
  let dot_ = (1.0 - smoothstep(size - 0.06, size, length(gv)));

  var col = vec3f(0.03, 0.035, 0.05);
  col += dot_ * mix(uni.color.xyz * 0.4, uni.color.xyz * 0.85, wave + hover);
  col += dot_ * hover * uni.color.xyz;
  col += dot_ * ring * uni.color.xyz * 0.5;
  return vec4f(col, 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_INTERACT}

void main() {
  float aspect = u_resolution.x / u_resolution.y;
  vec2 uv = v_uv;
  uv.x *= aspect;
  float t = u_time.x * u_speed.x;
  vec2 m = vec2(u_mouse.x * aspect, u_mouse.y);

  vec2 cell = uv * u_density.x;
  vec2 id = floor(cell);
  vec2 gv = fract(cell) - 0.5;

  float wave = sin(t * 1.6 + id.x * 0.35 + id.y * 0.22) * 0.5 + 0.5;
  float hover = (1.0 - smoothstep(0.0, u_radius.x * u_density.x * 1.4, length(m * u_density.x - id))) * u_pointer.z;
  float ring = sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.9, 0.1);
  float size = 0.08 + wave * 0.16 + hover * 0.22 + ring * 0.25;
  float dot_ = (1.0 - smoothstep(size - 0.06, size, length(gv)));

  vec3 col = vec3(0.03, 0.035, 0.05);
  col += dot_ * mix(u_color.xyz * 0.4, u_color.xyz * 0.85, wave + hover);
  col += dot_ * hover * u_color.xyz;
  col += dot_ * ring * u_color.xyz * 0.5;
  o_color = vec4(col, 1.0);
}
`,
};
