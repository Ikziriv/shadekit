import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';

export const silk: ShaderDefinition = {
  name: 'silk',
  uniforms: {
    speed: { size: 1, default: 0.35 },
    scale: { size: 1, default: 2.2 },
    color: { size: 3, default: [0.65, 0.6, 0.75] },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.06);
  uv.y += uni.scroll.x * 0.4;
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.25 * uni.pointer.z;

  let p = uv * uni.scale.x;
  let q = vec2f(
    fbm(p + vec2f(t * 0.18, -t * 0.1)),
    fbm(p + vec2f(5.2, 1.3) - vec2f(t * 0.12)),
  );
  let w = fbm(p + q * 1.5 + vec2f(-t * 0.08, t * 0.06));
  let fold = sin(p.x * 1.7 + q.y * 4.0 + w * 5.0 + m.x * 2.5) * 0.5 + 0.5;
  let sheen = pow(fold, 4.0);

  var col = vec3f(0.015, 0.015, 0.025);
  col += uni.color.xyz * (fold * fold * 0.45 + w * 0.3);
  col += uni.color.xyz * sheen * 0.5;
  col += uni.color.xyz * sk_pulse(
    uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.8, 0.15,
  ) * 0.3;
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.06);
  uv.y += u_scroll.x * 0.4;
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.25 * u_pointer.z;

  vec2 p = uv * u_scale.x;
  vec2 q = vec2(
    fbm(p + vec2(t * 0.18, -t * 0.1)),
    fbm(p + vec2(5.2, 1.3) - vec2(t * 0.12))
  );
  float w = fbm(p + q * 1.5 + vec2(-t * 0.08, t * 0.06));
  float fold = sin(p.x * 1.7 + q.y * 4.0 + w * 5.0 + m.x * 2.5) * 0.5 + 0.5;
  float sheen = pow(fold, 4.0);

  vec3 col = vec3(0.015, 0.015, 0.025);
  col += u_color.xyz * (fold * fold * 0.45 + w * 0.3);
  col += u_color.xyz * sheen * 0.5;
  col += u_color.xyz * sk_pulse(
    uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.8, 0.15
  ) * 0.3;
  o_color = vec4(col, 1.0);
}
`,
};
