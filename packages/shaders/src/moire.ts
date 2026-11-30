import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';

export const moire: ShaderDefinition = {
  name: 'moire',
  uniforms: {
    speed: { size: 1, default: 0.4 },
    density: { size: 1, default: 32.0 },
    color: { size: 3, default: [0.7, 0.72, 0.8] },
  },
  wgsl: /* wgsl */ `
${WGSL_INTERACT}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.05);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * vec2f(aspect, 1.0) * uni.pointer.z;

  // two concentric ring fields — the interference between them is the moiré
  let c1 = vec2f(0.5 * aspect, 0.5) + m * 0.1;
  let c2 = vec2f(0.5 * aspect, 0.5)
    + vec2f(sin(t * 0.4), cos(t * 0.55)) * 0.14
    + m * 0.05
    + uni.pulse.xy * vec2f(aspect, 1.0) * uni.pulse.z * 0.1;
  let d1 = distance(uv, c1) * uni.density.x - t * 0.8;
  let d2 = distance(uv, c2) * uni.density.x;

  let v = abs(fract(d1) - fract(d2));
  let band = 1.0 - smoothstep(0.0, 0.06, v);
  let fade = exp(-distance(uv, c1) * 0.9);

  var col = vec3f(0.015, 0.015, 0.02);
  col += uni.color.xyz * band * fade * 0.85;
  col += uni.color.xyz * exp(-distance(uv, c1) * 2.5) * 0.12;
  return vec4f(col, 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_INTERACT}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.05);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * vec2(aspect, 1.0) * u_pointer.z;

  // two concentric ring fields — the interference between them is the moiré
  vec2 c1 = vec2(0.5 * aspect, 0.5) + m * 0.1;
  vec2 c2 = vec2(0.5 * aspect, 0.5)
    + vec2(sin(t * 0.4), cos(t * 0.55)) * 0.14
    + m * 0.05
    + u_pulse.xy * vec2(aspect, 1.0) * u_pulse.z * 0.1;
  float d1 = distance(uv, c1) * u_density.x - t * 0.8;
  float d2 = distance(uv, c2) * u_density.x;

  float v = abs(fract(d1) - fract(d2));
  float band = 1.0 - smoothstep(0.0, 0.06, v);
  float fade = exp(-distance(uv, c1) * 0.9);

  vec3 col = vec3(0.015, 0.015, 0.02);
  col += u_color.xyz * band * fade * 0.85;
  col += u_color.xyz * exp(-distance(uv, c1) * 2.5) * 0.12;
  o_color = vec4(col, 1.0);
}
`,
};
