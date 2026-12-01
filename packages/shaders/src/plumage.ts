import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

/**
 * Swirling 3D imbricated scales and plumage along a divergence-free curl field,
 * with Z-buffered overlap, deep crevice occlusion, and satin rim catchlights.
 */
export const plumage: ShaderDefinition = {
  name: 'plumage',
  uniforms: {
    speed: { size: 1, default: 0.18 },
    density: { size: 1, default: 9.0 },
    swirl: { size: 1, default: 1.35 },
    relief: { size: 1, default: 1.0 },
    hue: { size: 1, default: 0.54 },
    sat: { size: 1, default: 0.82 },
    tone: { size: 1, default: 0.0 },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}
${WGSL_PALETTE}

fn plumage_curl(p: vec2f, t: f32, swirl: f32) -> vec2f {
  let e = 0.08;
  let q = p * 0.22 * swirl + vec2f(t * 0.05, -t * 0.04);
  let n1 = fbm(q + vec2f(0.0, e));
  let n2 = fbm(q - vec2f(0.0, e));
  let n3 = fbm(q + vec2f(e, 0.0));
  let n4 = fbm(q - vec2f(e, 0.0));
  let c = vec2f(n1 - n2, -(n3 - n4));
  return normalize(c + vec2f(1e-4, 0.0));
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.065);

  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.22 * uni.pointer.z;
  let p = (uv - vec2f(0.5 * aspect, 0.5) - m) * uni.density.x + vec2f(0.0, uni.scroll.x * 0.6);

  let ip = floor(p);
  var z1 = -10.0;
  var z2 = -10.0;
  var bestU = 0.0;
  var bestV = 0.0;
  var bestR2 = 1.0;
  var bestRx = 0.72;
  var bestRy = 0.44;
  var bestDome = 0.0;
  var bestDir = vec2f(1.0, 0.0);
  var bestH = vec2f(0.5, 0.5);

  for (var j: i32 = -1; j <= 1; j = j + 1) {
    for (var i: i32 = -1; i <= 1; i = i + 1) {
      let cell = ip + vec2f(f32(i), f32(j));
      let h1 = hash(cell);
      let h2 = hash(cell + vec2f(37.2, 91.7));
      let c = cell + 0.16 + 0.68 * vec2f(h1, h2);

      let flow = plumage_curl(c, t, uni.swirl.x);
      let angOff = (h1 - 0.5) * 0.24;
      let ca = cos(angOff);
      let sa = sin(angOff);
      let dir = vec2f(flow.x * ca - flow.y * sa, flow.x * sa + flow.y * ca);
      let perp = vec2f(-dir.y, dir.x);

      let d = p - c;
      let u = dot(d, dir);
      let v = dot(d, perp);

      let taper = clamp(0.76 + 0.34 * u, 0.36, 1.18);
      let rx = 0.74;
      let ry = 0.46 * taper;
      let r2 = (u / rx) * (u / rx) + (v / ry) * (v / ry);
      let inside = 1.0 - smoothstep(0.84, 1.0, r2);

      let dome = sqrt(max(0.0, 1.0 - min(r2, 1.0)));
      let z = (dome * 0.68 + u * 0.54 + (h2 - 0.5) * 0.18) * inside - (1.0 - inside) * 2.0;

      if (z > z1) {
        z2 = z1;
        z1 = z;
        bestU = u;
        bestV = v;
        bestR2 = r2;
        bestRx = rx;
        bestRy = ry;
        bestDome = dome;
        bestDir = dir;
        bestH = vec2f(h1, h2);
      } else if (z > z2) {
        z2 = z;
      }
    }
  }

  let perpBest = vec2f(-bestDir.y, bestDir.x);
  let safeDome = max(bestDome, 0.16);
  let du = -bestU / (bestRx * bestRx * safeDome) + 0.54;
  let dv = -bestV / (bestRy * bestRy * safeDome);
  let gradXY = bestDir * du + perpBest * dv;
  let relief = uni.relief.x;
  let n = normalize(vec3f(-gradXY.x * 0.4 * relief, -gradXY.y * 0.4 * relief, 1.0));

  let lKey = normalize(vec3f(-0.36, 0.58, 0.73));
  let hVec = normalize(lKey + vec3f(0.0, 0.0, 1.0));
  let diff = clamp(dot(n, lKey), 0.0, 1.0);
  let spec = pow(clamp(dot(n, hVec), 0.0, 1.0), 18.0);
  let rim = smoothstep(0.42, 0.94, bestR2) * (0.28 + 0.72 * diff);
  let rib = 0.93 + 0.07 * sin(bestV * 24.0 + bestH.x * 6.2831);

  let gap = max(0.0, z1 - z2);
  let ao = smoothstep(0.0, 0.26, gap) * (1.0 - smoothstep(0.86, 1.0, bestR2) * 0.35);

  let palShift = bestDir.x * 0.07 + bestH.y * 0.08 + diff * 0.05;
  let baseCol = sk_vivid(sk_palette(uni.hue.x + palShift), uni.sat.x);
  let crestCol = sk_vivid(sk_palette(uni.hue.x + palShift - 0.05), min(1.0, uni.sat.x * 1.1));

  // Dark mode: deep obsidian crevices with satin-anodized cerulean/jewel scales
  let darkBase = mix(vec3f(0.008, 0.012, 0.018), baseCol * (0.16 + 0.72 * diff) * rib, ao);
  let darkCol = darkBase
    + crestCol * rim * 0.42 * ao
    + mix(crestCol, vec3f(0.92, 0.96, 1.0), 0.5) * spec * 0.36 * ao;

  // Light mode: sculpted porcelain/alabaster scales with soft graphite occlusion
  let alabaster = mix(vec3f(0.82, 0.84, 0.88), vec3f(0.975, 0.972, 0.965), diff);
  let lightBase = mix(vec3f(0.46, 0.49, 0.55), mix(alabaster, baseCol, 0.26) * rib, ao);
  let lightCol = lightBase
    + vec3f(0.99, 0.99, 1.0) * (rim * 0.14 + spec * 0.22) * ao;

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.15), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.4, -0.22, uni.tone.x);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}
${GLSL_PALETTE}

