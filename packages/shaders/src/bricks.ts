import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { WGSL_NOISE, GLSL_NOISE } from './lib/noise.js';

export const bricks: ShaderDefinition = {
  name: 'bricks',
  uniforms: {
    speed: { size: 1, default: 0.4 },
    density: { size: 1, default: 14.0 },
    gap: { size: 1, default: 0.06 },
    colorA: { size: 3, default: [0.1, 0.45, 0.85] },
    colorB: { size: 3, default: [0.88, 0.15, 0.12] },
    colorC: { size: 3, default: [0.95, 0.6, 0.12] },
    ground: { size: 3, default: [0.94, 0.94, 0.93] },
  },
  wgsl: WGSL_NOISE + WGSL_INTERACT + /* wgsl */ `
@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  let aspect = uni.resolution.x / uni.resolution.y;
  var uv = in.uv;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.04);
  uv.y += uni.scroll.x * 0.25;
  let t = uni.time.x * uni.speed.x;

  let rows = uni.density.x;
  let ry = uv.y * rows;
  let row = floor(ry);
  let rh = hash(vec2f(row, 7.31));
  // per-row brick length + running-bond phase
  let wid = 0.55 + rh * 1.5;
  let bx = uv.x * rows * wid + rh * 17.0;
  let cell = floor(bx);
  let inPair = cell - floor(cell * 0.5) * 2.0;

  // some adjacent pairs merge into double-length bricks
  let pair = vec2f(cell - inPair, row);
  let merged = hash(pair + vec2f(3.7, 11.3)) < 0.3;
  var id = vec2f(cell, row);
  if (merged) { id = pair; }

  let fv = fract(bx);
  let fy = fract(ry);
  let vseam = fv < uni.gap.x && !(merged && inPair > 0.5);
  let seam = vseam || fy < uni.gap.x;

  let h = hash(id);
  let pick = hash(id + vec2f(19.19, 5.5));
  var colr: vec3f;
  if (pick < 0.5) {
    // neutral field — white / black / gray quantized by hash
    var neut: f32;
    if (h < 0.35) { neut = 0.95; }
    else if (h < 0.6) { neut = 0.08; }
    else if (h < 0.8) { neut = 0.62; }
    else { neut = 0.3; }
    colr = vec3f(neut);
  } else if (pick < 0.75) {
    colr = uni.colorA.xyz;
  } else if (pick < 0.92) {
    colr = uni.colorB.xyz;
  } else {
    colr = uni.colorC.xyz;
  }

  colr *= 0.82 + hash(id + vec2f(41.0, 13.0)) * 0.3;
  // diagonal bevel — light from top-left, LEGO gloss
  colr *= 0.9 + (fv + fy) * 0.125;
  colr *= 0.96 + vnoise(vec2f(fv, fy) * 6.0 + id * 3.1) * 0.08;
  // slow per-brick sheen drift
  colr += colr * pow(max(sin(t * 1.2 + id.x * 0.9 - id.y * 1.4), 0.0), 3.0) * 0.15;
  colr += uni.colorA.xyz * sk_glow(uv, sk_mouse(aspect), 0.25) * uni.pointer.z * 0.3;
  colr += uni.colorB.xyz * sk_pulse(
    uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.8, 0.15,
  ) * 0.3;

  var col = uni.ground.xyz;
  if (!seam) { col = colr; }
  return vec4f(col, 1.0);
}
`,
  glsl: GLSL_NOISE + GLSL_INTERACT + /* glsl */ `
void main() {
  float aspect = u_resolution.x / u_resolution.y;
  vec2 uv = v_uv;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.04);
  uv.y += u_scroll.x * 0.25;
  float t = u_time.x * u_speed.x;

  float rows = u_density.x;
  float ry = uv.y * rows;
  float row = floor(ry);
  float rh = hash(vec2(row, 7.31));
  float wid = 0.55 + rh * 1.5;
  float bx = uv.x * rows * wid + rh * 17.0;
  float cell = floor(bx);
  float inPair = cell - floor(cell * 0.5) * 2.0;

  vec2 pair = vec2(cell - inPair, row);
  bool merged = hash(pair + vec2(3.7, 11.3)) < 0.3;
  vec2 id = vec2(cell, row);
  if (merged) { id = pair; }

  float fv = fract(bx);
  float fy = fract(ry);
  bool vseam = fv < u_gap.x && !(merged && inPair > 0.5);
  bool seam = vseam || fy < u_gap.x;

  float h = hash(id);
  float pick = hash(id + vec2(19.19, 5.5));
  vec3 colr;
  if (pick < 0.5) {
    float neut;
    if (h < 0.35) { neut = 0.95; }
    else if (h < 0.6) { neut = 0.08; }
    else if (h < 0.8) { neut = 0.62; }
    else { neut = 0.3; }
    colr = vec3(neut);
  } else if (pick < 0.75) {
    colr = u_colorA.xyz;
  } else if (pick < 0.92) {
    colr = u_colorB.xyz;
  } else {
    colr = u_colorC.xyz;
  }

  colr *= 0.82 + hash(id + vec2(41.0, 13.0)) * 0.3;
  colr *= 0.9 + (fv + fy) * 0.125;
  colr *= 0.96 + vnoise(vec2(fv, fy) * 6.0 + id * 3.1) * 0.08;
  colr += colr * pow(max(sin(t * 1.2 + id.x * 0.9 - id.y * 1.4), 0.0), 3.0) * 0.15;
  colr += u_colorA.xyz * sk_glow(uv, sk_mouse(aspect), 0.25) * u_pointer.z * 0.3;
  colr += u_colorB.xyz * sk_pulse(
    uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.8, 0.15
  ) * 0.3;

  vec3 col = u_ground.xyz;
  if (!seam) { col = colr; }
  o_color = vec4(col, 1.0);
}
`,
};
