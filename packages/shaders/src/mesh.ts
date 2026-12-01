import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const mesh: ShaderDefinition = {
  name: 'mesh',
  uniforms: {
    speed: { size: 1, default: 0.3 },
    density: { size: 1, default: 28.0 },
    hue: { size: 1, default: 0.6 },
    sat: { size: 1, default: 0.0 },
    tone: { size: 1, default: 0.94 },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}
${WGSL_PALETTE}

// AA hairline at every integer crossing of ph.
fn sk_line(ph: f32, width: f32) -> f32 {
  let aa = max(fwidth(ph), 1e-4);
  return 1.0 - smoothstep(aa * width, aa * (width + 1.4), abs(fract(ph) - 0.5));
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.05);
  uv.y += uni.scroll.x * 0.25;
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.3 * uni.pointer.z;

  // domain-warped elevation field — drives the dune displacement
  let p = uv * 2.6 + m;
  let q = vec2f(
    fbm(p + vec2f(t * 0.12, -t * 0.09)),
    fbm(p + vec2f(5.2, 1.3) - vec2f(t * 0.1)),
  );
  let w = fbm(p + q * 1.5 + vec2f(-t * 0.07, t * 0.06));

  // two line families: sweeping threads + a sparser crossing set — the
  // warp bunches them into folds, which reads as draped 3D terrain
  let den = uni.density.x;
  let phA = uv.y * den + w * den * 0.5 + (q.y - 0.5) * 4.0 + t * 0.4;
  let phB = (uv.x * 0.8 - uv.y * 0.4) * den * 0.4 + w * 3.0 - t * 0.25;
  let lineA = sk_line(phA, 0.6 + w * 0.7);
  let lineB = sk_line(phB, 0.5) * 0.5;
  let lines = max(lineA, lineB);

  // line weight carries the shading — slopes compress, crests open up
  let shade = 0.45 + 0.55 * w;
  let pigment = sk_vivid(sk_palette(uni.hue.x + w * 0.06), uni.sat.x);
  let paper = mix(vec3f(0.012, 0.014, 0.02), vec3f(0.96, 0.95, 0.935), uni.tone.x);
  let inkCol = mix(vec3f(0.07, 0.07, 0.085), pigment, uni.sat.x * 0.9);
  let glowCol = mix(vec3f(0.85, 0.86, 0.9), pigment * 1.15, uni.sat.x);
  let lightCol = mix(paper, inkCol, lines * shade);
  let darkCol = paper + glowCol * lines * shade;
  var col = mix(darkCol, lightCol, uni.tone.x);

  col += mix(glowCol, inkCol, uni.tone.x) * sk_pulse(
    uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18,
  ) * mix(0.35, -0.3, uni.tone.x);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}
${GLSL_PALETTE}

// AA hairline at every integer crossing of ph.
float sk_line(float ph, float width) {
  float aa = max(fwidth(ph), 1e-4);
  return 1.0 - smoothstep(aa * width, aa * (width + 1.4), abs(fract(ph) - 0.5));
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.05);
  uv.y += u_scroll.x * 0.25;
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.3 * u_pointer.z;

  // domain-warped elevation field — drives the dune displacement
  vec2 p = uv * 2.6 + m;
  vec2 q = vec2(
    fbm(p + vec2(t * 0.12, -t * 0.09)),
    fbm(p + vec2(5.2, 1.3) - vec2(t * 0.1))
  );
  float w = fbm(p + q * 1.5 + vec2(-t * 0.07, t * 0.06));

  // two line families: sweeping threads + a sparser crossing set — the
  // warp bunches them into folds, which reads as draped 3D terrain
  float den = u_density.x;
  float phA = uv.y * den + w * den * 0.5 + (q.y - 0.5) * 4.0 + t * 0.4;
  float phB = (uv.x * 0.8 - uv.y * 0.4) * den * 0.4 + w * 3.0 - t * 0.25;
  float lineA = sk_line(phA, 0.6 + w * 0.7);
  float lineB = sk_line(phB, 0.5) * 0.5;
  float lines = max(lineA, lineB);

  // line weight carries the shading — slopes compress, crests open up
  float shade = 0.45 + 0.55 * w;
  vec3 pigment = sk_vivid(sk_palette(u_hue.x + w * 0.06), u_sat.x);
  vec3 paper = mix(vec3(0.012, 0.014, 0.02), vec3(0.96, 0.95, 0.935), u_tone.x);
  vec3 inkCol = mix(vec3(0.07, 0.07, 0.085), pigment, u_sat.x * 0.9);
  vec3 glowCol = mix(vec3(0.85, 0.86, 0.9), pigment * 1.15, u_sat.x);
  vec3 lightCol = mix(paper, inkCol, lines * shade);
  vec3 darkCol = paper + glowCol * lines * shade;
  vec3 col = mix(darkCol, lightCol, u_tone.x);

  col += mix(glowCol, inkCol, u_tone.x) * sk_pulse(
    uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18
  ) * mix(0.35, -0.3, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
