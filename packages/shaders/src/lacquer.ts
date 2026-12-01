import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const lacquer: ShaderDefinition = {
  name: 'lacquer',
  uniforms: {
    speed: { size: 1, default: 0.26 },
    scale: { size: 1, default: 1.6 },
    gloss: { size: 1, default: 1.0 },
    hue: { size: 1, default: 0.58 },
    sat: { size: 1, default: 0.85 },
    tone: { size: 1, default: 0.08 },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}
${WGSL_PALETTE}

fn lacquer_h(p: vec2f, q: vec2f, t: f32) -> f32 {
  return fbm(p * 1.2 + q * 1.6 + vec2f(0.0, -t * 0.3));
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.06);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.24 * uni.pointer.z;

  // slow molten warp under a glossy resin surface
  let p = (uv - vec2f(0.5 * aspect, 0.5) - m) * uni.scale.x;
  p.y += uni.scroll.x * 0.2;
  let q = vec2f(
    fbm(p * 1.1 + vec2f(t * 0.15, -t * 0.11)),
    fbm(p * 1.1 + vec2f(5.2, 1.3) + vec2f(-t * 0.13, t * 0.1)),
  );

  // surface normal from the resin elevation field (finite difference)
  let eps = 0.014;
  let h0 = lacquer_h(p, q, t);
  let hx = lacquer_h(p + vec2f(eps, 0.0), q, t) - h0;
  let hy = lacquer_h(p + vec2f(0.0, eps), q, t) - h0;
  let n = normalize(vec3f(-hx / eps * 0.55, -hy / eps * 0.55, 1.0));
  let lKey = normalize(vec3f(-0.42, 0.55, 0.72));
  let diff = clamp(dot(n, lKey), 0.0, 1.0);
  let spec = pow(clamp(dot(n, lKey), 0.0, 1.0), 26.0 * uni.gloss.x);
  let fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.6);

  // traveling diagonal specular sweep across the coat
  let beamAxis = (uv.x / aspect) * 0.62 - uv.y * 0.78 + 0.35 - t * 0.55;
  let beam = exp(-pow(beamAxis - round(beamAxis / 3.2) * 3.2, 2.0) / 0.045);

  let pal = sk_vivid(sk_palette(uni.hue.x + h0 * 0.5 + q.x * 0.15), uni.sat.x);
  let palDeep = sk_vivid(sk_palette(uni.hue.x + h0 * 0.5 + 0.42), uni.sat.x);

  // dark theme: wet obsidian lacquer — tinted depth, knife-edge specular
  let darkCol = vec3f(0.012, 0.012, 0.018)
    + palDeep * (h0 * 0.2 + diff * 0.12)
    + pal * fres * 0.34
    + mix(vec3f(0.95), pal, 0.3) * spec * 0.8
    + pal * beam * 0.45;

  // light theme: porcelain lacquer — milky coat, soft shadow pools, crisp glints
  let coatLight = mix(vec3f(0.9, 0.9, 0.915), vec3f(0.955, 0.95, 0.955), h0);
  let lightCol = mix(coatLight, pal, 0.2)
    - vec3f(0.14, 0.15, 0.18) * (1.0 - diff) * 0.5
    + vec3f(0.98) * spec * 0.55
    + mix(vec3f(0.9, 0.95, 1.0), pal, 0.25) * beam * 0.4
    + pal * fres * 0.22;

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.33), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.4, -0.28, uni.tone.x);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}
${GLSL_PALETTE}

float lacquer_h(vec2 p, vec2 q, float t) {
  return fbm(p * 1.2 + q * 1.6 + vec2(0.0, -t * 0.3));
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.06);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.24 * u_pointer.z;

  // slow molten warp under a glossy resin surface
  vec2 p = (uv - vec2(0.5 * aspect, 0.5) - m) * u_scale.x;
  p.y += u_scroll.x * 0.2;
  vec2 q = vec2(
    fbm(p * 1.1 + vec2(t * 0.15, -t * 0.11)),
    fbm(p * 1.1 + vec2(5.2, 1.3) + vec2(-t * 0.13, t * 0.1))
  );

  // surface normal from the resin elevation field (finite difference)
  float eps = 0.014;
  float h0 = lacquer_h(p, q, t);
  float hx = lacquer_h(p + vec2(eps, 0.0), q, t) - h0;
  float hy = lacquer_h(p + vec2(0.0, eps), q, t) - h0;
  vec3 n = normalize(vec3(-hx / eps * 0.55, -hy / eps * 0.55, 1.0));
  vec3 lKey = normalize(vec3(-0.42, 0.55, 0.72));
  float diff = clamp(dot(n, lKey), 0.0, 1.0);
  float spec = pow(clamp(dot(n, lKey), 0.0, 1.0), 26.0 * u_gloss.x);
  float fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.6);

  // traveling diagonal specular sweep across the coat
  float beamAxis = (uv.x / aspect) * 0.62 - uv.y * 0.78 + 0.35 - t * 0.55;
  float beam = exp(-pow(beamAxis - round(beamAxis / 3.2) * 3.2, 2.0) / 0.045);

  vec3 pal = sk_vivid(sk_palette(u_hue.x + h0 * 0.5 + q.x * 0.15), u_sat.x);
  vec3 palDeep = sk_vivid(sk_palette(u_hue.x + h0 * 0.5 + 0.42), u_sat.x);

  // dark theme: wet obsidian lacquer — tinted depth, knife-edge specular
  vec3 darkCol = vec3(0.012, 0.012, 0.018)
    + palDeep * (h0 * 0.2 + diff * 0.12)
    + pal * fres * 0.34
    + mix(vec3(0.95), pal, 0.3) * spec * 0.8
    + pal * beam * 0.45;

  // light theme: porcelain lacquer — milky coat, soft shadow pools, crisp glints
  vec3 coatLight = mix(vec3(0.9, 0.9, 0.915), vec3(0.955, 0.95, 0.955), h0);
  vec3 lightCol = mix(coatLight, pal, 0.2)
    - vec3(0.14, 0.15, 0.18) * (1.0 - diff) * 0.5
    + vec3(0.98) * spec * 0.55
    + mix(vec3(0.9, 0.95, 1.0), pal, 0.25) * beam * 0.4
    + pal * fres * 0.22;

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.33), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.4, -0.28, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
