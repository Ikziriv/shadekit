import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const arcs: ShaderDefinition = {
  name: 'arcs',
  uniforms: {
    speed: { size: 1, default: 0.35 },
    scale: { size: 1, default: 1.0 },
    hue: { size: 1, default: 0.6 },
    sat: { size: 1, default: 0.9 },
    tone: { size: 1, default: 0.08 },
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
  let m = (uni.mouse.xy - 0.5) * 0.2 * uni.pointer.z;

  // two foci drifting slowly — arcs interfere where they overlap
  let f1 = vec2f(0.3 * aspect + cos(t * 0.2) * 0.15, 0.72 + sin(t * 0.15) * 0.08) + m;
  let f2 = vec2f(0.72 * aspect + cos(t * 0.17 + 2.0) * 0.12, 0.3 + sin(t * 0.21 + 1.0) * 0.1) - m * 0.5;
  let d1 = distance(uv, f1);
  let d2 = distance(uv, f2);
  let k = uni.scale.x * 14.0;
  let b1 = pow(0.5 + 0.5 * sin(d1 * k - t * 1.4), 3.0);
  let b2 = pow(0.5 + 0.5 * sin(d2 * k - t * 1.2 + 2.0), 3.0);
  // gentle radial envelope keeps near-focus arcs strongest
  let e1 = 1.0 / (1.0 + d1 * 1.2);
  let e2 = 1.0 / (1.0 + d2 * 1.2);

  // distance-mapped palettes — color walks the ramp with radius
  let pal1 = sk_vivid(sk_palette(uni.hue.x + d1 * 0.45 + uni.scroll.x * 0.2), uni.sat.x);
  let pal2 = sk_vivid(sk_palette(uni.hue.x + 0.4 + d2 * 0.45), uni.sat.x);

  var col = mix(vec3f(0.012, 0.014, 0.02), vec3f(0.94, 0.94, 0.95), uni.tone.x);
  let bands = pal1 * b1 * e1 + pal2 * b2 * e2;
  // dark: additive interference; light: inked band mix
  col = mix(col + bands * 0.7,
            col - (vec3f(1.0) - pal1) * b1 * e1 * 0.6 - (vec3f(1.0) - pal2) * b2 * e2 * 0.6,
            uni.tone.x);
  let pal = sk_vivid(sk_palette(uni.hue.x + 0.5), uni.sat.x);
  col += pal * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.15)
    * mix(0.4, -0.3, uni.tone.x);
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
  vec2 m = (u_mouse.xy - 0.5) * 0.2 * u_pointer.z;

  // two foci drifting slowly — arcs interfere where they overlap
  vec2 f1 = vec2(0.3 * aspect + cos(t * 0.2) * 0.15, 0.72 + sin(t * 0.15) * 0.08) + m;
  vec2 f2 = vec2(0.72 * aspect + cos(t * 0.17 + 2.0) * 0.12, 0.3 + sin(t * 0.21 + 1.0) * 0.1) - m * 0.5;
  float d1 = distance(uv, f1);
  float d2 = distance(uv, f2);
  float k = u_scale.x * 14.0;
  float b1 = pow(0.5 + 0.5 * sin(d1 * k - t * 1.4), 3.0);
  float b2 = pow(0.5 + 0.5 * sin(d2 * k - t * 1.2 + 2.0), 3.0);
  // gentle radial envelope keeps near-focus arcs strongest
  float e1 = 1.0 / (1.0 + d1 * 1.2);
  float e2 = 1.0 / (1.0 + d2 * 1.2);

  // distance-mapped palettes — color walks the ramp with radius
  vec3 pal1 = sk_vivid(sk_palette(u_hue.x + d1 * 0.45 + u_scroll.x * 0.2), u_sat.x);
  vec3 pal2 = sk_vivid(sk_palette(u_hue.x + 0.4 + d2 * 0.45), u_sat.x);

  vec3 col = mix(vec3(0.012, 0.014, 0.02), vec3(0.94, 0.94, 0.95), u_tone.x);
  vec3 bands = pal1 * b1 * e1 + pal2 * b2 * e2;
  // dark: additive interference; light: inked band mix
  col = mix(col + bands * 0.7,
            col - (vec3(1.0) - pal1) * b1 * e1 * 0.6 - (vec3(1.0) - pal2) * b2 * e2 * 0.6,
            u_tone.x);
  vec3 pal = sk_vivid(sk_palette(u_hue.x + 0.5), u_sat.x);
  col += pal * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.15)
    * mix(0.4, -0.3, u_tone.x);
  o_color = vec4(col, 1.0);
}
`,
};
