import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const gyre: ShaderDefinition = {
  name: 'gyre',
  uniforms: {
    speed: { size: 1, default: 0.24 },
    twist: { size: 1, default: 2.8 },
    ridges: { size: 1, default: 11.0 },
    hue: { size: 1, default: 0.52 },
    sat: { size: 1, default: 0.92 },
    tone: { size: 1, default: 0.14 },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}
${WGSL_PALETTE}

fn gyre_h(uv: vec2f, c: vec2f, t: f32, twist: f32, ridges: f32) -> vec3f {
  let d = uv - c;
  let r = length(d) + 1e-4;
  let theta = atan2(d.y, d.x);
  let swirl = theta + twist / (r + 0.22) - r * 2.1 - t * 0.45;
  let sp = vec2f(cos(swirl), sin(swirl)) * r;
  let q = vec2f(
    fbm(sp * 2.2 + vec2f(t * 0.16, -t * 0.12)),
    fbm(sp * 2.2 + vec2f(5.2, 1.3) + vec2f(-t * 0.14, t * 0.1)),
  );
  // ruffled pleats along the spiral arms + micro-striations along radial flow
  let armPhase = swirl * 1.5 + (q.x - 0.5) * 3.8;
  let pleat = 0.5 + 0.5 * sin(armPhase * ridges * 0.35 + q.y * 4.5);
  let ruffle = fbm(vec2f(swirl * 2.4 + q.x * 2.5, log(r + 0.08) * 3.2 - t * 0.22));
  let micro = 0.5 + 0.5 * sin((swirl * ridges + ruffle * 6.0) * 2.0);
  // funnel depth cavity in the eye + billowing outer crest
  let eye = smoothstep(0.03, 0.36, r);
  let h = (pleat * 0.52 + ruffle * 0.36 + micro * 0.12) * eye;
  return vec3f(h, swirl, ruffle);
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.06);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.22 * uni.pointer.z;

  // off-axis vortex center so sweeping arms fill the frame asymmetrically
  let c = vec2f(0.54 * aspect, 0.44) + m + vec2f(0.0, uni.scroll.x * 0.12);
  let eps = 0.012;
  let h0 = gyre_h(uv, c, t, uni.twist.x, uni.ridges.x);
  let hx = gyre_h(uv + vec2f(eps, 0.0), c, t, uni.twist.x, uni.ridges.x).x - h0.x;
  let hy = gyre_h(uv + vec2f(0.0, eps), c, t, uni.twist.x, uni.ridges.x).x - h0.x;

  // 3D surface normal from the pleated vortex elevation field
  let n = normalize(vec3f(-hx / eps * 0.38, -hy / eps * 0.38, 1.0));
  let lKey = normalize(vec3f(0.55, 0.48, 0.68));
  let lFill = normalize(vec3f(-0.62, -0.35, 0.7));
  let diff = clamp(dot(n, lKey), 0.0, 1.0);
  let fill = clamp(dot(n, lFill), 0.0, 1.0);
  // subsurface wrap illumination — light bleeds through thin ruffled crests
  let sss = pow(clamp(dot(n, lKey) * 0.55 + 0.45, 0.0, 1.0), 1.6);
  let fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.4);
  let spec = pow(clamp(dot(reflect(-lKey, n), vec3f(0.0, 0.0, 1.0)), 0.0, 1.0), 22.0);

  // normal-driven iridescent orient: cyan/mint crests, coral/rose undersides, violet troughs
  let orient = uni.hue.x + h0.y * 0.09 + h0.z * 0.55 + (n.x * 0.28 - n.y * 0.22);
  let palCrest = sk_vivid(sk_palette(orient), uni.sat.x);
  let palWarm = sk_vivid(sk_palette(orient + 0.38), uni.sat.x);
  let pigment = mix(palWarm, palCrest, smoothstep(0.25, 0.78, diff * 0.65 + h0.x * 0.35));

  // sunlit side vs smoky shadowed flank across the vortex
  let rel = uv - c;
  let sunMask = smoothstep(-0.38, 0.42, rel.x * 0.75 + rel.y * 0.65 + (h0.z - 0.5) * 0.35);
  let ao = smoothstep(0.08, 0.62, h0.x);

  // dark theme: smoky charcoal-taupe shadow flank → pearlescent rainbow sunlit plume
  let shadowDark = vec3f(0.06, 0.055, 0.065) + palWarm * 0.14 * ao;
  let litDark = mix(pigment * (0.45 + 0.65 * sss), vec3f(0.96, 0.98, 0.99), pow(diff, 2.2) * 0.52 + spec * 0.45);
  let darkCol = mix(shadowDark, litDark, clamp(sunMask * 0.72 + sss * 0.38, 0.0, 1.0) * ao)
    + palCrest * fres * 0.32;

  // light theme: sculptural porcelain-pearl folds with pastel iridescent orient
  let baseLight = vec3f(0.94, 0.935, 0.925);
  let lightCol = mix(baseLight * (0.72 + 0.28 * ao), mix(pigment, vec3f(1.0), 0.38), 0.55 * sss + 0.25 * fres)
    + vec3f(0.22) * spec
    - (vec3f(1.0) - palWarm) * (1.0 - diff) * 0.18 * fill;

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.3), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
    * mix(0.38, -0.28, uni.tone.x);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}
