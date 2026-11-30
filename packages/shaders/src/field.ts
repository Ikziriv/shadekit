import type { ShaderDefinition } from '@shadekit/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';

export const field: ShaderDefinition = {
  name: 'field',
  uniforms: {
    speed: { size: 1, default: 0.6 },
    color: { size: 3, default: [0.7, 0.8, 0.95] },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  uv.x *= uni.resolution.x / uni.resolution.y;
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.6 * uni.pointer.z;
  let aspect = uni.resolution.x / uni.resolution.y;

  var col = vec3f(0.01, 0.012, 0.025);
  for (var i = 0; i < 3; i++) {
    let fi = f32(i);
    let depth = (fi + 1.0) / 3.0;
    let p = uv * (7.0 + fi * 5.0)
      + vec2f(t * (0.25 + fi * 0.35), m.y * fi * 2.0)
      + vec2f(m.x * fi * 2.0, 0.0);
    let id = floor(p);
    let gv = fract(p) - 0.5;
    let h = hash(id + fi * 17.0);
    let off = vec2f(hash(id.yx + fi), hash(id + 3.7)) - 0.5;
    let star = (1.0 - smoothstep(0.0, 0.09, length(gv + off * 0.55))) * step(0.72, h);
    col += star * uni.color.xyz * depth * (0.4 + 0.6 * vnoise(id * 0.7 + t));
  }
  col += uni.color.xyz * sk_pulse(
    in.uv * vec2f(aspect, 1.0), uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.9, 0.12,
  ) * 0.3;
  return vec4f(col, 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}

void main() {
  float aspect = u_resolution.x / u_resolution.y;
  vec2 uv = v_uv;
  uv.x *= aspect;
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.6 * u_pointer.z;

  vec3 col = vec3(0.01, 0.012, 0.025);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float depth = (fi + 1.0) / 3.0;
    vec2 p = uv * (7.0 + fi * 5.0)
      + vec2(t * (0.25 + fi * 0.35), m.y * fi * 2.0)
      + vec2(m.x * fi * 2.0, 0.0);
    vec2 id = floor(p);
    vec2 gv = fract(p) - 0.5;
    float h = hash(id + fi * 17.0);
    vec2 off = vec2(hash(id.yx + fi), hash(id + 3.7)) - 0.5;
    float star = (1.0 - smoothstep(0.0, 0.09, length(gv + off * 0.55))) * step(0.72, h);
    col += star * u_color.xyz * depth * (0.4 + 0.6 * vnoise(id * 0.7 + t));
  }
  col += u_color.xyz * sk_pulse(
    v_uv * vec2(aspect, 1.0), u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.9, 0.12
  ) * 0.3;
  o_color = vec4(col, 1.0);
}
`,
};
