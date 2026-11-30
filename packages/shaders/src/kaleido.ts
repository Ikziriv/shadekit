import type { ShaderDefinition } from '@shadekit/core';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';

export const kaleido: ShaderDefinition = {
  name: 'kaleido',
  uniforms: {
    speed: { size: 1, default: 0.4 },
    segments: { size: 1, default: 8.0 },
    color: { size: 3, default: [0.75, 0.4, 0.8] },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv - 0.5;
  uv.x *= uni.resolution.x / uni.resolution.y;
  let t = uni.time.x * uni.speed.x;

  let a = atan2(uv.y, uv.x) + t * 0.15 + uni.pointer.x * 0.4;
  let r = length(uv) * (1.0 - uni.pulse.z * 0.18);
  let seg = 6.28318 / uni.segments.x;
  let k = abs(fract(a / seg) - 0.5) * seg;

  let p = vec2f(cos(k), sin(k)) * r * 3.5 + vec2f(t * 0.3, 0.0);
  let n = fbm(p + vec2f(fbm(p * 1.7), 0.0) * 1.5);

  var col = mix(vec3f(0.015, 0.015, 0.03), uni.color.xyz, smoothstep(0.3, 0.85, n));
  col += uni.color.xyz * smoothstep(0.85, 1.0, n) * 0.4;
  return vec4f(col * (1.0 - r * 0.55), 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}

void main() {
  vec2 uv = v_uv - 0.5;
  uv.x *= u_resolution.x / u_resolution.y;
  float t = u_time.x * u_speed.x;

  float a = atan(uv.y, uv.x) + t * 0.15 + u_pointer.x * 0.4;
  float r = length(uv) * (1.0 - u_pulse.z * 0.18);
  float seg = 6.28318 / u_segments.x;
  float k = abs(fract(a / seg) - 0.5) * seg;

  vec2 p = vec2(cos(k), sin(k)) * r * 3.5 + vec2(t * 0.3, 0.0);
  float n = fbm(p + vec2(fbm(p * 1.7), 0.0) * 1.5);

  vec3 col = mix(vec3(0.015, 0.015, 0.03), u_color.xyz, smoothstep(0.3, 0.85, n));
  col += u_color.xyz * smoothstep(0.85, 1.0, n) * 0.4;
  o_color = vec4(col * (1.0 - r * 0.55), 1.0);
}
`,
};
