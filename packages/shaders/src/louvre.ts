import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const louvre: ShaderDefinition = {
  name: 'louvre',
  uniforms: {
    speed: { size: 1, default: 0.28 },
    slats: { size: 1, default: 22.0 },
    refract: { size: 1, default: 0.85 },
    hue: { size: 1, default: 0.62 },
    sat: { size: 1, default: 0.9 },
    tone: { size: 1, default: 0.86 },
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
  let m = (uni.mouse.xy - 0.5) * 0.25 * uni.pointer.z;

  // sweeping curved louvre coordinates: arched concentric fins from lower-right
  let anchor = vec2f(0.88 * aspect, -0.12) - m;
  let rel = uv - anchor;
  let r = length(rel);
  let ang = atan2(rel.y, rel.x);

  // vertical + radial louver array: stepped sawtooth refraction per fin
  let warp = (fbm(uv * 1.4 + vec2f(t * 0.14, -t * 0.1)) - 0.5) * 0.12;
  let finCoord = (r * 0.72 + (uv.x / aspect) * 0.48 + warp) * uni.slats.x - t * 0.45 + uni.scroll.x * 1.5;
  let finId = floor(finCoord);
  let finF = fract(finCoord);

  // sawtooth prism profile across each glass fin: bevel highlight on one edge, shadow on the other
  let bevel = smoothstep(0.0, 0.14, finF) * (1.0 - smoothstep(0.86, 1.0, finF));
  let seam = exp(-pow(finF - 0.06, 2.0) / 0.0025);
  let tilt = (finF - 0.5) * uni.refract.x;

  // underlying multi-stop aurora field refracted differently by each stepped fin
  let sampleUv = uv + vec2f(tilt * 0.14, -tilt * 0.09) + vec2f(finId * 0.018, 0.0);
  let bgField = fbm(sampleUv * 1.6 + vec2f(t * 0.18, -t * 0.12));

  // diagonal specular light bar sweeping across the glass fins
  let beamAxis = (sampleUv.x / aspect) * 0.65 + sampleUv.y * 0.75 - 0.72 + sin(t * 0.35) * 0.12;
  let sunBand = exp(-beamAxis * beamAxis / 0.028);

  let hueBase = uni.hue.x + bgField * 0.55 + (sampleUv.y - 0.5) * 0.42 + tilt * 0.22;
  let palA = sk_vivid(sk_palette(hueBase), uni.sat.x);
  let palB = sk_vivid(sk_palette(hueBase + 0.28), uni.sat.x);
  let gradientCol = mix(palA, palB, smoothstep(0.2, 0.85, in.uv.y + tilt * 0.4));

  // light/bright mode: vivid coral-violet-cerulean stepped fins with warm cream sunlit beam
  let lightCol = mix(gradientCol * (0.68 + 0.38 * finF), vec3f(0.99, 0.97, 0.93), sunBand * 0.75 + seam * 0.38)
    - vec3f(0.22, 0.2, 0.28) * (1.0 - bevel) * 0.32;

  // dark mode: obsidian architectural louvers with glowing edge caustics
  let darkBase = vec3f(0.015, 0.018, 0.028);
  let darkCol = mix(darkBase, gradientCol * (0.35 + 0.65 * finF), 0.72)
    + mix(palB, vec3f(0.98, 0.96, 0.9), 0.6) * (sunBand * 0.65 + seam * 0.45);

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.45), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.05);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.25 * u_pointer.z;

  // sweeping curved louvre coordinates: arched concentric fins from lower-right
  vec2 anchor = vec2(0.88 * aspect, -0.12) - m;
  vec2 rel = uv - anchor;
  float r = length(rel);

  // vertical + radial louver array: stepped sawtooth refraction per fin
  float warp = (fbm(uv * 1.4 + vec2(t * 0.14, -t * 0.1)) - 0.5) * 0.12;
  float finCoord = (r * 0.72 + (uv.x / aspect) * 0.48 + warp) * u_slats.x - t * 0.45 + u_scroll.x * 1.5;
  float finId = floor(finCoord);
  float finF = fract(finCoord);

  // sawtooth prism profile across each glass fin: bevel highlight on one edge, shadow on the other
  float bevel = smoothstep(0.0, 0.14, finF) * (1.0 - smoothstep(0.86, 1.0, finF));
  float seam = exp(-pow(finF - 0.06, 2.0) / 0.0025);
  float tilt = (finF - 0.5) * u_refract.x;

  // underlying multi-stop aurora field refracted differently by each stepped fin
  vec2 sampleUv = uv + vec2(tilt * 0.14, -tilt * 0.09) + vec2(finId * 0.018, 0.0);
  float bgField = fbm(sampleUv * 1.6 + vec2(t * 0.18, -t * 0.12));

  // diagonal specular light bar sweeping across the glass fins
  float beamAxis = (sampleUv.x / aspect) * 0.65 + sampleUv.y * 0.75 - 0.72 + sin(t * 0.35) * 0.12;
  float sunBand = exp(-beamAxis * beamAxis / 0.028);

  float hueBase = u_hue.x + bgField * 0.55 + (sampleUv.y - 0.5) * 0.42 + tilt * 0.22;
  vec3 palA = sk_vivid(sk_palette(hueBase), u_sat.x);
  vec3 palB = sk_vivid(sk_palette(hueBase + 0.28), u_sat.x);
  vec3 gradientCol = mix(palA, palB, smoothstep(0.2, 0.85, v_uv.y + tilt * 0.4));

  // light/bright mode: vivid coral-violet-cerulean stepped fins with warm cream sunlit beam
  vec3 lightCol = mix(gradientCol * (0.68 + 0.38 * finF), vec3(0.99, 0.97, 0.93), sunBand * 0.75 + seam * 0.38)
    - vec3(0.22, 0.2, 0.28) * (1.0 - bevel) * 0.32;

  // dark mode: obsidian architectural louvers with glowing edge caustics
  vec3 darkBase = vec3(0.015, 0.018, 0.028);
  vec3 darkCol = mix(darkBase, gradientCol * (0.35 + 0.65 * finF), 0.72)
    + mix(palB, vec3(0.98, 0.96, 0.9), 0.6) * (sunBand * 0.65 + seam * 0.45);

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.45), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.4, -0.3, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
