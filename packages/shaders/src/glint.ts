import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const glint: ShaderDefinition = {
  name: 'glint',
  uniforms: {
    speed: { size: 1, default: 0.28 },
    density: { size: 1, default: 36.0 },
    blades: { size: 1, default: 3.0 },
    hue: { size: 1, default: 0.06 },
    sat: { size: 1, default: 0.88 },
    tone: { size: 1, default: 0.05 },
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

  // Brushed-titanium diagonal grain
  let p = uv - vec2f(0.5 * aspect, 0.5) - m * 0.4;
  let along = p.x * 0.62 + p.y * 0.78 + uni.scroll.x * 0.2;
  let across = -p.x * 0.78 + p.y * 0.62;

  let grain = fbm(vec2f(across * uni.density.x * 0.35, along * 0.5 - t * 0.14));
  let micro = vnoise(vec2f(across * uni.density.x * 2.1 + grain * 1.4, along * 1.1 - t * 0.28));
  let sheen = pow(clamp(grain * 0.55 + micro * 0.5, 0.0, 1.0), 2.8);

  // Sweeping anamorphic specular light blades
  var bladeAcc = 0.0;
  var rimAcc = 0.0;
  let count = max(uni.blades.x, 1.0);
  for (var i = 0; i < 4; i++) {
    let fi = f32(i);
    if (fi >= count) {
      break;
    }
    let phase = fi * 1.73 + t * (0.22 + fi * 0.05);
    let offset = sin(phase) * 0.34;
    let warp = (grain - 0.5) * 0.14 + (micro - 0.5) * 0.03;
    let dist = abs(across - offset + warp);
    let core = exp(-dist * dist * 160.0);
    let halo = exp(-dist * dist * 18.0);
    // Longitudinal taper so blades have photographic falloff
    let taper = exp(-pow(along - cos(phase * 0.7) * 0.25, 2.0) * 2.2);
    bladeAcc += core * taper * (0.7 + micro * 0.6);
    rimAcc += halo * taper * (0.35 + sheen * 0.85);
  }

  let coolPal = sk_vivid(sk_palette(uni.hue.x + 0.52 + grain * 0.08), uni.sat.x * 0.8);
  let warmPal = sk_vivid(sk_palette(uni.hue.x + micro * 0.06), uni.sat.x);

  // Dark theme: anodized obsidian metal catching razor-sharp rim blades
  var darkCol = vec3f(0.008, 0.012, 0.02);
  darkCol += coolPal * (0.05 + sheen * 0.36);
  darkCol += warmPal * rimAcc * 0.72;
  darkCol += vec3f(1.0, 0.96, 0.9) * bladeAcc * 1.15;
  darkCol = darkCol / (vec3f(1.0) + darkCol * 0.22);

  // Light theme: satin pearl metal with crisp architectural light-cuts
  var lightCol = vec3f(0.955, 0.955, 0.962);
  let slate = mix(coolPal, vec3f(0.18, 0.2, 0.25), 0.5);
  lightCol = mix(lightCol, slate, clamp(sheen * 0.28, 0.0, 0.4));
  lightCol = mix(lightCol, warmPal * 0.9, clamp(rimAcc * 0.45, 0.0, 0.65));
  lightCol += vec3f(0.1) * bladeAcc;

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.25), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.9, 0.16)
    * (0.35 + sheen * 0.6) * mix(0.42, -0.28, uni.tone.x);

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

  // Brushed-titanium diagonal grain
  vec2 p = uv - vec2(0.5 * aspect, 0.5) - m * 0.4;
  float along = p.x * 0.62 + p.y * 0.78 + u_scroll.x * 0.2;
  float across = -p.x * 0.78 + p.y * 0.62;

  float grain = fbm(vec2(across * u_density.x * 0.35, along * 0.5 - t * 0.14));
  float micro = vnoise(vec2(across * u_density.x * 2.1 + grain * 1.4, along * 1.1 - t * 0.28));
  float sheen = pow(clamp(grain * 0.55 + micro * 0.5, 0.0, 1.0), 2.8);

  // Sweeping anamorphic specular light blades
  float bladeAcc = 0.0;
  float rimAcc = 0.0;
  float count = max(u_blades.x, 1.0);
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    if (fi >= count) {
      break;
    }
    float phase = fi * 1.73 + t * (0.22 + fi * 0.05);
    float offset = sin(phase) * 0.34;
    float warp = (grain - 0.5) * 0.14 + (micro - 0.5) * 0.03;
    float dist = abs(across - offset + warp);
    float core = exp(-dist * dist * 160.0);
    float halo = exp(-dist * dist * 18.0);
    // Longitudinal taper so blades have photographic falloff
    float taper = exp(-pow(along - cos(phase * 0.7) * 0.25, 2.0) * 2.2);
    bladeAcc += core * taper * (0.7 + micro * 0.6);
    rimAcc += halo * taper * (0.35 + sheen * 0.85);
  }

  vec3 coolPal = sk_vivid(sk_palette(u_hue.x + 0.52 + grain * 0.08), u_sat.x * 0.8);
  vec3 warmPal = sk_vivid(sk_palette(u_hue.x + micro * 0.06), u_sat.x);

  // Dark theme: anodized obsidian metal catching razor-sharp rim blades
  vec3 darkCol = vec3(0.008, 0.012, 0.02);
  darkCol += coolPal * (0.05 + sheen * 0.36);
  darkCol += warmPal * rimAcc * 0.72;
  darkCol += vec3(1.0, 0.96, 0.9) * bladeAcc * 1.15;
  darkCol = darkCol / (vec3(1.0) + darkCol * 0.22);

  // Light theme: satin pearl metal with crisp architectural light-cuts
  vec3 lightCol = vec3(0.955, 0.955, 0.962);
  vec3 slate = mix(coolPal, vec3(0.18, 0.2, 0.25), 0.5);
  lightCol = mix(lightCol, slate, clamp(sheen * 0.28, 0.0, 0.4));
  lightCol = mix(lightCol, warmPal * 0.9, clamp(rimAcc * 0.45, 0.0, 0.65));
  lightCol += vec3(0.1) * bladeAcc;

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.25), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.9, 0.16)
    * (0.35 + sheen * 0.6) * mix(0.42, -0.28, u_tone.x);

  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
