import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const aura: ShaderDefinition = {
  name: 'aura',
  uniforms: {
    speed: { size: 1, default: 0.35 },
    hue: { size: 1, default: 0.0 },
    sat: { size: 1, default: 0.7 },
    tone: { size: 1, default: 0.94 },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}
${WGSL_PALETTE}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.05);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * vec2f(aspect, 1.0) * uni.pointer.z;
  let mid = vec2f(0.5 * aspect, 0.5);

  var col = mix(vec3f(0.012, 0.012, 0.018), vec3f(0.95, 0.95, 0.96), uni.tone.x);
  for (var i = 0; i < 3; i++) {
    let fi = f32(i);
    let ang = t * (0.3 + fi * 0.13) + fi * 2.1;
    let wob = fbm(vec2f(ang * 0.5, fi * 3.7 + t * 0.1)) * 0.15;
    let c = mid + vec2f(cos(ang) * (0.3 + wob), sin(ang * 0.8 + fi) * 0.22) + m * 0.08;
    let d = distance(uv, c);
    let soft = exp(-d * d / 0.09);
    let pal = sk_vivid(sk_palette(uni.hue.x + fi * 0.22 + t * 0.02), uni.sat.x);
    // light theme: pastel wash toward white; dark theme: additive bloom
    let lightCol = mix(col, mix(vec3f(1.0), pal, 0.5), soft * 0.65);
    let darkCol = col + pal * soft * 0.45;
    col = mix(darkCol, lightCol, uni.tone.x);
  }
  let pal = sk_vivid(sk_palette(uni.hue.x + 0.45), uni.sat.x);
  col += pal * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.7, 0.2)
    * mix(0.3, -0.25, uni.tone.x);
  return vec4f(col, 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}
${GLSL_PALETTE}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.05);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * vec2(aspect, 1.0) * u_pointer.z;
  vec2 mid = vec2(0.5 * aspect, 0.5);

  vec3 col = mix(vec3(0.012, 0.012, 0.018), vec3(0.95, 0.95, 0.96), u_tone.x);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float ang = t * (0.3 + fi * 0.13) + fi * 2.1;
    float wob = fbm(vec2(ang * 0.5, fi * 3.7 + t * 0.1)) * 0.15;
    vec2 c = mid + vec2(cos(ang) * (0.3 + wob), sin(ang * 0.8 + fi) * 0.22) + m * 0.08;
    float d = distance(uv, c);
    float soft = exp(-d * d / 0.09);
    vec3 pal = sk_vivid(sk_palette(u_hue.x + fi * 0.22 + t * 0.02), u_sat.x);
    // light theme: pastel wash toward white; dark theme: additive bloom
    vec3 lightCol = mix(col, mix(vec3(1.0), pal, 0.5), soft * 0.65);
    vec3 darkCol = col + pal * soft * 0.45;
    col = mix(darkCol, lightCol, u_tone.x);
  }
  vec3 pal = sk_vivid(sk_palette(u_hue.x + 0.45), u_sat.x);
  col += pal * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.7, 0.2)
    * mix(0.3, -0.25, u_tone.x);
  o_color = vec4(col, 1.0);
}
`,
};