vec2 plumage_curl(vec2 p, float t, float swirl) {
  float e = 0.08;
  vec2 q = p * 0.22 * swirl + vec2(t * 0.05, -t * 0.04);
  float n1 = fbm(q + vec2(0.0, e));
  float n2 = fbm(q - vec2(0.0, e));
  float n3 = fbm(q + vec2(e, 0.0));
  float n4 = fbm(q - vec2(e, 0.0));
  vec2 c = vec2(n1 - n2, -(n3 - n4));
  return normalize(c + vec2(1e-4, 0.0));
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.065);

  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.22 * u_pointer.z;
  vec2 p = (uv - vec2(0.5 * aspect, 0.5) - m) * u_density.x + vec2(0.0, u_scroll.x * 0.6);

  vec2 ip = floor(p);
  float z1 = -10.0;
  float z2 = -10.0;
  float bestU = 0.0;
  float bestV = 0.0;
  float bestR2 = 1.0;
  float bestRx = 0.72;
  float bestRy = 0.44;
  float bestDome = 0.0;
  vec2 bestDir = vec2(1.0, 0.0);
  vec2 bestH = vec2(0.5, 0.5);

  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 cell = ip + vec2(float(i), float(j));
      float h1 = hash(cell);
      float h2 = hash(cell + vec2(37.2, 91.7));
      vec2 c = cell + 0.16 + 0.68 * vec2(h1, h2);

      vec2 flow = plumage_curl(c, t, u_swirl.x);
      float angOff = (h1 - 0.5) * 0.24;
      float ca = cos(angOff);
      float sa = sin(angOff);
      vec2 dir = vec2(flow.x * ca - flow.y * sa, flow.x * sa + flow.y * ca);
      vec2 perp = vec2(-dir.y, dir.x);

      vec2 d = p - c;
      float u = dot(d, dir);
      float v = dot(d, perp);

      float taper = clamp(0.76 + 0.34 * u, 0.36, 1.18);
      float rx = 0.74;
      float ry = 0.46 * taper;
      float r2 = (u / rx) * (u / rx) + (v / ry) * (v / ry);
      float inside = 1.0 - smoothstep(0.84, 1.0, r2);

      float dome = sqrt(max(0.0, 1.0 - min(r2, 1.0)));
      float z = (dome * 0.68 + u * 0.54 + (h2 - 0.5) * 0.18) * inside - (1.0 - inside) * 2.0;

      if (z > z1) {
        z2 = z1;
        z1 = z;
        bestU = u;
        bestV = v;
        bestR2 = r2;
        bestRx = rx;
        bestRy = ry;
        bestDome = dome;
        bestDir = dir;
        bestH = vec2(h1, h2);
      } else if (z > z2) {
        z2 = z;
      }
    }
  }

  vec2 perpBest = vec2(-bestDir.y, bestDir.x);
  float safeDome = max(bestDome, 0.16);
  float du = -bestU / (bestRx * bestRx * safeDome) + 0.54;
  float dv = -bestV / (bestRy * bestRy * safeDome);
  vec2 gradXY = bestDir * du + perpBest * dv;
  float relief = u_relief.x;
  vec3 n = normalize(vec3(-gradXY.x * 0.4 * relief, -gradXY.y * 0.4 * relief, 1.0));

  vec3 lKey = normalize(vec3(-0.36, 0.58, 0.73));
  vec3 hVec = normalize(lKey + vec3(0.0, 0.0, 1.0));
  float diff = clamp(dot(n, lKey), 0.0, 1.0);
  float spec = pow(clamp(dot(n, hVec), 0.0, 1.0), 18.0);
  float rim = smoothstep(0.42, 0.94, bestR2) * (0.28 + 0.72 * diff);
  float rib = 0.93 + 0.07 * sin(bestV * 24.0 + bestH.x * 6.2831);

  float gap = max(0.0, z1 - z2);
  float ao = smoothstep(0.0, 0.26, gap) * (1.0 - smoothstep(0.86, 1.0, bestR2) * 0.35);

  float palShift = bestDir.x * 0.07 + bestH.y * 0.08 + diff * 0.05;
  vec3 baseCol = sk_vivid(sk_palette(u_hue.x + palShift), u_sat.x);
  vec3 crestCol = sk_vivid(sk_palette(u_hue.x + palShift - 0.05), min(1.0, u_sat.x * 1.1));

  vec3 darkBase = mix(vec3(0.008, 0.012, 0.018), baseCol * (0.16 + 0.72 * diff) * rib, ao);
  vec3 darkCol = darkBase
    + crestCol * rim * 0.42 * ao
    + mix(crestCol, vec3(0.92, 0.96, 1.0), 0.5) * spec * 0.36 * ao;

  vec3 alabaster = mix(vec3(0.82, 0.84, 0.88), vec3(0.975, 0.972, 0.965), diff);
  vec3 lightBase = mix(vec3(0.46, 0.49, 0.55), mix(alabaster, baseCol, 0.26) * rib, ao);
  vec3 lightCol = lightBase
    + vec3(0.99, 0.99, 1.0) * (rim * 0.14 + spec * 0.22) * ao;

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.15), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.4, -0.22, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
