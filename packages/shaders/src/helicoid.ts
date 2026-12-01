import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

/**
 * Sweeping helical architectural ramp with perspective-foreshortened
 * radial ribs, overlapping upper gallery shadow, and studio porcelain light.
 */
export const helicoid: ShaderDefinition = {
  name: 'helicoid',
  uniforms: {
    speed: { size: 1, default: 0.18 },
    ribs: { size: 1, default: 22.0 },
    twist: { size: 1, default: 1.25 },
    hue: { size: 1, default: 0.58 },
    sat: { size: 1, default: 0.13 },
    tone: { size: 1, default: 0.95 },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}
${WGSL_PALETTE}

fn helicoid_h(p: vec2f, t: f32, twist: f32) -> f32 {
  let r = length(p);
  let a = atan2(p.y, p.x);
  let ramp = sin(a * 2.0 + r * 2.6 * twist - t * 0.28) * 0.42;
  let swell = cos(r * 3.1 - a + t * 0.18) * 0.24;
  let n = (vnoise(p * 0.85 + vec2f(t * 0.06, -t * 0.05)) - 0.5) * 0.14;
  return ramp + swell + n;
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.045);

  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.2 * uni.pointer.z;

  // Off-center helical atrium focal point with subtle perspective compression
  let persp = 1.0 + (in.uv.x - 0.34) * 0.55 + (in.uv.y - 0.46) * 0.26;
  let pivot = vec2f(0.18 * aspect, 0.72) + m * 0.6;
  let p = ((uv - pivot) / max(persp, 0.44)) + vec2f(0.0, uni.scroll.x * 0.16);

  let eps = 0.016;
  let h0 = helicoid_h(p, t, uni.twist.x);
  let hx = helicoid_h(p + vec2f(eps, 0.0), t, uni.twist.x) - h0;
  let hy = helicoid_h(p + vec2f(0.0, eps), t, uni.twist.x) - h0;
  let n = normalize(vec3f(-hx / eps * 0.44, -hy / eps * 0.44, 1.0));

  let lKey = normalize(vec3f(-0.48, 0.62, 0.62));
  let diff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  let spec = pow(clamp(dot(n, normalize(lKey + vec3f(0.0, 0.0, 1.0))), 0.0, 1.0), 22.0);
  let fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.4);

  // Helical ribs spiraling smoothly around the atrium pivot
  let r = length(p);
  let ang = atan2(p.y, p.x);
  let ribPhase = (r * 0.95 + ang * 0.22 * uni.twist.x + h0 * 0.26) * uni.ribs.x - t * 0.22;
  let ribF = fract(ribPhase);

  let focusDist = length(in.uv - vec2f(0.54, 0.45));
  let dof = smoothstep(0.18, 0.84, focusDist);
  let seamWidth = mix(0.0038, 0.012, dof);
  let seam = exp(-pow(ribF - 0.5, 2.0) / seamWidth);
  let trough = exp(-pow(ribF - 0.56, 2.0) / 0.02) * (1.0 - dof * 0.5);

  // Overlapping upper gallery edge with soft cast shadow
  let galleryEdge = (in.uv.y - 0.78) - (in.uv.x - 0.18) * 0.36 + sin(in.uv.x * 2.8 - t * 0.18) * 0.04;
  let galleryMask = smoothstep(-0.01, 0.01, galleryEdge);
  let castShadow = exp(-max(0.0, -galleryEdge) * 18.0) * step(0.0, -galleryEdge) * 0.26;
  let upperSeam = exp(-pow(fract((r * 0.7 - ang * 0.18) * uni.ribs.x * 0.75) - 0.5, 2.0) / 0.014);

  let pal = sk_vivid(sk_palette(uni.hue.x + h0 * 0.15 + in.uv.y * 0.1), uni.sat.x);

  // Light theme: high-key alabaster & cool porcelain studio shading
  let alabaster = mix(vec3f(0.825, 0.845, 0.88), vec3f(0.964, 0.969, 0.979), diff);
  let fgLight = (mix(alabaster, pal, 0.12)
    - vec3f(0.06, 0.068, 0.088) * trough
    + vec3f(0.115, 0.12, 0.125) * seam * mix(1.0, 0.44, dof)
    + vec3f(0.046) * (spec + fres * 0.4)) * (1.0 - castShadow);
  let bgLight = mix(vec3f(0.80, 0.82, 0.86), vec3f(0.92, 0.935, 0.955), diff * 0.85)
    + vec3f(0.06) * upperSeam;
  let lightCol = mix(fgLight, mix(bgLight, pal, 0.1), galleryMask);

  // Dark theme: architectural obsidian atrium with luminous silver ribs
  let obsidian = vec3f(0.013, 0.015, 0.021) + pal * (diff * 0.12 + fres * 0.15);
  let fgDark = (obsidian
    + mix(pal, vec3f(0.92, 0.95, 0.99), 0.74) * seam * mix(1.0, 0.44, dof) * 0.52
    + vec3f(0.88, 0.92, 1.0) * spec * 0.18) * (1.0 - castShadow * 0.65);
  let bgDark = vec3f(0.01, 0.012, 0.017) + pal * diff * 0.08
    + mix(pal, vec3f(0.85, 0.9, 0.96), 0.65) * upperSeam * 0.25;
  let darkCol = mix(fgDark, bgDark, galleryMask);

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

