import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';

export const lacing: ShaderDefinition = {
  name: 'lacing',
  uniforms: {
    speed: { size: 1, default: 0.14 },
    scale: { size: 1, default: 1.55 },
    cells: { size: 1, default: 1.0 },
    tone: { size: 1, default: 0.0 },
    colorA: { size: 3, default: [0.08, 0.56, 0.58] },
    colorB: { size: 3, default: [0.86, 0.36, 0.16] },
    colorC: { size: 3, default: [0.72, 0.1, 0.22] },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}

fn lhash(p: vec2f) -> vec2f {
  return fract(sin(vec2f(dot(p, vec2f(127.1, 311.7)), dot(p, vec2f(269.5, 183.3)))) * 43758.5453);
}

// Warped cellular pocket distance: returns vec2f(f1, f2 - f1)
fn sk_cells(p: vec2f) -> vec2f {
  let id = floor(p);
  let lv = fract(p);
  var f1 = 8.0;
  var f2 = 8.0;
  for (var j = -1; j <= 1; j++) {
    for (var i = -1; i <= 1; i++) {
      let off = vec2f(f32(i), f32(j));
      let h = lhash(id + off);
      let pt = off + 0.18 + 0.64 * h - lv;
      let d = dot(pt, pt);
      f2 = min(f2, max(d, f1));
      f1 = min(f1, d);
    }
  }
  return vec2f(sqrt(f1), sqrt(f2) - sqrt(f1));
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.08);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.22 * uni.pointer.z;

  var p = (uv - vec2f(0.5 * aspect, 0.5) - m) * uni.scale.x;
  p.y += uni.scroll.x * 0.18;

  // Three-stage viscous domain warp for dendritic acrylic pour folds
  let q = vec2f(
    fbm(p + vec2f(t * 0.12, -t * 0.09)),
    fbm(p + vec2f(5.2, 1.3) + vec2f(-t * 0.1, t * 0.08)),
  );
  let r = vec2f(
    fbm(p * 1.2 + q * 2.15 + vec2f(1.7, 9.2) + vec2f(t * 0.07, -t * 0.05)),
    fbm(p * 1.2 + q * 2.15 + vec2f(8.3, 2.8) + vec2f(-t * 0.06, t * 0.07)),
  );
  let f = fbm(p * 1.35 + r * 2.4);

  // Asymmetric chiaroscuro void: obsidian negative space with fractal-torn boundary
  let diag = (in.uv.x * 0.72 + (1.0 - in.uv.y) * 0.68) - 0.44;
  let voidField = diag + (f - 0.48) * 0.85 + (r.x - 0.5) * 0.55;
  let bloom = smoothstep(-0.14, 0.28, voidField);
  let edgeLace = exp(-abs(voidField) * 9.0) * smoothstep(0.25, 0.75, r.y);

  // Multi-scale silicone-oil pour cells with dark meniscus rims
  let cw = p * 3.8 + r * 2.6;
  let c1 = sk_cells(cw);
  let c2 = sk_cells(cw * 2.15 + vec2f(3.7, -2.4));
  let cellCore1 = (1.0 - smoothstep(0.14, 0.42, c1.x)) * step(0.46, r.x) * uni.cells.x;
  let cellRim1 = exp(-pow((c1.x - 0.34) / 0.065, 2.0)) * step(0.42, r.x) * uni.cells.x;
  let cellCore2 = (1.0 - smoothstep(0.1, 0.34, c2.x)) * step(0.52, r.y) * uni.cells.x;

  // Tri-tone mineral pigment mixing
  let mixAB = smoothstep(0.28, 0.74, r.x * 0.75 + q.y * 0.35);
  let mixC = smoothstep(0.45, 0.82, f * 0.85 + (1.0 - r.y) * 0.28);
  var pigment = mix(uni.colorA.xyz, uni.colorB.xyz, mixAB);
  pigment = mix(pigment, uni.colorC.xyz, mixC * 0.82);

  // Cell interiors reveal contrasting underlying pigment; rims darken like oil meniscus
  pigment = mix(pigment, uni.colorB.xyz * 1.18, clamp(cellCore1 * 0.85, 0.0, 1.0));
  pigment = mix(pigment, uni.colorA.xyz * 1.1, clamp(cellCore2 * 0.65, 0.0, 1.0));
  pigment *= 1.0 - clamp(cellRim1 * 0.68, 0.0, 0.75);

  // Fine mica mineral shimmer along high-shear ridges
  let mica = pow(hash(floor(uv * 220.0 + r * 4.0)), 18.0) * (0.35 + 0.65 * bloom);
  let ridge = exp(-abs(r.x - r.y) / 0.045) * 0.42;

  let paint = pigment * (0.48 + 0.72 * smoothstep(0.25, 0.8, f))
    + mix(uni.colorB.xyz, vec3f(1.0), 0.35) * (ridge + edgeLace * 0.45)
    + vec3f(0.95, 0.88, 0.78) * mica * 0.55;

  let darkBg = vec3f(0.015, 0.015, 0.02);
  let lightBg = vec3f(0.955, 0.948, 0.938);
  let darkCol = mix(darkBg, paint, bloom);
  let lightCol = mix(lightBg, mix(lightBg, pigment, 0.78), bloom)
    - vec3f(0.12) * cellRim1 * bloom * 0.4;
  var col = mix(darkCol, lightCol, uni.tone.x);

  col += uni.colorB.xyz * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.45, -0.28, uni.tone.x);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}

