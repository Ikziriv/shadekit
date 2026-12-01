import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const flute: ShaderDefinition = {
  name: 'flute',
  uniforms: {
    speed: { size: 1, default: 0.22 },
    flutes: { size: 1, default: 16.0 },
    depth: { size: 1, default: 0.85 },
    hue: { size: 1, default: 0.55 },
    sat: { size: 1, default: 0.2 },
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

  // Flowing architectural fluting axis with gentle sinusoidal undulation
  let p = uv - vec2f(0.5 * aspect, 0.5) - m;
  let along = p.x * 0.42 + p.y * 0.91 + uni.scroll.x * 0.22;
  let across = p.x * 0.91 - p.y * 0.42;

  let sway = sin(along * 2.2 - t * 0.45) * 0.18 + (vnoise(vec2f(along * 1.4, t * 0.16)) - 0.5) * 0.24;
  let coord = (across + sway) * uni.flutes.x - t * 0.25;
  let f = fract(coord) * 2.0 - 1.0;

  // Analytical cylindrical normal across each sculpted flute channel
  let nx = f * uni.depth.x;
  let ny = cos(along * 2.2 - t * 0.45) * 0.22;
  let nz = sqrt(max(0.05, 1.0 - nx * nx * 0.72));
  let n = normalize(vec3f(nx, ny, nz));

  let lKey = normalize(vec3f(-0.55, 0.48, 0.68));
  let diff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  let spec = pow(clamp(dot(n, normalize(lKey + vec3f(0.0, 0.0, 1.0))), 0.0, 1.0), 22.0);
  // Crisp ridge highlight where adjacent flutes meet
  let ridge = exp(-pow(abs(f) - 0.96, 2.0) / 0.008);
  let ao = 0.72 + 0.28 * (1.0 - f * f);

  let pal = sk_vivid(sk_palette(uni.hue.x + along * 0.14 + diff * 0.1), uni.sat.x);

  // Light theme: carved travertine / porcelain flutes catching grazing studio light
  let stone = mix(vec3f(0.83, 0.84, 0.865), vec3f(0.965, 0.968, 0.975), diff) * ao;
  let lightCol = mix(stone, pal, 0.15)
    + vec3f(0.08, 0.085, 0.09) * ridge
    + vec3f(0.06) * spec;

  // Dark theme: fluted anodized charcoal with razor-sharp ridge catchlights
  let darkCol = vec3f(0.012, 0.014, 0.02)
    + pal * (diff * 0.16 + spec * 0.22) * ao
    + mix(pal, vec3f(0.9, 0.93, 0.98), 0.75) * ridge * 0.48;

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.35), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.35, -0.22, uni.tone.x);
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

  // Flowing architectural fluting axis with gentle sinusoidal undulation
  vec2 p = uv - vec2(0.5 * aspect, 0.5) - m;
  float along = p.x * 0.42 + p.y * 0.91 + u_scroll.x * 0.22;
  float across = p.x * 0.91 - p.y * 0.42;

  float sway = sin(along * 2.2 - t * 0.45) * 0.18 + (vnoise(vec2(along * 1.4, t * 0.16)) - 0.5) * 0.24;
  float coord = (across + sway) * u_flutes.x - t * 0.25;
  float f = fract(coord) * 2.0 - 1.0;

  // Analytical cylindrical normal across each sculpted flute channel
  float nx = f * u_depth.x;
  float ny = cos(along * 2.2 - t * 0.45) * 0.22;
  float nz = sqrt(max(0.05, 1.0 - nx * nx * 0.72));
  vec3 n = normalize(vec3(nx, ny, nz));

  vec3 lKey = normalize(vec3(-0.55, 0.48, 0.68));
  float diff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  float spec = pow(clamp(dot(n, normalize(lKey + vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 22.0);
  // Crisp ridge highlight where adjacent flutes meet
  float ridge = exp(-pow(abs(f) - 0.96, 2.0) / 0.008);
  float ao = 0.72 + 0.28 * (1.0 - f * f);

  vec3 pal = sk_vivid(sk_palette(u_hue.x + along * 0.14 + diff * 0.1), u_sat.x);

  // Light theme: carved travertine / porcelain flutes catching grazing studio light
  vec3 stone = mix(vec3(0.83, 0.84, 0.865), vec3(0.965, 0.968, 0.975), diff) * ao;
  vec3 lightCol = mix(stone, pal, 0.15)
    + vec3(0.08, 0.085, 0.09) * ridge
    + vec3(0.06) * spec;

  // Dark theme: fluted anodized charcoal with razor-sharp ridge catchlights
  vec3 darkCol = vec3(0.012, 0.014, 0.02)
    + pal * (diff * 0.16 + spec * 0.22) * ao
    + mix(pal, vec3(0.9, 0.93, 0.98), 0.75) * ridge * 0.48;

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.35), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.35, -0.22, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};

