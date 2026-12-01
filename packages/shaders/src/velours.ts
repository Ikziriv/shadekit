import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const velours: ShaderDefinition = {
  name: 'velours',
  uniforms: {
    speed: { size: 1, default: 0.32 },
    folds: { size: 1, default: 3.5 },
    bloom: { size: 1, default: 1.0 },
    hue: { size: 1, default: 0.88 },
    sat: { size: 1, default: 0.95 },
    tone: { size: 1, default: 0.92 },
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
  let m = (uni.mouse.xy - 0.5) * 0.25 * uni.pointer.z;

  // sweeping diagonal arc coordinate with soft low-frequency fbm undulation
  let p = uv - vec2f(0.5 * aspect, 0.5) - m;
  let w = fbm(p * 0.95 + vec2f(t * 0.14, -t * 0.1));
  let diag = p.x * 0.68 + p.y * 0.73 + (w - 0.5) * 0.42 + uni.scroll.x * 0.22;

  // radial envelope: lush full-bleed color core fading into soft white/dark breath at corners
  let domeCenter = vec2f(0.46 * aspect, 0.52) + m * 0.5;
  let radial = length((uv - domeCenter) * vec2f(0.85, 1.0));
  let envelope = smoothstep(0.78 * uni.bloom.x, 0.12, radial);

  // broad silk-velvet pleats with dual-lobe specular sheen
  let foldPhase = diag * uni.folds.x * 3.14159 - t * 0.45;
  let wave = 0.5 + 0.5 * sin(foldPhase);
  let subWave = 0.5 + 0.5 * cos(foldPhase * 0.5 + w * 3.2);
  let specRibbon = pow(wave, 5.0) * envelope;

  // multi-stop editorial gradient: scarlet -> electric magenta -> periwinkle -> ice cyan
  let hueRamp = uni.hue.x + diag * 0.48 + subWave * 0.18 - radial * 0.15;
  let pigmentA = sk_vivid(sk_palette(hueRamp), uni.sat.x);
  let pigmentB = sk_vivid(sk_palette(hueRamp + 0.24), uni.sat.x);
  let velvet = mix(pigmentA, pigmentB, smoothstep(0.15, 0.85, wave));

  // peach-champagne specular bloom on the upper-right crest
  let crestPos = vec2f(0.68 * aspect, 0.62);
  let crestGlow = exp(-dot(uv - crestPos, uv - crestPos) / 0.085) * envelope;
  let peach = mix(vec3f(1.0, 0.91, 0.84), pigmentA, 0.25);

  // light theme: luminous white-porcelain margin with saturated velvet folds & peach bloom
  let paper = vec3f(0.985, 0.985, 0.99);
  let lightFold = mix(velvet, peach, crestGlow * 0.72 + specRibbon * 0.38);
  let lightCol = mix(paper, lightFold, clamp(envelope * (0.72 + 0.28 * wave), 0.0, 1.0));

  // dark theme: obsidian studio void with glowing silk-velvet chroma plumes
  let darkBg = vec3f(0.01, 0.01, 0.016);
  let darkCol = darkBg
    + velvet * envelope * (0.45 + 0.55 * wave)
    + peach * (crestGlow * 0.55 + specRibbon * 0.35);

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.4), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.06);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.25 * u_pointer.z;

  // sweeping diagonal arc coordinate with soft low-frequency fbm undulation
  vec2 p = uv - vec2(0.5 * aspect, 0.5) - m;
  float w = fbm(p * 0.95 + vec2(t * 0.14, -t * 0.1));
  float diag = p.x * 0.68 + p.y * 0.73 + (w - 0.5) * 0.42 + u_scroll.x * 0.22;

  // radial envelope: lush full-bleed color core fading into soft white/dark breath at corners
  vec2 domeCenter = vec2(0.46 * aspect, 0.52) + m * 0.5;
  float radial = length((uv - domeCenter) * vec2(0.85, 1.0));
  float envelope = smoothstep(0.78 * u_bloom.x, 0.12, radial);

  // broad silk-velvet pleats with dual-lobe specular sheen
  float foldPhase = diag * u_folds.x * 3.14159 - t * 0.45;
  float wave = 0.5 + 0.5 * sin(foldPhase);
  float subWave = 0.5 + 0.5 * cos(foldPhase * 0.5 + w * 3.2);
  float specRibbon = pow(wave, 5.0) * envelope;

  // multi-stop editorial gradient: scarlet -> electric magenta -> periwinkle -> ice cyan
  float hueRamp = u_hue.x + diag * 0.48 + subWave * 0.18 - radial * 0.15;
  vec3 pigmentA = sk_vivid(sk_palette(hueRamp), u_sat.x);
  vec3 pigmentB = sk_vivid(sk_palette(hueRamp + 0.24), u_sat.x);
  vec3 velvet = mix(pigmentA, pigmentB, smoothstep(0.15, 0.85, wave));

  // peach-champagne specular bloom on the upper-right crest
  vec2 crestPos = vec2(0.68 * aspect, 0.62);
  float crestGlow = exp(-dot(uv - crestPos, uv - crestPos) / 0.085) * envelope;
  vec3 peach = mix(vec3(1.0, 0.91, 0.84), pigmentA, 0.25);

  // light theme: luminous white-porcelain margin with saturated velvet folds & peach bloom
  vec3 paper = vec3(0.985, 0.985, 0.99);
  vec3 lightFold = mix(velvet, peach, crestGlow * 0.72 + specRibbon * 0.38);
  vec3 lightCol = mix(paper, lightFold, clamp(envelope * (0.72 + 0.28 * wave), 0.0, 1.0));

  // dark theme: obsidian studio void with glowing silk-velvet chroma plumes
  vec3 darkBg = vec3(0.01, 0.01, 0.016);
  vec3 darkCol = darkBg
    + velvet * envelope * (0.45 + 0.55 * wave)
    + peach * (crestGlow * 0.55 + specRibbon * 0.35);

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.4), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
    * mix(0.38, -0.28, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
