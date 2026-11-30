import type { ShaderDefinition } from '@shadekit/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';

export const nebula: ShaderDefinition = {
  name: 'nebula',
  uniforms: {
    speed: { size: 1, default: 0.5 },
    scale: { size: 1, default: 2.6 },
    tint: { size: 3, default: [0.4, 0.35, 0.75] },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv - 0.5;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  let mc = (uni.mouse.xy - 0.5) * vec2f(aspect, 1.0);
  uv = sk_bend(uv, mc, uni.pointer.xy * vec2f(aspect, 1.0), 0.06);
  let t = uni.time.x * uni.speed.x * 0.12;
  let m = (uni.mouse.xy - 0.5) * 0.4 * uni.pointer.z;
  let p = uv * uni.scale.x + m;

  let q = vec2f(fbm(p + t), fbm(p + vec2f(5.2, 1.3) - t));
  let r = vec2f(
    fbm(p + 2.0 * q + vec2f(1.7, 9.2)),
    fbm(p + 2.0 * q + vec2f(8.3, 2.8) + t * 0.6),
  );
  let f = fbm(p + 2.5 * r);

  var col = mix(vec3f(0.015, 0.015, 0.03), uni.tint.xyz * 0.4, smoothstep(0.0, 0.6, f));
  col = mix(col, uni.tint.xyz * 1.15, smoothstep(0.45, 0.95, f * f + r.y * 0.35));
  return vec4f(col, 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}

void main() {
  vec2 uv = v_uv - 0.5;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  vec2 mc = (u_mouse.xy - 0.5) * vec2(aspect, 1.0);
  uv = sk_bend(uv, mc, u_pointer.xy * vec2(aspect, 1.0), 0.06);
  float t = u_time.x * u_speed.x * 0.12;
  vec2 m = (u_mouse.xy - 0.5) * 0.4 * u_pointer.z;
  vec2 p = uv * u_scale.x + m;

  vec2 q = vec2(fbm(p + t), fbm(p + vec2(5.2, 1.3) - t));
  vec2 r = vec2(
    fbm(p + 2.0 * q + vec2(1.7, 9.2)),
    fbm(p + 2.0 * q + vec2(8.3, 2.8) + t * 0.6)
  );
  float f = fbm(p + 2.5 * r);

  vec3 col = mix(vec3(0.015, 0.015, 0.03), u_tint.xyz * 0.4, smoothstep(0.0, 0.6, f));
  col = mix(col, u_tint.xyz * 1.15, smoothstep(0.45, 0.95, f * f + r.y * 0.35));
  o_color = vec4(col, 1.0);
}
`,
};
