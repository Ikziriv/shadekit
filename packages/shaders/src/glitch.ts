import type { ShaderDefinition } from '@shadekit/core';
import { WGSL_NOISE, GLSL_NOISE } from './lib/noise.js';

export const glitch: ShaderDefinition = {
  name: 'glitch',
  uniforms: {
    speed: { size: 1, default: 0.8 },
    intensity: { size: 1, default: 0.5 },
    scale: { size: 1, default: 4.0 },
    color: { size: 3, default: [0.7, 0.75, 0.85] },
  },
  wgsl: WGSL_NOISE + /* wgsl */ `
@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  let uv = in.uv;
  let t = uni.time.x * uni.speed.x;

  let boost = min(length(uni.pointer.xy), 1.2) + uni.pulse.z * 1.5;
  let band = floor(uv.y * 24.0);
  let tick = floor(t * 9.0);
  let shift = (hash(vec2f(band, tick)) - 0.5)
    * uni.intensity.x * 0.24 * (1.0 + boost)
    * step(0.68, hash(vec2f(band, tick + 13.0)))
    + uni.pointer.x * 0.05;

  let base = fbm(uv * uni.scale.x + vec2f(t * 0.3, 0.0));
  let vr = fbm((uv + vec2f(shift * 1.4, 0.0)) * uni.scale.x + vec2f(t * 0.3, 0.0));
  let vb = fbm((uv + vec2f(shift * 0.6, 0.0)) * uni.scale.x + vec2f(t * 0.3, 0.0));
  var col = vec3f(vr, base, vb) * uni.color.xyz;
  col += uni.color.xyz * abs(shift) * 3.0;

  let bars = 1.0 - smoothstep(0.0, 0.015, abs(fract(uv.y * 6.0 - t) - 0.5) * 0.2 - 0.08);
  col += uni.color.xyz * bars * uni.intensity.x * 0.1;
  return vec4f(col, 1.0);
}
`,
  glsl: GLSL_NOISE + /* glsl */ `
void main() {
  vec2 uv = v_uv;
  float t = u_time.x * u_speed.x;

  float boost = min(length(u_pointer.xy), 1.2) + u_pulse.z * 1.5;
  float band = floor(uv.y * 24.0);
  float tick = floor(t * 9.0);
  float shift = (hash(vec2(band, tick)) - 0.5)
    * u_intensity.x * 0.24 * (1.0 + boost)
    * step(0.68, hash(vec2(band, tick + 13.0)))
    + u_pointer.x * 0.05;

  float base = fbm(uv * u_scale.x + vec2(t * 0.3, 0.0));
  float vr = fbm((uv + vec2(shift * 1.4, 0.0)) * u_scale.x + vec2(t * 0.3, 0.0));
  float vb = fbm((uv + vec2(shift * 0.6, 0.0)) * u_scale.x + vec2(t * 0.3, 0.0));
  vec3 col = vec3(vr, base, vb) * u_color.xyz;
  col += u_color.xyz * abs(shift) * 3.0;

  float bars = 1.0 - smoothstep(0.0, 0.015, abs(fract(uv.y * 6.0 - t) - 0.5) * 0.2 - 0.08);
  col += u_color.xyz * bars * u_intensity.x * 0.1;
  o_color = vec4(col, 1.0);
}
`,
};
