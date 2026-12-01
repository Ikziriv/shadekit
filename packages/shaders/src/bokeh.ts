import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const bokeh: ShaderDefinition = {
  name: 'bokeh',
  uniforms: {
    speed: { size: 1, default: 0.3 },
    hue: { size: 1, default: 0.0 },
    sat: { size: 1, default: 0.8 },
    tone: { size: 1, default: 0.92 },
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
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.04);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * vec2f(aspect, 1.0) * uni.pointer.z;

  var col = mix(vec3f(0.012, 0.012, 0.02), vec3f(0.95, 0.95, 0.965), uni.tone.x);
  for (var i = 0; i < 12; i++) {
    let fi = f32(i);
    let depth = 0.35 + 0.65 * hash(vec2f(fi, 7.3));
    let base = vec2f(hash(vec2f(fi, 3.1)) * aspect, hash(vec2f(fi, 9.7)));
    let drift = vec2f(
      cos(t * (0.15 + depth * 0.2) + fi * 1.3),
      sin(t * (0.12 + depth * 0.25) + fi * 2.1),
    ) * 0.22;
    let c = base + drift - m * depth * 0.3 + vec2f(0.0, uni.scroll.x * 0.25 * depth);
    let r = mix(0.06, 0.17, hash(vec2f(fi, 13.7))) * depth;
    let soft = r * (1.5 - depth * 0.5); // far orbs are blurrier
    let d = distance(uv, c);
    let disk = 1.0 - smoothstep(r - soft, r + soft, d);
    // thin chromatic rim at the defocus edge — cheap bokeh fringe
    let rim = exp(-(d - r) * (d - r) / (soft * soft * 0.35));
    let pal = sk_vivid(sk_palette(uni.hue.x + fi * 0.09 + depth * 0.2), uni.sat.x);
    // light: creamy wash toward white; dark: additive glow orb
    col = mix(col + pal * disk * 0.5,
              mix(col, mix(vec3f(1.0), pal, 0.55), disk * 0.6),
              uni.tone.x);
    col += pal * rim * 0.12 * mix(1.0, -0.5, uni.tone.x);
  }
  let pal = sk_vivid(sk_palette(uni.hue.x + 0.4), uni.sat.x);
  col += pal * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
    * mix(0.3, -0.2, uni.tone.x);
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.04);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * vec2(aspect, 1.0) * u_pointer.z;

  vec3 col = mix(vec3(0.012, 0.012, 0.02), vec3(0.95, 0.95, 0.965), u_tone.x);
  for (int i = 0; i < 12; i++) {
    float fi = float(i);
    float depth = 0.35 + 0.65 * hash(vec2(fi, 7.3));
    vec2 base = vec2(hash(vec2(fi, 3.1)) * aspect, hash(vec2(fi, 9.7)));
    vec2 drift = vec2(
      cos(t * (0.15 + depth * 0.2) + fi * 1.3),
      sin(t * (0.12 + depth * 0.25) + fi * 2.1)
    ) * 0.22;
    vec2 c = base + drift - m * depth * 0.3 + vec2(0.0, u_scroll.x * 0.25 * depth);
    float r = mix(0.06, 0.17, hash(vec2(fi, 13.7))) * depth;
    float soft = r * (1.5 - depth * 0.5); // far orbs are blurrier
    float d = distance(uv, c);
    float disk = 1.0 - smoothstep(r - soft, r + soft, d);
    // thin chromatic rim at the defocus edge — cheap bokeh fringe
    float rim = exp(-(d - r) * (d - r) / (soft * soft * 0.35));
    vec3 pal = sk_vivid(sk_palette(u_hue.x + fi * 0.09 + depth * 0.2), u_sat.x);
    // light: creamy wash toward white; dark: additive glow orb
    col = mix(col + pal * disk * 0.5,
              mix(col, mix(vec3(1.0), pal, 0.55), disk * 0.6),
              u_tone.x);
    col += pal * rim * 0.12 * mix(1.0, -0.5, u_tone.x);
  }
  vec3 pal = sk_vivid(sk_palette(u_hue.x + 0.4), u_sat.x);
  col += pal * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
    * mix(0.3, -0.2, u_tone.x);
  o_color = vec4(col, 1.0);
}
`,
};
