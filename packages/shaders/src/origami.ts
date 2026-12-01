import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const origami: ShaderDefinition = {
  name: 'origami',
  uniforms: {
    speed: { size: 1, default: 0.18 },
    scale: { size: 1, default: 7.5 },
    relief: { size: 1, default: 0.9 },
    hue: { size: 1, default: 0.58 },
    sat: { size: 1, default: 0.15 },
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
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.045);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.18 * uni.pointer.z;

  // Smoothly warped architectural diagrid / faceted cladding
  let p = uv - vec2f(0.5 * aspect, 0.5) - m;
  let warp = vec2f(
    sin(p.y * 1.7 + t * 0.32) * 0.14,
    cos(p.x * 1.5 - t * 0.26) * 0.14,
  ) * uni.relief.x;
  let g = (p + warp + vec2f(0.0, uni.scroll.x * 0.15)) * uni.scale.x;

  // Skewed triangular lattice for crisp origami facets
  let s = vec2f(g.x + g.y * 0.57735, g.y * 1.1547);
  let id = floor(s);
  let f = fract(s);
  let upper = step(f.x, f.y);
  let triId = id * 2.0 + vec2f(upper, 0.0);

  // Distance to triangle edges for hairline architectural seams
  let dEdge = min(min(f.x, f.y), abs(f.x - f.y));
  let seam = exp(-dEdge * dEdge / 0.0012);

  // Per-facet tilt modulated by a smooth studio wave
  let facetRand = hash(triId) - 0.5;
  let wave = sin(p.x * 1.6 + p.y * 1.2 - t * 0.35);
  let n = normalize(vec3f(
    (upper - 0.5) * 0.55 * uni.relief.x + facetRand * 0.25,
    wave * 0.32 * uni.relief.x + facetRand * 0.2,
    1.0,
  ));

  let lKey = normalize(vec3f(-0.48, 0.62, 0.62));
  let diff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  let spec = pow(clamp(dot(n, normalize(lKey + vec3f(0.0, 0.0, 1.0))), 0.0, 1.0), 20.0);

  let pal = sk_vivid(sk_palette(uni.hue.x + wave * 0.14 + upper * 0.04), uni.sat.x);

  // Light mode: matte white architectural ceramic/composite panels
  let ceramic = mix(vec3f(0.81, 0.83, 0.865), vec3f(0.965, 0.97, 0.98), diff);
  let lightCol = mix(ceramic, pal, 0.14)
    - vec3f(0.06, 0.07, 0.085) * seam * 0.55
    + vec3f(0.05) * spec;

  // Dark mode: faceted obsidian-titanium cladding with crisp edge catchlights
  let darkCol = vec3f(0.014, 0.016, 0.022)
    + pal * (diff * 0.15 + spec * 0.18)
    + mix(pal, vec3f(0.88, 0.91, 0.96), 0.72) * seam * 0.38;

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.34), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.32, -0.2, uni.tone.x);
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.045);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.18 * u_pointer.z;

  // Smoothly warped architectural diagrid / faceted cladding
  vec2 p = uv - vec2(0.5 * aspect, 0.5) - m;
  vec2 warp = vec2(
    sin(p.y * 1.7 + t * 0.32) * 0.14,
    cos(p.x * 1.5 - t * 0.26) * 0.14
  ) * u_relief.x;
  vec2 g = (p + warp + vec2(0.0, u_scroll.x * 0.15)) * u_scale.x;

  // Skewed triangular lattice for crisp origami facets
  vec2 s = vec2(g.x + g.y * 0.57735, g.y * 1.1547);
  vec2 id = floor(s);
  vec2 f = fract(s);
  float upper = step(f.x, f.y);
  vec2 triId = id * 2.0 + vec2(upper, 0.0);

  // Distance to triangle edges for hairline architectural seams
  float dEdge = min(min(f.x, f.y), abs(f.x - f.y));
  float seam = exp(-dEdge * dEdge / 0.0012);

  // Per-facet tilt modulated by a smooth studio wave
  float facetRand = hash(triId) - 0.5;
  float wave = sin(p.x * 1.6 + p.y * 1.2 - t * 0.35);
  vec3 n = normalize(vec3(
    (upper - 0.5) * 0.55 * u_relief.x + facetRand * 0.25,
    wave * 0.32 * u_relief.x + facetRand * 0.2,
    1.0
  ));

  vec3 lKey = normalize(vec3(-0.48, 0.62, 0.62));
  float diff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  float spec = pow(clamp(dot(n, normalize(lKey + vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 20.0);

  vec3 pal = sk_vivid(sk_palette(u_hue.x + wave * 0.14 + upper * 0.04), u_sat.x);

  // Light mode: matte white architectural ceramic/composite panels
  vec3 ceramic = mix(vec3(0.81, 0.83, 0.865), vec3(0.965, 0.97, 0.98), diff);
  vec3 lightCol = mix(ceramic, pal, 0.14)
    - vec3(0.06, 0.07, 0.085) * seam * 0.55
    + vec3(0.05) * spec;

  // Dark mode: faceted obsidian-titanium cladding with crisp edge catchlights
  vec3 darkCol = vec3(0.014, 0.016, 0.022)
    + pal * (diff * 0.15 + spec * 0.18)
    + mix(pal, vec3(0.88, 0.91, 0.96), 0.72) * seam * 0.38;

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.34), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.32, -0.2, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};

