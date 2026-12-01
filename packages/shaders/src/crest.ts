import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const crest: ShaderDefinition = {
  name: 'crest',
  uniforms: {
    speed: { size: 1, default: 0.22 },
    strata: { size: 1, default: 28.0 },
    scale: { size: 1, default: 1.4 },
    hue: { size: 1, default: 0.04 },
    sat: { size: 1, default: 0.55 },
    tone: { size: 1, default: 0.9 },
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
  let m = (uni.mouse.xy - 0.5) * 0.2 * uni.pointer.z;

  // studio gradient backdrop behind the sculptural ridge
  let bgLight = mix(vec3f(0.84, 0.78, 0.76), vec3f(0.78, 0.75, 0.76), in.uv.y);
  let bgDark = vec3f(0.014, 0.014, 0.02);
  var col = mix(bgDark, bgLight, uni.tone.x);

  // two-stage domain warp shaping a sweeping organic landform silhouette
  let p = uv * uni.scale.x - m + vec2f(0.0, uni.scroll.x * 0.18);
  let q = vec2f(
    fbm(p * 1.1 + vec2f(t * 0.14, -t * 0.1)),
    fbm(p * 1.1 + vec2f(4.6, 2.3) + vec2f(-t * 0.12, t * 0.09)),
  );
  let w = fbm(p * 1.3 + q * 1.6 + vec2f(1.9, -t * 0.08));

  // sculptural landform boundary — sweeps diagonally from upper-left to lower-right
  let ridgeLine = 0.52 * aspect - in.uv.y * 0.28 + (q.x - 0.5) * 0.52 + (w - 0.5) * 0.36;
  let dist = uv.x - ridgeLine;
  let mask = 1.0 - smoothstep(-0.015, 0.012, dist);

  // dense undulating lamellae following the folded surface contours
  let lamellaCoord = (uv.x * 0.65 + uv.y * 0.35 + q.x * 0.85 + w * 0.95) * uni.strata.x - t * 0.35;
  let ribWave = sin(lamellaCoord * 6.28318);
  let ribHeight = 0.5 + 0.5 * ribWave;
  // micro-groove shadow in the crease between each rib
  let groove = exp(-pow(ribWave + 0.75, 2.0) / 0.18);
  // outer rim folding back into depth
  let rimFade = smoothstep(0.0, -0.22, dist);
  let rimCrest = exp(-pow(dist + 0.025, 2.0) / 0.0012);

  let pal = sk_vivid(sk_palette(uni.hue.x + w * 0.25 + ribHeight * 0.08), uni.sat.x);
  let alabaster = mix(vec3f(0.95, 0.91, 0.89), pal, 0.28);
  let terracotta = mix(vec3f(0.62, 0.45, 0.42), pal * 0.65, 0.48);

  // light mode: warm porcelain & rose-sand carved lamellae over dusty studio sky
  let ridgeLight = mix(terracotta, alabaster, smoothstep(0.15, 0.88, ribHeight) * (0.45 + 0.55 * rimFade))
    - vec3f(0.18, 0.22, 0.24) * groove * 0.45
    + vec3f(0.12, 0.1, 0.09) * rimCrest;
  let lightCol = mix(col, ridgeLight, mask);

  // dark mode: obsidian relief with glowing warm mineral striations
  let ridgeDark = vec3f(0.025, 0.022, 0.03)
    + pal * (pow(ribHeight, 2.2) * 0.68 + rimCrest * 0.55) * (0.35 + 0.65 * rimFade);
  let darkCol = mix(col, ridgeDark, mask);

  col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.35), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.38, -0.28, uni.tone.x);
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
  vec2 m = (u_mouse.xy - 0.5) * 0.2 * u_pointer.z;

  // studio gradient backdrop behind the sculptural ridge
  vec3 bgLight = mix(vec3(0.84, 0.78, 0.76), vec3(0.78, 0.75, 0.76), v_uv.y);
  vec3 bgDark = vec3(0.014, 0.014, 0.02);
  vec3 col = mix(bgDark, bgLight, u_tone.x);

  // two-stage domain warp shaping a sweeping organic landform silhouette
  vec2 p = uv * u_scale.x - m + vec2(0.0, u_scroll.x * 0.18);
  vec2 q = vec2(
    fbm(p * 1.1 + vec2(t * 0.14, -t * 0.1)),
    fbm(p * 1.1 + vec2(4.6, 2.3) + vec2(-t * 0.12, t * 0.09))
  );
  float w = fbm(p * 1.3 + q * 1.6 + vec2(1.9, -t * 0.08));

  // sculptural landform boundary — sweeps diagonally from upper-left to lower-right
  float ridgeLine = 0.52 * aspect - v_uv.y * 0.28 + (q.x - 0.5) * 0.52 + (w - 0.5) * 0.36;
  float dist = uv.x - ridgeLine;
  float mask = 1.0 - smoothstep(-0.015, 0.012, dist);

  // dense undulating lamellae following the folded surface contours
  float lamellaCoord = (uv.x * 0.65 + uv.y * 0.35 + q.x * 0.85 + w * 0.95) * u_strata.x - t * 0.35;
  float ribWave = sin(lamellaCoord * 6.28318);
  float ribHeight = 0.5 + 0.5 * ribWave;
  // micro-groove shadow in the crease between each rib
  float groove = exp(-pow(ribWave + 0.75, 2.0) / 0.18);
  // outer rim folding back into depth
  float rimFade = smoothstep(0.0, -0.22, dist);
  float rimCrest = exp(-pow(dist + 0.025, 2.0) / 0.0012);

  vec3 pal = sk_vivid(sk_palette(u_hue.x + w * 0.25 + ribHeight * 0.08), u_sat.x);
  vec3 alabaster = mix(vec3(0.95, 0.91, 0.89), pal, 0.28);
  vec3 terracotta = mix(vec3(0.62, 0.45, 0.42), pal * 0.65, 0.48);

  // light mode: warm porcelain & rose-sand carved lamellae over dusty studio sky
  vec3 ridgeLight = mix(terracotta, alabaster, smoothstep(0.15, 0.88, ribHeight) * (0.45 + 0.55 * rimFade))
    - vec3(0.18, 0.22, 0.24) * groove * 0.45
    + vec3(0.12, 0.1, 0.09) * rimCrest;
  vec3 lightCol = mix(col, ridgeLight, mask);

  // dark mode: obsidian relief with glowing warm mineral striations
  vec3 ridgeDark = vec3(0.025, 0.022, 0.03)
    + pal * (pow(ribHeight, 2.2) * 0.68 + rimCrest * 0.55) * (0.35 + 0.65 * rimFade);
  vec3 darkCol = mix(col, ridgeDark, mask);

  col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.35), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.38, -0.28, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