vec2 lhash(vec2 p) {
  return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
}

// Warped cellular pocket distance: returns vec2(f1, f2 - f1)
vec2 sk_cells(vec2 p) {
  vec2 id = floor(p);
  vec2 lv = fract(p);
  float f1 = 8.0;
  float f2 = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 off = vec2(float(i), float(j));
      vec2 h = lhash(id + off);
      vec2 pt = off + 0.18 + 0.64 * h - lv;
      float d = dot(pt, pt);
      f2 = min(f2, max(d, f1));
      f1 = min(f1, d);
    }
  }
  return vec2(sqrt(f1), sqrt(f2) - sqrt(f1));
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.08);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.22 * u_pointer.z;

  vec2 p = (uv - vec2(0.5 * aspect, 0.5) - m) * u_scale.x;
  p.y += u_scroll.x * 0.18;

  // Three-stage viscous domain warp for dendritic acrylic pour folds
  vec2 q = vec2(
    fbm(p + vec2(t * 0.12, -t * 0.09)),
    fbm(p + vec2(5.2, 1.3) + vec2(-t * 0.1, t * 0.08))
  );
  vec2 r = vec2(
    fbm(p * 1.2 + q * 2.15 + vec2(1.7, 9.2) + vec2(t * 0.07, -t * 0.05)),
    fbm(p * 1.2 + q * 2.15 + vec2(8.3, 2.8) + vec2(-t * 0.06, t * 0.07))
  );
  float f = fbm(p * 1.35 + r * 2.4);

  // Asymmetric chiaroscuro void: obsidian negative space with fractal-torn boundary
  float diag = (v_uv.x * 0.72 + (1.0 - v_uv.y) * 0.68) - 0.44;
  float voidField = diag + (f - 0.48) * 0.85 + (r.x - 0.5) * 0.55;
  float bloom = smoothstep(-0.14, 0.28, voidField);
  float edgeLace = exp(-abs(voidField) * 9.0) * smoothstep(0.25, 0.75, r.y);

  // Multi-scale silicone-oil pour cells with dark meniscus rims
  vec2 cw = p * 3.8 + r * 2.6;
  vec2 c1 = sk_cells(cw);
  vec2 c2 = sk_cells(cw * 2.15 + vec2(3.7, -2.4));
  float cellCore1 = (1.0 - smoothstep(0.14, 0.42, c1.x)) * step(0.46, r.x) * u_cells.x;
  float cellRim1 = exp(-pow((c1.x - 0.34) / 0.065, 2.0)) * step(0.42, r.x) * u_cells.x;
  float cellCore2 = (1.0 - smoothstep(0.1, 0.34, c2.x)) * step(0.52, r.y) * u_cells.x;

  // Tri-tone mineral pigment mixing
  float mixAB = smoothstep(0.28, 0.74, r.x * 0.75 + q.y * 0.35);
  float mixC = smoothstep(0.45, 0.82, f * 0.85 + (1.0 - r.y) * 0.28);
  vec3 pigment = mix(u_colorA.xyz, u_colorB.xyz, mixAB);
  pigment = mix(pigment, u_colorC.xyz, mixC * 0.82);

  // Cell interiors reveal contrasting underlying pigment; rims darken like oil meniscus
  pigment = mix(pigment, u_colorB.xyz * 1.18, clamp(cellCore1 * 0.85, 0.0, 1.0));
  pigment = mix(pigment, u_colorA.xyz * 1.1, clamp(cellCore2 * 0.65, 0.0, 1.0));
  pigment *= 1.0 - clamp(cellRim1 * 0.68, 0.0, 0.75);

  // Fine mica mineral shimmer along high-shear ridges
  float mica = pow(hash(floor(uv * 220.0 + r * 4.0)), 18.0) * (0.35 + 0.65 * bloom);
  float ridge = exp(-abs(r.x - r.y) / 0.045) * 0.42;

  vec3 paint = pigment * (0.48 + 0.72 * smoothstep(0.25, 0.8, f))
    + mix(u_colorB.xyz, vec3(1.0), 0.35) * (ridge + edgeLace * 0.45)
    + vec3(0.95, 0.88, 0.78) * mica * 0.55;

  vec3 darkBg = vec3(0.015, 0.015, 0.02);
  vec3 lightBg = vec3(0.955, 0.948, 0.938);
  vec3 darkCol = mix(darkBg, paint, bloom);
  vec3 lightCol = mix(lightBg, mix(lightBg, pigment, 0.78), bloom)
    - vec3(0.12) * cellRim1 * bloom * 0.4;
  vec3 col = mix(darkCol, lightCol, u_tone.x);

  col += u_colorB.xyz * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.45, -0.28, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
