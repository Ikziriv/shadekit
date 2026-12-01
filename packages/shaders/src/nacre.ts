import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const nacre: ShaderDefinition = {
  name: 'nacre',
  uniforms: {
    speed: { size: 1, default: 0.24 },
    scale: { size: 1, default: 2.2 },
    hue: { size: 1, default: 0.62 },
    sat: { size: 1, default: 0.75 },
    tone: { size: 1, default: 0.93 },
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
  let m = (uni.mouse.xy - 0.5) * 0.25 * uni.pointer.z;

  // nacreous platelet terraces: warped elevation field with finite-difference normals
  let p = (uv + vec2f(m.x, uni.scroll.x * 0.18)) * uni.scale.x;
  let w = vec2f(
    fbm(p + vec2f(t * 0.14, -t * 0.1)),
    fbm(p + vec2f(6.1, 2.3) - vec2f(t * 0.12, t * 0.08)),
  );
  let eps = 0.025;
  let q = p + w * 1.4;
  let h0 = fbm(q);
  let hx = fbm(q + vec2f(eps, 0.0)) - h0;
  let hy = fbm(q + vec2f(0.0, eps)) - h0;
  let grad = length(vec2f(hx, hy)) / eps;

  // grazing-angle Fresnel sheen + aragonite terrace micro-steps
  let lightDir = normalize(vec2f(cos(t * 0.25), sin(t * 0.25)));
  let spec = clamp(dot(normalize(vec2f(hx, hy) + vec2f(1e-4)), lightDir) * 0.5 + 0.5, 0.0, 1.0);
  let terrace = 0.5 + 0.5 * cos((h0 * 11.0 + w.x * 2.5 - t * 0.2) * 6.28318);
  let luster = pow(terrace, 3.0) * (0.4 + 0.6 * spec);

  // orient hue shifts with surface slope and terrace order
  let orientHue = uni.hue.x + h0 * 0.65 + grad * 0.22 + spec * 0.2;
  let pal = sk_vivid(sk_palette(orientHue), uni.sat.x);
  let pal2 = sk_vivid(sk_palette(orientHue + 0.33), uni.sat.x);

  var col = mix(vec3f(0.014, 0.015, 0.024), vec3f(0.95, 0.945, 0.94), uni.tone.x);
  // light: warm mother-of-pearl base with rose/aqua orient sheen and subtle terrace shadow
  let lightCol = mix(col, mix(vec3f(1.0), pal, 0.55), h0 * 0.55)
    + (pal2 - 0.5) * luster * 0.38
    - vec3f(0.28, 0.3, 0.34) * (1.0 - terrace) * grad * 0.14;
  // dark: deep abalone shell with glowing iridescent orient ridges
  let darkCol = col + pal * h0 * 0.35 + pal2 * luster * 0.55;
  col = mix(darkCol, lightCol, uni.tone.x);

  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.45), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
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
  vec2 m = (u_mouse.xy - 0.5) * 0.25 * u_pointer.z;

  // nacreous platelet terraces: warped elevation field with finite-difference normals
  vec2 p = (uv + vec2(m.x, u_scroll.x * 0.18)) * u_scale.x;
  vec2 w = vec2(
    fbm(p + vec2(t * 0.14, -t * 0.1)),
    fbm(p + vec2(6.1, 2.3) - vec2(t * 0.12, t * 0.08))
  );
  float eps = 0.025;
  vec2 q = p + w * 1.4;
  float h0 = fbm(q);
  float hx = fbm(q + vec2(eps, 0.0)) - h0;
  float hy = fbm(q + vec2(0.0, eps)) - h0;
  float grad = length(vec2(hx, hy)) / eps;

  // grazing-angle Fresnel sheen + aragonite terrace micro-steps
  vec2 lightDir = normalize(vec2(cos(t * 0.25), sin(t * 0.25)));
  float spec = clamp(dot(normalize(vec2(hx, hy) + vec2(1e-4)), lightDir) * 0.5 + 0.5, 0.0, 1.0);
  float terrace = 0.5 + 0.5 * cos((h0 * 11.0 + w.x * 2.5 - t * 0.2) * 6.28318);
  float luster = pow(terrace, 3.0) * (0.4 + 0.6 * spec);

  // orient hue shifts with surface slope and terrace order
  float orientHue = u_hue.x + h0 * 0.65 + grad * 0.22 + spec * 0.2;
  vec3 pal = sk_vivid(sk_palette(orientHue), u_sat.x);
  vec3 pal2 = sk_vivid(sk_palette(orientHue + 0.33), u_sat.x);

  vec3 col = mix(vec3(0.014, 0.015, 0.024), vec3(0.95, 0.945, 0.94), u_tone.x);
  // light: warm mother-of-pearl base with rose/aqua orient sheen and subtle terrace shadow
  vec3 lightCol = mix(col, mix(vec3(1.0), pal, 0.55), h0 * 0.55)
    + (pal2 - 0.5) * luster * 0.38
    - vec3(0.28, 0.3, 0.34) * (1.0 - terrace) * grad * 0.14;
  // dark: deep abalone shell with glowing iridescent orient ridges
  vec3 darkCol = col + pal * h0 * 0.35 + pal2 * luster * 0.55;
  col = mix(darkCol, lightCol, u_tone.x);

  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.45), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
    * mix(0.35, -0.25, u_tone.x);
  o_color = vec4(col, 1.0);
}
`,
};
