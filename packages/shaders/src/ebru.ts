import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const ebru: ShaderDefinition = {
  name: 'ebru',
  uniforms: {
    speed: { size: 1, default: 0.16 },
    scale: { size: 1, default: 1.5 },
    shear: { size: 1, default: 1.35 },
    hue: { size: 1, default: 0.55 },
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
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.08);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.25 * uni.pointer.z;

  let p = (uv - vec2f(0.5 * aspect, 0.5) - m) * uni.scale.x;
  p.y += uni.scroll.x * 0.2;

  // combed Ebru shear field: stretches pigment bands into silky marbled veins
  let n1 = fbm(p * 1.1 + vec2f(t * 0.12, -t * 0.09));
  let n2 = fbm(p * 1.1 + vec2f(4.1, 2.7) + vec2f(-t * 0.1, t * 0.11));
  let sheared = vec2f(
    p.x + (n1 - 0.5) * 1.6 * uni.shear.x,
    p.y + (n2 - 0.5) * 1.6 * uni.shear.x,
  );
  let vein = fbm(sheared * 1.8 + vec2f(n2 * 1.4, -n1 * 1.2));

  // crisp marbled bands & fine internal striations
  let band = sin((sheared.x * 2.2 - sheared.y * 1.6 + vein * 4.2) * 3.14159);
  let filament = exp(-pow(abs(band), 1.4) / 0.16);
  let voidMask = smoothstep(0.3, 0.68, vein + (n1 - 0.5) * 0.45);

  let colA = sk_vivid(sk_palette(uni.hue.x + vein * 0.18), uni.sat.x);
  let colB = sk_vivid(sk_palette(uni.hue.x + 0.46 + n1 * 0.22), uni.sat.x);
  let inkCol = mix(colA, colB, smoothstep(0.36, 0.64, n2));

  let darkBg = vec3f(0.01, 0.012, 0.018);
  let lightBg = vec3f(0.955, 0.95, 0.942);
  let darkCol = mix(darkBg, inkCol * (0.55 + 0.6 * filament), voidMask)
    + mix(colB, vec3f(1.0), 0.25) * filament * (1.0 - voidMask) * 0.28;
  let lightCol = mix(lightBg, mix(lightBg, inkCol, 0.68), voidMask)
    - vec3f(0.14) * filament * 0.35;
  var col = mix(darkCol, lightCol, uni.tone.x);

  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.42), uni.sat.x);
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.08);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.25 * u_pointer.z;

  vec2 p = (uv - vec2(0.5 * aspect, 0.5) - m) * u_scale.x;
  p.y += u_scroll.x * 0.2;

  // combed Ebru shear field: stretches pigment bands into silky marbled veins
  float n1 = fbm(p * 1.1 + vec2(t * 0.12, -t * 0.09));
  float n2 = fbm(p * 1.1 + vec2(4.1, 2.7) + vec2(-t * 0.1, t * 0.11));
  vec2 sheared = vec2(
    p.x + (n1 - 0.5) * 1.6 * u_shear.x,
    p.y + (n2 - 0.5) * 1.6 * u_shear.x
  );
  float vein = fbm(sheared * 1.8 + vec2(n2 * 1.4, -n1 * 1.2));

  // crisp marbled bands & fine internal striations
  float band = sin((sheared.x * 2.2 - sheared.y * 1.6 + vein * 4.2) * 3.14159);
  float filament = exp(-pow(abs(band), 1.4) / 0.16);
  float voidMask = smoothstep(0.3, 0.68, vein + (n1 - 0.5) * 0.45);

  vec3 colA = sk_vivid(sk_palette(u_hue.x + vein * 0.18), u_sat.x);
  vec3 colB = sk_vivid(sk_palette(u_hue.x + 0.46 + n1 * 0.22), u_sat.x);
  vec3 inkCol = mix(colA, colB, smoothstep(0.36, 0.64, n2));

  vec3 darkBg = vec3(0.01, 0.012, 0.018);
  vec3 lightBg = vec3(0.955, 0.95, 0.942);
  vec3 darkCol = mix(darkBg, inkCol * (0.55 + 0.6 * filament), voidMask)
    + mix(colB, vec3(1.0), 0.25) * filament * (1.0 - voidMask) * 0.28;
  vec3 lightCol = mix(lightBg, mix(lightBg, inkCol, 0.68), voidMask)
    - vec3(0.14) * filament * 0.35;
  vec3 col = mix(darkCol, lightCol, u_tone.x);

  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.42), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.42, -0.28, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
