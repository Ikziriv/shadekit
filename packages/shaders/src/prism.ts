import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';

export const prism: ShaderDefinition = {
  name: 'prism',
  uniforms: {
    speed: { size: 1, default: 0.35 },
    scale: { size: 1, default: 3.0 },
    spread: { size: 1, default: 1.0 },
    color: { size: 3, default: [0.6, 0.65, 0.8] },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.05);
  let t = uni.time.x * uni.speed.x;

  // chromatic dispersion: sample the boundary field at offset positions per channel
  let dv = vec2f(0.866, 0.5) * uni.spread.x * 0.035
    + (uni.mouse.xy - 0.5) * 0.03 * uni.pointer.z;
  let p = uv * uni.scale.x;
  let drift = vec2f(t * 0.18, -t * 0.12);
  let n0 = fbm(p + drift);
  let nr = fbm(p + drift + dv);
  let nb = fbm(p + drift - dv);

  let r = smoothstep(0.45, 0.55, nr);
  let g = smoothstep(0.45, 0.55, n0);
  let b = smoothstep(0.45, 0.55, nb);
  let band = 1.0 - smoothstep(0.0, 0.1, abs(n0 - 0.5));

  var col = vec3f(0.012, 0.012, 0.02);
  col += vec3f(r, g, b) * band;
  col += uni.color.xyz * g * 0.15;
  col += vec3f(r, g, b) * sk_pulse(
    uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.8, 0.12,
  ) * 0.4;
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.05);
  float t = u_time.x * u_speed.x;

  // chromatic dispersion: sample the boundary field at offset positions per channel
  vec2 dv = vec2(0.866, 0.5) * u_spread.x * 0.035
    + (u_mouse.xy - 0.5) * 0.03 * u_pointer.z;
  vec2 p = uv * u_scale.x;
  vec2 drift = vec2(t * 0.18, -t * 0.12);
  float n0 = fbm(p + drift);
  float nr = fbm(p + drift + dv);
  float nb = fbm(p + drift - dv);

  float r = smoothstep(0.45, 0.55, nr);
  float g = smoothstep(0.45, 0.55, n0);
  float b = smoothstep(0.45, 0.55, nb);
  float band = 1.0 - smoothstep(0.0, 0.1, abs(n0 - 0.5));

  vec3 col = vec3(0.012, 0.012, 0.02);
  col += vec3(r, g, b) * band;
  col += u_color.xyz * g * 0.15;
  col += vec3(r, g, b) * sk_pulse(
    uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.8, 0.12
  ) * 0.4;
  o_color = vec4(col, 1.0);
}
`,
};
