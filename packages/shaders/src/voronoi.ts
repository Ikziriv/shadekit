import type { ShaderDefinition } from '@shadekit/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';

export const voronoi: ShaderDefinition = {
  name: 'voronoi',
  uniforms: {
    speed: { size: 1, default: 0.4 },
    scale: { size: 1, default: 4.0 },
    color: { size: 3, default: [0.5, 0.6, 0.9] },
  },
  wgsl: /* wgsl */ `
${WGSL_INTERACT}

fn vhash(p: vec2f) -> vec2f {
  return fract(sin(vec2f(dot(p, vec2f(127.1, 311.7)), dot(p, vec2f(269.5, 183.3)))) * 43758.5453);
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  let t = uni.time.x * uni.speed.x;
  let m = vec2f(uni.mouse.x * aspect, uni.mouse.y) * uni.scale.x;
  var p = uv * uni.scale.x;
  p = sk_bend(p, m, uni.pointer.xy * uni.scale.x * vec2f(aspect, 1.0), 0.15);

  let id = floor(p);
  var f1 = 8.0;
  var f2 = 8.0;
  for (var j = -1; j <= 1; j++) {
    for (var i = -1; i <= 1; i++) {
      let off = vec2f(f32(i), f32(j));
      let h = vhash(id + off);
      let pt = off + 0.5 + 0.4 * sin(t * 2.0 + 6.2831 * h) - fract(p);
      let d = dot(pt, pt);
      f2 = min(f2, max(d, f1));
      f1 = min(f1, d);
    }
  }
  let edge = 1.0 - smoothstep(0.0, 0.12, f2 - f1);
  let glow = exp(-f1 * 4.0);
  let hover = 1.0 - smoothstep(0.0, uni.scale.x * 0.9, distance(m, p));

  var col = vec3f(0.02, 0.02, 0.03);
  col += uni.color.xyz * glow * 0.5;
  col += uni.color.xyz * edge * (0.5 + hover * 0.5);
  col += uni.color.xyz * sk_pulse(
    uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.8, 0.12,
  ) * 0.4;
  return vec4f(col, 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_INTERACT}

vec2 vhash(vec2 p) {
  return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  float t = u_time.x * u_speed.x;
  vec2 m = vec2(u_mouse.x * aspect, u_mouse.y) * u_scale.x;
  vec2 p = uv * u_scale.x;
  p = sk_bend(p, m, u_pointer.xy * u_scale.x * vec2(aspect, 1.0), 0.15);

  vec2 id = floor(p);
  float f1 = 8.0;
  float f2 = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 off = vec2(float(i), float(j));
      vec2 h = vhash(id + off);
      vec2 pt = off + 0.5 + 0.4 * sin(t * 2.0 + 6.2831 * h) - fract(p);
      float d = dot(pt, pt);
      f2 = min(f2, max(d, f1));
      f1 = min(f1, d);
    }
  }
  float edge = 1.0 - smoothstep(0.0, 0.12, f2 - f1);
  float glow = exp(-f1 * 4.0);
  float hover = 1.0 - smoothstep(0.0, u_scale.x * 0.9, distance(m, p));

  vec3 col = vec3(0.02, 0.02, 0.03);
  col += u_color.xyz * glow * 0.5;
  col += u_color.xyz * edge * (0.5 + hover * 0.5);
  col += u_color.xyz * sk_pulse(
    uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.8, 0.12
  ) * 0.4;
  o_color = vec4(col, 1.0);
}
`,
};
