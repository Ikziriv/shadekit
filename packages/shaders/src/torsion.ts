import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const torsion: ShaderDefinition = {
  name: 'torsion',
  uniforms: {
    speed: { size: 1, default: 0.28 },
    twist: { size: 1, default: 2.2 },
    dispersion: { size: 1, default: 1.0 },
    hue: { size: 1, default: 0.02 },
    sat: { size: 1, default: 0.95 },
    tone: { size: 1, default: 0.88 },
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
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.06);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.2 * uni.pointer.z;

  // diagonal spine axis across the frame with fluid fbm sway
  let p = uv - vec2f(0.5 * aspect, 0.5) - m;
  let along = p.x * 0.52 + p.y * 0.85 + uni.scroll.x * 0.22;
  let perp = -p.x * 0.85 + p.y * 0.52;
  let sway = (fbm(vec2f(along * 1.4, t * 0.22)) - 0.5) * 0.28;

  let studioLight = mix(vec3f(0.84, 0.845, 0.855), vec3f(0.93, 0.935, 0.945), in.uv.y);
  let studioDark = vec3f(0.012, 0.014, 0.02);
  var col = mix(studioDark, studioLight, uni.tone.x);

  // 3 braided glass strands twisting around the central spine
  for (var i = 0; i < 3; i++) {
    let fi = f32(i);
    let phase = along * uni.twist.x * 2.6 - t * 0.65 + fi * 2.094395;
    let strandCenter = sway + sin(phase) * 0.16;
    let zOrder = cos(phase);
    let width = 0.095 + 0.032 * zOrder;
    let d = (perp - strandCenter) / width;
    let inside = smoothstep(1.18, 0.82, abs(d));

    // cylindrical glass normal & Beer-Lambert edge thickness
    let nx = clamp(d, -1.0, 1.0);
    let nz = sqrt(max(0.0, 1.0 - nx * nx));
    let fres = pow(1.0 - nz, 2.2) * inside;
    let rimEdge = exp(-pow(abs(d) - 0.92, 2.0) / 0.018);

    // Cauchy chromatic dispersion at the glass boundary (R / G / B split)
    let disp = 0.22 * uni.dispersion.x;
    let cR = exp(-pow(abs(d - disp) - 0.78, 2.0) / 0.065);
    let cG = exp(-pow(abs(d) - 0.76, 2.0) / 0.055);
    let cB = exp(-pow(abs(d + disp) - 0.78, 2.0) / 0.065);
    let caustic = vec3f(cR, cG, cB) * inside;

    let palWarm = sk_vivid(sk_palette(uni.hue.x + along * 0.35 + fi * 0.18), uni.sat.x);
    let palCool = sk_vivid(sk_palette(uni.hue.x + 0.56 + along * 0.35 + fi * 0.18), uni.sat.x);
    let prismRgb = clamp(palWarm * vec3f(1.25, 0.85, 0.25) * cR
      + palCool * vec3f(0.2, 0.75, 1.3) * cB
      + mix(palWarm, palCool, 0.5) * cG * 0.7, vec3f(0.0), vec3f(1.4));

    // internal total-reflection dark fold + crisp white specular ridge
    let darkFold = exp(-pow(abs(d) - 0.88, 2.0) / 0.012) * inside;
    let spec = pow(max(0.0, nz * 0.65 + nx * 0.55), 24.0) * inside;

    // light theme: clear studio glass with amber/cobalt dispersed rims & obsidian refraction seams
    let glassLight = mix(col, studioLight * 1.04, inside * 0.35);
    let refractedLight = mix(glassLight, prismRgb, clamp((cR + cG + cB) * 0.48, 0.0, 0.92))
      - vec3f(0.68, 0.7, 0.74) * darkFold * 0.78
      + vec3f(0.95) * (spec * 0.55 + rimEdge * 0.25);

    // dark theme: luminousdichroic crystal ribbons over obsidian
    let refractedDark = col
      + prismRgb * 0.62 * inside
      + palWarm * fres * 0.45
      + vec3f(0.95) * spec * 0.5;

    col = mix(refractedDark, refractedLight, uni.tone.x);
  }

  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.35), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.4, -0.3, uni.tone.x);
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.06);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.2 * u_pointer.z;

  // diagonal spine axis across the frame with fluid fbm sway
  vec2 p = uv - vec2(0.5 * aspect, 0.5) - m;
  float along = p.x * 0.52 + p.y * 0.85 + u_scroll.x * 0.22;
  float perp = -p.x * 0.85 + p.y * 0.52;
  float sway = (fbm(vec2(along * 1.4, t * 0.22)) - 0.5) * 0.28;

  vec3 studioLight = mix(vec3(0.84, 0.845, 0.855), vec3(0.93, 0.935, 0.945), v_uv.y);
  vec3 studioDark = vec3(0.012, 0.014, 0.02);
  vec3 col = mix(studioDark, studioLight, u_tone.x);

  // 3 braided glass strands twisting around the central spine
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float phase = along * u_twist.x * 2.6 - t * 0.65 + fi * 2.094395;
    float strandCenter = sway + sin(phase) * 0.16;
    float zOrder = cos(phase);
    float width = 0.095 + 0.032 * zOrder;
    float d = (perp - strandCenter) / width;
    float inside = smoothstep(1.18, 0.82, abs(d));

    // cylindrical glass normal & Beer-Lambert edge thickness
    float nx = clamp(d, -1.0, 1.0);
    float nz = sqrt(max(0.0, 1.0 - nx * nx));
    float fres = pow(1.0 - nz, 2.2) * inside;
    float rimEdge = exp(-pow(abs(d) - 0.92, 2.0) / 0.018);

    // Cauchy chromatic dispersion at the glass boundary (R / G / B split)
    float disp = 0.22 * u_dispersion.x;
    float cR = exp(-pow(abs(d - disp) - 0.78, 2.0) / 0.065);
    float cG = exp(-pow(abs(d) - 0.76, 2.0) / 0.055);
    float cB = exp(-pow(abs(d + disp) - 0.78, 2.0) / 0.065);

    vec3 palWarm = sk_vivid(sk_palette(u_hue.x + along * 0.35 + fi * 0.18), u_sat.x);
    vec3 palCool = sk_vivid(sk_palette(u_hue.x + 0.56 + along * 0.35 + fi * 0.18), u_sat.x);
    vec3 prismRgb = clamp(palWarm * vec3(1.25, 0.85, 0.25) * cR
      + palCool * vec3(0.2, 0.75, 1.3) * cB
      + mix(palWarm, palCool, 0.5) * cG * 0.7, vec3(0.0), vec3(1.4));

    // internal total-reflection dark fold + crisp white specular ridge
    float darkFold = exp(-pow(abs(d) - 0.88, 2.0) / 0.012) * inside;
    float spec = pow(max(0.0, nz * 0.65 + nx * 0.55), 24.0) * inside;

    // light theme: clear studio glass with amber/cobalt dispersed rims & obsidian refraction seams
    vec3 glassLight = mix(col, studioLight * 1.04, inside * 0.35);
    vec3 refractedLight = mix(glassLight, prismRgb, clamp((cR + cG + cB) * 0.48, 0.0, 0.92))
      - vec3(0.68, 0.7, 0.74) * darkFold * 0.78
      + vec3(0.95) * (spec * 0.55 + rimEdge * 0.25);

    // dark theme: luminous dichroic crystal ribbons over obsidian
    vec3 refractedDark = col
      + prismRgb * 0.62 * inside
      + palWarm * fres * 0.45
      + vec3(0.95) * spec * 0.5;

    col = mix(refractedDark, refractedLight, u_tone.x);
  }

  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.35), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.4, -0.3, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
