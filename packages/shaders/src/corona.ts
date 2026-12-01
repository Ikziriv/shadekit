import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const corona: ShaderDefinition = {
  name: 'corona',
  uniforms: {
    speed: { size: 1, default: 0.3 },
    size: { size: 1, default: 0.17 },
    hue: { size: 1, default: 0.07 },
    sat: { size: 1, default: 0.9 },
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
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.03);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.2 * uni.pointer.z;

  let c = vec2f(0.5 * aspect, 0.56)
    + vec2f(cos(t * 0.2), sin(t * 0.16)) * 0.03 + m;
  let dd = distance(uv, c);
  let ang = atan2(uv.y - c.y, uv.x - c.x);
  // limb shimmer — the ring breathes around its circumference
  let r = uni.size.x + (fbm(vec2f(ang * 2.5 + 10.0, t * 0.35)) - 0.5) * 0.02;

  let rq = (dd - r) / 0.005;
  let ring = exp(-rq * rq);
  let fq = (dd - r * 1.05) / 0.018;
  let fringe = exp(-fq * fq);
  let outside = max(dd - r, 0.0);
  let bloom = exp(-outside * 5.5);
  let inside = 1.0 - smoothstep(r - 0.02, r + 0.005, dd);
  // faint radial streamers escaping the limb
  let streamer = (0.5 + 0.5 * sin(ang * 28.0
    + fbm(vec2f(ang * 4.0, t * 0.4)) * 7.0)) * exp(-outside * 3.5);

  let warm = sk_vivid(sk_palette(uni.hue.x), uni.sat.x);
  let edge = sk_vivid(sk_palette(uni.hue.x + 0.5), uni.sat.x);

  var darkCol = vec3f(0.004, 0.005, 0.014) * (1.0 - inside * 0.7)
    + edge * inside * 0.02;
  darkCol += warm * (ring * 1.15 + bloom * 0.45 + streamer * 0.12)
    + edge * fringe * 0.5;
  // sparse stars clear of the glow
  let star = step(0.9975, hash(floor(uv * vec2f(180.0, 105.0))))
    * smoothstep(0.35, 0.9, dd) * 0.4;
  darkCol += star * vec3f(0.7, 0.78, 0.9);

  // light theme: shaded disc, inked ring on porcelain
  var lightCol = vec3f(0.975, 0.977, 0.985) * (1.0 - inside * 0.06);
  let ink = mix(edge, vec3f(0.15, 0.13, 0.2), 0.35);
  lightCol = mix(lightCol, ink,
    clamp(ring * 0.75 + fringe * 0.4 + bloom * 0.25 + streamer * 0.1, 0.0, 0.85));

  var col = mix(darkCol, lightCol, uni.tone.x);
  let pulseCol = sk_vivid(sk_palette(uni.hue.x + 0.45), uni.sat.x);
  col += pulseCol * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
    * mix(0.35, -0.25, uni.tone.x);
  col += fbm(in.uv * 160.0) * 0.015;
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.03);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.2 * u_pointer.z;

  vec2 c = vec2(0.5 * aspect, 0.56)
    + vec2(cos(t * 0.2), sin(t * 0.16)) * 0.03 + m;
  float dd = distance(uv, c);
  float ang = atan(uv.y - c.y, uv.x - c.x);
  // limb shimmer — the ring breathes around its circumference
  float r = u_size.x + (fbm(vec2(ang * 2.5 + 10.0, t * 0.35)) - 0.5) * 0.02;

  float rq = (dd - r) / 0.005;
  float ring = exp(-rq * rq);
  float fq = (dd - r * 1.05) / 0.018;
  float fringe = exp(-fq * fq);
  float outside = max(dd - r, 0.0);
  float bloom = exp(-outside * 5.5);
  float inside = 1.0 - smoothstep(r - 0.02, r + 0.005, dd);
  // faint radial streamers escaping the limb
  float streamer = (0.5 + 0.5 * sin(ang * 28.0
    + fbm(vec2(ang * 4.0, t * 0.4)) * 7.0)) * exp(-outside * 3.5);

  vec3 warm = sk_vivid(sk_palette(u_hue.x), u_sat.x);
  vec3 edge = sk_vivid(sk_palette(u_hue.x + 0.5), u_sat.x);

  vec3 darkCol = vec3(0.004, 0.005, 0.014) * (1.0 - inside * 0.7)
    + edge * inside * 0.02;
  darkCol += warm * (ring * 1.15 + bloom * 0.45 + streamer * 0.12)
    + edge * fringe * 0.5;
  // sparse stars clear of the glow
  float star = step(0.9975, hash(floor(uv * vec2(180.0, 105.0))))
    * smoothstep(0.35, 0.9, dd) * 0.4;
  darkCol += star * vec3(0.7, 0.78, 0.9);

  // light theme: shaded disc, inked ring on porcelain
  vec3 lightCol = vec3(0.975, 0.977, 0.985) * (1.0 - inside * 0.06);
  vec3 ink = mix(edge, vec3(0.15, 0.13, 0.2), 0.35);
  lightCol = mix(lightCol, ink,
    clamp(ring * 0.75 + fringe * 0.4 + bloom * 0.25 + streamer * 0.1, 0.0, 0.85));

  vec3 col = mix(darkCol, lightCol, u_tone.x);
  vec3 pulseCol = sk_vivid(sk_palette(u_hue.x + 0.45), u_sat.x);
  col += pulseCol * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.85, 0.2)
    * mix(0.35, -0.25, u_tone.x);
  col += fbm(v_uv * 160.0) * 0.015;
  o_color = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
`,
};
