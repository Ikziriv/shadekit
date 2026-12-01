import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const cadence: ShaderDefinition = {
  name: 'cadence',
  uniforms: {
    speed: { size: 1, default: 0.28 },
    strands: { size: 1, default: 1.0 },
    twist: { size: 1, default: 1.0 },
    hue: { size: 1, default: 0.04 },
    sat: { size: 1, default: 0.82 },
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
  let m = (uni.mouse.xy - 0.5) * 0.28 * uni.pointer.z;

  // center and normalize into sculptural canvas space
  let p = uv - vec2f(0.5 * aspect, 0.5) - m * 0.5;
  let scrollPhase = uni.scroll.x * 0.5;
  let tw = uni.twist.x;
  let spread = uni.strands.x;

  // deep midnight-navy base (dark) or warm alabaster (light)
  let darkBg = vec3f(0.018, 0.024, 0.115)
    + vec3f(0.012, 0.015, 0.045) * (1.0 - length(p));
  let lightBg = vec3f(0.955, 0.948, 0.94)
    - vec3f(0.03, 0.032, 0.04) * length(p);

  var accum = vec3f(0.0);
  var alphaSum = 0.0;

  // 48 swept parametric strands forming a 3D-like folded harmonic fan
  for (var i = 0; i < 48; i++) {
    let fi = f32(i);
    let u = fi / 47.0; // 0 = front/warm crest, 1 = deep/cool edge
    let phase = u * 3.14159 * tw + t * 0.45 + scrollPhase;

    // parametric spine along y: sweeps horizontally with harmonic twist
    let yNorm = p.y * 1.45;
    let fold = sin(yNorm * (2.1 + u * 0.65) + phase) * (0.28 + 0.14 * sin(t * 0.35 + u * 2.4));
    let curl = cos(yNorm * 1.35 - phase * 0.85 + u * 1.9) * 0.18 * tw;
    let spineX = (u - 0.38) * 0.42 * spread + fold + curl + m.x * (0.4 - u * 0.6);

    // distance from pixel to this strand, with soft focal falloff near edges
    let dx = abs(p.x - spineX);
    let blur = 0.0028 + 0.0065 * pow(u, 1.6) + 0.002 * abs(sin(yNorm * 2.2 + phase));
    let core = exp(-dx * dx / (blur * blur));
    let halo = exp(-dx / (blur * 4.5)) * 0.14;

    // vertical sculptural envelope — tapers cleanly at top/bottom crests
    let env = smoothstep(0.68, 0.12, abs(p.y - 0.04 * sin(phase)));
    let w = (core + halo) * env;

    // warm copper/amber on front crests -> dusty rose -> cool periwinkle in depth
    let warmCol = sk_vivid(sk_palette(uni.hue.x + 0.02 + 0.08 * sin(yNorm + u * 2.0)), uni.sat.x);
    let coolCol = sk_vivid(sk_palette(uni.hue.x + 0.56 + u * 0.14), uni.sat.x * 0.85);
    let strandCol = mix(warmCol, coolCol, smoothstep(0.08, 0.88, u));

    // subtle caustic-like brightening where strands cross
    accum += strandCol * w * (0.11 + 0.08 * (1.0 - u));
    alphaSum += w * 0.08;
  }

  let darkCol = darkBg + accum * (1.0 + min(alphaSum, 0.65) * 0.35);
  let lightCol = lightBg - accum * 0.55 + vec3f(0.04, 0.03, 0.02) * min(alphaSum, 1.0);
  var col = mix(darkCol, lightCol, uni.tone.x);

  // interactive pointer glow & click pulse
  let g = sk_glow(uv, sk_mouse(aspect), 0.32) * 0.18 * uni.pointer.z;
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.08), uni.sat.x);
  col += pulseCol * g * mix(1.0, -0.4, uni.tone.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.16)
    * mix(0.45, -0.3, uni.tone.x);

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
  vec2 m = (u_mouse.xy - 0.5) * 0.28 * u_pointer.z;

  // center and normalize into sculptural canvas space
  vec2 p = uv - vec2(0.5 * aspect, 0.5) - m * 0.5;
  float scrollPhase = u_scroll.x * 0.5;
  float tw = u_twist.x;
  float spread = u_strands.x;

  // deep midnight-navy base (dark) or warm alabaster (light)
  vec3 darkBg = vec3(0.018, 0.024, 0.115)
    + vec3(0.012, 0.015, 0.045) * (1.0 - length(p));
  vec3 lightBg = vec3(0.955, 0.948, 0.94)
    - vec3(0.03, 0.032, 0.04) * length(p);

  vec3 accum = vec3(0.0);
  float alphaSum = 0.0;

  // 48 swept parametric strands forming a 3D-like folded harmonic fan
  for (int i = 0; i < 48; i++) {
    float fi = float(i);
    float u = fi / 47.0;
    float phase = u * 3.14159 * tw + t * 0.45 + scrollPhase;

    // parametric spine along y: sweeps horizontally with harmonic twist
    float yNorm = p.y * 1.45;
    float fold = sin(yNorm * (2.1 + u * 0.65) + phase) * (0.28 + 0.14 * sin(t * 0.35 + u * 2.4));
    float curl = cos(yNorm * 1.35 - phase * 0.85 + u * 1.9) * 0.18 * tw;
    float spineX = (u - 0.38) * 0.42 * spread + fold + curl + m.x * (0.4 - u * 0.6);

    // distance from pixel to this strand, with soft focal falloff near edges
    float dx = abs(p.x - spineX);
    float blur = 0.0028 + 0.0065 * pow(u, 1.6) + 0.002 * abs(sin(yNorm * 2.2 + phase));
    float core = exp(-dx * dx / (blur * blur));
    float halo = exp(-dx / (blur * 4.5)) * 0.14;

    // vertical sculptural envelope — tapers cleanly at top/bottom crests
    float env = smoothstep(0.68, 0.12, abs(p.y - 0.04 * sin(phase)));
    float w = (core + halo) * env;

    // warm copper/amber on front crests -> dusty rose -> cool periwinkle in depth
    vec3 warmCol = sk_vivid(sk_palette(u_hue.x + 0.02 + 0.08 * sin(yNorm + u * 2.0)), u_sat.x);
    vec3 coolCol = sk_vivid(sk_palette(u_hue.x + 0.56 + u * 0.14), u_sat.x * 0.85);
    vec3 strandCol = mix(warmCol, coolCol, smoothstep(0.08, 0.88, u));

    // subtle caustic-like brightening where strands cross
    accum += strandCol * w * (0.11 + 0.08 * (1.0 - u));
    alphaSum += w * 0.08;
  }

  vec3 darkCol = darkBg + accum * (1.0 + min(alphaSum, 0.65) * 0.35);
  vec3 lightCol = lightBg - accum * 0.55 + vec3(0.04, 0.03, 0.02) * min(alphaSum, 1.0);
  vec3 col = mix(darkCol, lightCol, u_tone.x);

  // interactive pointer glow & click pulse
  float g = sk_glow(uv, sk_mouse(aspect), 0.32) * 0.18 * u_pointer.z;
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.08), u_sat.x);
  col += pulseCol * g * mix(1.0, -0.4, u_tone.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.16)
    * mix(0.45, -0.3, u_tone.x);

  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
