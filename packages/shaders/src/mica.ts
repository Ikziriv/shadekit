import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const mica: ShaderDefinition = {
  name: 'mica',
  uniforms: {
    speed: { size: 1, default: 0.15 },
    scale: { size: 1, default: 1.5 },
    relief: { size: 1, default: 1.1 },
    shimmer: { size: 1, default: 0.8 },
    hue: { size: 1, default: 0.58 },
    sat: { size: 1, default: 0.88 },
    tone: { size: 1, default: 0.0 },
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
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.07);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.2 * uni.pointer.z;

  let p = (uv - vec2f(0.5 * aspect, 0.5) - m) * uni.scale.x + vec2f(0.0, uni.scroll.x * 0.18);

  // layered resin-pour warp with directional slope relief
  let q = vec2f(
    fbm(p + vec2f(t * 0.1, -t * 0.08)),
    fbm(p + vec2f(3.9, 6.4) + vec2f(-t * 0.09, t * 0.1)),
  );
  let warp = p * 1.15 + q * 2.1;
  let e = 0.025;
  let f0 = fbm(warp);
  let fx = fbm(warp + vec2f(e, 0.0));
  let fy = fbm(warp + vec2f(0.0, e));

  // surface normal from height field for anisotropic metallic specular
  let grad = vec2f(fx - f0, fy - f0) / e;
  let nrm = normalize(vec3f(-grad.x * uni.relief.x, -grad.y * uni.relief.x, 1.0));
  let lightDir = normalize(vec3f(0.45 + (uni.mouse.x - 0.5) * 0.6, 0.55 + (uni.mouse.y - 0.5) * 0.6, 0.7));
  let spec = pow(max(dot(nrm, lightDir), 0.0), 18.0) * uni.shimmer.x;

  // terraced mineral strata + fine mica sparkle
  let strata = sin((f0 * 6.5 + q.x * 2.4) * 3.14159);
  let vein = exp(-pow(abs(strata), 1.3) / 0.14);
  let poolMask = smoothstep(0.32, 0.72, f0 + (q.y - 0.5) * 0.35);

  let colA = sk_vivid(sk_palette(uni.hue.x + f0 * 0.16), uni.sat.x);
  let colB = sk_vivid(sk_palette(uni.hue.x + 0.14 + q.x * 0.18), uni.sat.x);
  let flake = vnoise(warp * 75.0) * 0.55 + hash(floor(warp * 150.0)) * 0.45;
  let mineral = mix(colA, colB, smoothstep(0.25, 0.75, q.y)) + vec3f((flake - 0.5) * 0.22 * uni.shimmer.x);

  let darkBg = vec3f(0.01, 0.012, 0.018);
  let lightBg = vec3f(0.955, 0.952, 0.944);
  let darkCol = mix(darkBg, mineral * (0.48 + 0.58 * vein), poolMask)
    + mix(colB, vec3f(0.92, 0.95, 1.0), 0.45) * (spec * 0.65 + vein * 0.22);
  let lightCol = mix(lightBg, mix(lightBg, mineral, 0.68), poolMask)
    - vec3f(0.14) * vein * 0.28
    + vec3f(spec * 0.35);
  var col = mix(darkCol, lightCol, uni.tone.x);

  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.12), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.42, -0.28, uni.tone.x);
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.07);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.2 * u_pointer.z;

  vec2 p = (uv - vec2(0.5 * aspect, 0.5) - m) * u_scale.x + vec2(0.0, u_scroll.x * 0.18);

  // layered resin-pour warp with directional slope relief
  vec2 q = vec2(
    fbm(p + vec2(t * 0.1, -t * 0.08)),
    fbm(p + vec2(3.9, 6.4) + vec2(-t * 0.09, t * 0.1))
  );
  vec2 warp = p * 1.15 + q * 2.1;
  float e = 0.025;
  float f0 = fbm(warp);
  float fx = fbm(warp + vec2(e, 0.0));
  float fy = fbm(warp + vec2(0.0, e));

  // surface normal from height field for anisotropic metallic specular
  vec2 grad = vec2(fx - f0, fy - f0) / e;
  vec3 nrm = normalize(vec3(-grad.x * u_relief.x, -grad.y * u_relief.x, 1.0));
  vec3 lightDir = normalize(vec3(0.45 + (u_mouse.x - 0.5) * 0.6, 0.55 + (u_mouse.y - 0.5) * 0.6, 0.7));
  float spec = pow(max(dot(nrm, lightDir), 0.0), 18.0) * u_shimmer.x;

  // terraced mineral strata + fine mica sparkle
  float strata = sin((f0 * 6.5 + q.x * 2.4) * 3.14159);
  float vein = exp(-pow(abs(strata), 1.3) / 0.14);
  float poolMask = smoothstep(0.32, 0.72, f0 + (q.y - 0.5) * 0.35);

  vec3 colA = sk_vivid(sk_palette(u_hue.x + f0 * 0.16), u_sat.x);
  vec3 colB = sk_vivid(sk_palette(u_hue.x + 0.14 + q.x * 0.18), u_sat.x);
  float flake = vnoise(warp * 75.0) * 0.55 + hash(floor(warp * 150.0)) * 0.45;
  vec3 mineral = mix(colA, colB, smoothstep(0.25, 0.75, q.y)) + vec3((flake - 0.5) * 0.22 * u_shimmer.x);

  vec3 darkBg = vec3(0.01, 0.012, 0.018);
  vec3 lightBg = vec3(0.955, 0.952, 0.944);
  vec3 darkCol = mix(darkBg, mineral * (0.48 + 0.58 * vein), poolMask)
    + mix(colB, vec3(0.92, 0.95, 1.0), 0.45) * (spec * 0.65 + vein * 0.22);
  vec3 lightCol = mix(lightBg, mix(lightBg, mineral, 0.68), poolMask)
    - vec3(0.14) * vein * 0.28
    + vec3(spec * 0.35);
  vec3 col = mix(darkCol, lightCol, u_tone.x);

  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.12), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.42, -0.28, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
