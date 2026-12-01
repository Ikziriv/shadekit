import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const canopy: ShaderDefinition = {
  name: 'canopy',
  uniforms: {
    speed: { size: 1, default: 0.18 },
    ribs: { size: 1, default: 20.0 },
    curve: { size: 1, default: 1.15 },
    hue: { size: 1, default: 0.58 },
    sat: { size: 1, default: 0.14 },
    tone: { size: 1, default: 0.95 },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}
${WGSL_PALETTE}

fn canopy_shell(p: vec2f, t: f32, curve: f32, phaseShift: f32) -> f32 {
  let w1 = sin(p.x * 1.25 * curve + cos(p.y * 0.95 - t * 0.22 + phaseShift) * 1.1 + t * 0.18);
  let w2 = cos(p.y * 1.45 * curve - p.x * 0.65 + phaseShift * 0.7 - t * 0.14);
  return w1 * 0.58 + w2 * 0.34;
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.045);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.18 * uni.pointer.z;

  // Perspective-foreshortened primary architectural wing
  let base = uv - vec2f(0.5 * aspect, 0.5) - m;
  let persp = 1.0 + (in.uv.x - 0.38) * 0.52 + (in.uv.y - 0.52) * 0.32;
  let p = (base / max(persp, 0.42)) + vec2f(0.0, uni.scroll.x * 0.16);

  // Foreground shell normal via finite differences
  let eps = 0.016;
  let h0 = canopy_shell(p, t, uni.curve.x, 0.0);
  let hx = canopy_shell(p + vec2f(eps, 0.0), t, uni.curve.x, 0.0) - h0;
  let hy = canopy_shell(p + vec2f(0.0, eps), t, uni.curve.x, 0.0) - h0;
  let n = normalize(vec3f(-hx / eps * 0.45, -hy / eps * 0.45, 1.0));

  let lKey = normalize(vec3f(-0.46, 0.64, 0.61));
  let diff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  let spec = pow(clamp(dot(n, normalize(lKey + vec3f(0.0, 0.0, 1.0))), 0.0, 1.0), 22.0);
  let fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.5);

  // Overlapping secondary wing in the upper-left with cast shadow
  let overlapEdge = (in.uv.y - 0.72) - (in.uv.x - 0.25) * 0.48
    + sin(in.uv.x * 3.2 - t * 0.2) * 0.055 + h0 * 0.04;
  let fgMask = 1.0 - smoothstep(-0.008, 0.008, overlapEdge);
  let castShadow = exp(-max(0.0, overlapEdge) * 16.0) * step(0.0, overlapEdge);

  // Foreground ribs with photographic DoF softening toward far corners
  let focusDist = length(in.uv - vec2f(0.56, 0.44));
  let dof = smoothstep(0.18, 0.82, focusDist);
  let ribPhase = (p.x * 0.68 + p.y * 0.62 + h0 * 0.46) * uni.ribs.x - t * 0.26;
  let ribF = fract(ribPhase);
  let ribWidth = mix(0.0042, 0.014, dof);
  let seam = exp(-pow(ribF - 0.5, 2.0) / ribWidth);
  let trough = exp(-pow(ribF - 0.57, 2.0) / 0.024) * (1.0 - dof * 0.55);

  // Receding background wing (softer DoF, slightly rotated rib axis)
  let bgRibPhase = (p.x * 0.84 - p.y * 0.42 + h0 * 0.25) * (uni.ribs.x * 0.82) - t * 0.18;
  let bgSeam = exp(-pow(fract(bgRibPhase) - 0.5, 2.0) / 0.018);

  let pal = sk_vivid(sk_palette(uni.hue.x + h0 * 0.16 + in.uv.y * 0.1), uni.sat.x);

  // Light theme: high-key alabaster/porcelain studio photography
  let fgLight = mix(vec3f(0.835, 0.855, 0.885), vec3f(0.96, 0.965, 0.975), diff);
  let fgColL = mix(fgLight, pal, 0.14)
    - vec3f(0.055, 0.065, 0.085) * trough
    + vec3f(0.11, 0.115, 0.12) * seam * mix(1.0, 0.48, dof)
    + vec3f(0.05) * (spec + fres * 0.4);
  let bgColL = mix(vec3f(0.76, 0.78, 0.82), vec3f(0.87, 0.885, 0.91), diff)
    + vec3f(0.05) * bgSeam
    - vec3f(0.12, 0.13, 0.16) * castShadow * 0.65;
  let lightCol = mix(bgColL, fgColL, fgMask);

  // Dark theme: architectural graphite-obsidian shells with crisp rimmed seams
  let fgDark = vec3f(0.015, 0.017, 0.024) + pal * (diff * 0.13 + fres * 0.16)
    + mix(pal, vec3f(0.92, 0.94, 0.98), 0.76) * seam * mix(0.55, 0.28, dof)
    + vec3f(0.85, 0.9, 1.0) * spec * 0.18;
  let bgDark = vec3f(0.008, 0.01, 0.015) + pal * (diff * 0.07)
    + vec3f(0.45, 0.5, 0.6) * bgSeam * 0.18
    - vec3f(0.01) * castShadow;
  let darkCol = mix(bgDark, fgDark, fgMask);

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.3), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.32, -0.2, uni.tone.x);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}
${GLSL_PALETTE}