float helicoid_h(vec2 p, float t, float twist) {
  float r = length(p);
  float a = atan(p.y, p.x);
  float ramp = sin(a * 2.0 + r * 2.6 * twist - t * 0.28) * 0.42;
  float swell = cos(r * 3.1 - a + t * 0.18) * 0.24;
  float n = (vnoise(p * 0.85 + vec2(t * 0.06, -t * 0.05)) - 0.5) * 0.14;
  return ramp + swell + n;
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.045);

  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.2 * u_pointer.z;

  // Off-center helical atrium focal point with subtle perspective compression
  float persp = 1.0 + (v_uv.x - 0.34) * 0.55 + (v_uv.y - 0.46) * 0.26;
  vec2 pivot = vec2(0.18 * aspect, 0.72) + m * 0.6;
  vec2 p = ((uv - pivot) / max(persp, 0.44)) + vec2(0.0, u_scroll.x * 0.16);

  float eps = 0.016;
  float h0 = helicoid_h(p, t, u_twist.x);
  float hx = helicoid_h(p + vec2(eps, 0.0), t, u_twist.x) - h0;
  float hy = helicoid_h(p + vec2(0.0, eps), t, u_twist.x) - h0;
  vec3 n = normalize(vec3(-hx / eps * 0.44, -hy / eps * 0.44, 1.0));

  vec3 lKey = normalize(vec3(-0.48, 0.62, 0.62));
  float diff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  float spec = pow(clamp(dot(n, normalize(lKey + vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 22.0);
  float fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.4);

  // Helical ribs spiraling smoothly around the atrium pivot
  float r = length(p);
  float ang = atan(p.y, p.x);
  float ribPhase = (r * 0.95 + ang * 0.22 * u_twist.x + h0 * 0.26) * u_ribs.x - t * 0.22;
  float ribF = fract(ribPhase);

  float focusDist = length(v_uv - vec2(0.54, 0.45));
  float dof = smoothstep(0.18, 0.84, focusDist);
  float seamWidth = mix(0.0038, 0.012, dof);
  float seam = exp(-pow(ribF - 0.5, 2.0) / seamWidth);
  float trough = exp(-pow(ribF - 0.56, 2.0) / 0.02) * (1.0 - dof * 0.5);

  // Overlapping upper gallery edge with soft cast shadow
  float galleryEdge = (v_uv.y - 0.78) - (v_uv.x - 0.18) * 0.36 + sin(v_uv.x * 2.8 - t * 0.18) * 0.04;
  float galleryMask = smoothstep(-0.01, 0.01, galleryEdge);
  float castShadow = exp(-max(0.0, -galleryEdge) * 18.0) * step(0.0, -galleryEdge) * 0.26;
  float upperSeam = exp(-pow(fract((r * 0.7 - ang * 0.18) * u_ribs.x * 0.75) - 0.5, 2.0) / 0.014);

  vec3 pal = sk_vivid(sk_palette(u_hue.x + h0 * 0.15 + v_uv.y * 0.1), u_sat.x);

  // Light theme: high-key alabaster & cool porcelain studio shading
  vec3 alabaster = mix(vec3(0.825, 0.845, 0.88), vec3(0.964, 0.969, 0.979), diff);
  vec3 fgLight = (mix(alabaster, pal, 0.12)
    - vec3(0.06, 0.068, 0.088) * trough
    + vec3(0.115, 0.12, 0.125) * seam * mix(1.0, 0.44, dof)
    + vec3(0.046) * (spec + fres * 0.4)) * (1.0 - castShadow);
  vec3 bgLight = mix(vec3(0.80, 0.82, 0.86), vec3(0.92, 0.935, 0.955), diff * 0.85)
    + vec3(0.06) * upperSeam;
  vec3 lightCol = mix(fgLight, mix(bgLight, pal, 0.1), galleryMask);

  // Dark theme: architectural obsidian atrium with luminous silver ribs
  vec3 obsidian = vec3(0.013, 0.015, 0.021) + pal * (diff * 0.12 + fres * 0.15);
  vec3 fgDark = (obsidian
    + mix(pal, vec3(0.92, 0.95, 0.99), 0.74) * seam * mix(1.0, 0.44, dof) * 0.52
    + vec3(0.88, 0.92, 1.0) * spec * 0.18) * (1.0 - castShadow * 0.65);
  vec3 bgDark = vec3(0.01, 0.012, 0.017) + pal * diff * 0.08
    + mix(pal, vec3(0.85, 0.9, 0.96), 0.65) * upperSeam * 0.25;
  vec3 darkCol = mix(fgDark, bgDark, galleryMask);

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.3), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.35, -0.2, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
