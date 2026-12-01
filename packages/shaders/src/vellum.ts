import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const vellum: ShaderDefinition = {
  name: 'vellum',
  uniforms: {
    speed: { size: 1, default: 0.18 },
    scale: { size: 1, default: 1.3 },
    bloom: { size: 1, default: 0.65 },
    hue: { size: 1, default: 0.08 },
    sat: { size: 1, default: 0.68 },
    tone: { size: 1, default: 0.96 },
  },
  wgsl: /* wgsl */ `
${WGSL_NOISE}
${WGSL_INTERACT}
${WGSL_PALETTE}

// Radial blown-pigment lobe: feathered angular striations + curled outer meniscus
fn vellum_lobe(p: vec2f, center: vec2f, radius: f32, q: vec2f, t: f32) -> vec2f {
  let d = p - center;
  let dist = length(d);
  let dir = d / max(dist, 1e-4);
  // seam-free angular striations blown outward from the pour center
  let feather = fbm(dir * 3.4 + vec2f(dist * 1.35 - t * 0.12, q.x * 1.6));
  let curl = fbm(p * 2.1 + q * 2.4 + vec2f(t * 0.08, -t * 0.06));
  let reach = radius * (0.62 + 0.55 * feather + 0.35 * (curl - 0.5));
  let edge = reach - dist;
  return vec2f(edge, feather);
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = in.uv;
  let aspect = uni.resolution.x / uni.resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.055);

  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.2 * uni.pointer.z;
  let p = (uv - vec2f(0.5 * aspect, 0.5) - m) * uni.scale.x;

  // 2-stage fluid domain warp for ruffled acrylic pour boundaries
  let q = vec2f(
    fbm(p * 1.15 + vec2f(t * 0.12, -t * 0.09)),
    fbm(p * 1.15 + vec2f(4.8, 2.1) + vec2f(-t * 0.1, t * 0.11)),
  );
  let w = p + (q - 0.5) * 0.58 + vec2f(0.0, uni.scroll.x * 0.22);

  // three asymmetric blow centers leaving breathing porcelain negative space
  let c1 = vec2f(-0.22 * aspect, -0.18) + vec2f(cos(t * 0.2), sin(t * 0.17)) * 0.06;
  let c2 = vec2f(0.32 * aspect, 0.14) + vec2f(sin(t * 0.18), cos(t * 0.15)) * 0.06;
  let c3 = vec2f(-0.08 * aspect, 0.38) + vec2f(cos(t * 0.14 + 1.4), sin(t * 0.19)) * 0.05;

  let b = uni.bloom.x;
  let l1 = vellum_lobe(w, c1, 0.58 * b, q, t);
  let l2 = vellum_lobe(w, c2, 0.52 * b, q, t * 0.9);
  let l3 = vellum_lobe(w, c3, 0.44 * b, q, t * 1.1);

  let field = max(l1.x, max(l2.x, l3.x));
  let striation = mix(l1.y, l2.y, smoothstep(-0.05, 0.05, l2.x - l1.x));

  // pigment body wash (translucent interior) + crisp surface-tension meniscus rim
  let body = smoothstep(-0.015, 0.22, field);
  let rim = exp(-pow(field / 0.022, 2.0));
  let innerVein = exp(-pow((field - 0.085 - (q.y - 0.5) * 0.06) / 0.018, 2.0)) * body;

  // mineral palette: warm ochre/amber, slate-blue wash, espresso umber rim
  let warm = sk_vivid(sk_palette(uni.hue.x + q.x * 0.14), uni.sat.x);
  let cool = sk_vivid(sk_palette(uni.hue.x + 0.46 + striation * 0.12), uni.sat.x * 0.55);
  let rimTint = mix(warm * 0.38, vec3f(0.22, 0.18, 0.16), 0.52);

  let wash = mix(cool, warm, smoothstep(0.28, 0.72, striation * 0.75 + q.y * 0.35));

  // light theme: warm porcelain ground (#faf6f0) with blown mineral pigment
  let paper = vec3f(0.98, 0.965, 0.945);
  let lightBody = mix(paper, mix(paper, wash, 0.62), body * (0.38 + 0.58 * striation));
  let lightCol = mix(lightBody, rimTint, clamp(rim * 0.88 + innerVein * 0.48, 0.0, 1.0));

  // dark theme: obsidian ground with luminous gilded/mineral bloom
  let obsidian = vec3f(0.018, 0.017, 0.022);
  let darkBody = mix(obsidian, wash * 0.72, body * (0.35 + 0.65 * striation));
  let darkCol = darkBody + mix(warm, vec3f(0.95, 0.9, 0.82), 0.35) * (rim * 0.78 + innerVein * 0.42);

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.2), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.32, -0.22, uni.tone.x);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_NOISE}
${GLSL_INTERACT}
${GLSL_PALETTE}

// Radial blown-pigment lobe: feathered angular striations + curled outer meniscus
vec2 vellum_lobe(vec2 p, vec2 center, float radius, vec2 q, float t) {
  vec2 d = p - center;
  float dist = length(d);
  vec2 dir = d / max(dist, 1e-4);
  // seam-free angular striations blown outward from the pour center
  float feather = fbm(dir * 3.4 + vec2(dist * 1.35 - t * 0.12, q.x * 1.6));
  float curl = fbm(p * 2.1 + q * 2.4 + vec2(t * 0.08, -t * 0.06));
  float reach = radius * (0.62 + 0.55 * feather + 0.35 * (curl - 0.5));
  float edge = reach - dist;
  return vec2(edge, feather);
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.055);

  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.2 * u_pointer.z;
  vec2 p = (uv - vec2(0.5 * aspect, 0.5) - m) * u_scale.x;

  // 2-stage fluid domain warp for ruffled acrylic pour boundaries
  vec2 q = vec2(
    fbm(p * 1.15 + vec2(t * 0.12, -t * 0.09)),
    fbm(p * 1.15 + vec2(4.8, 2.1) + vec2(-t * 0.1, t * 0.11))
  );
  vec2 w = p + (q - 0.5) * 0.58 + vec2(0.0, u_scroll.x * 0.22);

  // three asymmetric blow centers leaving breathing porcelain negative space
  vec2 c1 = vec2(-0.22 * aspect, -0.18) + vec2(cos(t * 0.2), sin(t * 0.17)) * 0.06;
  vec2 c2 = vec2(0.32 * aspect, 0.14) + vec2(sin(t * 0.18), cos(t * 0.15)) * 0.06;
  vec2 c3 = vec2(-0.08 * aspect, 0.38) + vec2(cos(t * 0.14 + 1.4), sin(t * 0.19)) * 0.05;

  float b = u_bloom.x;
  vec2 l1 = vellum_lobe(w, c1, 0.58 * b, q, t);
  vec2 l2 = vellum_lobe(w, c2, 0.52 * b, q, t * 0.9);
  vec2 l3 = vellum_lobe(w, c3, 0.44 * b, q, t * 1.1);

  float field = max(l1.x, max(l2.x, l3.x));
  float striation = mix(l1.y, l2.y, smoothstep(-0.05, 0.05, l2.x - l1.x));

  // pigment body wash (translucent interior) + crisp surface-tension meniscus rim
  float body = smoothstep(-0.015, 0.22, field);
  float rim = exp(-pow(field / 0.022, 2.0));
  float innerVein = exp(-pow((field - 0.085 - (q.y - 0.5) * 0.06) / 0.018, 2.0)) * body;

  // mineral palette: warm ochre/amber, slate-blue wash, espresso umber rim
  vec3 warm = sk_vivid(sk_palette(u_hue.x + q.x * 0.14), u_sat.x);
  vec3 cool = sk_vivid(sk_palette(u_hue.x + 0.46 + striation * 0.12), u_sat.x * 0.55);
  vec3 rimTint = mix(warm * 0.38, vec3(0.22, 0.18, 0.16), 0.52);

  vec3 wash = mix(cool, warm, smoothstep(0.28, 0.72, striation * 0.75 + q.y * 0.35));

  // light theme: warm porcelain ground (#faf6f0) with blown mineral pigment
  vec3 paper = vec3(0.98, 0.965, 0.945);
  vec3 lightBody = mix(paper, mix(paper, wash, 0.62), body * (0.38 + 0.58 * striation));
  vec3 lightCol = mix(lightBody, rimTint, clamp(rim * 0.88 + innerVein * 0.48, 0.0, 1.0));

  // dark theme: obsidian ground with luminous gilded/mineral bloom
  vec3 obsidian = vec3(0.018, 0.017, 0.022);
  vec3 darkBody = mix(obsidian, wash * 0.72, body * (0.35 + 0.65 * striation));
  vec3 darkCol = darkBody + mix(warm, vec3(0.95, 0.9, 0.82), 0.35) * (rim * 0.78 + innerVein * 0.42);

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.2), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.18)
    * mix(0.32, -0.22, u_tone.x);
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
