import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const film: ShaderDefinition = {
  name: 'film',
  uniforms: {
    speed: { size: 1, default: 0.25 },
    scale: { size: 1, default: 1.8 },
    hue: { size: 1, default: 0.0 },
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
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.05);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.2 * uni.pointer.z;

  // two-stage domain warp — fluid soap-film thickness field
  let p = (uv - vec2f(0.5 * aspect, 0.5) - m) * uni.scale.x + vec2f(0.0, uni.scroll.x * 0.25);
  let q = vec2f(
    fbm(p + vec2f(0.0, t * 0.22)),
    fbm(p + vec2f(5.2, 1.3) - vec2f(t * 0.18, 0.0)),
  );
  let r = vec2f(
    fbm(p + q * 2.2 + vec2f(1.7, 9.2) + vec2f(t * 0.12, -t * 0.1)),
    fbm(p + q * 2.2 + vec2f(8.3, 2.8) + vec2f(-t * 0.14, t * 0.09)),
  );
  let h = fbm(p + r * 1.8);

  // asymmetric thickness: ultra-thin silvery drainage basin vs thick rainbow crest
  let Zone = uv.y + (q.x - 0.5) * 0.55 + (r.y - 0.5) * 0.35;
  let thick = smoothstep(0.28, 0.78, Zone);

  // high-frequency thin-film interference fringes (3.5 cycles across thickness)
  let opd = h * 3.6 + r.x * 1.4 + q.y * 0.6 + uni.hue.x + t * 0.04;
  let spec = sk_vivid(sk_palette(opd), uni.sat.x);
  // amber-violet edge band at the transition between thin and thick film
  let edge = exp(-pow((Zone - 0.48) * 5.5, 2.0));
  let amber = sk_vivid(sk_palette(uni.hue.x + 0.06 + h * 0.25), uni.sat.x);

  // dark fold seams where film pinches (Newton black film lines)
  let seam = 1.0 - smoothstep(0.0, 0.055, abs(fract(h * 4.5 + r.y * 1.5) - 0.5));
  // silvery-blue interference veins inside the thin basin
  let vein = pow(0.5 + 0.5 * sin(h * 22.0 + r.x * 9.0), 4.0) * (1.0 - thick * 0.75);

  let baseLight = mix(vec3f(0.88, 0.91, 0.95), vec3f(0.97, 0.965, 0.95), smoothstep(0.2, 0.65, Zone));
  let baseDark = vec3f(0.012, 0.014, 0.022);
  var col = mix(baseDark, baseLight, uni.tone.x);

  let filmLight = mix(
    mix(col, vec3f(0.74, 0.80, 0.88), vein * 0.55),
    spec,
    thick * 0.88,
  );
  let inkedLight = mix(filmLight, amber * 0.85, edge * 0.55)
    - vec3f(0.42, 0.48, 0.38) * seam * (0.25 + 0.55 * thick);

  let filmDark = col + spec * (thick * 0.78 + vein * 0.25) + amber * edge * 0.45 + spec * seam * 0.25;
  col = mix(filmDark, inkedLight, uni.tone.x);

  // micro lipid droplets trapped along the flow
  let g = (uv + q * 0.08) * 34.0;
  let id = floor(g);
  let f = fract(g);
  let rnd = hash(id);
  let dropPos = vec2f(hash(id + 2.3), hash(id + 7.1)) * 0.6 + 0.2;
  let dropD = length(f - dropPos);
  let drop = step(0.978, rnd) * (1.0 - smoothstep(0.04, 0.13, dropD));
  let dropRim = step(0.978, rnd) * smoothstep(0.03, 0.07, dropD) * (1.0 - smoothstep(0.07, 0.13, dropD));
  col = mix(col + spec * drop * 0.65, mix(col, vec3f(0.12, 0.14, 0.18), dropRim * 0.85), uni.tone.x);

  let pal2 = sk_vivid(sk_palette(uni.hue.x + 0.45), uni.sat.x);
  col += pal2 * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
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
  vec2 m = (u_mouse.xy - 0.5) * 0.2 * u_pointer.z;

  // two-stage domain warp — fluid soap-film thickness field
  vec2 p = (uv - vec2(0.5 * aspect, 0.5) - m) * u_scale.x + vec2(0.0, u_scroll.x * 0.25);
  vec2 q = vec2(
    fbm(p + vec2(0.0, t * 0.22)),
    fbm(p + vec2(5.2, 1.3) - vec2(t * 0.18, 0.0))
  );
  vec2 r = vec2(
    fbm(p + q * 2.2 + vec2(1.7, 9.2) + vec2(t * 0.12, -t * 0.1)),
    fbm(p + q * 2.2 + vec2(8.3, 2.8) + vec2(-t * 0.14, t * 0.09))
  );
  float h = fbm(p + r * 1.8);

  // asymmetric thickness: ultra-thin silvery drainage basin vs thick rainbow crest
  float Zone = uv.y + (q.x - 0.5) * 0.55 + (r.y - 0.5) * 0.35;
  float thick = smoothstep(0.28, 0.78, Zone);

  // high-frequency thin-film interference fringes (3.5 cycles across thickness)
  float opd = h * 3.6 + r.x * 1.4 + q.y * 0.6 + u_hue.x + t * 0.04;
  vec3 spec = sk_vivid(sk_palette(opd), u_sat.x);
  // amber-violet edge band at the transition between thin and thick film
  float edge = exp(-pow((Zone - 0.48) * 5.5, 2.0));
  vec3 amber = sk_vivid(sk_palette(u_hue.x + 0.06 + h * 0.25), u_sat.x);

  // dark fold seams where film pinches (Newton black film lines)
  float seam = 1.0 - smoothstep(0.0, 0.055, abs(fract(h * 4.5 + r.y * 1.5) - 0.5));
  // silvery-blue interference veins inside the thin basin
  float vein = pow(0.5 + 0.5 * sin(h * 22.0 + r.x * 9.0), 4.0) * (1.0 - thick * 0.75);

  vec3 baseLight = mix(vec3(0.88, 0.91, 0.95), vec3(0.97, 0.965, 0.95), smoothstep(0.2, 0.65, Zone));
  vec3 baseDark = vec3(0.012, 0.014, 0.022);
  vec3 col = mix(baseDark, baseLight, u_tone.x);

  vec3 filmLight = mix(
    mix(col, vec3(0.74, 0.80, 0.88), vein * 0.55),
    spec,
    thick * 0.88
  );
  vec3 inkedLight = mix(filmLight, amber * 0.85, edge * 0.55)
    - vec3(0.42, 0.48, 0.38) * seam * (0.25 + 0.55 * thick);

  vec3 filmDark = col + spec * (thick * 0.78 + vein * 0.25) + amber * edge * 0.45 + spec * seam * 0.25;
  col = mix(filmDark, inkedLight, u_tone.x);

  // micro lipid droplets trapped along the flow
  vec2 g = (uv + q * 0.08) * 34.0;
  vec2 id = floor(g);
  vec2 f = fract(g);
  float rnd = hash(id);
  vec2 dropPos = vec2(hash(id + 2.3), hash(id + 7.1)) * 0.6 + 0.2;
  float dropD = length(f - dropPos);
  float drop = step(0.978, rnd) * (1.0 - smoothstep(0.04, 0.13, dropD));
  float dropRim = step(0.978, rnd) * smoothstep(0.03, 0.07, dropD) * (1.0 - smoothstep(0.07, 0.13, dropD));
  col = mix(col + spec * drop * 0.65, mix(col, vec3(0.12, 0.14, 0.18), dropRim * 0.85), u_tone.x);

  vec3 pal2 = sk_vivid(sk_palette(u_hue.x + 0.45), u_sat.x);
  col += pal2 * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
    * mix(0.4, -0.3, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
