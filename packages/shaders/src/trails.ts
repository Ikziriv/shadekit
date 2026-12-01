import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const trails: ShaderDefinition = {
  name: 'trails',
  uniforms: {
    speed: { size: 1, default: 0.22 },
    density: { size: 1, default: 1.0 },
    arc: { size: 1, default: 0.55 },
    hue: { size: 1, default: 0.58 },
    sat: { size: 1, default: 0.65 },
    tone: { size: 1, default: 0.04 },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}
${WGSL_PALETTE}

const TRAILS_TAU: f32 = 6.2831853;

fn trails_layer(
  d: vec2f,
  rDist: f32,
  theta: f32,
  freq: f32,
  layerSeed: f32,
  t: f32,
  arcAmt: f32,
  px: f32,
  hueBase: f32,
  satAmt: f32,
) -> vec3f {
  let r = rDist * freq;
  let id = floor(r);
  let rf = fract(r) - 0.5;

  let h1 = hash(vec2f(id + layerSeed * 37.0, 1.37));
  let h2 = hash(vec2f(id + layerSeed * 71.0, 4.91));
  let h3 = hash(vec2f(id + layerSeed * 113.0, 9.23));
  let h4 = hash(vec2f(id + layerSeed * 157.0, 15.73));

  // skip sparse tracks so negative space breathes like real sky exposure
  if (h3 < 0.22) {
    return vec3f(0.0);
  }

  // jitter radial offset within track + analytical anti-aliased hairline
  let rOff = rf - (h1 - 0.5) * 0.48;
  let lw = max(px * freq * (0.85 + 0.55 * h4), 0.035);
  let radial = smoothstep(lw, lw * 0.15, abs(rOff));
  if (radial <= 0.001) {
    return vec3f(0.0);
  }

  // angular phase + differential orbital velocity
  let dir = select(-1.0, 1.0, h2 > 0.15);
  let omega = (0.35 + 0.65 * h1) * dir;
  let phase = h2 * TRAILS_TAU + t * omega;
  let a = fract((theta + phase) / TRAILS_TAU);

  // variable arc duty cycle + subtle multi-exposure dash cadence
  let len = clamp(mix(0.14, 0.88, h3) * arcAmt + 0.08, 0.06, 0.94);
  let head = smoothstep(0.0, 0.025, a);
  let tail = 1.0 - smoothstep(len * 0.65, len, a);
  let arcMask = head * tail;

  // secondary scintillation / shutter cadence along the arc
  let segs = floor(2.0 + h1 * 7.0);
  let dash = smoothstep(0.18, 0.55, 0.5 + 0.5 * cos(a * TRAILS_TAU * segs + h4 * 14.0));
  let cadence = mix(1.0, dash, step(0.45, h2) * 0.72);

  // power-law stellar magnitude + bright leading star head
  let mag = pow(h4, 2.2) * 1.15 + 0.12;
  let starHead = exp(-pow(a / 0.014, 2.0)) * 0.65 * h4;

  // stellar color temperature dispersion (cool ice-blue -> ivory -> warm gold)
  let tempShift = (h1 - 0.45) * 0.36 + (h4 - 0.5) * 0.14;
  let tint = sk_vivid(sk_palette(hueBase + tempShift), satAmt);
  let starCol = mix(vec3f(0.95, 0.97, 1.0), tint, 0.68);

  return starCol * radial * (arcMask * cadence * mag + starHead);
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.05);

  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.22 * uni.pointer.z;
  let px = 1.0 / max(min(uni.resolution.x, uni.resolution.y), 1.0);

  // off-center celestial pole (asymmetric long-exposure framing)
  let pole = vec2f(0.68 * aspect, 0.28) + m;
  let d = uv - pole;
  let rDist = length(d);
  let theta = atan2(d.y, d.x + 1e-6) + uni.scroll.x * 0.35;

  var acc = vec3f(0.0);
  acc += trails_layer(d, rDist, theta, 72.0 * uni.density.x, 1.0, t, uni.arc.x, px, uni.hue.x, uni.sat.x);
  acc += trails_layer(d, rDist, theta, 114.0 * uni.density.x, 2.0, t * 0.85, uni.arc.x * 0.9, px, uni.hue.x + 0.04, uni.sat.x) * 0.82;
  acc += trails_layer(d, rDist, theta, 162.0 * uni.density.x, 3.0, t * 1.15, uni.arc.x * 0.78, px, uni.hue.x - 0.03, uni.sat.x) * 0.62;

  // subtle deep-sky atmospheric gradient around the pole
  let skyGlow = exp(-rDist * 1.45) * 0.09;
  let skyTint = sk_vivid(sk_palette(uni.hue.x + 0.08), uni.sat.x * 0.6);

  let darkCol = vec3f(0.012, 0.015, 0.024) + skyTint * skyGlow + acc * 0.95;
  let inkTint = mix(vec3f(0.12, 0.14, 0.18), sk_vivid(sk_palette(uni.hue.x), uni.sat.x), 0.55);
  let lum = clamp(dot(acc, vec3f(0.299, 0.587, 0.114)), 0.0, 1.0);
  let lightCol = vec3f(0.955, 0.95, 0.935) - (vec3f(1.0) - inkTint) * lum * 0.85 - skyTint * skyGlow * 0.15;

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.25), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.9, 0.14)
    * mix(0.38, -0.25, uni.tone.x);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}
