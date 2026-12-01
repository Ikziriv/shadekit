import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const glaze: ShaderDefinition = {
  name: 'glaze',
  uniforms: {
    speed: { size: 1, default: 0.26 },
    scale: { size: 1, default: 2.4 },
    folds: { size: 1, default: 9.0 },
    hue: { size: 1, default: 0.6 },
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
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.05);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.3 * uni.pointer.z;

  // folded silk relief: domain-warped fbm with finite-difference slope
  let p = (uv + vec2f(m.x, uni.scroll.x * 0.15)) * uni.scale.x;
  let w = vec2f(
    fbm(p + vec2f(t * 0.16, -t * 0.11)),
    fbm(p + vec2f(4.7, 1.9) - vec2f(t * 0.13, t * 0.09)),
  );
  let q = p + w * 1.6;
  let h = fbm(q);
  let eps = 0.02;
  let gx = fbm(q + vec2f(eps, 0.0)) - h;
  let gy = fbm(q + vec2f(0.0, eps)) - h;

  // directional fold lighting — ridges catch a thin chrome edge
  let lightDir = normalize(vec2f(0.72, 0.48));
  let facing = clamp(dot(normalize(vec2f(gx, gy) + vec2f(1e-4)), lightDir) * 0.5 + 0.5, 0.0, 1.0);
  let spec = pow(facing, 14.0);

  // thin-film interference swept across the fold relief
  let film = 0.5 + 0.5 * cos((h * uni.folds.x + w.x * 1.5 - t * 0.25) * 6.28318);
  let sheen = pow(film, 3.0) * (0.35 + 0.65 * spec);

  let hue = uni.hue.x + h * 0.55 + film * 0.2 + uni.scroll.x * 0.2;
  let pal = sk_vivid(sk_palette(hue), uni.sat.x);
  let pal2 = sk_vivid(sk_palette(hue + 0.13), uni.sat.x);

  var col = mix(vec3f(0.018, 0.019, 0.028), vec3f(0.96, 0.95, 0.94), uni.tone.x);
  // light: pearl glaze — pastel interference veils, white specular fold edges
  let lightCol = mix(col, mix(vec3f(1.0), pal, 0.5), 0.3 + h * 0.45)
    + (pal2 - 0.5) * film * 0.32
    + vec3f(1.0) * spec * 0.5;
  // dark: smoked chrome — deep base, glowing interference bands, silver ridges
  let darkCol = col + pal * h * 0.42 + pal2 * sheen * 0.5 + vec3f(0.88, 0.9, 0.98) * spec * 0.45;
  col = mix(darkCol, lightCol, uni.tone.x);

  col *= 1.0 + sk_glow(uv, sk_mouse(aspect), 0.3) * 0.28 * uni.pointer.z;
  col += pal2 * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.8, 0.15)
    * mix(0.3, -0.22, uni.tone.x);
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
  vec2 m = (u_mouse.xy - 0.5) * 0.3 * u_pointer.z;

  // folded silk relief: domain-warped fbm with finite-difference slope
  vec2 p = (uv + vec2(m.x, u_scroll.x * 0.15)) * u_scale.x;
  vec2 w = vec2(
    fbm(p + vec2(t * 0.16, -t * 0.11)),
    fbm(p + vec2(4.7, 1.9) - vec2(t * 0.13, t * 0.09))
  );
  vec2 q = p + w * 1.6;
  float h = fbm(q);
  float eps = 0.02;
  float gx = fbm(q + vec2(eps, 0.0)) - h;
  float gy = fbm(q + vec2(0.0, eps)) - h;

  // directional fold lighting — ridges catch a thin chrome edge
  vec2 lightDir = normalize(vec2(0.72, 0.48));
  float facing = clamp(dot(normalize(vec2(gx, gy) + vec2(1e-4)), lightDir) * 0.5 + 0.5, 0.0, 1.0);
  float spec = pow(facing, 14.0);

  // thin-film interference swept across the fold relief
  float film = 0.5 + 0.5 * cos((h * u_folds.x + w.x * 1.5 - t * 0.25) * 6.28318);
  float sheen = pow(film, 3.0) * (0.35 + 0.65 * spec);

  float hue = u_hue.x + h * 0.55 + film * 0.2 + u_scroll.x * 0.2;
  vec3 pal = sk_vivid(sk_palette(hue), u_sat.x);
  vec3 pal2 = sk_vivid(sk_palette(hue + 0.13), u_sat.x);

  vec3 col = mix(vec3(0.018, 0.019, 0.028), vec3(0.96, 0.95, 0.94), u_tone.x);
  // light: pearl glaze — pastel interference veils, white specular fold edges
  vec3 lightCol = mix(col, mix(vec3(1.0), pal, 0.5), 0.3 + h * 0.45)
    + (pal2 - 0.5) * film * 0.32
    + vec3(1.0) * spec * 0.5;
  // dark: smoked chrome — deep base, glowing interference bands, silver ridges
  vec3 darkCol = col + pal * h * 0.42 + pal2 * sheen * 0.5 + vec3(0.88, 0.9, 0.98) * spec * 0.45;
  col = mix(darkCol, lightCol, u_tone.x);

  col *= 1.0 + sk_glow(uv, sk_mouse(aspect), 0.3) * 0.28 * u_pointer.z;
  col += pal2 * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.8, 0.15)
    * mix(0.3, -0.22, u_tone.x);
  o_color = vec4(col, 1.0);
}
`,
};
