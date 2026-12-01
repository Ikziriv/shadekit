import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

/**
 * Overlapping beveled slate and obsidian plates oriented along a sweeping
 * strata field, with mineral micro-striations and crisp edge catchlights.
 */
export const shale: ShaderDefinition = {
  name: 'shale',
  uniforms: {
    speed: { size: 1, default: 0.16 },
    density: { size: 1, default: 7.5 },
    drift: { size: 1, default: 1.2 },
    bevel: { size: 1, default: 1.0 },
    hue: { size: 1, default: 0.56 },
    sat: { size: 1, default: 0.72 },
    tone: { size: 1, default: 0.0 },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}
${WGSL_PALETTE}

fn shale_flow(p: vec2f, t: f32, drift: f32) -> vec2f {
  let q = p * 0.18 * drift + vec2f(t * 0.04, t * 0.03);
  let a = fbm(q) * 6.28318 * 0.65 + sin(p.x * 0.12 - p.y * 0.09) * 0.45;
  return vec2f(cos(a), sin(a));
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.055);

  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.2 * uni.pointer.z;
  let p = (uv - vec2f(0.5 * aspect, 0.5) - m) * uni.density.x + vec2f(0.0, uni.scroll.x * 0.5);

  let ip = floor(p);
  var z1 = -10.0;
  var z2 = -10.0;
  var bestU = 0.0;
  var bestV = 0.0;
  var bestEd = 1.0;
  var bestDir = vec2f(1.0, 0.0);
  var bestH = vec2f(0.5, 0.5);

  for (var j: i32 = -1; j <= 1; j = j + 1) {
    for (var i: i32 = -1; i <= 1; i = i + 1) {
      let cell = ip + vec2f(f32(i), f32(j));
      let h1 = hash(cell);
      let h2 = hash(cell + vec2f(19.7, 73.1));
      let c = cell + 0.18 + 0.64 * vec2f(h1, h2);

      let flow = shale_flow(c, t, uni.drift.x);
      let angOff = (h1 - 0.5) * 0.3;
      let ca = cos(angOff);
      let sa = sin(angOff);
      let dir = vec2f(flow.x * ca - flow.y * sa, flow.x * sa + flow.y * ca);
      let perp = vec2f(-dir.y, dir.x);

      let d = p - c;
      let u = dot(d, dir);
      let v = dot(d, perp);

      let rx = 0.78;
      let ry = 0.52;
      let au = abs(u) / rx;
      let av = abs(v) / ry;
      // Superellipse plate silhouette (n=3) for crisp architectural facets
      let ed = pow(au * au * au + av * av * av, 0.3333);
      let inside = 1.0 - smoothstep(0.88, 1.0, ed);

      let bevelSlope = smoothstep(0.55, 0.98, ed);
      let plateTop = 0.52 - bevelSlope * 0.34;
      let z = (plateTop + u * 0.48 + (h2 - 0.5) * 0.22) * inside - (1.0 - inside) * 2.0;

      if (z > z1) {
        z2 = z1;
        z1 = z;
        bestU = u;
        bestV = v;
        bestEd = ed;
        bestDir = dir;
        bestH = vec2f(h1, h2);
      } else if (z > z2) {
        z2 = z;
      }
    }
  }

  let perpBest = vec2f(-bestDir.y, bestDir.x);
  let bevelZone = smoothstep(0.52, 0.94, bestEd);
  let du = sign(bestU) * bevelZone * 0.95 + 0.48;
  let dv = sign(bestV) * bevelZone * 1.15;
  let gradXY = bestDir * du + perpBest * dv;
  let bv = uni.bevel.x;
  let n = normalize(vec3f(-gradXY.x * 0.38 * bv, -gradXY.y * 0.38 * bv, 1.0));

  let lKey = normalize(vec3f(-0.4, 0.62, 0.68));
  let hVec = normalize(lKey + vec3f(0.0, 0.0, 1.0));
  let diff = clamp(dot(n, lKey), 0.0, 1.0);
  let spec = pow(clamp(dot(n, hVec), 0.0, 1.0), 26.0);
  let rim = smoothstep(0.68, 0.94, bestEd) * (1.0 - smoothstep(0.94, 1.0, bestEd)) * (0.35 + 0.65 * diff);

  // Subtle mineral strata grain along each plate
  let strata = 0.92 + 0.08 * sin(bestU * 34.0 + bestH.x * 6.2831 + bestV * 4.0);

  let gap = max(0.0, z1 - z2);
  let ao = smoothstep(0.0, 0.24, gap);

  let palShift = bestH.y * 0.1 + bestDir.y * 0.06 + diff * 0.04;
  let baseCol = sk_vivid(sk_palette(uni.hue.x + palShift), uni.sat.x);
  let edgeCol = sk_vivid(sk_palette(uni.hue.x + palShift - 0.06), min(1.0, uni.sat.x * 1.15));

  // Dark mode: deep obsidian slate with crisp metallic bevel catchlights
  let darkBase = mix(vec3f(0.008, 0.01, 0.016), baseCol * (0.14 + 0.68 * diff) * strata, ao);
  let darkCol = darkBase
    + edgeCol * rim * 0.55 * ao
    + mix(edgeCol, vec3f(0.94, 0.97, 1.0), 0.6) * spec * 0.42 * ao;

  // Light mode: architectural limestone/travertine plates with crisp shadow seams
  let stone = mix(vec3f(0.81, 0.82, 0.85), vec3f(0.965, 0.962, 0.955), diff);
  let lightBase = mix(vec3f(0.42, 0.44, 0.48), mix(stone, baseCol, 0.2) * strata, ao);
  let lightCol = lightBase
    + vec3f(0.99, 0.99, 1.0) * (rim * 0.18 + spec * 0.24) * ao;

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.2), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.38, -0.2, uni.tone.x);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}
${GLSL_PALETTE}

