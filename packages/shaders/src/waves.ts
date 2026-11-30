import type { ShaderDefinition } from '@shadekit/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';

export const waves: ShaderDefinition = {
  name: 'waves',
  uniforms: {
    speed: { size: 1, default: 0.5 },
    color: { size: 3, default: [0.3, 0.75, 0.9] },
  },
  wgsl: /* wgsl */ `
${WGSL_INTERACT}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  let t = uni.time.x * uni.speed.x;
  let my = (uni.mouse.y - 0.5) * 0.08 * uni.pointer.z;
  let amp = 0.055 * (1.0 + min(abs(uni.scroll.y), 1.0));
  let ring = sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.9, 0.08);

  var col = vec3f(0.02, 0.02, 0.04);
  for (var i = 0; i < 6; i++) {
    let fi = f32(i);
    let y = 0.18 + fi * 0.13
      + sin(uv.x * (2.0 + fi * 0.5) + t * (0.6 + fi * 0.17) + fi * 2.1) * amp
      - my;
    let d = 1.0 - smoothstep(0.0, 0.035, abs(uv.y - y));
    col += d * mix(uni.color.xyz * 0.55, uni.color.xyz, fi / 5.0) * 0.55 * (1.0 + ring);
  }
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
  float my = (u_mouse.y - 0.5) * 0.08 * u_pointer.z;
  float amp = 0.055 * (1.0 + min(abs(u_scroll.y), 1.0));
  float ring = sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.9, 0.08);

  vec3 col = vec3(0.02, 0.02, 0.04);
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float y = 0.18 + fi * 0.13
      + sin(uv.x * (2.0 + fi * 0.5) + t * (0.6 + fi * 0.17) + fi * 2.1) * amp
      - my;
    float d = 1.0 - smoothstep(0.0, 0.035, abs(uv.y - y));
    col += d * mix(u_color.xyz * 0.55, u_color.xyz, fi / 5.0) * 0.55 * (1.0 + ring);
  }
  o_color = vec4(col, 1.0);
}
`,
};
