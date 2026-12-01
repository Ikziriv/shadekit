import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const travertine: ShaderDefinition = {
  name: 'travertine',
  uniforms: {
    speed: { size: 1, default: 0.16 },
    scale: { size: 1, default: 1.5 },
    veins: { size: 1, default: 1.0 },
    hue: { size: 1, default: 0.08 },
    sat: { size: 1, default: 0.62 },
    tone: { size: 1, default: 0.94 },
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
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.05);

  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.18 * uni.pointer.z;
  let p = (uv - vec2f(0.5 * aspect, 0.5) - m) * vec2f(1.0, 1.25) * uni.scale.x
    + vec2f(0.0, uni.scroll.x * 0.22);

  // 2-stage anisotropic warp for fractured mineral stone & branching veins
  let q = vec2f(
    fbm(p + vec2f(t * 0.11, -t * 0.08)),
    fbm(p + vec2f(6.3, 1.9) + vec2f(-t * 0.09, t * 0.1)),
  );
  let r = fbm(p * 1.35 + q * 2.1 + vec2f(2.4, 7.1));
  let s = fbm(p * 2.6 - q * 1.4 + vec2f(t * 0.06, 3.8));

  // ridged mineral fractures: primary bold vein + delicate secondary cracks
  let v1 = abs(r - 0.5);
  let v2 = abs(s - 0.5);
  let k = max(uni.veins.x, 0.25);
  let primaryVein = exp(-pow(v1 * 18.0 / k, 2.0));
  let fineCrack = exp(-pow(v2 * 34.0 / k, 2.0)) * 0.55;
  let cloud = smoothstep(0.28, 0.78, r * 0.65 + q.x * 0.35);

  let warm = sk_vivid(sk_palette(uni.hue.x + q.y * 0.12), uni.sat.x);
  let slate = sk_vivid(sk_palette(uni.hue.x + 0.48), uni.sat.x * 0.45);
  let umber = mix(warm * 0.36, vec3f(0.2, 0.17, 0.15), 0.55);

  // light theme: cream travertine slab with warm ochre clouds and umber/gold veins
  let slab = vec3f(0.965, 0.952, 0.93);
  let lightWash = mix(slab, mix(slate, warm, cloud), 0.24 * cloud + 0.08);
  let lightCol = mix(lightWash, umber, clamp(primaryVein * 0.85 + fineCrack * 0.6, 0.0, 1.0));

  // dark theme: dark nero marquina stone with luminous mineral & gilded veins
  let nero = vec3f(0.02, 0.02, 0.026);
  let darkWash = mix(nero, slate * 0.28, cloud * 0.7);
  let darkCol = darkWash + mix(warm, vec3f(0.96, 0.92, 0.84), 0.32)
    * clamp(primaryVein * 0.9 + fineCrack * 0.55, 0.0, 1.0);

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.25), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.32, -0.22, uni.tone.x);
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.05);

  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.18 * u_pointer.z;
  vec2 p = (uv - vec2(0.5 * aspect, 0.5) - m) * vec2(1.0, 1.25) * u_scale.x
    + vec2(0.0, u_scroll.x * 0.22);

  // 2-stage anisotropic warp for fractured mineral stone & branching veins
  vec2 q = vec2(
    fbm(p + vec2(t * 0.11, -t * 0.08)),
    fbm(p + vec2(6.3, 1.9) + vec2(-t * 0.09, t * 0.1))
  );
  float r = fbm(p * 1.35 + q * 2.1 + vec2(2.4, 7.1));
  float s = fbm(p * 2.6 - q * 1.4 + vec2(t * 0.06, 3.8));

  // ridged mineral fractures: primary bold vein + delicate secondary cracks
  float v1 = abs(r - 0.5);
  float v2 = abs(s - 0.5);
  float k = max(u_veins.x, 0.25);
  float primaryVein = exp(-pow(v1 * 18.0 / k, 2.0));
  float fineCrack = exp(-pow(v2 * 34.0 / k, 2.0)) * 0.55;
  float cloud = smoothstep(0.28, 0.78, r * 0.65 + q.x * 0.35);

  vec3 warm = sk_vivid(sk_palette(u_hue.x + q.y * 0.12), u_sat.x);
  vec3 slate = sk_vivid(sk_palette(u_hue.x + 0.48), u_sat.x * 0.45);
  vec3 umber = mix(warm * 0.36, vec3(0.2, 0.17, 0.15), 0.55);

  // light theme: cream travertine slab with warm ochre clouds and umber/gold veins
  vec3 slab = vec3(0.965, 0.952, 0.93);
  vec3 lightWash = mix(slab, mix(slate, warm, cloud), 0.24 * cloud + 0.08);
  vec3 lightCol = mix(lightWash, umber, clamp(primaryVein * 0.85 + fineCrack * 0.6, 0.0, 1.0));

  // dark theme: dark nero marquina stone with luminous mineral & gilded veins
  vec3 nero = vec3(0.02, 0.02, 0.026);
  vec3 darkWash = mix(nero, slate * 0.28, cloud * 0.7);
  vec3 darkCol = darkWash + mix(warm, vec3(0.96, 0.92, 0.84), 0.32)
    * clamp(primaryVein * 0.9 + fineCrack * 0.55, 0.0, 1.0);

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.25), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.32, -0.22, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
