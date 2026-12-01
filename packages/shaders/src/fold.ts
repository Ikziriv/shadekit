import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const fold: ShaderDefinition = {
  name: 'fold',
  uniforms: {
    speed: { size: 1, default: 0.2 },
    layers: { size: 1, default: 3.0 },
    scale: { size: 1, default: 1.2 },
    hue: { size: 1, default: 0.6 },
    sat: { size: 1, default: 0.16 },
    tone: { size: 1, default: 0.94 },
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

  let p = (uv - vec2f(0.5 * aspect, 0.5) - m) * uni.scale.x;
  p.y += uni.scroll.x * 0.18;

  let palBase = sk_vivid(sk_palette(uni.hue.x + in.uv.y * 0.14), uni.sat.x);

  // Studio backdrop behind the overlapping ceramic sheets
  let bgLight = mix(vec3f(0.86, 0.875, 0.9), vec3f(0.95, 0.955, 0.965), in.uv.y);
  let bgDark = vec3f(0.012, 0.014, 0.02);
  var col = mix(bgDark, mix(bgLight, palBase, 0.12), uni.tone.x);

  let count = clamp(uni.layers.x, 1.0, 4.0);
  for (var i = 0; i < 4; i++) {
    let fi = f32(i);
    if (fi >= count) {
      break;
    }
    let phase = p.x * (1.2 + fi * 0.25) + t * (0.28 - fi * 0.05) + fi * 1.85;
    let curveY = -0.22 + fi * 0.18
      + sin(phase) * 0.18
      + (vnoise(vec2f(p.x * 0.9 + fi * 3.1, t * 0.14)) - 0.5) * 0.16;

    let dist = p.y - curveY;
    let mask = 1.0 - smoothstep(-0.008, 0.008, dist);
    // Soft cast shadow falling onto the sheet behind this fold
    let shadow = exp(-max(0.0, dist) * 14.0) * step(0.0, dist) * 0.22;
    // Crisp lit bevel along the fold crest + subtle architectural ruling lines
    let bevel = exp(-dist * dist / 0.0005);
    let shade = smoothstep(-0.45, 0.02, dist);
    let rule = exp(-pow(fract((p.x * 0.35 + p.y * 0.94 + sin(phase) * 0.12) * 18.0) - 0.5, 2.0) / 0.006);

    let layerPal = sk_vivid(sk_palette(uni.hue.x + fi * 0.08 + p.x * 0.06), uni.sat.x);
    let sheetLight = mix(vec3f(0.87, 0.885, 0.91), vec3f(0.975, 0.978, 0.985), shade);
    let lightLayer = mix(sheetLight, layerPal, 0.14)
      + vec3f(0.045) * rule * shade
      + vec3f(0.07) * bevel;

    let darkLayer = vec3f(0.02 + fi * 0.008, 0.022 + fi * 0.008, 0.03 + fi * 0.01)
      + layerPal * (shade * 0.14 + rule * 0.12)
      + mix(layerPal, vec3f(0.92, 0.94, 0.98), 0.7) * bevel * 0.42;

    let layerCol = mix(darkLayer, lightLayer, uni.tone.x);
    col = col * (1.0 - shadow * mix(0.5, 1.0, uni.tone.x));
    col = mix(col, layerCol, mask);
  }

  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.32), uni.sat.x);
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

  vec2 p = (uv - vec2(0.5 * aspect, 0.5) - m) * u_scale.x;
  p.y += u_scroll.x * 0.18;

  vec3 palBase = sk_vivid(sk_palette(u_hue.x + v_uv.y * 0.14), u_sat.x);

  // Studio backdrop behind the overlapping ceramic sheets
  vec3 bgLight = mix(vec3(0.86, 0.875, 0.9), vec3(0.95, 0.955, 0.965), v_uv.y);
  vec3 bgDark = vec3(0.012, 0.014, 0.02);
  vec3 col = mix(bgDark, mix(bgLight, palBase, 0.12), u_tone.x);

  float count = clamp(u_layers.x, 1.0, 4.0);
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    if (fi >= count) {
      break;
    }
    float phase = p.x * (1.2 + fi * 0.25) + t * (0.28 - fi * 0.05) + fi * 1.85;
    float curveY = -0.22 + fi * 0.18
      + sin(phase) * 0.18
      + (vnoise(vec2(p.x * 0.9 + fi * 3.1, t * 0.14)) - 0.5) * 0.16;

    float dist = p.y - curveY;
    float mask = 1.0 - smoothstep(-0.008, 0.008, dist);
    // Soft cast shadow falling onto the sheet behind this fold
    float shadow = exp(-max(0.0, dist) * 14.0) * step(0.0, dist) * 0.22;
    // Crisp lit bevel along the fold crest + subtle architectural ruling lines
    float bevel = exp(-dist * dist / 0.0005);
    float shade = smoothstep(-0.45, 0.02, dist);
    float rule = exp(-pow(fract((p.x * 0.35 + p.y * 0.94 + sin(phase) * 0.12) * 18.0) - 0.5, 2.0) / 0.006);

    vec3 layerPal = sk_vivid(sk_palette(u_hue.x + fi * 0.08 + p.x * 0.06), u_sat.x);
    vec3 sheetLight = mix(vec3(0.87, 0.885, 0.91), vec3(0.975, 0.978, 0.985), shade);
    vec3 lightLayer = mix(sheetLight, layerPal, 0.14)
      + vec3(0.045) * rule * shade
      + vec3(0.07) * bevel;

    vec3 darkLayer = vec3(0.02 + fi * 0.008, 0.022 + fi * 0.008, 0.03 + fi * 0.01)
      + layerPal * (shade * 0.14 + rule * 0.12)
      + mix(layerPal, vec3(0.92, 0.94, 0.98), 0.7) * bevel * 0.42;

    vec3 layerCol = mix(darkLayer, lightLayer, u_tone.x);
    col = col * (1.0 - shadow * mix(0.5, 1.0, u_tone.x));
    col = mix(col, layerCol, mask);
  }

  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.32), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.35, -0.22, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