${GLSL_PALETTE}

const float TRAILS_TAU = 6.2831853;

vec3 trails_layer(
  vec2 d,
  float rDist,
  float theta,
  float freq,
  float layerSeed,
  float t,
  float arcAmt,
  float px,
  float hueBase,
  float satAmt
) {
  float r = rDist * freq;
  float id = floor(r);
  float rf = fract(r) - 0.5;

  float h1 = hash(vec2(id + layerSeed * 37.0, 1.37));
  float h2 = hash(vec2(id + layerSeed * 71.0, 4.91));
  float h3 = hash(vec2(id + layerSeed * 113.0, 9.23));
  float h4 = hash(vec2(id + layerSeed * 157.0, 15.73));

  // skip sparse tracks so negative space breathes like real sky exposure
  if (h3 < 0.22) {
    return vec3(0.0);
  }

  // jitter radial offset within track + analytical anti-aliased hairline
  float rOff = rf - (h1 - 0.5) * 0.48;
  float lw = max(px * freq * (0.85 + 0.55 * h4), 0.035);
  float radial = smoothstep(lw, lw * 0.15, abs(rOff));
  if (radial <= 0.001) {
    return vec3(0.0);
  }

  // angular phase + differential orbital velocity
  float dir = h2 > 0.15 ? 1.0 : -1.0;
  float omega = (0.35 + 0.65 * h1) * dir;
  float phase = h2 * TRAILS_TAU + t * omega;
  float a = fract((theta + phase) / TRAILS_TAU);

  // variable arc duty cycle + subtle multi-exposure dash cadence
  float len = clamp(mix(0.14, 0.88, h3) * arcAmt + 0.08, 0.06, 0.94);
  float head = smoothstep(0.0, 0.025, a);
  float tail = 1.0 - smoothstep(len * 0.65, len, a);
  float arcMask = head * tail;

  // secondary scintillation / shutter cadence along the arc
  float segs = floor(2.0 + h1 * 7.0);
  float dash = smoothstep(0.18, 0.55, 0.5 + 0.5 * cos(a * TRAILS_TAU * segs + h4 * 14.0));
  float cadence = mix(1.0, dash, step(0.45, h2) * 0.72);

  // power-law stellar magnitude + bright leading star head
  float mag = pow(h4, 2.2) * 1.15 + 0.12;
  float starHead = exp(-pow(a / 0.014, 2.0)) * 0.65 * h4;

  // stellar color temperature dispersion (cool ice-blue -> ivory -> warm gold)
  float tempShift = (h1 - 0.45) * 0.36 + (h4 - 0.5) * 0.14;
  vec3 tint = sk_vivid(sk_palette(hueBase + tempShift), satAmt);
  vec3 starCol = mix(vec3(0.95, 0.97, 1.0), tint, 0.68);

  return starCol * radial * (arcMask * cadence * mag + starHead);
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.05);

  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.22 * u_pointer.z;
  float px = 1.0 / max(min(u_resolution.x, u_resolution.y), 1.0);

  // off-center celestial pole (asymmetric long-exposure framing)
  vec2 pole = vec2(0.68 * aspect, 0.28) + m;
  vec2 d = uv - pole;
  float rDist = length(d);
  float theta = atan(d.y, d.x + 1e-6) + u_scroll.x * 0.35;

  vec3 acc = vec3(0.0);
  acc += trails_layer(d, rDist, theta, 72.0 * u_density.x, 1.0, t, u_arc.x, px, u_hue.x, u_sat.x);
  acc += trails_layer(d, rDist, theta, 114.0 * u_density.x, 2.0, t * 0.85, u_arc.x * 0.9, px, u_hue.x + 0.04, u_sat.x) * 0.82;
  acc += trails_layer(d, rDist, theta, 162.0 * u_density.x, 3.0, t * 1.15, u_arc.x * 0.78, px, u_hue.x - 0.03, u_sat.x) * 0.62;

  // subtle deep-sky atmospheric gradient around the pole
  float skyGlow = exp(-rDist * 1.45) * 0.09;
  vec3 skyTint = sk_vivid(sk_palette(u_hue.x + 0.08), u_sat.x * 0.6);

  vec3 darkCol = vec3(0.012, 0.015, 0.024) + skyTint * skyGlow + acc * 0.95;
  vec3 inkTint = mix(vec3(0.12, 0.14, 0.18), sk_vivid(sk_palette(u_hue.x), u_sat.x), 0.55);
  float lum = clamp(dot(acc, vec3(0.299, 0.587, 0.114)), 0.0, 1.0);
  vec3 lightCol = vec3(0.955, 0.95, 0.935) - (vec3(1.0) - inkTint) * lum * 0.85 - skyTint * skyGlow * 0.15;

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.25), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.9, 0.14)
    * mix(0.38, -0.25, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
