import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

/**
 * Twin-wing hyperbolic paraboloid shell with perspective-compressed ribs,
 * cast seam shadow between overlapping canopies, and photographic DOF.
 */
export const saddle: ShaderDefinition = {
  name: 'saddle',
  uniforms: {
    speed: { size: 1, default: 0.18 },
    ribs: { size: 1, default: 20.0 },
    arch: { size: 1, default: 1.15 },
    hue: { size: 1, default: 0.58 },
    sat: { size: 1, default: 0.14 },
    tone: { size: 1, default: 0.95 },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}
${WGSL_PALETTE}

fn saddle_z(p: vec2f, t: f32, arch: f32) -> f32 {
  let u = p.x * 1.15;
  let v = p.y * 1.15;
  let hyp = (u * u - v * v) * 0.36 * arch;
  let swell = sin(u * 1.6 + t * 0.24) * cos(v * 1.3 - t * 0.19) * 0.28;
  let drift = (vnoise(p * 0.9 + vec2f(t * 0.07, -t * 0.05)) - 0.5) * 0.18;
  return hyp + swell + drift;
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.045);

  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.22 * uni.pointer.z;

  // Perspective foreshortening: compresses ribs smoothly toward far right & top-right
  let persp = 1.0 + (in.uv.x - 0.28) * 0.62 + (in.uv.y - 0.48) * 0.22;
  let base = uv - vec2f(0.46 * aspect, 0.5) - m;
  let p = (base / max(persp, 0.42)) + vec2f(0.0, uni.scroll.x * 0.16);

  // Surface normal via finite differences for studio plaster shading
  let eps = 0.016;
  let h0 = saddle_z(p, t, uni.arch.x);
  let hx = saddle_z(p + vec2f(eps, 0.0), t, uni.arch.x) - h0;
  let hy = saddle_z(p + vec2f(0.0, eps), t, uni.arch.x) - h0;
  let n = normalize(vec3f(-hx / eps * 0.45, -hy / eps * 0.45, 1.0));

  let lKey = normalize(vec3f(-0.52, 0.58, 0.63));
  let diff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  let spec = pow(clamp(dot(n, normalize(lKey + vec3f(0.0, 0.0, 1.0))), 0.0, 1.0), 22.0);
  let fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.5);

  // Foreground wing ribs: sweeping curved seams
  let fgPhase = (p.x * 0.78 + p.y * 0.52 + h0 * 0.48) * uni.ribs.x - t * 0.24;
  let fgF = fract(fgPhase);
  let fgSeam = exp(-pow(fgF - 0.5, 2.0) / 0.0038);
  let fgTrough = exp(-pow(fgF - 0.55, 2.0) / 0.018);

  // Secondary upper-left receding canopy wing (like an intersecting shell edge)
  let wingEdge = (-p.x * 0.68 + p.y * 0.74) - (0.34 + sin(p.x * 1.4 + t * 0.22) * 0.08);
  let wingMask = smoothstep(-0.012, 0.012, wingEdge);
  let wingShadow = exp(-max(0.0, -wingEdge) * 16.0) * step(0.0, -wingEdge) * 0.28;
  let wingPhase = (p.x * 0.35 - p.y * 0.88 + h0 * 0.22) * (uni.ribs.x * 0.72) + t * 0.18;
  let wingF = fract(wingPhase);
  let wingSeam = exp(-pow(wingF - 0.5, 2.0) / 0.0075);

  // Photographic depth-of-field: tack sharp in mid-foreground, soft in far corners
  let focusDist = length(in.uv - vec2f(0.52, 0.44));
  let dof = smoothstep(0.16, 0.82, focusDist);
  let fgSeamSharp = mix(fgSeam, fgSeam * 0.42, dof);
  let wingSeamSoft = wingSeam * 0.55;

  let pal = sk_vivid(sk_palette(uni.hue.x + h0 * 0.15 + in.uv.y * 0.1), uni.sat.x);

  // Light theme: museum-grade white alabaster & cool slate studio gradient
  let alabaster = mix(vec3f(0.825, 0.845, 0.88), vec3f(0.962, 0.968, 0.978), diff);
  let fgLight = mix(alabaster, pal, 0.12)
    - vec3f(0.065, 0.072, 0.09) * fgTrough * (1.0 - dof * 0.45)
    + vec3f(0.115, 0.12, 0.125) * fgSeamSharp
    + vec3f(0.045) * (spec + fres * 0.4);
  let fgLightShaded = fgLight * (1.0 - wingShadow);

  let wingLight = mix(vec3f(0.84, 0.86, 0.895), vec3f(0.935, 0.945, 0.96), diff * 0.85)
    - vec3f(0.04, 0.045, 0.06) * wingSeamSoft;
  let lightCol = mix(fgLightShaded, mix(wingLight, pal, 0.1), wingMask);

  // Dark theme: architectural obsidian shell with luminous hairline ribs
  let obsidian = vec3f(0.014, 0.016, 0.022) + pal * (diff * 0.12 + fres * 0.15);
  let fgDark = (obsidian
    + mix(pal, vec3f(0.93, 0.95, 0.99), 0.74) * fgSeamSharp * 0.52
    + vec3f(0.88, 0.92, 1.0) * spec * 0.18) * (1.0 - wingShadow * 0.65);
  let wingDark = vec3f(0.01, 0.012, 0.018) + pal * diff * 0.08
    + mix(pal, vec3f(0.85, 0.88, 0.94), 0.65) * wingSeamSoft * 0.34;
  let darkCol = mix(fgDark, wingDark, wingMask);

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.3), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.35, -0.2, uni.tone.x);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}
${GLSL_PALETTE}

