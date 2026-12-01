import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const strata: ShaderDefinition = {
  name: 'strata',
  uniforms: {
    speed: { size: 1, default: 0.25 },
    scale: { size: 1, default: 1.0 },
    hue: { size: 1, default: 0.05 },
    sat: { size: 1, default: 0.6 },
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
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.04);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.2 * uni.pointer.z;

  // blush field gradient behind the shell
  var col = mix(
    vec3f(0.015, 0.012, 0.018),
    mix(vec3f(0.93, 0.9, 0.9), vec3f(0.95, 0.88, 0.85), uv.y),
    uni.tone.x,
  );

  let p = uv - vec2f(0.5 * aspect, 0.52) - m;
  let r = length(p);
  let ang = atan2(p.y, p.x);
  // fbm-perturbed silhouette — radius varies with angle, slowly morphs
  let warp = fbm(vec2f(cos(ang), sin(ang)) * 1.4 + vec2f(t * 0.25, t * 0.18));
  let rad = 0.3 * uni.scale.x + (warp - 0.5) * 0.16;
  let d = r - rad; // negative inside the shell

  // dense nested contour rings following the silhouette, drifting outward
  let rings = abs(fract(d * 26.0 - t * 0.4) - 0.5);
  let line = 1.0 - smoothstep(0.0, 0.1, rings);
  let inside = 1.0 - smoothstep(0.0, 0.015, d);
  let shell = line * inside;
  // edge rim — outermost contour reads strongest
  let rim = exp(-d * d / 0.0012);

  let pal = sk_vivid(sk_palette(uni.hue.x + r * 0.35 + t * 0.03), uni.sat.x);
  // light: darker inked striations; dark: glowing relief lines
  col = mix(col + (pal * shell + pal * rim * 0.5) * 0.55,
            mix(col, pal * 0.55, shell * 0.45 + rim * 0.3),
            uni.tone.x);
  let pal2 = sk_vivid(sk_palette(uni.hue.x + 0.4), uni.sat.x);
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.04);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.2 * u_pointer.z;

  // blush field gradient behind the shell
  vec3 col = mix(
    vec3(0.015, 0.012, 0.018),
    mix(vec3(0.93, 0.9, 0.9), vec3(0.95, 0.88, 0.85), uv.y),
    u_tone.x
  );

  vec2 p = uv - vec2(0.5 * aspect, 0.52) - m;
  float r = length(p);
  float ang = atan(p.y, p.x);
  // fbm-perturbed silhouette — radius varies with angle, slowly morphs
  float warp = fbm(vec2(cos(ang), sin(ang)) * 1.4 + vec2(t * 0.25, t * 0.18));
  float rad = 0.3 * u_scale.x + (warp - 0.5) * 0.16;
  float d = r - rad; // negative inside the shell

  // dense nested contour rings following the silhouette, drifting outward
  float rings = abs(fract(d * 26.0 - t * 0.4) - 0.5);
  float line = 1.0 - smoothstep(0.0, 0.1, rings);
  float inside = 1.0 - smoothstep(0.0, 0.015, d);
  float shell = line * inside;
  // edge rim — outermost contour reads strongest
  float rim = exp(-d * d / 0.0012);

  vec3 pal = sk_vivid(sk_palette(u_hue.x + r * 0.35 + t * 0.03), u_sat.x);
  // light: darker inked striations; dark: glowing relief lines
  col = mix(col + (pal * shell + pal * rim * 0.5) * 0.55,
            mix(col, pal * 0.55, shell * 0.45 + rim * 0.3),
            u_tone.x);
  vec3 pal2 = sk_vivid(sk_palette(u_hue.x + 0.4), u_sat.x);
  col += pal2 * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
    * mix(0.3, -0.25, u_tone.x);
  o_color = vec4(col, 1.0);
}
`,
};
