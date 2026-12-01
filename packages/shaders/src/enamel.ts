import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const enamel: ShaderDefinition = {
  name: 'enamel',
  uniforms: {
    speed: { size: 1, default: 0.2 },
    scale: { size: 1, default: 1.5 },
    gloss: { size: 1, default: 1.0 },
    hue: { size: 1, default: 0.54 },
    sat: { size: 1, default: 0.9 },
    tone: { size: 1, default: 0.0 },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}
${WGSL_PALETTE}

fn enamel_h(p: vec2f, q: vec2f, t: f32) -> f32 {
  return fbm(p * 1.25 + q * 2.1 + vec2f(t * 0.08, -t * 0.12));
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.07);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.24 * uni.pointer.z;

  let p = (uv - vec2f(0.5 * aspect, 0.5) - m) * uni.scale.x;
  p.y += uni.scroll.x * 0.2;
  let q = vec2f(
    fbm(p * 1.1 + vec2f(t * 0.14, -t * 0.1)),
    fbm(p * 1.1 + vec2f(5.2, 1.3) + vec2f(-t * 0.12, t * 0.09)),
  );

  // finite-difference surface normal for vitreous enamel specular highlights
  let eps = 0.015;
  let h0 = enamel_h(p, q, t);
  let hx = enamel_h(p + vec2f(eps, 0.0), q, t) - h0;
  let hy = enamel_h(p + vec2f(0.0, eps), q, t) - h0;
  let n = normalize(vec3f(-hx / eps * 0.65, -hy / eps * 0.65, 1.0));
  let lKey = normalize(vec3f(-0.38, 0.58, 0.72));
  let diff = clamp(dot(n, lKey), 0.0, 1.0);
  let spec = pow(diff, 22.0 * uni.gloss.x);
  let rim = exp(-abs(h0 - 0.5) / 0.032);

  let coolCol = sk_vivid(sk_palette(uni.hue.x + q.x * 0.16), uni.sat.x);
  let warmCol = sk_vivid(sk_palette(uni.hue.x + 0.48 + q.y * 0.16), uni.sat.x);
  let poolCol = mix(coolCol, warmCol, smoothstep(0.35, 0.68, q.x));

  let voidMask = smoothstep(0.36, 0.62, h0);
  let darkBg = vec3f(0.012, 0.014, 0.02);
  let lightBg = vec3f(0.955, 0.95, 0.942);

  let darkCol = mix(darkBg, poolCol * (0.45 + 0.55 * diff), voidMask)
    + mix(warmCol, vec3f(0.98), 0.35) * rim * 0.48
    + vec3f(0.95) * spec * 0.45;
  let lightCol = mix(lightBg, mix(lightBg, poolCol, 0.65), voidMask)
    - vec3f(0.15) * (1.0 - diff) * 0.35
    + vec3f(0.98) * spec * 0.4;
  var col = mix(darkCol, lightCol, uni.tone.x);

  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.45), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.42, -0.28, uni.tone.x);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}
${GLSL_PALETTE}

float enamel_h(vec2 p, vec2 q, float t) {
  return fbm(p * 1.25 + q * 2.1 + vec2(t * 0.08, -t * 0.12));
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.07);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.24 * u_pointer.z;

  vec2 p = (uv - vec2(0.5 * aspect, 0.5) - m) * u_scale.x;
  p.y += u_scroll.x * 0.2;
  vec2 q = vec2(
    fbm(p * 1.1 + vec2(t * 0.14, -t * 0.1)),
    fbm(p * 1.1 + vec2(5.2, 1.3) + vec2(-t * 0.12, t * 0.09))
  );

  // finite-difference surface normal for vitreous enamel specular highlights
  float eps = 0.015;
  float h0 = enamel_h(p, q, t);
  float hx = enamel_h(p + vec2(eps, 0.0), q, t) - h0;
  float hy = enamel_h(p + vec2(0.0, eps), q, t) - h0;
  vec3 n = normalize(vec3(-hx / eps * 0.65, -hy / eps * 0.65, 1.0));
  vec3 lKey = normalize(vec3(-0.38, 0.58, 0.72));
  float diff = clamp(dot(n, lKey), 0.0, 1.0);
  float spec = pow(diff, 22.0 * u_gloss.x);
  float rim = exp(-abs(h0 - 0.5) / 0.032);

  vec3 coolCol = sk_vivid(sk_palette(u_hue.x + q.x * 0.16), u_sat.x);
  vec3 warmCol = sk_vivid(sk_palette(u_hue.x + 0.48 + q.y * 0.16), u_sat.x);
  vec3 poolCol = mix(coolCol, warmCol, smoothstep(0.35, 0.68, q.x));

  float voidMask = smoothstep(0.36, 0.62, h0);
  vec3 darkBg = vec3(0.012, 0.014, 0.02);
  vec3 lightBg = vec3(0.955, 0.95, 0.942);

  vec3 darkCol = mix(darkBg, poolCol * (0.45 + 0.55 * diff), voidMask)
    + mix(warmCol, vec3(0.98), 0.35) * rim * 0.48
    + vec3(0.95) * spec * 0.45;
  vec3 lightCol = mix(lightBg, mix(lightBg, poolCol, 0.65), voidMask)
    - vec3(0.15) * (1.0 - diff) * 0.35
    + vec3(0.98) * spec * 0.4;
  vec3 col = mix(darkCol, lightCol, u_tone.x);

  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.45), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.42, -0.28, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
