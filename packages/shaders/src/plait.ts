import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const plait: ShaderDefinition = {
  name: 'plait',
  uniforms: {
    speed: { size: 1, default: 0.25 },
    density: { size: 1, default: 28.0 },
    twist: { size: 1, default: 1.0 },
    hue: { size: 1, default: 0.05 },
    sat: { size: 1, default: 0.8 },
    tone: { size: 1, default: 0.0 },
  },
  wgsl: /* wgsl */ `
${WGSL_INTERACT}
${WGSL_PALETTE}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.06);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.25 * uni.pointer.z;

  let p = uv - vec2f(0.5 * aspect, 0.5) - m * 0.4;
  let r = length(p);
  let ang = atan2(p.y, p.x);

  // two counter-sweeping harmonic coordinate fields create a woven moire lattice
  let warpA = sin(p.y * 3.1 * uni.twist.x + t * 0.65) * 0.35
    + cos(p.x * 2.4 - t * 0.4) * 0.18;
  let warpB = cos(p.x * 2.9 * uni.twist.x - t * 0.55) * 0.35
    + sin(p.y * 2.2 + t * 0.45) * 0.18;

  let coordA = (p.x * 0.82 + p.y * 0.57 + warpA + uni.scroll.x * 0.25) * uni.density.x;
  let coordB = (p.x * 0.48 - p.y * 0.88 + warpB - uni.scroll.x * 0.2) * uni.density.x;

  // crisp filament ridges with soft outer glow
  let waveA = sin(coordA * 3.14159);
  let waveB = sin(coordB * 3.14159);
  let lineA = exp(-pow(waveA - 0.88, 2.0) / 0.045);
  let lineB = exp(-pow(waveB - 0.88, 2.0) / 0.045);
  let cross = lineA * lineB;

  // sculptural silhouette mask — confines weave to an organic flowing form
  let maskField = sin(ang * 2.0 + r * 3.2 - t * 0.3) * 0.16 + 0.46;
  let mask = smoothstep(maskField + 0.16, maskField - 0.18, r);

  let warm = sk_vivid(sk_palette(uni.hue.x + warpA * 0.25), uni.sat.x);
  let cool = sk_vivid(sk_palette(uni.hue.x + 0.55 + warpB * 0.2), uni.sat.x * 0.9);

  let darkBg = vec3f(0.015, 0.02, 0.095);
  let lightBg = vec3f(0.955, 0.95, 0.945);

  let weave = warm * lineA * 0.52 + cool * lineB * 0.44 + mix(warm, vec3f(1.0), 0.35) * cross * 0.45;
  let darkCol = darkBg + weave * mask;
  let lightCol = lightBg - weave * mask * 0.52;
  var col = mix(darkCol, lightCol, uni.tone.x);

  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.12), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.16)
    * mix(0.4, -0.28, uni.tone.x);

  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_INTERACT}
${GLSL_PALETTE}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.06);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.25 * u_pointer.z;

  vec2 p = uv - vec2(0.5 * aspect, 0.5) - m * 0.4;
  float r = length(p);
  float ang = atan(p.y, p.x);

  // two counter-sweeping harmonic coordinate fields create a woven moire lattice
  float warpA = sin(p.y * 3.1 * u_twist.x + t * 0.65) * 0.35
    + cos(p.x * 2.4 - t * 0.4) * 0.18;
  float warpB = cos(p.x * 2.9 * u_twist.x - t * 0.55) * 0.35
    + sin(p.y * 2.2 + t * 0.45) * 0.18;

  float coordA = (p.x * 0.82 + p.y * 0.57 + warpA + u_scroll.x * 0.25) * u_density.x;
  float coordB = (p.x * 0.48 - p.y * 0.88 + warpB - u_scroll.x * 0.2) * u_density.x;

  // crisp filament ridges with soft outer glow
  float waveA = sin(coordA * 3.14159);
  float waveB = sin(coordB * 3.14159);
  float lineA = exp(-pow(waveA - 0.88, 2.0) / 0.045);
  float lineB = exp(-pow(waveB - 0.88, 2.0) / 0.045);
  float cross = lineA * lineB;

  // sculptural silhouette mask — confines weave to an organic flowing form
  float maskField = sin(ang * 2.0 + r * 3.2 - t * 0.3) * 0.16 + 0.46;
  float mask = smoothstep(maskField + 0.16, maskField - 0.18, r);

  vec3 warm = sk_vivid(sk_palette(u_hue.x + warpA * 0.25), u_sat.x);
  vec3 cool = sk_vivid(sk_palette(u_hue.x + 0.55 + warpB * 0.2), u_sat.x * 0.9);

  vec3 darkBg = vec3(0.015, 0.02, 0.095);
  vec3 lightBg = vec3(0.955, 0.95, 0.945);

  vec3 weave = warm * lineA * 0.52 + cool * lineB * 0.44 + mix(warm, vec3(1.0), 0.35) * cross * 0.45;
  vec3 darkCol = darkBg + weave * mask;
  vec3 lightCol = lightBg - weave * mask * 0.52;
  vec3 col = mix(darkCol, lightCol, u_tone.x);

  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.12), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.16)
    * mix(0.4, -0.28, u_tone.x);

  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
