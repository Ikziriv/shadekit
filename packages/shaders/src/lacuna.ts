import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const lacuna: ShaderDefinition = {
  name: 'lacuna',
  uniforms: {
    speed: { size: 1, default: 0.22 },
    cells: { size: 1, default: 3.2 },
    flow: { size: 1, default: 1.1 },
    hue: { size: 1, default: 0.52 },
    sat: { size: 1, default: 0.92 },
    tone: { size: 1, default: 0.04 },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}
${WGSL_PALETTE}

fn sk_hash2(p: vec2f) -> vec2f {
  let q = vec2f(dot(p, vec2f(127.1, 311.7)), dot(p, vec2f(269.5, 183.3)));
  return fract(sin(q) * 43758.5453);
}

// Returns (edgeDist = F2 - F1, cellDist = F1, cellIdHash)
fn sk_cell_web(x: vec2f, t: f32) -> vec3f {
  let n = floor(x);
  let f = fract(x);
  var d1 = 8.0;
  var d2 = 8.0;
  var id = 0.0;
  for (var j = -1; j <= 1; j++) {
    for (var i = -1; i <= 1; i++) {
      let g = vec2f(f32(i), f32(j));
      let o = sk_hash2(n + g);
      let anim = 0.5 + 0.42 * sin(t * 0.7 + 6.28318 * o);
      let r = g + anim - f;
      let d = dot(r, r);
      if (d < d1) {
        d2 = d1;
        d1 = d;
        id = o.x;
      } else if (d < d2) {
        d2 = d;
      }
    }
  }
  return vec3f(sqrt(d2) - sqrt(d1), sqrt(d1), id);
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.06);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.2 * uni.pointer.z;

  // Anisotropic diagonal shear + fluid fbm advection (sweeping bottom-left to top-right)
  let p0 = uv - vec2f(0.5 * aspect, 0.5) - m + vec2f(0.0, uni.scroll.x * 0.16);
  let rot = vec2f(p0.x * 0.82 - p0.y * 0.57, p0.x * 0.57 + p0.y * 0.82);
  let stretch = vec2f(rot.x * 1.45, rot.y * 0.72);

  let q = vec2f(
    fbm(stretch * 1.3 + vec2f(t * 0.16, -t * 0.12)),
    fbm(stretch * 1.3 + vec2f(4.3, 1.9) + vec2f(-t * 0.14, t * 0.1)),
  );
  let warped = stretch + (q - 0.5) * 0.68 * uni.flow.x;

  // Primary cellular soap-film / oil-on-ink webbing
  let c1 = sk_cell_web(warped * uni.cells.x, t);
  let c2 = sk_cell_web(warped * uni.cells.x * 1.85 + vec2f(2.7, -1.4), t * 1.2);

  // Diagonal negative-space mask: vast dark void upper-left, dense glowing lagoon lower-right
  let diag = in.uv.x * 0.85 - in.uv.y * 0.45 + (q.x - 0.5) * 0.22;
  let webZone = smoothstep(0.02, 0.52, diag);
  let poolZone = smoothstep(0.45, 0.92, diag + (q.y - 0.5) * 0.2);

  // Sweeping outer curved filament arc on the far left
  let arcCoord = p0.x + 0.42 * aspect + pow(p0.y * 0.9, 2.0) * 0.65 + (q.x - 0.5) * 0.06;
  let outerArc = exp(-arcCoord * arcCoord / 0.00045);

  // Razor-thin glowing cell walls + secondary capillary threads
  let wallThickness = mix(0.032, 0.075, poolZone);
  let wall1 = exp(-pow(c1.x / wallThickness, 2.0));
  let wall2 = exp(-pow(c2.x / 0.028, 2.0)) * 0.45;
  let filament = clamp((wall1 + wall2) * webZone + outerArc * 0.95, 0.0, 1.0);

  // Embedded dark oil droplets with bright thin rim rings
  let dropMask = smoothstep(0.24, 0.19, c2.y) * step(0.62, c2.z) * webZone;
  let dropRim = exp(-pow((c2.y - 0.21) / 0.018, 2.0)) * step(0.62, c2.z) * webZone;

  // Subtle radial cobalt atmospheric bloom in upper-center
  let bloomD = length(uv - vec2f(0.48 * aspect, 0.82));
  let atmoGlow = exp(-bloomD * bloomD / 0.16) * 0.24;

  let palMain = sk_vivid(sk_palette(uni.hue.x + c1.z * 0.08 + poolZone * 0.06), uni.sat.x);
  let palDeep = sk_vivid(sk_palette(uni.hue.x + 0.14), uni.sat.x);
  let lumWeb = filament * (1.0 - dropMask * 0.85) + dropRim * 0.85 + poolZone * 0.58 * (1.0 - dropMask * 0.9);

  // Dark mode: pitch obsidian void with glowing cyan/bioluminescent filaments
  let darkVoid = vec3f(0.008, 0.006, 0.014) + palDeep * atmoGlow;
  let darkCol = darkVoid
    + palMain * clamp(lumWeb, 0.0, 1.15)
    + vec3f(0.45, 0.7, 0.8) * pow(filament, 3.0) * 0.35;

  // Light mode: crisp gallery vellum with rich saturated ink-webbing
  let lightPaper = vec3f(0.95, 0.955, 0.965) - palDeep * atmoGlow * 0.25;
  let lightCol = mix(lightPaper, palMain * 0.55, clamp(lumWeb * 0.85, 0.0, 1.0))
    - vec3f(0.12) * pow(filament, 2.0) * 0.5;

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.18), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.9, 0.18)
    * mix(0.42, -0.25, uni.tone.x);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}
