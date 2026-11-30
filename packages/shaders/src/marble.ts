import type { ShaderDefinition } from '@shadekit/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';

export const marble: ShaderDefinition = {
  name: 'marble',
  uniforms: {
    speed: { size: 1, default: 0.25 },
    scale: { size: 1, default: 3.0 },
    color: { size: 3, default: [0.65, 0.6, 0.55] },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.08);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.3 * uni.pointer.z;

  let p = uv * uni.scale.x + m;
  let n = fbm(p + vec2f(t * 0.3, t * 0.15));
  let v = sin((uv.x + uv.y * 0.6) * 4.0 + n * 9.0);
  let vein = smoothstep(0.72, 0.98, abs(v));

  var col = mix(vec3f(0.03, 0.03, 0.04), uni.color.xyz, vein * 0.85 + n * 0.3);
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.08);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.3 * u_pointer.z;

  vec2 p = uv * u_scale.x + m;
  float n = fbm(p + vec2(t * 0.3, t * 0.15));
  float v = sin((uv.x + uv.y * 0.6) * 4.0 + n * 9.0);
  float vein = smoothstep(0.72, 0.98, abs(v));

  vec3 col = mix(vec3(0.03, 0.03, 0.04), u_color.xyz, vein * 0.85 + n * 0.3);
  o_color = vec4(col, 1.0);
}
`,
};
