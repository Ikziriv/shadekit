import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const pleat: ShaderDefinition = {
  name: 'pleat',
  uniforms: {
    speed: { size: 1, default: 0.2 },
    pleats: { size: 1, default: 14.0 },
    depth: { size: 1, default: 1.0 },
    hue: { size: 1, default: 0.08 },
    sat: { size: 1, default: 0.18 },
    tone: { size: 1, default: 0.93 },
  },
  wgsl: /* wgsl */ `
${WGSL_INTERACT}
${WGSL_PALETTE}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.045);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.18 * uni.pointer.z;

  let p = uv - vec2f(0.5 * aspect, 0.5) - m;

  // Undulating architectural pleated canopy — smooth harmonic sweep
  let wave = sin(p.y * 2.0 + t * 0.4 + p.x * 0.65) * 0.16 * uni.depth.x
    + cos(p.x * 1.4 - p.y * 1.2 - t * 0.28) * 0.08 * uni.depth.x;
  let coord = (p.x * 0.78 + p.y * 0.44 + wave + uni.scroll.x * 0.15) * uni.pleats.x;
  let f = fract(coord);

  // Two-facet accordion fold: lit slope (0..0.52) and shadowed slope (0.52..1.0)
  let ridgePos = 0.52 + sin(p.y * 1.6 + t * 0.3) * 0.05;
  let litFace = smoothstep(ridgePos - 0.03, ridgePos + 0.03, f);
  let slopeGrad = mix(
    smoothstep(0.0, ridgePos, f),
    1.0 - smoothstep(ridgePos, 1.0, f),
    litFace,
  );

  // Sharp specular ridge highlight + deep ambient occlusion in the V-valley
  let ridgeLine = exp(-pow(f - ridgePos, 2.0) / 0.0018);
  let valleyDist = min(f, 1.0 - f);
  let valleyAO = exp(-valleyDist * valleyDist / 0.012);

  // Broad studio lighting across the canopy
  let macroLight = smoothstep(-0.9, 0.9, -p.x * 0.45 + p.y * 0.35 + wave * 1.6);
  let faceLight = mix(0.82, 0.36, litFace) * (0.75 + 0.25 * slopeGrad) + macroLight * 0.18;

  let pal = sk_vivid(sk_palette(uni.hue.x + macroLight * 0.14 + litFace * 0.04), uni.sat.x);

  // Light mode: crisp architectural plaster / origami paper canopy
  let lightBase = mix(vec3f(0.74, 0.76, 0.8), vec3f(0.96, 0.965, 0.975), clamp(faceLight, 0.0, 1.0));
  let lightCol = mix(lightBase, pal, uni.sat.x * 0.35)
    - vec3f(0.14, 0.15, 0.18) * valleyAO * 0.75
    + vec3f(0.2) * ridgeLine;

  // Dark mode: matte architectural carbon-slate folds with sharp silver ridge edges
  let darkBase = mix(vec3f(0.018, 0.02, 0.028), vec3f(0.09, 0.095, 0.115), clamp(faceLight, 0.0, 1.0));
  let darkCol = mix(darkBase, pal * 0.35, uni.sat.x * 0.4)
    - vec3f(0.018) * valleyAO
    + mix(vec3f(0.35, 0.38, 0.44), pal, 0.35) * ridgeLine * 0.65;

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.32), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
    * mix(0.3, -0.2, uni.tone.x);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_INTERACT}
${GLSL_PALETTE}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.045);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.18 * u_pointer.z;

  vec2 p = uv - vec2(0.5 * aspect, 0.5) - m;

  // Undulating architectural pleated canopy — smooth harmonic sweep
  float wave = sin(p.y * 2.0 + t * 0.4 + p.x * 0.65) * 0.16 * u_depth.x
    + cos(p.x * 1.4 - p.y * 1.2 - t * 0.28) * 0.08 * u_depth.x;
  float coord = (p.x * 0.78 + p.y * 0.44 + wave + u_scroll.x * 0.15) * u_pleats.x;
  float f = fract(coord);

  // Two-facet accordion fold: lit slope (0..0.52) and shadowed slope (0.52..1.0)
  float ridgePos = 0.52 + sin(p.y * 1.6 + t * 0.3) * 0.05;
  float litFace = smoothstep(ridgePos - 0.03, ridgePos + 0.03, f);
  float slopeGrad = mix(
    smoothstep(0.0, ridgePos, f),
    1.0 - smoothstep(ridgePos, 1.0, f),
    litFace
  );

  // Sharp specular ridge highlight + deep ambient occlusion in the V-valley
  float ridgeLine = exp(-pow(f - ridgePos, 2.0) / 0.0018);
  float valleyDist = min(f, 1.0 - f);
  float valleyAO = exp(-valleyDist * valleyDist / 0.012);

  // Broad studio lighting across the canopy
  float macroLight = smoothstep(-0.9, 0.9, -p.x * 0.45 + p.y * 0.35 + wave * 1.6);
  float faceLight = mix(0.82, 0.36, litFace) * (0.75 + 0.25 * slopeGrad) + macroLight * 0.18;

  vec3 pal = sk_vivid(sk_palette(u_hue.x + macroLight * 0.14 + litFace * 0.04), u_sat.x);

  // Light mode: crisp architectural plaster / origami paper canopy
  vec3 lightBase = mix(vec3(0.74, 0.76, 0.8), vec3(0.96, 0.965, 0.975), clamp(faceLight, 0.0, 1.0));
  vec3 lightCol = mix(lightBase, pal, u_sat.x * 0.35)
    - vec3(0.14, 0.15, 0.18) * valleyAO * 0.75
    + vec3(0.2) * ridgeLine;

  // Dark mode: matte architectural carbon-slate folds with sharp silver ridge edges
  vec3 darkBase = mix(vec3(0.018, 0.02, 0.028), vec3(0.09, 0.095, 0.115), clamp(faceLight, 0.0, 1.0));
  vec3 darkCol = mix(darkBase, pal * 0.35, u_sat.x * 0.4)
    - vec3(0.018) * valleyAO
    + mix(vec3(0.35, 0.38, 0.44), pal, 0.35) * ridgeLine * 0.65;

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.32), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
    * mix(0.3, -0.2, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
