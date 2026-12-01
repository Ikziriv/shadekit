import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const sonar: ShaderDefinition = {
  name: 'sonar',
  uniforms: {
    speed: { size: 1, default: 0.35 },
    density: { size: 1, default: 12.0 },
    hue: { size: 1, default: 0.55 },
    sat: { size: 1, default: 0.9 },
    tone: { size: 1, default: 0.06 },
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
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.04);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.3 * uni.pointer.z;

  // single focus drifting near center — wide bands expanding outward
  let c = vec2f(0.5 * aspect, 0.5) + vec2f(cos(t * 0.2), sin(t * 0.16)) * 0.08 + m;
  let wob = (fbm(uv * 2.5 + vec2f(0.0, t * 0.2)) - 0.5) * 0.06;
  let d = distance(uv, c) + wob;
  let band = pow(0.5 + 0.5 * sin(d * uni.density.x - t * 1.6), 3.0);
  let env = 1.0 / (1.0 + d * 0.9);
  let core = exp(-d * d / 0.02);

  // color walks the ramp with radius — near warm, far cool
  let pal = sk_vivid(sk_palette(uni.hue.x + d * 0.5 + uni.scroll.x * 0.2), uni.sat.x);

  var col = mix(vec3f(0.012, 0.014, 0.02), vec3f(0.94, 0.94, 0.95), uni.tone.x);
  col = mix(col + pal * (band * env * 0.8 + core * 0.5),
            col - (vec3f(1.0) - pal) * band * env * 0.55 + pal * core * 0.15,
            uni.tone.x);
  let pal2 = sk_vivid(sk_palette(uni.hue.x + 0.45), uni.sat.x);
  // press rings ride the same radial language
  col += pal2 * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.9, 0.25)
    * mix(0.5, -0.35, uni.tone.x);
  return vec4f(col, 1.0);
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.04);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.3 * u_pointer.z;

  // single focus drifting near center — wide bands expanding outward
  vec2 c = vec2(0.5 * aspect, 0.5) + vec2(cos(t * 0.2), sin(t * 0.16)) * 0.08 + m;
  float wob = (fbm(uv * 2.5 + vec2(0.0, t * 0.2)) - 0.5) * 0.06;
  float d = distance(uv, c) + wob;
  float band = pow(0.5 + 0.5 * sin(d * u_density.x - t * 1.6), 3.0);
  float env = 1.0 / (1.0 + d * 0.9);
  float core = exp(-d * d / 0.02);

  // color walks the ramp with radius — near warm, far cool
  vec3 pal = sk_vivid(sk_palette(u_hue.x + d * 0.5 + u_scroll.x * 0.2), u_sat.x);

  vec3 col = mix(vec3(0.012, 0.014, 0.02), vec3(0.94, 0.94, 0.95), u_tone.x);
  col = mix(col + pal * (band * env * 0.8 + core * 0.5),
            col - (vec3(1.0) - pal) * band * env * 0.55 + pal * core * 0.15,
            u_tone.x);
  vec3 pal2 = sk_vivid(sk_palette(u_hue.x + 0.45), u_sat.x);
  // press rings ride the same radial language
  col += pal2 * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.9, 0.25)
    * mix(0.5, -0.35, u_tone.x);
  o_color = vec4(col, 1.0);
}
`,
};