vec2 shale_flow(vec2 p, float t, float drift) {
  vec2 q = p * 0.18 * drift + vec2(t * 0.04, t * 0.03);
  float a = fbm(q) * 6.28318 * 0.65 + sin(p.x * 0.12 - p.y * 0.09) * 0.45;
  return vec2(cos(a), sin(a));
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.055);

  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.2 * u_pointer.z;
  vec2 p = (uv - vec2(0.5 * aspect, 0.5) - m) * u_density.x + vec2(0.0, u_scroll.x * 0.5);

  vec2 ip = floor(p);
  float z1 = -10.0;
  float z2 = -10.0;
  float bestU = 0.0;
  float bestV = 0.0;
  float bestEd = 1.0;
  vec2 bestDir = vec2(1.0, 0.0);
  vec2 bestH = vec2(0.5, 0.5);

  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 cell = ip + vec2(float(i), float(j));
      float h1 = hash(cell);
      float h2 = hash(cell + vec2(19.7, 73.1));
      vec2 c = cell + 0.18 + 0.64 * vec2(h1, h2);

      vec2 flow = shale_flow(c, t, u_drift.x);
      float angOff = (h1 - 0.5) * 0.3;
      float ca = cos(angOff);
      float sa = sin(angOff);
      vec2 dir = vec2(flow.x * ca - flow.y * sa, flow.x * sa + flow.y * ca);
      vec2 perp = vec2(-dir.y, dir.x);

      vec2 d = p - c;
      float u = dot(d, dir);
      float v = dot(d, perp);

      float rx = 0.78;
      float ry = 0.52;
      float au = abs(u) / rx;
      float av = abs(v) / ry;
      float ed = pow(au * au * au + av * av * av, 0.3333);
      float inside = 1.0 - smoothstep(0.88, 1.0, ed);

      float bevelSlope = smoothstep(0.55, 0.98, ed);
      float plateTop = 0.52 - bevelSlope * 0.34;
      float z = (plateTop + u * 0.48 + (h2 - 0.5) * 0.22) * inside - (1.0 - inside) * 2.0;

      if (z > z1) {
        z2 = z1;
        z1 = z;
        bestU = u;
        bestV = v;
        bestEd = ed;
        bestDir = dir;
        bestH = vec2(h1, h2);
      } else if (z > z2) {
        z2 = z;
      }
    }
  }

  vec2 perpBest = vec2(-bestDir.y, bestDir.x);
  float bevelZone = smoothstep(0.52, 0.94, bestEd);
  float du = sign(bestU) * bevelZone * 0.95 + 0.48;
  float dv = sign(bestV) * bevelZone * 1.15;
  vec2 gradXY = bestDir * du + perpBest * dv;
  float bv = u_bevel.x;
  vec3 n = normalize(vec3(-gradXY.x * 0.38 * bv, -gradXY.y * 0.38 * bv, 1.0));

  vec3 lKey = normalize(vec3(-0.4, 0.62, 0.68));
  vec3 hVec = normalize(lKey + vec3(0.0, 0.0, 1.0));
  float diff = clamp(dot(n, lKey), 0.0, 1.0);
  float spec = pow(clamp(dot(n, hVec), 0.0, 1.0), 26.0);
  float rim = smoothstep(0.68, 0.94, bestEd) * (1.0 - smoothstep(0.94, 1.0, bestEd)) * (0.35 + 0.65 * diff);

  float strata = 0.92 + 0.08 * sin(bestU * 34.0 + bestH.x * 6.2831 + bestV * 4.0);

  float gap = max(0.0, z1 - z2);
  float ao = smoothstep(0.0, 0.24, gap);

  float palShift = bestH.y * 0.1 + bestDir.y * 0.06 + diff * 0.04;
  vec3 baseCol = sk_vivid(sk_palette(u_hue.x + palShift), u_sat.x);
  vec3 edgeCol = sk_vivid(sk_palette(u_hue.x + palShift - 0.06), min(1.0, u_sat.x * 1.15));

  vec3 darkBase = mix(vec3(0.008, 0.01, 0.016), baseCol * (0.14 + 0.68 * diff) * strata, ao);
  vec3 darkCol = darkBase
    + edgeCol * rim * 0.55 * ao
    + mix(edgeCol, vec3(0.94, 0.97, 1.0), 0.6) * spec * 0.42 * ao;

  vec3 stone = mix(vec3(0.81, 0.82, 0.85), vec3(0.965, 0.962, 0.955), diff);
  vec3 lightBase = mix(vec3(0.42, 0.44, 0.48), mix(stone, baseCol, 0.2) * strata, ao);
  vec3 lightCol = lightBase
    + vec3(0.99, 0.99, 1.0) * (rim * 0.18 + spec * 0.24) * ao;

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.2), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.38, -0.2, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