float saddle_z(vec2 p, float t, float arch) {
  float u = p.x * 1.15;
  float v = p.y * 1.15;
  float hyp = (u * u - v * v) * 0.36 * arch;
  float swell = sin(u * 1.6 + t * 0.24) * cos(v * 1.3 - t * 0.19) * 0.28;
  float drift = (vnoise(p * 0.9 + vec2(t * 0.07, -t * 0.05)) - 0.5) * 0.18;
  return hyp + swell + drift;
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.045);

  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.22 * u_pointer.z;

  float persp = 1.0 + (v_uv.x - 0.28) * 0.62 + (v_uv.y - 0.48) * 0.22;
  vec2 base = uv - vec2(0.46 * aspect, 0.5) - m;
  vec2 p = (base / max(persp, 0.42)) + vec2(0.0, u_scroll.x * 0.16);

  float eps = 0.016;
  float h0 = saddle_z(p, t, u_arch.x);
  float hx = saddle_z(p + vec2(eps, 0.0), t, u_arch.x) - h0;
  float hy = saddle_z(p + vec2(0.0, eps), t, u_arch.x) - h0;
  vec3 n = normalize(vec3(-hx / eps * 0.45, -hy / eps * 0.45, 1.0));

  vec3 lKey = normalize(vec3(-0.52, 0.58, 0.63));
  float diff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  float spec = pow(clamp(dot(n, normalize(lKey + vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 22.0);
  float fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.5);

  float fgPhase = (p.x * 0.78 + p.y * 0.52 + h0 * 0.48) * u_ribs.x - t * 0.24;
  float fgF = fract(fgPhase);
  float fgSeam = exp(-pow(fgF - 0.5, 2.0) / 0.0038);
  float fgTrough = exp(-pow(fgF - 0.55, 2.0) / 0.018);

  float wingEdge = (-p.x * 0.68 + p.y * 0.74) - (0.34 + sin(p.x * 1.4 + t * 0.22) * 0.08);
  float wingMask = smoothstep(-0.012, 0.012, wingEdge);
  float wingShadow = exp(-max(0.0, -wingEdge) * 16.0) * step(0.0, -wingEdge) * 0.28;
  float wingPhase = (p.x * 0.35 - p.y * 0.88 + h0 * 0.22) * (u_ribs.x * 0.72) + t * 0.18;
  float wingF = fract(wingPhase);
  float wingSeam = exp(-pow(wingF - 0.5, 2.0) / 0.0075);

  float focusDist = length(v_uv - vec2(0.52, 0.44));
  float dof = smoothstep(0.16, 0.82, focusDist);
  float fgSeamSharp = mix(fgSeam, fgSeam * 0.42, dof);
  float wingSeamSoft = wingSeam * 0.55;

  vec3 pal = sk_vivid(sk_palette(u_hue.x + h0 * 0.15 + v_uv.y * 0.1), u_sat.x);

  vec3 alabaster = mix(vec3(0.825, 0.845, 0.88), vec3(0.962, 0.968, 0.978), diff);
  vec3 fgLight = mix(alabaster, pal, 0.12)
    - vec3(0.065, 0.072, 0.09) * fgTrough * (1.0 - dof * 0.45)
    + vec3(0.115, 0.12, 0.125) * fgSeamSharp
    + vec3(0.045) * (spec + fres * 0.4);
  vec3 fgLightShaded = fgLight * (1.0 - wingShadow);

  vec3 wingLight = mix(vec3(0.84, 0.86, 0.895), vec3(0.935, 0.945, 0.96), diff * 0.85)
    - vec3(0.04, 0.045, 0.06) * wingSeamSoft;
  vec3 lightCol = mix(fgLightShaded, mix(wingLight, pal, 0.1), wingMask);

  vec3 obsidian = vec3(0.014, 0.016, 0.022) + pal * (diff * 0.12 + fres * 0.15);
  vec3 fgDark = (obsidian
    + mix(pal, vec3(0.93, 0.95, 0.99), 0.74) * fgSeamSharp * 0.52
    + vec3(0.88, 0.92, 1.0) * spec * 0.18) * (1.0 - wingShadow * 0.65);
  vec3 wingDark = vec3(0.01, 0.012, 0.018) + pal * diff * 0.08
    + mix(pal, vec3(0.85, 0.88, 0.94), 0.65) * wingSeamSoft * 0.34;
  vec3 darkCol = mix(fgDark, wingDark, wingMask);

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.3), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.35, -0.2, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