${GLSL_PALETTE}

vec2 sk_hash2(vec2 p) {
  vec2 q = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(q) * 43758.5453);
}

// Returns (edgeDist = F2 - F1, cellDist = F1, cellIdHash)
vec3 sk_cell_web(vec2 x, float t) {
  vec2 n = floor(x);
  vec2 f = fract(x);
  float d1 = 8.0;
  float d2 = 8.0;
  float id = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = sk_hash2(n + g);
      vec2 anim = 0.5 + 0.42 * sin(t * 0.7 + 6.28318 * o);
      vec2 r = g + anim - f;
      float d = dot(r, r);
      if (d < d1) {
        d2 = d1;
        d1 = d;
        id = o.x;
      } else if (d < d2) {
        d2 = d;
      }
    }
  }
  return vec3(sqrt(d2) - sqrt(d1), sqrt(d1), id);
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.06);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.2 * u_pointer.z;

  // Anisotropic diagonal shear + fluid fbm advection (sweeping bottom-left to top-right)
  vec2 p0 = uv - vec2(0.5 * aspect, 0.5) - m + vec2(0.0, u_scroll.x * 0.16);
  vec2 rot = vec2(p0.x * 0.82 - p0.y * 0.57, p0.x * 0.57 + p0.y * 0.82);
  vec2 stretch = vec2(rot.x * 1.45, rot.y * 0.72);

  vec2 q = vec2(
    fbm(stretch * 1.3 + vec2(t * 0.16, -t * 0.12)),
    fbm(stretch * 1.3 + vec2(4.3, 1.9) + vec2(-t * 0.14, t * 0.1))
  );
  vec2 warped = stretch + (q - 0.5) * 0.68 * u_flow.x;

  // Primary cellular soap-film / oil-on-ink webbing
  vec3 c1 = sk_cell_web(warped * u_cells.x, t);
  vec3 c2 = sk_cell_web(warped * u_cells.x * 1.85 + vec2(2.7, -1.4), t * 1.2);

  // Diagonal negative-space mask: vast dark void upper-left, dense glowing lagoon lower-right
  float diag = v_uv.x * 0.85 - v_uv.y * 0.45 + (q.x - 0.5) * 0.22;
  float webZone = smoothstep(0.02, 0.52, diag);
  float poolZone = smoothstep(0.45, 0.92, diag + (q.y - 0.5) * 0.2);

  // Sweeping outer curved filament arc on the far left
  float arcCoord = p0.x + 0.42 * aspect + pow(p0.y * 0.9, 2.0) * 0.65 + (q.x - 0.5) * 0.06;
  float outerArc = exp(-arcCoord * arcCoord / 0.00045);

  // Razor-thin glowing cell walls + secondary capillary threads
  float wallThickness = mix(0.032, 0.075, poolZone);
  float wall1 = exp(-pow(c1.x / wallThickness, 2.0));
  float wall2 = exp(-pow(c2.x / 0.028, 2.0)) * 0.45;
  float filament = clamp((wall1 + wall2) * webZone + outerArc * 0.95, 0.0, 1.0);

  // Embedded dark oil droplets with bright thin rim rings
  float dropMask = smoothstep(0.24, 0.19, c2.y) * step(0.62, c2.z) * webZone;
  float dropRim = exp(-pow((c2.y - 0.21) / 0.018, 2.0)) * step(0.62, c2.z) * webZone;

  // Subtle radial cobalt atmospheric bloom in upper-center
  float bloomD = length(uv - vec2(0.48 * aspect, 0.82));
  float atmoGlow = exp(-bloomD * bloomD / 0.16) * 0.24;

  vec3 palMain = sk_vivid(sk_palette(u_hue.x + c1.z * 0.08 + poolZone * 0.06), u_sat.x);
  vec3 palDeep = sk_vivid(sk_palette(u_hue.x + 0.14), u_sat.x);
  float lumWeb = filament * (1.0 - dropMask * 0.85) + dropRim * 0.85 + poolZone * 0.58 * (1.0 - dropMask * 0.9);

  // Dark mode: pitch obsidian void with glowing cyan/bioluminescent filaments
  vec3 darkVoid = vec3(0.008, 0.006, 0.014) + palDeep * atmoGlow;
  vec3 darkCol = darkVoid
    + palMain * clamp(lumWeb, 0.0, 1.15)
    + vec3(0.45, 0.7, 0.8) * pow(filament, 3.0) * 0.35;

  // Light mode: crisp gallery vellum with rich saturated ink-webbing
  vec3 lightPaper = vec3(0.95, 0.955, 0.965) - palDeep * atmoGlow * 0.25;
  vec3 lightCol = mix(lightPaper, palMain * 0.55, clamp(lumWeb * 0.85, 0.0, 1.0))
    - vec3(0.12) * pow(filament, 2.0) * 0.5;

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.18), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.9, 0.18)
    * mix(0.42, -0.25, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
