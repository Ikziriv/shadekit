import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const sapon: ShaderDefinition = {
  name: 'sapon',
  uniforms: {
    speed: { size: 1, default: 0.25 },
    scale: { size: 1, default: 2.2 },
    hue: { size: 1, default: 0.0 },
    sat: { size: 1, default: 0.9 },
    tone: { size: 1, default: 0.93 },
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
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.06);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.25 * uni.pointer.z;

  // two-stage advection: film thickness curls and drains downward
  let p = (uv + vec2f(m.x, uni.scroll.x * 0.25)) * uni.scale.x;
  let q = vec2f(
    fbm(p + vec2f(t * 0.18, -t * 0.14)),
    fbm(p + vec2f(4.7, 1.9) - vec2f(t * 0.15, t * 0.1)),
  );
  let r = vec2f(
    fbm(p + q * 1.8 + vec2f(1.7, 9.2) + vec2f(-t * 0.1, t * 0.12)),
    fbm(p + q * 1.8 + vec2f(8.3, 2.8) - vec2f(t * 0.12, -t * 0.08)),
  );
  let w = fbm(p + r * 2.1);

  // gravity drainage: upper film holds higher-order interference fringes,
  // lower film drains toward silvery-grey Newton first-order bands
  let drain = clamp(in.uv.y * 0.85 + (q.y - 0.5) * 0.55 + 0.15, 0.0, 1.0);
  let opd = w * mix(2.2, 6.8, drain) + q.x * 1.4 - t * 0.25;

  // thin-film optical path difference: RGB phase offsets per wavelength
  let fringe = 0.5 + 0.5 * cos(6.28318 * (opd * vec3f(1.0, 1.13, 1.28) + uni.hue.x + vec3f(0.0, 0.12, 0.27)));
  let pal = sk_vivid(fringe, uni.sat.x * smoothstep(0.08, 0.65, drain));

  // dark destructive-interference seams where film pinches at fold boundaries
  let seam = exp(-pow(abs(fract(w * 3.5 + q.x) - 0.5), 2.0) / 0.004);
  // silvery-white constructive reflection in the drained sheet
  let silv = smoothstep(0.35, 0.78, w);

  var col = mix(vec3f(0.012, 0.014, 0.022), vec3f(0.89, 0.91, 0.93), uni.tone.x);
  let lightCol = mix(col, vec3f(0.98, 0.975, 0.96), silv * 0.7)
    - (vec3f(1.0) - pal) * (0.28 + 0.52 * drain) * (0.4 + 0.6 * w)
    - vec3f(0.55, 0.58, 0.62) * seam * 0.38;
  let darkCol = col + pal * (0.35 + 0.55 * drain) * silv
    + vec3f(0.85, 0.9, 0.98) * seam * 0.25;
  col = mix(darkCol, lightCol, uni.tone.x);

  // tiny trapped micro-bubbles along the fold lines
  let g = (uv + q * 0.18) * 26.0;
  let id = floor(g);
  let f = fract(g) - vec2f(hash(id + 1.3), hash(id + 7.1)) * 0.6 - 0.2;
  let bub = step(0.978, hash(id)) * exp(-dot(f, f) / 0.008);
  let bubCol = sk_vivid(sk_palette(uni.hue.x + hash(id) * 0.8), uni.sat.x);
  col += bubCol * bub * mix(0.65, -0.45, uni.tone.x);

  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.45), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.4, -0.3, uni.tone.x);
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.06);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.25 * u_pointer.z;

  // two-stage advection: film thickness curls and drains downward
  vec2 p = (uv + vec2(m.x, u_scroll.x * 0.25)) * u_scale.x;
  vec2 q = vec2(
    fbm(p + vec2(t * 0.18, -t * 0.14)),
    fbm(p + vec2(4.7, 1.9) - vec2(t * 0.15, t * 0.1))
  );
  vec2 r = vec2(
    fbm(p + q * 1.8 + vec2(1.7, 9.2) + vec2(-t * 0.1, t * 0.12)),
    fbm(p + q * 1.8 + vec2(8.3, 2.8) - vec2(t * 0.12, -t * 0.08))
  );
  float w = fbm(p + r * 2.1);

  // gravity drainage: upper film holds higher-order interference fringes,
  // lower film drains toward silvery-grey Newton first-order bands
  float drain = clamp(v_uv.y * 0.85 + (q.y - 0.5) * 0.55 + 0.15, 0.0, 1.0);
  float opd = w * mix(2.2, 6.8, drain) + q.x * 1.4 - t * 0.25;

  // thin-film optical path difference: RGB phase offsets per wavelength
  vec3 fringe = 0.5 + 0.5 * cos(6.28318 * (opd * vec3(1.0, 1.13, 1.28) + u_hue.x + vec3(0.0, 0.12, 0.27)));
  vec3 pal = sk_vivid(fringe, u_sat.x * smoothstep(0.08, 0.65, drain));

  // dark destructive-interference seams where film pinches at fold boundaries
  float seam = exp(-pow(abs(fract(w * 3.5 + q.x) - 0.5), 2.0) / 0.004);
  // silvery-white constructive reflection in the drained sheet
  float silv = smoothstep(0.35, 0.78, w);

  vec3 col = mix(vec3(0.012, 0.014, 0.022), vec3(0.89, 0.91, 0.93), u_tone.x);
  vec3 lightCol = mix(col, vec3(0.98, 0.975, 0.96), silv * 0.7)
    - (vec3(1.0) - pal) * (0.28 + 0.52 * drain) * (0.4 + 0.6 * w)
    - vec3(0.55, 0.58, 0.62) * seam * 0.38;
  vec3 darkCol = col + pal * (0.35 + 0.55 * drain) * silv
    + vec3(0.85, 0.9, 0.98) * seam * 0.25;
  col = mix(darkCol, lightCol, u_tone.x);

  // tiny trapped micro-bubbles along the fold lines
  vec2 g = (uv + q * 0.18) * 26.0;
  vec2 id = floor(g);
  vec2 f = fract(g) - vec2(hash(id + 1.3), hash(id + 7.1)) * 0.6 - 0.2;
  float bub = step(0.978, hash(id)) * exp(-dot(f, f) / 0.008);
  vec3 bubCol = sk_vivid(sk_palette(u_hue.x + hash(id) * 0.8), u_sat.x);
  col += bubCol * bub * mix(0.65, -0.45, u_tone.x);

  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.45), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.4, -0.3, u_tone.x);
  o_color = vec4(col, 1.0);
}
`,
};
