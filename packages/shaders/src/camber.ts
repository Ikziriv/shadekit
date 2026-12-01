import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const camber: ShaderDefinition = {
  name: 'camber',
  uniforms: {
    speed: { size: 1, default: 0.2 },
    ribs: { size: 1, default: 18.0 },
    curve: { size: 1, default: 1.3 },
    hue: { size: 1, default: 0.58 },
    sat: { size: 1, default: 0.18 },
    tone: { size: 1, default: 0.94 },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}
${WGSL_PALETTE}

fn camber_h(p: vec2f, t: f32, curve: f32) -> f32 {
  let w1 = sin(p.x * 1.35 * curve + sin(p.y * 1.1 - t * 0.28) * 1.15 + t * 0.22);
  let w2 = cos(p.y * 1.65 * curve - p.x * 0.75 + t * 0.17);
  let n = vnoise(p * 0.85 + vec2f(t * 0.08, -t * 0.06)) - 0.5;
  return w1 * 0.55 + w2 * 0.35 + n * 0.35;
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.05);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.22 * uni.pointer.z;

  // Perspective-foreshortened architectural shell coordinates
  let base = uv - vec2f(0.5 * aspect, 0.5) - m;
  let persp = 1.0 + (in.uv.x - 0.35) * 0.48 + (in.uv.y - 0.5) * 0.28;
  let p = (base / max(persp, 0.45)) + vec2f(0.0, uni.scroll.x * 0.18);

  // Finite-difference surface normal for smooth studio plaster shading
  let eps = 0.018;
  let h0 = camber_h(p, t, uni.curve.x);
  let hx = camber_h(p + vec2f(eps, 0.0), t, uni.curve.x) - h0;
  let hy = camber_h(p + vec2f(0.0, eps), t, uni.curve.x) - h0;
  let n = normalize(vec3f(-hx / eps * 0.42, -hy / eps * 0.42, 1.0));

  let lKey = normalize(vec3f(-0.48, 0.62, 0.62));
  let wrapDiff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  let spec = pow(clamp(dot(n, normalize(lKey + vec3f(0.0, 0.0, 1.0))), 0.0, 1.0), 18.0);
  let fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.4);

  // Sweeping curvilinear rib coordinates compressed by perspective
  let ribPhase = (p.x * 0.72 + p.y * 0.58 + h0 * 0.42) * uni.ribs.x - t * 0.3;
  let ribF = fract(ribPhase);
  let seam = exp(-pow(ribF - 0.5, 2.0) / 0.0045);
  let trough = exp(-pow(ribF - 0.56, 2.0) / 0.022);

  // Soft photographic depth-of-field haze toward far corners
  let focusDist = length(in.uv - vec2f(0.54, 0.46));
  let dof = smoothstep(0.18, 0.78, focusDist);
  let seamSharp = mix(seam, seam * 0.45, dof);

  let pal = sk_vivid(sk_palette(uni.hue.x + h0 * 0.18 + in.uv.y * 0.12), uni.sat.x);

  // Light theme: sculpted alabaster shell with luminous white seams & cool slate shadows
  let alabaster = mix(vec3f(0.84, 0.86, 0.89), vec3f(0.955, 0.96, 0.97), wrapDiff);
  let lightCol = mix(alabaster, pal, 0.16)
    - vec3f(0.06, 0.07, 0.09) * trough * (1.0 - dof * 0.5)
    + vec3f(0.11, 0.115, 0.12) * seamSharp
    + vec3f(0.05) * (spec + fres * 0.45);

  // Dark theme: matte architectural graphite shell with crisp silver/tinted seams
  let graphite = vec3f(0.014, 0.016, 0.022) + pal * (wrapDiff * 0.12 + fres * 0.16);
  let darkCol = graphite
    + mix(pal, vec3f(0.92, 0.94, 0.98), 0.72) * seamSharp * 0.52
    + vec3f(0.85, 0.9, 1.0) * spec * 0.18;

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.3), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.35, -0.22, uni.tone.x);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}
${GLSL_PALETTE}

float camber_h(vec2 p, float t, float curve) {
  float w1 = sin(p.x * 1.35 * curve + sin(p.y * 1.1 - t * 0.28) * 1.15 + t * 0.22);
  float w2 = cos(p.y * 1.65 * curve - p.x * 0.75 + t * 0.17);
  float n = vnoise(p * 0.85 + vec2(t * 0.08, -t * 0.06)) - 0.5;
  return w1 * 0.55 + w2 * 0.35 + n * 0.35;
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.05);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.22 * u_pointer.z;

  // Perspective-foreshortened architectural shell coordinates
  vec2 base = uv - vec2(0.5 * aspect, 0.5) - m;
  float persp = 1.0 + (v_uv.x - 0.35) * 0.48 + (v_uv.y - 0.5) * 0.28;
  vec2 p = (base / max(persp, 0.45)) + vec2(0.0, u_scroll.x * 0.18);

  // Finite-difference surface normal for smooth studio plaster shading
  float eps = 0.018;
  float h0 = camber_h(p, t, u_curve.x);
  float hx = camber_h(p + vec2(eps, 0.0), t, u_curve.x) - h0;
  float hy = camber_h(p + vec2(0.0, eps), t, u_curve.x) - h0;
  vec3 n = normalize(vec3(-hx / eps * 0.42, -hy / eps * 0.42, 1.0));

  vec3 lKey = normalize(vec3(-0.48, 0.62, 0.62));
  float wrapDiff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  float spec = pow(clamp(dot(n, normalize(lKey + vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 18.0);
  float fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.4);

  // Sweeping curvilinear rib coordinates compressed by perspective
  float ribPhase = (p.x * 0.72 + p.y * 0.58 + h0 * 0.42) * u_ribs.x - t * 0.3;
  float ribF = fract(ribPhase);
  float seam = exp(-pow(ribF - 0.5, 2.0) / 0.0045);
  float trough = exp(-pow(ribF - 0.56, 2.0) / 0.022);

  // Soft photographic depth-of-field haze toward far corners
  float focusDist = length(v_uv - vec2(0.54, 0.46));
  float dof = smoothstep(0.18, 0.78, focusDist);
  float seamSharp = mix(seam, seam * 0.45, dof);

  vec3 pal = sk_vivid(sk_palette(u_hue.x + h0 * 0.18 + v_uv.y * 0.12), u_sat.x);

  // Light theme: sculpted alabaster shell with luminous white seams & cool slate shadows
  vec3 alabaster = mix(vec3(0.84, 0.86, 0.89), vec3(0.955, 0.96, 0.97), wrapDiff);
  vec3 lightCol = mix(alabaster, pal, 0.16)
    - vec3(0.06, 0.07, 0.09) * trough * (1.0 - dof * 0.5)
    + vec3(0.11, 0.115, 0.12) * seamSharp
    + vec3(0.05) * (spec + fres * 0.45);

  // Dark theme: matte architectural graphite shell with crisp silver/tinted seams
  vec3 graphite = vec3(0.014, 0.016, 0.022) + pal * (wrapDiff * 0.12 + fres * 0.16);
  vec3 darkCol = graphite
    + mix(pal, vec3(0.92, 0.94, 0.98), 0.72) * seamSharp * 0.52
    + vec3(0.85, 0.9, 1.0) * spec * 0.18;

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.3), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.35, -0.22, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};

