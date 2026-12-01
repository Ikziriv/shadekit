import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const astrolabe: ShaderDefinition = {
  name: 'astrolabe',
  uniforms: {
    speed: { size: 1, default: 0.2 },
    rings: { size: 1, default: 1.0 },
    ticks: { size: 1, default: 1.0 },
    hue: { size: 1, default: 0.56 },
    sat: { size: 1, default: 0.6 },
    tone: { size: 1, default: 0.05 },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}
${WGSL_PALETTE}

const ASTRO_TAU: f32 = 6.2831853;

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.045);

  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.2 * uni.pointer.z;
  let px = 1.0 / max(min(uni.resolution.x, uni.resolution.y), 1.0);

  let pole = vec2f(0.56 * aspect, 0.44) + m;
  let d = uv - pole;
  let rDist = length(d);
  let theta = atan2(d.y, d.x + 1e-6) + uni.scroll.x * 0.3;

  // concentric precision orbital rings
  let freq = 26.0 * uni.rings.x;
  let r = rDist * freq;
  let id = floor(r);
  let rf = fract(r) - 0.5;

  let h1 = hash(vec2f(id, 3.17));
  let h2 = hash(vec2f(id, 8.43));
  let h3 = hash(vec2f(id, 14.91));

  let lw = max(px * freq * 1.15, 0.028);
  let ringLine = smoothstep(lw, lw * 0.15, abs(rf));

  // segmented instrument arcs on alternating rings
  let dir = select(-1.0, 1.0, h1 > 0.4);
  let a = fract((theta + h2 * ASTRO_TAU + t * dir * (0.25 + 0.5 * h3)) / ASTRO_TAU);
  let segLen = mix(0.28, 0.92, h3);
  let segMask = smoothstep(0.0, 0.015, a) * (1.0 - smoothstep(segLen * 0.88, segLen, a));
  let ringWeight = select(0.25, 0.85, h2 > 0.35) * mix(1.0, segMask, step(0.32, h1));

  // vernier degree ticks on every 3rd ring
  let isTickRing = step(0.66, fract(id / 3.0));
  let tickCount = floor(24.0 + h2 * 48.0) * uni.ticks.x;
  let tickPhase = fract(theta / ASTRO_TAU * tickCount + t * 0.08 * dir) - 0.5;
  let tickAng = smoothstep(0.14, 0.02, abs(tickPhase));
  let tickRad = smoothstep(0.32, 0.08, abs(rf));
  let tickMark = isTickRing * tickAng * tickRad * 0.55;

  // travelling orbital satellite node on bright tracks
  let nodeAng = abs(a - 0.02);
  let node = step(0.62, h3) * exp(-pow(nodeAng * max(rDist, 0.08) * 90.0, 2.0))
    * smoothstep(lw * 2.8, 0.0, abs(rf));

  // subtle radar / astrolabe sector sweep
  let sweep = pow(0.5 + 0.5 * cos(theta - t * 0.9), 18.0) * exp(-rDist * 0.9) * 0.22;

  let palPrimary = sk_vivid(sk_palette(uni.hue.x + h1 * 0.22), uni.sat.x);
  let palAccent = sk_vivid(sk_palette(uni.hue.x + 0.38), uni.sat.x);

  let darkBase = vec3f(0.014, 0.017, 0.025) + palPrimary * sweep;
  let darkCol = darkBase
    + mix(vec3f(0.88, 0.92, 0.98), palPrimary, 0.65) * (ringLine * ringWeight + tickMark)
    + mix(vec3f(1.0), palAccent, 0.5) * node * 1.1;

  let inkCol = mix(vec3f(0.14, 0.16, 0.2), palPrimary, 0.55);
  let lightBase = vec3f(0.95, 0.945, 0.93) - (vec3f(1.0) - palPrimary) * sweep * 0.35;
  let lightCol = lightBase
    - (vec3f(1.0) - inkCol) * clamp(ringLine * ringWeight + tickMark, 0.0, 1.0) * 0.72
    - (vec3f(1.0) - palAccent) * node * 0.85;

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.3), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.12)
    * mix(0.4, -0.28, uni.tone.x);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}
