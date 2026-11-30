import type { ShaderDefinition } from '@shadekit/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { WGSL_NOISE, GLSL_NOISE } from './lib/noise.js';

export const flowfield: ShaderDefinition = {
  name: 'flowfield',
  uniforms: {
    speed: { size: 1, default: 0.4 },
    scale: { size: 1, default: 3.0 },
    color: { size: 3, default: [0.6, 0.62, 0.72] },
  },
  wgsl: WGSL_NOISE + WGSL_INTERACT + /* wgsl */ `
@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.12);
  let t = uni.time.x * uni.speed.x;
  let p = uv * uni.scale.x;

  let warp = fbm(p + vec2f(t * 0.2, -t * 0.12));
  var col = vec3f(0.02, 0.02, 0.028);
  for (var i = 0; i < 5; i++) {
    let fi = f32(i);
    let band = uv.y * (2.2 + fi * 0.35)
      + warp * (1.4 + fi * 0.3)
      + sin(uv.x * (1.2 + fi * 0.2) + t * (0.5 + fi * 0.11)) * 0.35
      - fi * 0.55;
    let d = 1.0 - smoothstep(0.0, 0.04, abs(fract(band) - 0.5) * 0.35 - 0.1);
    col += uni.color.xyz * d * (0.16 + fi * 0.045);
  }
  col += uni.color.xyz * warp * 0.06;
  col += uni.color.xyz * sk_glow(uv, sk_mouse(aspect), 0.3) * 0.08 * uni.pointer.z;
  return vec4f(col, 1.0);
}
`,
  glsl: GLSL_NOISE + GLSL_INTERACT + /* glsl */ `
void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.12);
  float t = u_time.x * u_speed.x;
  vec2 p = uv * u_scale.x;

  float warp = fbm(p + vec2(t * 0.2, -t * 0.12));
  vec3 col = vec3(0.02, 0.02, 0.028);
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float band = uv.y * (2.2 + fi * 0.35)
      + warp * (1.4 + fi * 0.3)
      + sin(uv.x * (1.2 + fi * 0.2) + t * (0.5 + fi * 0.11)) * 0.35
      - fi * 0.55;
    float d = 1.0 - smoothstep(0.0, 0.04, abs(fract(band) - 0.5) * 0.35 - 0.1);
    col += u_color.xyz * d * (0.16 + fi * 0.045);
  }
  col += u_color.xyz * warp * 0.06;
  col += u_color.xyz * sk_glow(uv, sk_mouse(aspect), 0.3) * 0.08 * u_pointer.z;
  o_color = vec4(col, 1.0);
}
`,
};
