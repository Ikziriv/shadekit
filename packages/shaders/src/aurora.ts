import type { ShaderDefinition } from '@shadekit/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';

export const aurora: ShaderDefinition = {
  name: 'aurora',
  uniforms: {
    speed: { size: 1, default: 0.35 },
    intensity: { size: 1, default: 1.0 },
    colors: { size: 3, default: [0.3, 0.9, 0.7] },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - vec2f(0.5, 0.5)) * 0.35 * uni.pointer.z;

  var col = vec3f(0.015, 0.017, 0.035);
  for (var i = 0; i < 3; i++) {
    let fi = f32(i);
    let band_y = uv.y
      + fbm(vec2f(uv.x * 1.6 + t * (0.3 + fi * 0.13), fi * 4.7 + t * 0.18)) * 0.85
      - 0.32 - fi * 0.16 - m.y;
    let band = (1.0 - smoothstep(0.0, 0.42, abs(band_y))) * smoothstep(-0.05, 0.4, uv.y);
    let hue = mix(uni.colors.xyz, vec3f(0.55, 0.35, 0.9), fi / 2.0 + fbm(vec2f(t * 0.2)) * 0.4);
    col += band * band * hue * 0.55;
  }

  col += uni.colors.xyz * sk_glow(uv, sk_mouse(aspect), 0.45) * 0.05 * uni.pointer.z;
  col += fbm(in.uv * 160.0) * 0.018;
  col *= uni.intensity.x * (1.0 + min(abs(uni.scroll.y), 1.0) * 0.35);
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
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - vec2(0.5)) * 0.35 * u_pointer.z;

  vec3 col = vec3(0.015, 0.017, 0.035);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float band_y = uv.y
      + fbm(vec2(uv.x * 1.6 + t * (0.3 + fi * 0.13), fi * 4.7 + t * 0.18)) * 0.85
      - 0.32 - fi * 0.16 - m.y;
    float band = (1.0 - smoothstep(0.0, 0.42, abs(band_y))) * smoothstep(-0.05, 0.4, uv.y);
    vec3 hue = mix(u_colors.xyz, vec3(0.55, 0.35, 0.9), fi / 2.0 + fbm(vec2(t * 0.2)) * 0.4);
    col += band * band * hue * 0.55;
  }

  col += u_colors.xyz * sk_glow(uv, sk_mouse(aspect), 0.45) * 0.05 * u_pointer.z;
  col += fbm(v_uv * 160.0) * 0.018;
  col *= u_intensity.x * (1.0 + min(abs(u_scroll.y), 1.0) * 0.35);
  o_color = vec4(col, 1.0);
}
`,
};