${GLSL_PALETTE}

vec3 gyre_h(vec2 uv, vec2 c, float t, float twist, float ridges) {
  vec2 d = uv - c;
  float r = length(d) + 1e-4;
  float theta = atan(d.y, d.x);
  float swirl = theta + twist / (r + 0.22) - r * 2.1 - t * 0.45;
  vec2 sp = vec2(cos(swirl), sin(swirl)) * r;
  vec2 q = vec2(
    fbm(sp * 2.2 + vec2(t * 0.16, -t * 0.12)),
    fbm(sp * 2.2 + vec2(5.2, 1.3) + vec2(-t * 0.14, t * 0.1))
  );
  // ruffled pleats along the spiral arms + micro-striations along radial flow
  float armPhase = swirl * 1.5 + (q.x - 0.5) * 3.8;
  float pleat = 0.5 + 0.5 * sin(armPhase * ridges * 0.35 + q.y * 4.5);
  float ruffle = fbm(vec2(swirl * 2.4 + q.x * 2.5, log(r + 0.08) * 3.2 - t * 0.22));
  float micro = 0.5 + 0.5 * sin((swirl * ridges + ruffle * 6.0) * 2.0);
  // funnel depth cavity in the eye + billowing outer crest
  float eye = smoothstep(0.03, 0.36, r);
  float h = (pleat * 0.52 + ruffle * 0.36 + micro * 0.12) * eye;
  return vec3(h, swirl, ruffle);
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.06);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.22 * u_pointer.z;

  // off-axis vortex center so sweeping arms fill the frame asymmetrically
  vec2 c = vec2(0.54 * aspect, 0.44) + m + vec2(0.0, u_scroll.x * 0.12);
  float eps = 0.012;
  vec3 h0 = gyre_h(uv, c, t, u_twist.x, u_ridges.x);
  float hx = gyre_h(uv + vec2(eps, 0.0), c, t, u_twist.x, u_ridges.x).x - h0.x;
  float hy = gyre_h(uv + vec2(0.0, eps), c, t, u_twist.x, u_ridges.x).x - h0.x;

  // 3D surface normal from the pleated vortex elevation field
  vec3 n = normalize(vec3(-hx / eps * 0.38, -hy / eps * 0.38, 1.0));
  vec3 lKey = normalize(vec3(0.55, 0.48, 0.68));
  vec3 lFill = normalize(vec3(-0.62, -0.35, 0.7));
  float diff = clamp(dot(n, lKey), 0.0, 1.0);
  float fill = clamp(dot(n, lFill), 0.0, 1.0);
  // subsurface wrap illumination — light bleeds through thin ruffled crests
  float sss = pow(clamp(dot(n, lKey) * 0.55 + 0.45, 0.0, 1.0), 1.6);
  float fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.4);
  float spec = pow(clamp(dot(reflect(-lKey, n), vec3(0.0, 0.0, 1.0)), 0.0, 1.0), 22.0);

  // normal-driven iridescent orient: cyan/mint crests, coral/rose undersides, violet troughs
  float orient = u_hue.x + h0.y * 0.09 + h0.z * 0.55 + (n.x * 0.28 - n.y * 0.22);
  vec3 palCrest = sk_vivid(sk_palette(orient), u_sat.x);
  vec3 palWarm = sk_vivid(sk_palette(orient + 0.38), u_sat.x);
  vec3 pigment = mix(palWarm, palCrest, smoothstep(0.25, 0.78, diff * 0.65 + h0.x * 0.35));

  // sunlit side vs smoky shadowed flank across the vortex
  vec2 rel = uv - c;
  float sunMask = smoothstep(-0.38, 0.42, rel.x * 0.75 + rel.y * 0.65 + (h0.z - 0.5) * 0.35);
  float ao = smoothstep(0.08, 0.62, h0.x);

  // dark theme: smoky charcoal-taupe shadow flank → pearlescent rainbow sunlit plume
  vec3 shadowDark = vec3(0.06, 0.055, 0.065) + palWarm * 0.14 * ao;
  vec3 litDark = mix(pigment * (0.45 + 0.65 * sss), vec3(0.96, 0.98, 0.99), pow(diff, 2.2) * 0.52 + spec * 0.45);
  vec3 darkCol = mix(shadowDark, litDark, clamp(sunMask * 0.72 + sss * 0.38, 0.0, 1.0) * ao)
    + palCrest * fres * 0.32;

  // light theme: sculptural porcelain-pearl folds with pastel iridescent orient
  vec3 baseLight = vec3(0.94, 0.935, 0.925);
  vec3 lightCol = mix(baseLight * (0.72 + 0.28 * ao), mix(pigment, vec3(1.0), 0.38), 0.55 * sss + 0.25 * fres)
    + vec3(0.22) * spec
    - (vec3(1.0) - palWarm) * (1.0 - diff) * 0.18 * fill;

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.3), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
    * mix(0.38, -0.28, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
