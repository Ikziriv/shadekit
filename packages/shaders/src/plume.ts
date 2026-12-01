import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const plume: ShaderDefinition = {
  name: 'plume',
  uniforms: {
    speed: { size: 1, default: 0.25 },
    scale: { size: 1, default: 1.6 },
    hue: { size: 1, default: 0.06 },
    sat: { size: 1, default: 0.9 },
    tone: { size: 1, default: 0.88 },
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

  // two-stage domain warp — opposing currents curl into eddies
  let p = (uv - vec2f(0.5 * aspect, 0.5) - m) * uni.scale.x;
  let q = vec2f(
    fbm(p + vec2f(t * 0.18, -t * 0.14)),
    fbm(p + vec2f(4.3, 2.1) + vec2f(-t * 0.12, t * 0.16)),
  );
  let w = p + (q - 0.5) * 1.9;
  let r = vec2f(
    fbm(w * 1.2 + vec2f(1.7, t * 0.1)),
    fbm(w * 1.2 + vec2f(8.3, -t * 0.12)),
  );

  // anisotropic combed noise — hair-fine brush filaments along the flow
  let s1 = fbm(vec2f(w.x * 2.2 + r.x * 2.6, w.y * 11.0 + r.y * 5.5));
  let s2 = 0.5 + 0.5 * sin((w.x * 5.0 + w.y * 9.0 + r.x * 6.5) * 3.14159);
  let fiber = mix(s1, pow(s2, 2.0), 0.45);

  // bipolar collision: warm lower basin meets cool upper basin across a warped front
  let split = clamp(in.uv.y + (q.y - 0.5) * 0.75 + (r.x - 0.5) * 0.45 + uni.scroll.x * 0.15, 0.0, 1.0);
  let warm = sk_vivid(sk_palette(uni.hue.x + (r.x - 0.5) * 0.14), uni.sat.x);
  let cool = sk_vivid(sk_palette(uni.hue.x + 0.52 + (r.y - 0.5) * 0.14), uni.sat.x);
  let basePigment = mix(warm, cool, smoothstep(0.28, 0.72, split));

  // milky opalescent veil billows where the two fronts collide and along filament crests
  let meet = exp(-pow((split - 0.5) * 3.2, 2.0));
  let veil = clamp(meet * (0.5 + fiber * 0.65) + pow(fiber, 3.0) * 0.35, 0.0, 1.0);
  let eddy = smoothstep(0.18, 0.65, r.x * 0.6 + fiber * 0.4);

  let darkBg = vec3f(0.012, 0.015, 0.022);
  let milk = vec3f(0.95, 0.965, 0.98);
  let darkCol = mix(darkBg, basePigment, eddy * 0.75) + mix(basePigment, milk, 0.65) * veil * 0.55;
  let lightCol = mix(basePigment * (0.45 + 0.55 * eddy), milk, veil * 0.88);
  var col = mix(darkCol, lightCol, uni.tone.x);

  let pal = sk_vivid(sk_palette(uni.hue.x + 0.26), uni.sat.x);
  col += pal * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.22)
    * mix(0.35, -0.25, uni.tone.x);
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
  vec2 m = (u_mouse.xy - 0.5) * 0.2 * u_pointer.z;

  // two-stage domain warp — opposing currents curl into eddies
  vec2 p = (uv - vec2(0.5 * aspect, 0.5) - m) * u_scale.x;
  vec2 q = vec2(
    fbm(p + vec2(t * 0.18, -t * 0.14)),
    fbm(p + vec2(4.3, 2.1) + vec2(-t * 0.12, t * 0.16))
  );
  vec2 w = p + (q - 0.5) * 1.9;
  vec2 r = vec2(
    fbm(w * 1.2 + vec2(1.7, t * 0.1)),
    fbm(w * 1.2 + vec2(8.3, -t * 0.12))
  );

  // anisotropic combed noise — hair-fine brush filaments along the flow
  float s1 = fbm(vec2(w.x * 2.2 + r.x * 2.6, w.y * 11.0 + r.y * 5.5));
  float s2 = 0.5 + 0.5 * sin((w.x * 5.0 + w.y * 9.0 + r.x * 6.5) * 3.14159);
  float fiber = mix(s1, pow(s2, 2.0), 0.45);

  // bipolar collision: warm lower basin meets cool upper basin across a warped front
  float split = clamp(v_uv.y + (q.y - 0.5) * 0.75 + (r.x - 0.5) * 0.45 + u_scroll.x * 0.15, 0.0, 1.0);
  vec3 warm = sk_vivid(sk_palette(u_hue.x + (r.x - 0.5) * 0.14), u_sat.x);
  vec3 cool = sk_vivid(sk_palette(u_hue.x + 0.52 + (r.y - 0.5) * 0.14), u_sat.x);
  vec3 basePigment = mix(warm, cool, smoothstep(0.28, 0.72, split));

  // milky opalescent veil billows where the two fronts collide and along filament crests
  float meet = exp(-pow((split - 0.5) * 3.2, 2.0));
  float veil = clamp(meet * (0.5 + fiber * 0.65) + pow(fiber, 3.0) * 0.35, 0.0, 1.0);
  float eddy = smoothstep(0.18, 0.65, r.x * 0.6 + fiber * 0.4);

  vec3 darkBg = vec3(0.012, 0.015, 0.022);
  vec3 milk = vec3(0.95, 0.965, 0.98);
  vec3 darkCol = mix(darkBg, basePigment, eddy * 0.75) + mix(basePigment, milk, 0.65) * veil * 0.55;
  vec3 lightCol = mix(basePigment * (0.45 + 0.55 * eddy), milk, veil * 0.88);
  vec3 col = mix(darkCol, lightCol, u_tone.x);

  vec3 pal = sk_vivid(sk_palette(u_hue.x + 0.26), u_sat.x);
  col += pal * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.22)
    * mix(0.35, -0.25, u_tone.x);
  o_color = vec4(col, 1.0);
}
`,
};
