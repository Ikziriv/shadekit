import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { WGSL_NOISE, GLSL_NOISE } from './lib/noise.js';

export const starfield: ShaderDefinition = {
  name: 'starfield',
  uniforms: {
    speed: { size: 1, default: 0.5 },
    density: { size: 1, default: 14.0 },
    color: { size: 3, default: [0.85, 0.88, 0.95] },
  },
  wgsl: WGSL_NOISE + WGSL_INTERACT + /* wgsl */ `
@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  let aspect = uni.resolution.x / uni.resolution.y;
  var uv = (in.uv - 0.5) * vec2f(aspect, 1.0);
  uv.x += (uni.mouse.x - 0.5) * 0.12 * uni.pointer.z;
  let t = uni.time.x * uni.speed.x;
  let stretch = 1.0 - min(abs(uni.scroll.y), 1.0) * 0.55;

  var col = vec3f(0.008, 0.008, 0.015);
  for (var i = 0; i < 3; i++) {
    let layer = f32(i);
    let depth = fract(layer * 0.333 + t * 0.12);
    let p = (uv + vec2f(0.0, uni.scroll.x * (0.25 + layer * 0.2)))
      * (uni.density.x + layer * 6.0) / max(depth, 0.15);
    let id = floor(p);
    let gv = (fract(p) - 0.5) * vec2f(1.0, stretch);
    let h = hash(id + layer * 17.0);
    let star = (1.0 - smoothstep(0.0, 0.08, length(gv))) * step(0.9, h) * depth;
    col += uni.color.xyz * star * (0.4 + h * 0.6);
  }
  let tw = vnoise(uv * 3.0 + t * 0.05);
  col += uni.color.xyz * tw * 0.04;
  let p = vec4f((uni.pulse.xy - 0.5) * vec2f(aspect, 1.0), uni.pulse.zw);
  col += uni.color.xyz * sk_pulse(uv, p, 1.1, 0.14) * 0.35;
  return vec4f(col, 1.0);
}
`,
  glsl: GLSL_NOISE + GLSL_INTERACT + /* glsl */ `
void main() {
  float aspect = u_resolution.x / u_resolution.y;
  vec2 uv = (v_uv - 0.5) * vec2(aspect, 1.0);
  uv.x += (u_mouse.x - 0.5) * 0.12 * u_pointer.z;
  float t = u_time.x * u_speed.x;
  float stretch = 1.0 - min(abs(u_scroll.y), 1.0) * 0.55;

  vec3 col = vec3(0.008, 0.008, 0.015);
  for (int i = 0; i < 3; i++) {
    float layer = float(i);
    float depth = fract(layer * 0.333 + t * 0.12);
    vec2 p = (uv + vec2(0.0, u_scroll.x * (0.25 + layer * 0.2)))
      * (u_density.x + layer * 6.0) / max(depth, 0.15);
    vec2 id = floor(p);
    vec2 gv = (fract(p) - 0.5) * vec2(1.0, stretch);
    float h = hash(id + layer * 17.0);
    float star = (1.0 - smoothstep(0.0, 0.08, length(gv))) * step(0.9, h) * depth;
    col += u_color.xyz * star * (0.4 + h * 0.6);
  }
  float tw = vnoise(uv * 3.0 + t * 0.05);
  col += u_color.xyz * tw * 0.04;
  vec4 p = vec4((u_pulse.xy - 0.5) * vec2(aspect, 1.0), u_pulse.zw);
  col += u_color.xyz * sk_pulse(uv, p, 1.1, 0.14) * 0.35;
  o_color = vec4(col, 1.0);
}
`,
};
