import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';

export const liquid: ShaderDefinition = {
  name: 'liquid',
  uniforms: {
    speed: { size: 1, default: 0.3 },
    scale: { size: 1, default: 2.8 },
    color: { size: 3, default: [0.62, 0.65, 0.72] },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.1);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.4 * uni.pointer.z;

  let p = uv * uni.scale.x + m;
  let w1 = fbm(p + vec2f(t * 0.22, -t * 0.14));
  let w2 = fbm(p + vec2f(3.7, -1.9) - vec2f(t * 0.16));
  let n = fbm(p + vec2f(w1, w2) * 1.4);
  let band = sin(n * 7.0 + t * 0.5);
  let body = smoothstep(-0.6, 0.9, band);
  let spec = pow(abs(band), 14.0);

  var col = vec3f(0.015, 0.015, 0.022);
  col += uni.color.xyz * body * 0.35;
  col += vec3f(1.0) * spec * 0.9 * (0.6 + uni.pointer.z * 0.4);
  col += uni.color.xyz * sk_pulse(
    uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.9, 0.1,
  ) * 0.35;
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.1);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.4 * u_pointer.z;

  vec2 p = uv * u_scale.x + m;
  float w1 = fbm(p + vec2(t * 0.22, -t * 0.14));
  float w2 = fbm(p + vec2(3.7, -1.9) - vec2(t * 0.16));
  float n = fbm(p + vec2(w1, w2) * 1.4);
  float band = sin(n * 7.0 + t * 0.5);
  float body = smoothstep(-0.6, 0.9, band);
  float spec = pow(abs(band), 14.0);

  vec3 col = vec3(0.015, 0.015, 0.022);
  col += u_color.xyz * body * 0.35;
  col += vec3(1.0) * spec * 0.9 * (0.6 + u_pointer.z * 0.4);
  col += u_color.xyz * sk_pulse(
    uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.9, 0.1
  ) * 0.35;
  o_color = vec4(col, 1.0);
}
`,
};
