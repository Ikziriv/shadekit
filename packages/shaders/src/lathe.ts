import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const lathe: ShaderDefinition = {
  name: 'lathe',
  uniforms: {
    speed: { size: 1, default: 0.26 },
    layers: { size: 1, default: 1.0 },
    sculpt: { size: 1, default: 1.0 },
    hue: { size: 1, default: 0.04 },
    sat: { size: 1, default: 0.85 },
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

  let p = uv - vec2f(0.5 * aspect, 0.5) - m * 0.45;
  let scrollShift = uni.scroll.x * 0.4;

  let darkBg = vec3f(0.016, 0.022, 0.105);
  let lightBg = vec3f(0.955, 0.95, 0.942);

  var accum = vec3f(0.0);
  var rimGlow = 0.0;

  // 36 stacked 3D-foreshortened contour ribs forming a sculpted twisted vessel
  for (var i = 0; i < 36; i++) {
    let fi = f32(i);
    let u = fi / 35.0; // vertical slice 0..1
    let yOff = (u - 0.5) * 0.82 * uni.layers.x;

    // 3D lathe radius & harmonic waist twist
    let twistAngle = u * 4.4 * uni.sculpt.x + t * 0.7 + scrollShift;
    let rx = (0.18 + 0.16 * sin(u * 3.14159) + 0.07 * cos(u * 6.28318 + t * 0.4))
      * (0.85 + 0.25 * sin(twistAngle));
    let ry = 0.045 + 0.03 * abs(cos(twistAngle * 0.5));
    let cx = 0.12 * sin(u * 4.2 + t * 0.5) * uni.sculpt.x + m.x * (u - 0.5);

    // elliptical rib distance with tilted 3D perspective
    let q = vec2f((p.x - cx) / max(rx, 0.05), (p.y - yOff) / max(ry, 0.02));
    let d = abs(length(q) - 1.0);
    let thickness = 0.045 + 0.03 * (1.0 - sin(u * 3.14159));
    let rib = exp(-d * d / (thickness * thickness));
    let halo = exp(-d / (thickness * 3.5)) * 0.1;

    // front/back shading along the rib perimeter
    let rim = 0.5 + 0.5 * sin(atan2(q.y, q.x) + twistAngle);
    let frontCol = sk_vivid(sk_palette(uni.hue.x + 0.03 + u * 0.12), uni.sat.x);
    let backCol = sk_vivid(sk_palette(uni.hue.x + 0.56 - u * 0.1), uni.sat.x * 0.85);
    let ribCol = mix(backCol, frontCol, rim);

    accum += ribCol * (rib + halo) * (0.14 + 0.08 * rim);
    rimGlow += rib * rim * 0.05;
  }

  let darkCol = darkBg + accum + vec3f(0.06, 0.04, 0.03) * min(rimGlow, 0.8);
  let lightCol = lightBg - accum * 0.52;
  var col = mix(darkCol, lightCol, uni.tone.x);

  let g = sk_glow(uv, sk_mouse(aspect), 0.3) * 0.16 * uni.pointer.z;
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.08), uni.sat.x);
  col += pulseCol * g * mix(1.0, -0.35, uni.tone.x);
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

  vec2 p = uv - vec2(0.5 * aspect, 0.5) - m * 0.45;
  float scrollShift = u_scroll.x * 0.4;

  vec3 darkBg = vec3(0.016, 0.022, 0.105);
  vec3 lightBg = vec3(0.955, 0.95, 0.942);

  vec3 accum = vec3(0.0);
  float rimGlow = 0.0;

  // 36 stacked 3D-foreshortened contour ribs forming a sculpted twisted vessel
  for (int i = 0; i < 36; i++) {
    float fi = float(i);
    float u = fi / 35.0;
    float yOff = (u - 0.5) * 0.82 * u_layers.x;

    // 3D lathe radius & harmonic waist twist
    float twistAngle = u * 4.4 * u_sculpt.x + t * 0.7 + scrollShift;
    float rx = (0.18 + 0.16 * sin(u * 3.14159) + 0.07 * cos(u * 6.28318 + t * 0.4))
      * (0.85 + 0.25 * sin(twistAngle));
    float ry = 0.045 + 0.03 * abs(cos(twistAngle * 0.5));
    float cx = 0.12 * sin(u * 4.2 + t * 0.5) * u_sculpt.x + m.x * (u - 0.5);

    // elliptical rib distance with tilted 3D perspective
    vec2 q = vec2((p.x - cx) / max(rx, 0.05), (p.y - yOff) / max(ry, 0.02));
    float d = abs(length(q) - 1.0);
    float thickness = 0.045 + 0.03 * (1.0 - sin(u * 3.14159));
    float rib = exp(-d * d / (thickness * thickness));
    float halo = exp(-d / (thickness * 3.5)) * 0.1;

    // front/back shading along the rib perimeter
    float rim = 0.5 + 0.5 * sin(atan(q.y, q.x) + twistAngle);
    vec3 frontCol = sk_vivid(sk_palette(u_hue.x + 0.03 + u * 0.12), u_sat.x);
    vec3 backCol = sk_vivid(sk_palette(u_hue.x + 0.56 - u * 0.1), u_sat.x * 0.85);
    vec3 ribCol = mix(backCol, frontCol, rim);

    accum += ribCol * (rib + halo) * (0.14 + 0.08 * rim);
    rimGlow += rib * rim * 0.05;
  }

  vec3 darkCol = darkBg + accum + vec3(0.06, 0.04, 0.03) * min(rimGlow, 0.8);
  vec3 lightCol = lightBg - accum * 0.52;
  vec3 col = mix(darkCol, lightCol, u_tone.x);

  float g = sk_glow(uv, sk_mouse(aspect), 0.3) * 0.16 * u_pointer.z;
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.08), u_sat.x);
  col += pulseCol * g * mix(1.0, -0.35, u_tone.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.16)
    * mix(0.4, -0.28, u_tone.x);

  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
