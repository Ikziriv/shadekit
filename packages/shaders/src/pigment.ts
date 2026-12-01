import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';

export const pigment: ShaderDefinition = {
  name: 'pigment',
  uniforms: {
    speed: { size: 1, default: 0.25 },
    scale: { size: 1, default: 1.8 },
    warp: { size: 1, default: 2.6 },
    cells: { size: 1, default: 0.6 },
    tone: { size: 1, default: 0.08 },
    colorA: { size: 3, default: [0.16, 0.55, 0.55] },
    colorB: { size: 3, default: [0.85, 0.65, 0.12] },
    colorC: { size: 3, default: [0.85, 0.22, 0.1] },
    colorD: { size: 3, default: [0.93, 0.9, 0.82] },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.05);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.22 * uni.pointer.z;

  // double domain-warp — slow advected ribbons with folded meniscus edges
  let p = uv * uni.scale.x + m;
  let q = vec2f(
    fbm(p + vec2f(t * 0.15, -t * 0.11)),
    fbm(p + vec2f(5.2, 1.3) + vec2f(-t * 0.13, t * 0.09)),
  );
  let w = fbm(p * 1.1 + q * uni.warp.x + vec2f(1.7, 9.2 - t * 0.08));

  let flow = (uv.x * 0.8 + uv.y * 1.1) * 3.1 + (q.x - 0.5) * 2.4 + w * 3.4 + uni.scroll.x * 0.35;
  let band = sin(flow * 3.14159);
  let bandB = sin(flow * 1.65 + w * 2.6 + 1.9);
  let bodyA = smoothstep(-0.45, 0.35, band);
  let bodyB = smoothstep(0.05, 0.6, bandB) * (0.45 + q.y * 0.55);
  let overlap = smoothstep(0.25, 0.8, band * bandB);
  let vd = band - 0.55;
  let vein = exp(-vd * vd / 0.012) * clamp(bodyA + bodyB, 0.0, 1.0);

  // silicone micro-cells where pigment ribbons overlap
  let g = (uv + q * 0.2) * mix(14.0, 30.0, uni.cells.x);
  let id = floor(g);
  let f = fract(g);
  let h = hash(id);
  let cell = step(0.975 - uni.cells.x * 0.05, h)
    * (1.0 - smoothstep(0.05, 0.15, length(f - vec2f(hash(id + 2.1), hash(id + 7.4)) * 0.5 + 0.25)))
    * clamp(bodyB + overlap + vein, 0.0, 1.0);

  let shade = mix(0.0, 0.14, uni.tone.x);
  var col = mix(uni.colorA.xyz * 0.3, vec3f(0.93, 0.92, 0.89), uni.tone.x);
  col = mix(col, uni.colorA.xyz * (1.0 - shade), clamp(bodyA * 0.9 + w * 0.2, 0.0, 1.0));
  col = mix(col, uni.colorB.xyz * (1.0 - shade), clamp(bodyB, 0.0, 1.0));
  col = mix(col, uni.colorC.xyz * (1.0 - shade), clamp(overlap * 0.85, 0.0, 1.0));
  col *= 1.0 - bodyA * (1.0 - bodyA) * 0.22;
  col += uni.colorD.xyz * (vein * 0.45 + cell * 0.5);
  col += uni.colorD.xyz * sk_pulse(
    uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.2,
  ) * 0.35;
  return vec4f(col, 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.05);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.22 * u_pointer.z;

  // double domain-warp — slow advected ribbons with folded meniscus edges
  vec2 p = uv * u_scale.x + m;
  vec2 q = vec2(
    fbm(p + vec2(t * 0.15, -t * 0.11)),
    fbm(p + vec2(5.2, 1.3) + vec2(-t * 0.13, t * 0.09))
  );
  float w = fbm(p * 1.1 + q * u_warp.x + vec2(1.7, 9.2 - t * 0.08));

  float flow = (uv.x * 0.8 + uv.y * 1.1) * 3.1 + (q.x - 0.5) * 2.4 + w * 3.4 + u_scroll.x * 0.35;
  float band = sin(flow * 3.14159);
  float bandB = sin(flow * 1.65 + w * 2.6 + 1.9);
  float bodyA = smoothstep(-0.45, 0.35, band);
  float bodyB = smoothstep(0.05, 0.6, bandB) * (0.45 + q.y * 0.55);
  float overlap = smoothstep(0.25, 0.8, band * bandB);
  float vd = band - 0.55;
  float vein = exp(-vd * vd / 0.012) * clamp(bodyA + bodyB, 0.0, 1.0);

  // silicone micro-cells where pigment ribbons overlap
  vec2 g = (uv + q * 0.2) * mix(14.0, 30.0, u_cells.x);
  vec2 id = floor(g);
  vec2 f = fract(g);
  float h = hash(id);
  float cell = step(0.975 - u_cells.x * 0.05, h)
    * (1.0 - smoothstep(0.05, 0.15, length(f - vec2(hash(id + 2.1), hash(id + 7.4)) * 0.5 + 0.25)))
    * clamp(bodyB + overlap + vein, 0.0, 1.0);

  float shade = mix(0.0, 0.14, u_tone.x);
  vec3 col = mix(u_colorA.xyz * 0.3, vec3(0.93, 0.92, 0.89), u_tone.x);
  col = mix(col, u_colorA.xyz * (1.0 - shade), clamp(bodyA * 0.9 + w * 0.2, 0.0, 1.0));
  col = mix(col, u_colorB.xyz * (1.0 - shade), clamp(bodyB, 0.0, 1.0));
  col = mix(col, u_colorC.xyz * (1.0 - shade), clamp(overlap * 0.85, 0.0, 1.0));
  col *= 1.0 - bodyA * (1.0 - bodyA) * 0.22;
  col += u_colorD.xyz * (vein * 0.45 + cell * 0.5);
  col += u_colorD.xyz * sk_pulse(
    uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.2
  ) * 0.35;
  o_color = vec4(col, 1.0);
}
`,
};
