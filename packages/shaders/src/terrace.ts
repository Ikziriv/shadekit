import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const terrace: ShaderDefinition = {
  name: 'terrace',
  uniforms: {
    speed: { size: 1, default: 0.2 },
    levels: { size: 1, default: 11.0 },
    scale: { size: 1, default: 1.4 },
    hue: { size: 1, default: 0.08 },
    sat: { size: 1, default: 0.45 },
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

  // domain-warped elevation field — stacked paper terraces climbing a slope
  let p = (uv - vec2f(0.5 * aspect, 0.5) - m) * uni.scale.x;
  p.y += uni.scroll.x * 0.2;
  let q = vec2f(
    fbm(p * 1.1 + vec2f(t * 0.14, -t * 0.1)),
    fbm(p * 1.1 + vec2f(4.6, 2.3) + vec2f(-t * 0.11, t * 0.08)),
  );
  let w = fbm(p * 1.3 + q * 1.5 + vec2f(1.9, -t * 0.06));

  let field = uv.y * 0.85 - uv.x * 0.15 + q.x * 0.9 + (w - 0.5) * 0.55 + t * 0.05;
  let lev = field * uni.levels.x;
  let stepId = floor(lev);
  let f = fract(lev);

  // lit top ledge of each step, soft drop shadow falling on the step below
  let ledge = smoothstep(0.86, 0.985, f);
  let shadow = 1.0 - smoothstep(0.0, 0.15, f);
  let stepTint = hash(vec2f(stepId, 3.7));

  let pal = sk_vivid(sk_palette(uni.hue.x + stepId * 0.045 + w * 0.2), uni.sat.x);

  // light theme: warm paper strata — cream ledges, cool-grey shadows
  let paperStep = mix(vec3f(0.88, 0.885, 0.9), vec3f(0.965, 0.96, 0.955), stepTint)
    + (w - 0.5) * 0.08;
  let lightCol = mix(paperStep, pal, 0.2)
    + vec3f(0.06) * ledge
    - vec3f(0.2, 0.22, 0.26) * shadow * 0.55;

  // dark theme: obsidian steps with glowing tinted ledges
  let darkCol = vec3f(0.018, 0.018, 0.026) + stepTint * 0.015
    + mix(pal, vec3f(0.9, 0.9, 0.92), 0.35) * ledge * 0.55
    - vec3f(0.012) * shadow
    + pal * (w * 0.05);

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.32), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.35, -0.25, uni.tone.x);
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

  // domain-warped elevation field — stacked paper terraces climbing a slope
  vec2 p = (uv - vec2(0.5 * aspect, 0.5) - m) * u_scale.x;
  p.y += u_scroll.x * 0.2;
  vec2 q = vec2(
    fbm(p * 1.1 + vec2(t * 0.14, -t * 0.1)),
    fbm(p * 1.1 + vec2(4.6, 2.3) + vec2(-t * 0.11, t * 0.08))
  );
  float w = fbm(p * 1.3 + q * 1.5 + vec2(1.9, -t * 0.06));

  float field = uv.y * 0.85 - uv.x * 0.15 + q.x * 0.9 + (w - 0.5) * 0.55 + t * 0.05;
  float lev = field * u_levels.x;
  float stepId = floor(lev);
  float f = fract(lev);

  // lit top ledge of each step, soft drop shadow falling on the step below
  float ledge = smoothstep(0.86, 0.985, f);
  float shadow = 1.0 - smoothstep(0.0, 0.15, f);
  float stepTint = hash(vec2(stepId, 3.7));

  vec3 pal = sk_vivid(sk_palette(u_hue.x + stepId * 0.045 + w * 0.2), u_sat.x);

  // light theme: warm paper strata — cream ledges, cool-grey shadows
  vec3 paperStep = mix(vec3(0.88, 0.885, 0.9), vec3(0.965, 0.96, 0.955), stepTint)
    + (w - 0.5) * 0.08;
  vec3 lightCol = mix(paperStep, pal, 0.2)
    + vec3(0.06) * ledge
    - vec3(0.2, 0.22, 0.26) * shadow * 0.55;

  // dark theme: obsidian steps with glowing tinted ledges
  vec3 darkCol = vec3(0.018, 0.018, 0.026) + stepTint * 0.015
    + mix(pal, vec3(0.9, 0.9, 0.92), 0.35) * ledge * 0.55
    - vec3(0.012) * shadow
    + pal * (w * 0.05);

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.32), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.35, -0.25, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
