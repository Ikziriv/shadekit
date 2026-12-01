import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const borealis: ShaderDefinition = {
  name: 'borealis',
  uniforms: {
    speed: { size: 1, default: 0.35 },
    density: { size: 1, default: 1.0 },
    hue: { size: 1, default: 0.36 },
    sat: { size: 1, default: 0.9 },
    tone: { size: 1, default: 0.05 },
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
  let m = (uni.mouse.xy - 0.5) * 0.2 * uni.pointer.z;

  var glow = vec3f(0.0);
  var cover = 0.0;

  for (var i = 0; i < 3; i++) {
    let fi = f32(i);
    // sway grows toward the hem so the curtains swing like cloth
    let sway = (fbm(vec2f(in.uv.y * 0.9 - t * (0.1 + fi * 0.04) + fi * 3.7, fi * 5.3)) - 0.5)
      * (1.25 - in.uv.y) * 0.55;
    let cx = uv.x - (0.3 + fi * 0.28) * aspect - sway - m.x * (0.5 + fi * 0.3);
    // vertical ray striation, shimmering with height
    let striae = 0.45 + 0.55 * sin(uv.x * uni.density.x * 42.0 + fi * 13.0
      + fbm(vec2f(uv.x * 5.0, in.uv.y * 1.4 - t * 0.55 + fi * 2.0)) * 9.0);
    let body = exp(-cx * cx / (0.014 + fi * 0.008));
    // soft noisy top edge, fading hem near the bottom
    let edge = 0.66 + fi * 0.09
      + (fbm(vec2f(uv.x * 1.35 + fi * 9.0, t * 0.16)) - 0.5) * 0.3;
    let vert = smoothstep(0.04, 0.5, in.uv.y) * smoothstep(edge + 0.28, edge - 0.12, in.uv.y);
    let drape = body * (0.3 + 0.7 * striae) * vert;

    let dc = sk_vivid(sk_palette(uni.hue.x + (in.uv.y - 0.55) * 0.1 + fi * 0.04), uni.sat.x);
    let fc = sk_vivid(sk_palette(uni.hue.x + 0.24 + fi * 0.02), uni.sat.x);
    let tint = mix(dc, fc, smoothstep(edge - 0.4, edge + 0.12, in.uv.y));
    glow += tint * drape;
    cover += drape;
  }

  // sparse stars in the upper sky
  let star = step(0.9975, hash(floor(uv * vec2f(190.0, 110.0))))
    * smoothstep(0.35, 0.8, in.uv.y);

  let darkCol = vec3f(0.005, 0.008, 0.024)
    + glow * 0.6 + star * vec3f(0.7, 0.8, 0.95) * 0.5;
  let lightCol = mix(vec3f(0.97, 0.975, 0.985), glow / max(cover, 0.001),
    clamp(cover * 1.15, 0.0, 0.85));

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.45), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
    * mix(0.35, -0.25, uni.tone.x);
  col *= 1.0 + min(abs(uni.scroll.y), 1.0) * 0.25;
  col += fbm(in.uv * 160.0) * 0.015;
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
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
  vec2 m = (u_mouse.xy - 0.5) * 0.2 * u_pointer.z;

  vec3 glow = vec3(0.0);
  float cover = 0.0;

  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    // sway grows toward the hem so the curtains swing like cloth
    float sway = (fbm(vec2(v_uv.y * 0.9 - t * (0.1 + fi * 0.04) + fi * 3.7, fi * 5.3)) - 0.5)
      * (1.25 - v_uv.y) * 0.55;
    float cx = uv.x - (0.3 + fi * 0.28) * aspect - sway - m.x * (0.5 + fi * 0.3);
    // vertical ray striation, shimmering with height
    float striae = 0.45 + 0.55 * sin(uv.x * u_density.x * 42.0 + fi * 13.0
      + fbm(vec2(uv.x * 5.0, v_uv.y * 1.4 - t * 0.55 + fi * 2.0)) * 9.0);
    float body = exp(-cx * cx / (0.014 + fi * 0.008));
    // soft noisy top edge, fading hem near the bottom
    float edge = 0.66 + fi * 0.09
      + (fbm(vec2(uv.x * 1.35 + fi * 9.0, t * 0.16)) - 0.5) * 0.3;
    float vert = smoothstep(0.04, 0.5, v_uv.y) * smoothstep(edge + 0.28, edge - 0.12, v_uv.y);
    float drape = body * (0.3 + 0.7 * striae) * vert;

    vec3 dc = sk_vivid(sk_palette(u_hue.x + (v_uv.y - 0.55) * 0.1 + fi * 0.04), u_sat.x);
    vec3 fc = sk_vivid(sk_palette(u_hue.x + 0.24 + fi * 0.02), u_sat.x);
    vec3 tint = mix(dc, fc, smoothstep(edge - 0.4, edge + 0.12, v_uv.y));
    glow += tint * drape;
    cover += drape;
  }

  // sparse stars in the upper sky
  float star = step(0.9975, hash(floor(uv * vec2(190.0, 110.0))))
    * smoothstep(0.35, 0.8, v_uv.y);

  vec3 darkCol = vec3(0.005, 0.008, 0.024)
    + glow * 0.6 + star * vec3(0.7, 0.8, 0.95) * 0.5;
  vec3 lightCol = mix(vec3(0.97, 0.975, 0.985), glow / max(cover, 0.001),
    clamp(cover * 1.15, 0.0, 0.85));

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.45), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
    * mix(0.35, -0.25, u_tone.x);
  col *= 1.0 + min(abs(u_scroll.y), 1.0) * 0.25;
  col += fbm(v_uv * 160.0) * 0.015;
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
