import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const agate: ShaderDefinition = {
  name: 'agate',
  uniforms: {
    speed: { size: 1, default: 0.25 },
    scale: { size: 1, default: 1.4 },
    hue: { size: 1, default: 0.55 },
    sat: { size: 1, default: 0.9 },
    tone: { size: 1, default: 0.04 },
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
  let m = (uni.mouse.xy - 0.5) * 0.18 * uni.pointer.z;

  // anisotropic stretch + 2-stage domain warp for combed mineral veins
  var p = (uv - vec2f(0.5 * aspect, 0.5) - m) * vec2f(1.0, 1.35) * uni.scale.x;
  p.y += uni.scroll.x * 0.25;
  let q = vec2f(
    fbm(p + vec2f(0.0, t * 0.22)),
    fbm(p + vec2f(5.2, 1.3 - t * 0.18)),
  );
  let r = vec2f(
    fbm(p + q * 2.2 + vec2f(1.7, 9.2 + t * 0.15)),
    fbm(p + q * 2.2 + vec2f(8.3, 2.8 - t * 0.12)),
  );
  let f = fbm(p + r * 1.8);

  // sharp terraced agate bands separated by obsidian voids
  let phase = f * 14.0 + q.x * 3.0;
  let wave = 0.5 + 0.5 * sin(phase);
  let vein = smoothstep(0.32, 0.72, wave) * smoothstep(0.36, 0.44, f);
  let rim = 1.0 - smoothstep(0.0, 0.08, abs(wave - 0.55));

  // stepped hue across bands — cyan, coral, and magenta veins
  let bandId = floor(phase / 6.2831853) * 0.17;
  let pal = sk_vivid(sk_palette(uni.hue.x + bandId + f * 0.65), uni.sat.x);
  let accent = sk_vivid(sk_palette(uni.hue.x + bandId + 0.38), uni.sat.x);

  // micro-inclusions / trapped pigment droplets
  let g = uv * 34.0 + q * 2.5;
  let id = floor(g);
  let gf = fract(g) - 0.5;
  let h = hash(id);
  let speck = step(0.978, h) * (1.0 - smoothstep(0.04, 0.14, length(gf)));

  let base = mix(vec3f(0.01, 0.012, 0.018), vec3f(0.95, 0.94, 0.92), uni.tone.x);
  let ink = pal * vein * 0.88 + accent * rim * vein * 0.55 + accent * speck * 0.75;
  var col = mix(
    base + ink,
    mix(base, pal * 0.35 + accent * rim * 0.25, clamp(vein * 0.85 + speck * 0.7, 0.0, 1.0)),
    uni.tone.x,
  );

  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.25), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.22)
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.05);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.18 * u_pointer.z;

  // anisotropic stretch + 2-stage domain warp for combed mineral veins
  vec2 p = (uv - vec2(0.5 * aspect, 0.5) - m) * vec2(1.0, 1.35) * u_scale.x;
  p.y += u_scroll.x * 0.25;
  vec2 q = vec2(
    fbm(p + vec2(0.0, t * 0.22)),
    fbm(p + vec2(5.2, 1.3 - t * 0.18))
  );
  vec2 r = vec2(
    fbm(p + q * 2.2 + vec2(1.7, 9.2 + t * 0.15)),
    fbm(p + q * 2.2 + vec2(8.3, 2.8 - t * 0.12))
  );
  float f = fbm(p + r * 1.8);

  // sharp terraced agate bands separated by obsidian voids
  float phase = f * 14.0 + q.x * 3.0;
  float wave = 0.5 + 0.5 * sin(phase);
  float vein = smoothstep(0.32, 0.72, wave) * smoothstep(0.36, 0.44, f);
  float rim = 1.0 - smoothstep(0.0, 0.08, abs(wave - 0.55));

  // stepped hue across bands — cyan, coral, and magenta veins
  float bandId = floor(phase / 6.2831853) * 0.17;
  vec3 pal = sk_vivid(sk_palette(u_hue.x + bandId + f * 0.65), u_sat.x);
  vec3 accent = sk_vivid(sk_palette(u_hue.x + bandId + 0.38), u_sat.x);

  // micro-inclusions / trapped pigment droplets
  vec2 g = uv * 34.0 + q * 2.5;
  vec2 id = floor(g);
  vec2 gf = fract(g) - 0.5;
  float h = hash(id);
  float speck = step(0.978, h) * (1.0 - smoothstep(0.04, 0.14, length(gf)));

  vec3 base = mix(vec3(0.01, 0.012, 0.018), vec3(0.95, 0.94, 0.92), u_tone.x);
  vec3 ink = pal * vein * 0.88 + accent * rim * vein * 0.55 + accent * speck * 0.75;
  vec3 col = mix(
    base + ink,
    mix(base, pal * 0.35 + accent * rim * 0.25, clamp(vein * 0.85 + speck * 0.7, 0.0, 1.0)),
    u_tone.x
  );

  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.25), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.22)
    * mix(0.4, -0.3, u_tone.x);
  o_color = vec4(col, 1.0);
}
`,
};
