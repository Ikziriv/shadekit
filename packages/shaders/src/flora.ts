import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const flora: ShaderDefinition = {
  name: 'flora',
  uniforms: {
    speed: { size: 1, default: 0.26 },
    petals: { size: 1, default: 6.0 },
    scale: { size: 1, default: 1.5 },
    hue: { size: 1, default: 0.82 },
    sat: { size: 1, default: 0.9 },
    tone: { size: 1, default: 0.12 },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}
${WGSL_PALETTE}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.06);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.22 * uni.pointer.z;

  let p = (uv - vec2f(0.5 * aspect, 0.5) - m) * uni.scale.x;
  let r = length(p) + 1e-4;
  let ang = atan2(p.y, p.x);

  // domain-warped polar coordinates for organic ruffled petal membranes
  let q = vec2f(
    fbm(p * 1.4 + vec2f(t * 0.15, -t * 0.12)),
    fbm(p * 1.4 + vec2f(6.1, 2.4) + vec2f(-t * 0.12, t * 0.14)),
  );
  let lobePhase = ang * uni.petals.x + (q.x - 0.5) * 3.6 - r * 3.2 + t * 0.4;
  let lobe = 0.5 + 0.5 * cos(lobePhase);
  let secondWhorl = 0.5 + 0.5 * sin(ang * (uni.petals.x + 2.0) - q.y * 4.2 + r * 4.5 - t * 0.32);

  // fine radial veins running from the calyx out to the ruffled petal tips
  let vein = pow(0.5 + 0.5 * sin(ang * uni.petals.x * 5.0 + q.x * 8.0), 3.0);
  // curled petal rim & translucent thickness profile
  let reach = 0.42 + lobe * 0.28 + secondWhorl * 0.16 + (q.y - 0.5) * 0.18;
  let edgeDist = r - reach;
  let membrane = smoothstep(0.18, -0.22, edgeDist);
  let curlRim = exp(-edgeDist * edgeDist / 0.0045) * (0.5 + 0.5 * lobe);
  let calyx = exp(-r * r / 0.028);

  // backlit subsurface scattering: glowing core -> pastel body -> electric rim
  let hueShift = uni.hue.x + r * 0.42 + lobe * 0.18 - secondWhorl * 0.12 + uni.scroll.x * 0.2;
  let palCore = sk_vivid(sk_palette(hueShift + 0.15), uni.sat.x);
  let palPetal = sk_vivid(sk_palette(hueShift), uni.sat.x);
  let palRim = sk_vivid(sk_palette(hueShift + 0.36), uni.sat.x);

  let sss = clamp(membrane * (0.45 + 0.55 * lobe) + vein * 0.18 * membrane, 0.0, 1.0);
  let bodyCol = mix(palPetal, palCore, smoothstep(0.55, 0.05, r));

  // dark theme: bioluminescent translucent petals with glowing curled edges
  let darkBg = vec3f(0.015, 0.014, 0.024);
  let darkCol = mix(darkBg, bodyCol * (0.35 + 0.75 * sss), membrane)
    + mix(palRim, vec3f(0.98, 0.99, 1.0), 0.45) * curlRim * 0.78
    + vec3f(0.98, 0.95, 0.88) * calyx * 0.65;

  // light theme: botanical porcelain-silk bloom with soft pigment bleed
  let lightBg = vec3f(0.955, 0.948, 0.94);
  let lightCol = mix(lightBg, mix(vec3f(1.0), bodyCol, 0.62 * sss + 0.22), membrane * 0.88)
    - (vec3f(1.0) - palRim) * curlRim * 0.38
    - vec3f(0.18, 0.2, 0.24) * (1.0 - lobe) * membrane * 0.16;

  var col = mix(darkCol, lightCol, uni.tone.x);
  col += palRim * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
    * mix(0.4, -0.3, uni.tone.x);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}
${GLSL_PALETTE}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.06);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.22 * u_pointer.z;

  vec2 p = (uv - vec2(0.5 * aspect, 0.5) - m) * u_scale.x;
  float r = length(p) + 1e-4;
  float ang = atan(p.y, p.x);

  // domain-warped polar coordinates for organic ruffled petal membranes
  vec2 q = vec2(
    fbm(p * 1.4 + vec2(t * 0.15, -t * 0.12)),
    fbm(p * 1.4 + vec2(6.1, 2.4) + vec2(-t * 0.12, t * 0.14))
  );
  float lobePhase = ang * u_petals.x + (q.x - 0.5) * 3.6 - r * 3.2 + t * 0.4;
  float lobe = 0.5 + 0.5 * cos(lobePhase);
  float secondWhorl = 0.5 + 0.5 * sin(ang * (u_petals.x + 2.0) - q.y * 4.2 + r * 4.5 - t * 0.32);

  // fine radial veins running from the calyx out to the ruffled petal tips
  float vein = pow(0.5 + 0.5 * sin(ang * u_petals.x * 5.0 + q.x * 8.0), 3.0);
  // curled petal rim & translucent thickness profile
  float reach = 0.42 + lobe * 0.28 + secondWhorl * 0.16 + (q.y - 0.5) * 0.18;
  float edgeDist = r - reach;
  float membrane = smoothstep(0.18, -0.22, edgeDist);
  float curlRim = exp(-edgeDist * edgeDist / 0.0045) * (0.5 + 0.5 * lobe);
  float calyx = exp(-r * r / 0.028);

  // backlit subsurface scattering: glowing core -> pastel body -> electric rim
  float hueShift = u_hue.x + r * 0.42 + lobe * 0.18 - secondWhorl * 0.12 + u_scroll.x * 0.2;
  vec3 palCore = sk_vivid(sk_palette(hueShift + 0.15), u_sat.x);
  vec3 palPetal = sk_vivid(sk_palette(hueShift), u_sat.x);
  vec3 palRim = sk_vivid(sk_palette(hueShift + 0.36), u_sat.x);

  float sss = clamp(membrane * (0.45 + 0.55 * lobe) + vein * 0.18 * membrane, 0.0, 1.0);
  vec3 bodyCol = mix(palPetal, palCore, smoothstep(0.55, 0.05, r));

  // dark theme: bioluminescent translucent petals with glowing curled edges
  vec3 darkBg = vec3(0.015, 0.014, 0.024);
  vec3 darkCol = mix(darkBg, bodyCol * (0.35 + 0.75 * sss), membrane)
    + mix(palRim, vec3(0.98, 0.99, 1.0), 0.45) * curlRim * 0.78
    + vec3(0.98, 0.95, 0.88) * calyx * 0.65;

  // light theme: botanical porcelain-silk bloom with soft pigment bleed
  vec3 lightBg = vec3(0.955, 0.948, 0.94);
  vec3 lightCol = mix(lightBg, mix(vec3(1.0), bodyCol, 0.62 * sss + 0.22), membrane * 0.88)
    - (vec3(1.0) - palRim) * curlRim * 0.38
    - vec3(0.18, 0.2, 0.24) * (1.0 - lobe) * membrane * 0.16;

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  col += palRim * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
    * mix(0.4, -0.3, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
