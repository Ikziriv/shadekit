import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const current: ShaderDefinition = {
  name: 'current',
  uniforms: {
    speed: { size: 1, default: 0.3 },
    density: { size: 1, default: 14.0 },
    hue: { size: 1, default: 0.5 },
    sat: { size: 1, default: 0.7 },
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
  let m = (uni.mouse.xy - 0.5) * 0.15 * uni.pointer.z;

  // streamline texture: stripe coord bent by the fbm field — engraved flowlines
  let n = fbm(uv * 2.2 + vec2f(t * 0.25, t * 0.18) + m);
  let n2 = fbm(uv * 1.1 + vec2f(7.7, t * 0.12));
  let s = (uv.y + (n - 0.5) * 0.7 + n2 * 0.2) * uni.density.x + t * 0.3 + uni.scroll.x * 2.0;
  let band = pow(0.5 + 0.5 * sin(s * 6.2832), 6.0);

  var col = mix(vec3f(0.012, 0.014, 0.02), vec3f(0.94, 0.935, 0.93), uni.tone.x);
  let pal = sk_vivid(sk_palette(uni.hue.x + uv.x * 0.3 + n * 0.4), uni.sat.x);
  // light: engraved ink lines; dark: luminous flow
  col = mix(col + pal * band * 0.5,
            mix(col, pal * 0.5, band * 0.5),
            uni.tone.x);
  let pal2 = sk_vivid(sk_palette(uni.hue.x + 0.5), uni.sat.x);
  col += pal2 * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
    * mix(0.3, -0.25, uni.tone.x);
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.05);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.15 * u_pointer.z;

  // streamline texture: stripe coord bent by the fbm field — engraved flowlines
  float n = fbm(uv * 2.2 + vec2(t * 0.25, t * 0.18) + m);
  float n2 = fbm(uv * 1.1 + vec2(7.7, t * 0.12));
  float s = (uv.y + (n - 0.5) * 0.7 + n2 * 0.2) * u_density.x + t * 0.3 + u_scroll.x * 2.0;
  float band = pow(0.5 + 0.5 * sin(s * 6.2832), 6.0);

  vec3 col = mix(vec3(0.012, 0.014, 0.02), vec3(0.94, 0.935, 0.93), u_tone.x);
  vec3 pal = sk_vivid(sk_palette(u_hue.x + uv.x * 0.3 + n * 0.4), u_sat.x);
  // light: engraved ink lines; dark: luminous flow
  col = mix(col + pal * band * 0.5,
            mix(col, pal * 0.5, band * 0.5),
            u_tone.x);
  vec3 pal2 = sk_vivid(sk_palette(u_hue.x + 0.5), u_sat.x);
  col += pal2 * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
    * mix(0.3, -0.25, u_tone.x);
  o_color = vec4(col, 1.0);
}
`,
};