float canopy_shell(vec2 p, float t, float curve, float phaseShift) {
  float w1 = sin(p.x * 1.25 * curve + cos(p.y * 0.95 - t * 0.22 + phaseShift) * 1.1 + t * 0.18);
  float w2 = cos(p.y * 1.45 * curve - p.x * 0.65 + phaseShift * 0.7 - t * 0.14);
  return w1 * 0.58 + w2 * 0.34;
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.045);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.18 * u_pointer.z;

  // Perspective-foreshortened primary architectural wing
  vec2 base = uv - vec2(0.5 * aspect, 0.5) - m;
  float persp = 1.0 + (v_uv.x - 0.38) * 0.52 + (v_uv.y - 0.52) * 0.32;
  vec2 p = (base / max(persp, 0.42)) + vec2(0.0, u_scroll.x * 0.16);

  // Foreground shell normal via finite differences
  float eps = 0.016;
  float h0 = canopy_shell(p, t, u_curve.x, 0.0);
  float hx = canopy_shell(p + vec2(eps, 0.0), t, u_curve.x, 0.0) - h0;
  float hy = canopy_shell(p + vec2(0.0, eps), t, u_curve.x, 0.0) - h0;
  vec3 n = normalize(vec3(-hx / eps * 0.45, -hy / eps * 0.45, 1.0));

  vec3 lKey = normalize(vec3(-0.46, 0.64, 0.61));
  float diff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  float spec = pow(clamp(dot(n, normalize(lKey + vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 22.0);
  float fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.5);

  // Overlapping secondary wing in the upper-left with cast shadow
  float overlapEdge = (v_uv.y - 0.72) - (v_uv.x - 0.25) * 0.48
    + sin(v_uv.x * 3.2 - t * 0.2) * 0.055 + h0 * 0.04;
  float fgMask = 1.0 - smoothstep(-0.008, 0.008, overlapEdge);
  float castShadow = exp(-max(0.0, overlapEdge) * 16.0) * step(0.0, overlapEdge);

  // Foreground ribs with photographic DoF softening toward far corners
  float focusDist = length(v_uv - vec2(0.56, 0.44));
  float dof = smoothstep(0.18, 0.82, focusDist);
  float ribPhase = (p.x * 0.68 + p.y * 0.62 + h0 * 0.46) * u_ribs.x - t * 0.26;
  float ribF = fract(ribPhase);
  float ribWidth = mix(0.0042, 0.014, dof);
  float seam = exp(-pow(ribF - 0.5, 2.0) / ribWidth);
  float trough = exp(-pow(ribF - 0.57, 2.0) / 0.024) * (1.0 - dof * 0.55);

  // Receding background wing (softer DoF, slightly rotated rib axis)
  float bgRibPhase = (p.x * 0.84 - p.y * 0.42 + h0 * 0.25) * (u_ribs.x * 0.82) - t * 0.18;
  float bgSeam = exp(-pow(fract(bgRibPhase) - 0.5, 2.0) / 0.018);

  vec3 pal = sk_vivid(sk_palette(u_hue.x + h0 * 0.16 + v_uv.y * 0.1), u_sat.x);

  // Light theme: high-key alabaster/porcelain studio photography
  vec3 fgLight = mix(vec3(0.835, 0.855, 0.885), vec3(0.96, 0.965, 0.975), diff);
  vec3 fgColL = mix(fgLight, pal, 0.14)
    - vec3(0.055, 0.065, 0.085) * trough
    + vec3(0.11, 0.115, 0.12) * seam * mix(1.0, 0.48, dof)
    + vec3(0.05) * (spec + fres * 0.4);
  vec3 bgColL = mix(vec3(0.76, 0.78, 0.82), vec3(0.87, 0.885, 0.91), diff)
    + vec3(0.05) * bgSeam
    - vec3(0.12, 0.13, 0.16) * castShadow * 0.65;
  vec3 lightCol = mix(bgColL, fgColL, fgMask);

  // Dark theme: architectural graphite-obsidian shells with crisp rimmed seams
  vec3 fgDark = vec3(0.015, 0.017, 0.024) + pal * (diff * 0.13 + fres * 0.16)
    + mix(pal, vec3(0.92, 0.94, 0.98), 0.76) * seam * mix(0.55, 0.28, dof)
    + vec3(0.85, 0.9, 1.0) * spec * 0.18;
  vec3 bgDark = vec3(0.008, 0.01, 0.015) + pal * (diff * 0.07)
    + vec3(0.45, 0.5, 0.6) * bgSeam * 0.18
    - vec3(0.01) * castShadow;
  vec3 darkCol = mix(bgDark, fgDark, fgMask);

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.3), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.32, -0.2, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};

