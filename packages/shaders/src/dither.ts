import type { ShaderDefinition } from '@shadekit/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';

export const dither: ShaderDefinition = {
  name: 'dither',
  uniforms: {
    speed: { size: 1, default: 0.3 },
    pixels: { size: 1, default: 4.0 },
    colorA: { size: 3, default: [0.05, 0.05, 0.1] },
    colorB: { size: 3, default: [0.75, 0.5, 0.85] },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  let t = uni.time.x * uni.speed.x;
  let cell = floor(in.uv * uni.resolution.xy / uni.pixels.x);
  let ix = i32(cell.x) & 3;
  let iy = i32(cell.y) & 3;
  var bayer = array<f32, 16>(
    0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0,
    3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0,
  );
  let threshold = bayer[iy * 4 + ix] / 16.0;

  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  let g = uv.y + fbm(uv * 2.0 + vec2f(t, -t * 0.4)) * 0.55 - 0.25
    + sk_glow(uv, sk_mouse(aspect), 0.35) * 0.35 * uni.pointer.z
    + sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.7, 0.2) * 0.45;

  let col = mix(uni.colorA.xyz, uni.colorB.xyz, step(threshold, g));
  return vec4f(col, 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}

void main() {
  float t = u_time.x * u_speed.x;
  vec2 cell = floor(v_uv * u_resolution.xy / u_pixels.x);
  int ix = int(cell.x) & 3;
  int iy = int(cell.y) & 3;
  float bayer[16] = float[16](
    0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0,
    3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0
  );
  float threshold = bayer[iy * 4 + ix] / 16.0;

  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  float g = uv.y + fbm(uv * 2.0 + vec2(t, -t * 0.4)) * 0.55 - 0.25
    + sk_glow(uv, sk_mouse(aspect), 0.35) * 0.35 * u_pointer.z
    + sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.7, 0.2) * 0.45;

  vec3 col = mix(u_colorA.xyz, u_colorB.xyz, step(threshold, g));
  o_color = vec4(col, 1.0);
}
`,
};
