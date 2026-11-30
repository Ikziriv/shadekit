import type { ShaderDefinition } from '@shadekit/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';

export const gradient: ShaderDefinition = {
  name: 'gradient',
  uniforms: {
    speed: { size: 1, default: 0.4 },
    spread: { size: 1, default: 0.75 },
    colorA: { size: 3, default: [0.85, 0.3, 0.4] },
    colorB: { size: 3, default: [0.25, 0.5, 0.85] },
    colorC: { size: 3, default: [0.5, 0.35, 0.8] },
  },
  wgsl: /* wgsl */ `
${WGSL_INTERACT}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  let aspect = uni.resolution.x / uni.resolution.y;
  var uv = in.uv;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.07);
  let t = uni.time.x * uni.speed.x;
  let mx = uni.mouse.x * aspect;

  let b1 = vec2f(0.3 + 0.25 * sin(t * 0.7), 0.4 + 0.3 * cos(t * 0.5)) + vec2f(mx, uni.mouse.y) * 0.15 * uni.pointer.z;
  let b2 = vec2f(0.85 + 0.3 * cos(t * 0.4 + 2.0), 0.5 + 0.3 * sin(t * 0.8 + 1.0));
  let b3 = vec2f(0.55 + 0.35 * sin(t * 0.6 + 4.0), 0.85 + 0.2 * cos(t * 0.7));

  let s = uni.spread.x;
  let d1 = 1.0 - smoothstep(0.0, s, length(uv - b1));
  let d2 = 1.0 - smoothstep(0.0, s, length(uv - b2));
  let d3 = 1.0 - smoothstep(0.0, s, length(uv - b3));

  var col = vec3f(0.02, 0.02, 0.035);
  col = mix(col, uni.colorA.xyz, d1);
  col = mix(col, uni.colorB.xyz, d2);
  col = mix(col, uni.colorC.xyz, d3);
  col = mix(col, uni.colorB.xyz,
    sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.7, 0.3) * 0.4);
  return vec4f(col, 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_INTERACT}

void main() {
  float aspect = u_resolution.x / u_resolution.y;
  vec2 uv = v_uv;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.07);
  float t = u_time.x * u_speed.x;
  float mx = u_mouse.x * aspect;

  vec2 b1 = vec2(0.3 + 0.25 * sin(t * 0.7), 0.4 + 0.3 * cos(t * 0.5)) + vec2(mx, u_mouse.y) * 0.15 * u_pointer.z;
  vec2 b2 = vec2(0.85 + 0.3 * cos(t * 0.4 + 2.0), 0.5 + 0.3 * sin(t * 0.8 + 1.0));
  vec2 b3 = vec2(0.55 + 0.35 * sin(t * 0.6 + 4.0), 0.85 + 0.2 * cos(t * 0.7));

  float s = u_spread.x;
  float d1 = 1.0 - smoothstep(0.0, s, length(uv - b1));
  float d2 = 1.0 - smoothstep(0.0, s, length(uv - b2));
  float d3 = 1.0 - smoothstep(0.0, s, length(uv - b3));

  vec3 col = vec3(0.02, 0.02, 0.035);
  col = mix(col, u_colorA.xyz, d1);
  col = mix(col, u_colorB.xyz, d2);
  col = mix(col, u_colorC.xyz, d3);
  col = mix(col, u_colorB.xyz,
    sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.7, 0.3) * 0.4);
  o_color = vec4(col, 1.0);
}
`,
};
