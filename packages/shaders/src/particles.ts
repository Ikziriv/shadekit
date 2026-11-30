import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';

export const particles: ShaderDefinition = {
  name: 'particles',
  uniforms: {
    speed: { size: 1, default: 0.4 },
    density: { size: 1, default: 9.0 },
    color: { size: 3, default: [0.75, 0.78, 0.85] },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * vec2f(aspect, 1.0) * uni.pointer.z;

  var col = vec3f(0.008, 0.008, 0.014);
  for (var i = 0; i < 3; i++) {
    let fi = f32(i);
    var p = uv * uni.density.x * (0.8 + fi * 0.6);
    p.y += t * (0.25 + fi * 0.14) + uni.scroll.x * (0.5 + fi * 0.4);
    p.x += sin(t * 0.3 + fi * 2.1) * 0.4 - m.x * fi * 0.35;
    let id = floor(p);
    let gv = fract(p) - 0.5;
    let h = hash(id + fi * 31.0);
    let jit = vec2f(hash(id + fi * 7.1), hash(id + fi * 3.3)) - 0.5;
    let d = length(gv + jit * 0.6);
    let tw = 0.5 + 0.5 * sin(t * (1.0 + h * 2.0) + h * 6.2831);
    let dot_ = (1.0 - smoothstep(0.0, 0.05 + h * 0.05, d)) * step(0.72, h) * tw;
    col += uni.color.xyz * dot_ * (0.3 + fi * 0.22);
  }
  col += uni.color.xyz * sk_glow(uv, sk_mouse(aspect), 0.25) * 0.05 * uni.pointer.z;
  col += uni.color.xyz * sk_pulse(
    uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.9, 0.14,
  ) * 0.25;
  return vec4f(col, 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * vec2(aspect, 1.0) * u_pointer.z;

  vec3 col = vec3(0.008, 0.008, 0.014);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    vec2 p = uv * u_density.x * (0.8 + fi * 0.6);
    p.y += t * (0.25 + fi * 0.14) + u_scroll.x * (0.5 + fi * 0.4);
    p.x += sin(t * 0.3 + fi * 2.1) * 0.4 - m.x * fi * 0.35;
    vec2 id = floor(p);
    vec2 gv = fract(p) - 0.5;
    float h = hash(id + fi * 31.0);
    vec2 jit = vec2(hash(id + fi * 7.1), hash(id + fi * 3.3)) - 0.5;
    float d = length(gv + jit * 0.6);
    float tw = 0.5 + 0.5 * sin(t * (1.0 + h * 2.0) + h * 6.2831);
    float dot_ = (1.0 - smoothstep(0.0, 0.05 + h * 0.05, d)) * step(0.72, h) * tw;
    col += u_color.xyz * dot_ * (0.3 + fi * 0.22);
  }
  col += u_color.xyz * sk_glow(uv, sk_mouse(aspect), 0.25) * 0.05 * u_pointer.z;
  col += u_color.xyz * sk_pulse(
    uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.9, 0.14
  ) * 0.25;
  o_color = vec4(col, 1.0);
}
`,
};
