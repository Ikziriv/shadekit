import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';

export const spiral: ShaderDefinition = {
  name: 'spiral',
  uniforms: {
    speed: { size: 1, default: 0.4 },
    arms: { size: 1, default: 4.0 },
    color: { size: 3, default: [0.7, 0.65, 0.85] },
  },
  wgsl: /* wgsl */ `
${WGSL_INTERACT}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * vec2f(aspect, 1.0) * uni.pointer.z;

  // vortex center trails the pointer slightly
  let c = uv - vec2f(0.5 * aspect, 0.5) - m * 0.08;
  let r = length(c) + 0.001;
  let a = atan2(c.y, c.x);
  let zoom = 1.0 - uni.pulse.z * 0.25;
  let s = sin(a * uni.arms.x + log(r / zoom) * 6.0 - t * 1.6 + uni.pointer.x * 1.5);

  let band = smoothstep(0.2, 0.95, s) * exp(-r * 1.6);
  let core = exp(-r * 3.0) * 0.35;
  let swirl = exp(-r * 1.1) * min(abs(uni.scroll.y), 1.0) * 0.2;

  var col = vec3f(0.012, 0.012, 0.02);
  col += uni.color.xyz * band * 0.8;
  col += uni.color.xyz * (core + swirl);
  return vec4f(col, 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_INTERACT}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * vec2(aspect, 1.0) * u_pointer.z;

  // vortex center trails the pointer slightly
  vec2 c = uv - vec2(0.5 * aspect, 0.5) - m * 0.08;
  float r = length(c) + 0.001;
  float a = atan(c.y, c.x);
  float zoom = 1.0 - u_pulse.z * 0.25;
  float s = sin(a * u_arms.x + log(r / zoom) * 6.0 - t * 1.6 + u_pointer.x * 1.5);

  float band = smoothstep(0.2, 0.95, s) * exp(-r * 1.6);
  float core = exp(-r * 3.0) * 0.35;
  float swirl = exp(-r * 1.1) * min(abs(u_scroll.y), 1.0) * 0.2;

  vec3 col = vec3(0.012, 0.012, 0.02);
  col += u_color.xyz * band * 0.8;
  col += u_color.xyz * (core + swirl);
  o_color = vec4(col, 1.0);
}
`,
};
