import type { ShaderDefinition } from '@shadekit/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';

export const ripple: ShaderDefinition = {
  name: 'ripple',
  uniforms: {
    speed: { size: 1, default: 0.6 },
    frequency: { size: 1, default: 24.0 },
    color: { size: 3, default: [0.3, 0.65, 0.85] },
  },
  wgsl: /* wgsl */ `
${WGSL_INTERACT}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  let aspect = uni.resolution.x / uni.resolution.y;
  var uv = in.uv;
  uv.x *= aspect;
  let t = uni.time.x * uni.speed.x;
  let hov = uni.pointer.z;
  let center = vec2f(0.5 * aspect + (uni.mouse.x - 0.5) * 0.4 * aspect * hov, 0.5 + (uni.mouse.y - 0.5) * 0.4 * hov);

  let d = length(uv - center);
  let wave = sin(d * uni.frequency.x - t * 3.5) * 0.5 + 0.5;
  let ring = smoothstep(0.55, 1.0, wave) * exp(-d * 1.9);

  var col = vec3f(0.015, 0.02, 0.03);
  col += ring * uni.color.xyz;
  col += exp(-d * 3.5) * uni.color.xyz * 0.12;
  col += uni.color.xyz * sk_pulse(
    uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.06,
  ) * 0.7;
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
  float hov = u_pointer.z;
  vec2 center = vec2(0.5 * aspect + (u_mouse.x - 0.5) * 0.4 * aspect * hov, 0.5 + (u_mouse.y - 0.5) * 0.4 * hov);

  float d = length(uv - center);
  float wave = sin(d * u_frequency.x - t * 3.5) * 0.5 + 0.5;
  float ring = smoothstep(0.55, 1.0, wave) * exp(-d * 1.9);

  vec3 col = vec3(0.015, 0.02, 0.03);
  col += ring * u_color.xyz;
  col += exp(-d * 3.5) * u_color.xyz * 0.12;
  col += u_color.xyz * sk_pulse(
    uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.06
  ) * 0.7;
  o_color = vec4(col, 1.0);
}
`,
};
