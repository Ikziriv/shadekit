import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const pour: ShaderDefinition = {
  name: 'pour',
  uniforms: {
    speed: { size: 1, default: 0.25 },
    scale: { size: 1, default: 1.8 },
    hue: { size: 1, default: 0.58 },
    sat: { size: 1, default: 0.92 },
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
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.05);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.22 * uni.pointer.z;

  // iterative domain-folded shear — acrylic pour ribbons with crisp meniscus edges
  let p = uv * uni.scale.x + m;
  let q = vec2f(
    fbm(p + vec2f(t * 0.16, -t * 0.12)),
    fbm(p + vec2f(5.2, 1.3) + vec2f(-t * 0.14, t * 0.1)),
  );
  let r = fbm(p * 1.15 + q * 2.2 + vec2f(1.7, 9.2 - t * 0.1));
  let flow = (uv.x * 0.8 + uv.y * 0.55) * 2.2 + (q.x - 0.5) * 2.8 + r * 3.4 + uni.scroll.x * 0.35;
  let band = sin(flow * 3.14159);
  let body = smoothstep(-0.2, 0.55, band);
  let vein = exp(-pow(band + 0.1, 2.0) / 0.045);

  let pal1 = sk_vivid(sk_palette(uni.hue.x + r * 0.28), uni.sat.x);
  let pal2 = sk_vivid(sk_palette(uni.hue.x + 0.42 + q.y * 0.22), uni.sat.x);
  let pigment = mix(pal1, pal2, smoothstep(0.25, 0.8, vein + q.x * 0.35));

  // surfactant micro-cells scattered along the poured pigment bands
  let g = (uv + q * 0.18) * 26.0;
  let id = floor(g);
  let f = fract(g);
  let h = hash(id);
  let cell = step(0.955, h)
    * (1.0 - smoothstep(0.06, 0.16, length(f - vec2f(hash(id + 2.1), hash(id + 7.4)) * 0.5 + 0.25)))
    * body;

  var col = mix(vec3f(0.01, 0.012, 0.018), vec3f(0.95, 0.94, 0.92), uni.tone.x);
  let darkCol = mix(col, pigment, clamp(body * 0.85 + vein * 0.35, 0.0, 1.0)) + pal2 * cell * 0.65;
  let lightCol = mix(col, pigment * 0.82, clamp(body * 0.65 + vein * 0.3, 0.0, 1.0)) - pal1 * cell * 0.35;
  col = mix(darkCol, lightCol, uni.tone.x);

  let pal = sk_vivid(sk_palette(uni.hue.x + 0.25), uni.sat.x);
  col += pal * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.05);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.22 * u_pointer.z;

  // iterative domain-folded shear — acrylic pour ribbons with crisp meniscus edges
  vec2 p = uv * u_scale.x + m;
  vec2 q = vec2(
    fbm(p + vec2(t * 0.16, -t * 0.12)),
    fbm(p + vec2(5.2, 1.3) + vec2(-t * 0.14, t * 0.1))
  );
  float r = fbm(p * 1.15 + q * 2.2 + vec2(1.7, 9.2 - t * 0.1));
  float flow = (uv.x * 0.8 + uv.y * 0.55) * 2.2 + (q.x - 0.5) * 2.8 + r * 3.4 + u_scroll.x * 0.35;
  float band = sin(flow * 3.14159);
  float body = smoothstep(-0.2, 0.55, band);
  float vein = exp(-pow(band + 0.1, 2.0) / 0.045);

  vec3 pal1 = sk_vivid(sk_palette(u_hue.x + r * 0.28), u_sat.x);
  vec3 pal2 = sk_vivid(sk_palette(u_hue.x + 0.42 + q.y * 0.22), u_sat.x);
  vec3 pigment = mix(pal1, pal2, smoothstep(0.25, 0.8, vein + q.x * 0.35));

  // surfactant micro-cells scattered along the poured pigment bands
  vec2 g = (uv + q * 0.18) * 26.0;
  vec2 id = floor(g);
  vec2 f = fract(g);
  float h = hash(id);
  float cell = step(0.955, h)
    * (1.0 - smoothstep(0.06, 0.16, length(f - vec2(hash(id + 2.1), hash(id + 7.4)) * 0.5 + 0.25)))
    * body;

  vec3 col = mix(vec3(0.01, 0.012, 0.018), vec3(0.95, 0.94, 0.92), u_tone.x);
  vec3 darkCol = mix(col, pigment, clamp(body * 0.85 + vein * 0.35, 0.0, 1.0)) + pal2 * cell * 0.65;
  vec3 lightCol = mix(col, pigment * 0.82, clamp(body * 0.65 + vein * 0.3, 0.0, 1.0)) - pal1 * cell * 0.35;
  col = mix(darkCol, lightCol, u_tone.x);

  vec3 pal = sk_vivid(sk_palette(u_hue.x + 0.25), u_sat.x);
  col += pal * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
    * mix(0.4, -0.3, u_tone.x);
  o_color = vec4(col, 1.0);
}
`,
};
