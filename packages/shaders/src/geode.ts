import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';

export const geode: ShaderDefinition = {
  name: 'geode',
  uniforms: {
    speed: { size: 1, default: 0.12 },
    scale: { size: 1, default: 1.4 },
    veins: { size: 1, default: 1.15 },
    tone: { size: 1, default: 0.0 },
    colorA: { size: 3, default: [0.09, 0.48, 0.54] },
    colorB: { size: 3, default: [0.85, 0.42, 0.18] },
    colorC: { size: 3, default: [0.86, 0.72, 0.42] },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  let ms = sk_mouse(aspect);
  uv = sk_bend(uv, ms, uni.pointer.xy, 0.07);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.18 * uni.pointer.z;

  var p = (uv - vec2f(0.5 * aspect, 0.5) - m) * uni.scale.x;
  p.y += uni.scroll.x * 0.15;

  // Warped mineral stratification bands
  let q = vec2f(
    fbm(p * 1.1 + vec2f(t * 0.1, -t * 0.08)),
    fbm(p * 1.1 + vec2f(3.4, 7.1) + vec2f(-t * 0.09, t * 0.07)),
  );
  let strata = fbm(p * 1.5 + q * 1.9 + vec2f(t * 0.05));
  let dist = length(p * vec2f(0.85, 1.15) + (q - 0.5) * 0.9);

  // Concentric geode bands + sharp gilded mineral veins
  let phase = dist * 5.2 * uni.veins.x + strata * 4.6;
  let band = sin(phase * 3.14159);
  let vein = exp(-abs(band) / 0.085);
  let fineVein = exp(-abs(sin(phase * 9.42477)) / 0.12) * 0.45;

  // Obsidian hollow cavity vs layered mineral crust
  let cavity = smoothstep(0.18, 0.62, strata + (q.x - 0.5) * 0.45);
  let stratumMix = smoothstep(-0.6, 0.6, cos(phase * 1.57));
  var mineral = mix(uni.colorA.xyz, uni.colorB.xyz, stratumMix);
  mineral = mix(mineral, uni.colorC.xyz, clamp(vein * 0.85 + fineVein * 0.35, 0.0, 1.0));

  // Metallic mica glint reactive to pointer proximity
  let hover = sk_glow(uv, ms, 0.45) * uni.pointer.z;
  let sparkle = pow(hash(floor(uv * 190.0 + q * 3.0)), 16.0) * (0.25 + 0.75 * hover + vein * 0.5);
  let paint = mineral * (0.45 + 0.65 * smoothstep(0.2, 0.85, strata))
    + uni.colorC.xyz * (vein * 0.45 + sparkle * 0.65);

  let darkBg = vec3f(0.012, 0.014, 0.018);
  let lightBg = vec3f(0.955, 0.95, 0.94);
  let darkCol = mix(darkBg, paint, cavity);
  let lightCol = mix(lightBg, mix(lightBg, mineral, 0.75), cavity)
    - vec3f(0.15) * vein * cavity * 0.35;
  var col = mix(darkCol, lightCol, uni.tone.x);

  col += uni.colorC.xyz * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.16)
    * mix(0.42, -0.25, uni.tone.x);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  vec2 ms = sk_mouse(aspect);
  uv = sk_bend(uv, ms, u_pointer.xy, 0.07);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.18 * u_pointer.z;

  vec2 p = (uv - vec2(0.5 * aspect, 0.5) - m) * u_scale.x;
  p.y += u_scroll.x * 0.15;

  // Warped mineral stratification bands
  vec2 q = vec2(
    fbm(p * 1.1 + vec2(t * 0.1, -t * 0.08)),
    fbm(p * 1.1 + vec2(3.4, 7.1) + vec2(-t * 0.09, t * 0.07))
  );
  float strata = fbm(p * 1.5 + q * 1.9 + vec2(t * 0.05));
  float dist = length(p * vec2(0.85, 1.15) + (q - 0.5) * 0.9);

  // Concentric geode bands + sharp gilded mineral veins
  float phase = dist * 5.2 * u_veins.x + strata * 4.6;
  float band = sin(phase * 3.14159);
  float vein = exp(-abs(band) / 0.085);
  float fineVein = exp(-abs(sin(phase * 9.42477)) / 0.12) * 0.45;

  // Obsidian hollow cavity vs layered mineral crust
  float cavity = smoothstep(0.18, 0.62, strata + (q.x - 0.5) * 0.45);
  float stratumMix = smoothstep(-0.6, 0.6, cos(phase * 1.57));
  vec3 mineral = mix(u_colorA.xyz, u_colorB.xyz, stratumMix);
  mineral = mix(mineral, u_colorC.xyz, clamp(vein * 0.85 + fineVein * 0.35, 0.0, 1.0));

  // Metallic mica glint reactive to pointer proximity
  float hover = sk_glow(uv, ms, 0.45) * u_pointer.z;
  float sparkle = pow(hash(floor(uv * 190.0 + q * 3.0)), 16.0) * (0.25 + 0.75 * hover + vein * 0.5);
  vec3 paint = mineral * (0.45 + 0.65 * smoothstep(0.2, 0.85, strata))
    + u_colorC.xyz * (vein * 0.45 + sparkle * 0.65);

  vec3 darkBg = vec3(0.012, 0.014, 0.018);
  vec3 lightBg = vec3(0.955, 0.95, 0.94);
  vec3 darkCol = mix(darkBg, paint, cavity);
  vec3 lightCol = mix(lightBg, mix(lightBg, mineral, 0.75), cavity)
    - vec3(0.15) * vein * cavity * 0.35;
  vec3 col = mix(darkCol, lightCol, u_tone.x);

  col += u_colorC.xyz * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.16)
    * mix(0.42, -0.25, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
