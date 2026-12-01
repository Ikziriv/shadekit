import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const meridian: ShaderDefinition = {
  name: 'meridian',
  uniforms: {
    speed: { size: 1, default: 0.3 },
    lift: { size: 1, default: 0.38 },
    hue: { size: 1, default: 0.8 },
    sat: { size: 1, default: 0.85 },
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
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.04);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.15 * uni.pointer.z;

  let horizon = uni.lift.x + (fbm(vec2f(t * 0.12, 3.7)) - 0.5) * 0.05;
  let d = in.uv.y - horizon;
  // light column drifts slowly; pointer nudges it
  let sun_x = 0.5 * aspect + (fbm(vec2f(t * 0.07, 9.1)) - 0.5) * 0.2 + m.x;

  let high = sk_vivid(sk_palette(uni.hue.x + 0.55), uni.sat.x);
  let warm = sk_vivid(sk_palette(uni.hue.x), uni.sat.x);
  let low = sk_vivid(sk_palette(uni.hue.x + 0.05), uni.sat.x);

  let glowW = exp(-d * d / 0.09);
  let glowL = exp(-d * d / 0.0012);

  // dusk sky above the line
  var sky = mix(low * 0.14, high * 0.32, smoothstep(0.0, 0.75, d));

  // water below: dark base, mirrored glow with horizontal shimmer,
  // and a narrow glint column under the light
  let shimmer = fbm(vec2f(uv.x * 9.0, in.uv.y * 70.0 - t * 1.1));
  var water = low * 0.05
    + warm * exp(-d * d / 0.025) * (0.25 + 0.75 * shimmer) * 0.5;
  let gx = (uv.x - sun_x) / 0.045;
  let glint = exp(-gx * gx) * smoothstep(0.005, -0.03, d)
    * (0.35 + 0.65 * shimmer);
  water += warm * glint * 0.9;

  var darkCol = mix(water, sky, smoothstep(-0.01, 0.01, d))
    + warm * (glowW * 0.35 + glowL);
  // faint stars high up
  let star = step(0.997, hash(floor(uv * vec2f(170.0, 100.0))))
    * smoothstep(0.5, 0.9, in.uv.y) * smoothstep(0.0, 0.1, d);
  darkCol += star * vec3f(0.7, 0.78, 0.9) * 0.45;

  // light theme: porcelain sky, pastel band, soft water tint
  var lightCol = mix(vec3f(0.975, 0.977, 0.985),
    mix(vec3f(0.9, 0.91, 0.95), high, 0.5), clamp(d, 0.0, 1.0) * 0.6);
  lightCol = mix(lightCol, warm, clamp(glowW * 0.5 + glowL * 0.65, 0.0, 0.75));
  lightCol = mix(lightCol, mix(warm, vec3f(0.92, 0.93, 0.96), 0.5),
    clamp(exp(-d * d / 0.04) * 0.45 + glint * 0.25, 0.0, 0.6)
    * (1.0 - smoothstep(-0.01, 0.01, d)));

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.45), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
    * mix(0.35, -0.25, uni.tone.x);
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.04);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.15 * u_pointer.z;

  float horizon = u_lift.x + (fbm(vec2(t * 0.12, 3.7)) - 0.5) * 0.05;
  float d = v_uv.y - horizon;
  // light column drifts slowly; pointer nudges it
  float sun_x = 0.5 * aspect + (fbm(vec2(t * 0.07, 9.1)) - 0.5) * 0.2 + m.x;

  vec3 high = sk_vivid(sk_palette(u_hue.x + 0.55), u_sat.x);
  vec3 warm = sk_vivid(sk_palette(u_hue.x), u_sat.x);
  vec3 low = sk_vivid(sk_palette(u_hue.x + 0.05), u_sat.x);

  float glowW = exp(-d * d / 0.09);
  float glowL = exp(-d * d / 0.0012);

  // dusk sky above the line
  vec3 sky = mix(low * 0.14, high * 0.32, smoothstep(0.0, 0.75, d));

  // water below: dark base, mirrored glow with horizontal shimmer,
  // and a narrow glint column under the light
  float shimmer = fbm(vec2(uv.x * 9.0, v_uv.y * 70.0 - t * 1.1));
  vec3 water = low * 0.05
    + warm * exp(-d * d / 0.025) * (0.25 + 0.75 * shimmer) * 0.5;
  float gx = (uv.x - sun_x) / 0.045;
  float glint = exp(-gx * gx) * smoothstep(0.005, -0.03, d)
    * (0.35 + 0.65 * shimmer);
  water += warm * glint * 0.9;

  vec3 darkCol = mix(water, sky, smoothstep(-0.01, 0.01, d))
    + warm * (glowW * 0.35 + glowL);
  // faint stars high up
  float star = step(0.997, hash(floor(uv * vec2(170.0, 100.0))))
    * smoothstep(0.5, 0.9, v_uv.y) * smoothstep(0.0, 0.1, d);
  darkCol += star * vec3(0.7, 0.78, 0.9) * 0.45;

  // light theme: porcelain sky, pastel band, soft water tint
  vec3 lightCol = mix(vec3(0.975, 0.977, 0.985),
    mix(vec3(0.9, 0.91, 0.95), high, 0.5), clamp(d, 0.0, 1.0) * 0.6);
  lightCol = mix(lightCol, warm, clamp(glowW * 0.5 + glowL * 0.65, 0.0, 0.75));
  lightCol = mix(lightCol, mix(warm, vec3(0.92, 0.93, 0.96), 0.5),
    clamp(exp(-d * d / 0.04) * 0.45 + glint * 0.25, 0.0, 0.6)
    * (1.0 - smoothstep(-0.01, 0.01, d)));

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.45), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
    * mix(0.35, -0.25, u_tone.x);
  col += fbm(v_uv * 160.0) * 0.015;
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