${GLSL_PALETTE}

const float ASTRO_TAU = 6.2831853;

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.045);

  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.2 * u_pointer.z;
  float px = 1.0 / max(min(u_resolution.x, u_resolution.y), 1.0);

  vec2 pole = vec2(0.56 * aspect, 0.44) + m;
  vec2 d = uv - pole;
  float rDist = length(d);
  float theta = atan(d.y, d.x + 1e-6) + u_scroll.x * 0.3;

  // concentric precision orbital rings
  float freq = 26.0 * u_rings.x;
  float r = rDist * freq;
  float id = floor(r);
  float rf = fract(r) - 0.5;

  float h1 = hash(vec2(id, 3.17));
  float h2 = hash(vec2(id, 8.43));
  float h3 = hash(vec2(id, 14.91));

  float lw = max(px * freq * 1.15, 0.028);
  float ringLine = smoothstep(lw, lw * 0.15, abs(rf));

  // segmented instrument arcs on alternating rings
  float dir = h1 > 0.4 ? 1.0 : -1.0;
  float a = fract((theta + h2 * ASTRO_TAU + t * dir * (0.25 + 0.5 * h3)) / ASTRO_TAU);
  float segLen = mix(0.28, 0.92, h3);
  float segMask = smoothstep(0.0, 0.015, a) * (1.0 - smoothstep(segLen * 0.88, segLen, a));
  float ringWeight = (h2 > 0.35 ? 0.85 : 0.25) * mix(1.0, segMask, step(0.32, h1));

  // vernier degree ticks on every 3rd ring
  float isTickRing = step(0.66, fract(id / 3.0));
  float tickCount = floor(24.0 + h2 * 48.0) * u_ticks.x;
  float tickPhase = fract(theta / ASTRO_TAU * tickCount + t * 0.08 * dir) - 0.5;
  float tickAng = smoothstep(0.14, 0.02, abs(tickPhase));
  float tickRad = smoothstep(0.32, 0.08, abs(rf));
  float tickMark = isTickRing * tickAng * tickRad * 0.55;

  // travelling orbital satellite node on bright tracks
  float nodeAng = abs(a - 0.02);
  float node = step(0.62, h3) * exp(-pow(nodeAng * max(rDist, 0.08) * 90.0, 2.0))
    * smoothstep(lw * 2.8, 0.0, abs(rf));

  // subtle radar / astrolabe sector sweep
  float sweep = pow(0.5 + 0.5 * cos(theta - t * 0.9), 18.0) * exp(-rDist * 0.9) * 0.22;

  vec3 palPrimary = sk_vivid(sk_palette(u_hue.x + h1 * 0.22), u_sat.x);
  vec3 palAccent = sk_vivid(sk_palette(u_hue.x + 0.38), u_sat.x);

  vec3 darkBase = vec3(0.014, 0.017, 0.025) + palPrimary * sweep;
  vec3 darkCol = darkBase
    + mix(vec3(0.88, 0.92, 0.98), palPrimary, 0.65) * (ringLine * ringWeight + tickMark)
    + mix(vec3(1.0), palAccent, 0.5) * node * 1.1;

  vec3 inkCol = mix(vec3(0.14, 0.16, 0.2), palPrimary, 0.55);
  vec3 lightBase = vec3(0.95, 0.945, 0.93) - (vec3(1.0) - palPrimary) * sweep * 0.35;
  vec3 lightCol = lightBase
    - (vec3(1.0) - inkCol) * clamp(ringLine * ringWeight + tickMark, 0.0, 1.0) * 0.72
    - (vec3(1.0) - palAccent) * node * 0.85;

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.3), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.12)
    * mix(0.4, -0.28, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
