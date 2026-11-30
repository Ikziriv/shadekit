import type { ShaderDefinition } from '@shadekit/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';

export const beams: ShaderDefinition = {
  name: 'beams',
  uniforms: {
    speed: { size: 1, default: 0.35 },
    rays: { size: 1, default: 14.0 },
    color: { size: 3, default: [0.85, 0.7, 0.4] },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  let aspect = uni.resolution.x / uni.resolution.y;
  let t = uni.time.x * uni.speed.x;
  let mx = (uni.mouse.x - 0.5) * 0.5 * uni.pointer.z;

  let a = (in.uv.x - 0.5 - mx * 0.15 - uni.pointer.x * 0.04) * aspect;
  let y = 1.0 - in.uv.y;
  let ang = atan2(a, y + 0.3);

  let wobble = fbm(vec2f(ang * 2.0, t * 0.4)) * 2.5;
  let rays_ = sin(ang * uni.rays.x + wobble + t) * 0.5 + 0.5;
  let beam = smoothstep(0.35, 0.95, rays_) * exp(-y * 1.6);

  var col = vec3f(0.015, 0.015, 0.03);
  col += beam * uni.color.xyz;
  col += exp(-abs(a) * 2.5 - y * 2.0) * uni.color.xyz * 0.15;
  col += uni.color.xyz * sk_pulse(
    in.uv * vec2f(aspect, 1.0), uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.9, 0.1,
  ) * 0.35;
  return vec4f(col, 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}

void main() {
  float aspect = u_resolution.x / u_resolution.y;
  float t = u_time.x * u_speed.x;
  float mx = (u_mouse.x - 0.5) * 0.5 * u_pointer.z;

  float a = (v_uv.x - 0.5 - mx * 0.15 - u_pointer.x * 0.04) * aspect;
  float y = 1.0 - v_uv.y;
  float ang = atan(a, y + 0.3);

  float wobble = fbm(vec2(ang * 2.0, t * 0.4)) * 2.5;
  float rays_ = sin(ang * u_rays.x + wobble + t) * 0.5 + 0.5;
  float beam = smoothstep(0.35, 0.95, rays_) * exp(-y * 1.6);

  vec3 col = vec3(0.015, 0.015, 0.03);
  col += beam * u_color.xyz;
  col += exp(-abs(a) * 2.5 - y * 2.0) * u_color.xyz * 0.15;
  col += u_color.xyz * sk_pulse(
    v_uv * vec2(aspect, 1.0), u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.9, 0.1
  ) * 0.35;
  o_color = vec4(col, 1.0);
}
`,
};
