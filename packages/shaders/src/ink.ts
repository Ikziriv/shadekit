import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';
import { GLSL_NOISE, WGSL_NOISE } from './lib/noise.js';
import { GLSL_PALETTE, WGSL_PALETTE } from './lib/palette.js';

export const ink: ShaderDefinition = {
  name: 'ink',
  uniforms: {
    speed: { size: 1, default: 0.3 },
    scale: { size: 1, default: 2.6 },
    hue: { size: 1, default: 0.0 },
    sat: { size: 1, default: 1.0 },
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
  uv = sk_bend(uv, sk_mouse(aspect), uni.pointer.xy, 0.07);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * 0.3 * uni.pointer.z;

  // two-stage domain warp — the curl that makes it read as ink, not fog
  let p = uv * uni.scale.x + m;
  let q = vec2f(
    fbm(p + vec2f(t * 0.16, -t * 0.1)),
    fbm(p + vec2f(4.2, 1.3) - vec2f(t * 0.12)),
  );
  let r = fbm(p + q * 2.0 + vec2f(-t * 0.08, t * 0.05));
  let wisp = pow(smoothstep(0.3, 0.8, r), 1.6);
  let hue = q.x * 0.9 + r * 0.35 + uni.hue.x + t * 0.015;
  let fade = exp(-distance(uv, vec2f(0.5 * aspect, 0.5)) * 0.7);

  var col = vec3f(0.008, 0.008, 0.012);
  col += sk_vivid(sk_palette(hue), uni.sat.x) * wisp * fade * 0.9;
  col += sk_vivid(sk_palette(hue + 0.4), uni.sat.x)
    * sk_pulse(uv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.7, 0.16) * 0.4;
  return vec4f(col, 1.0);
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
  uv = sk_bend(uv, sk_mouse(aspect), u_pointer.xy, 0.07);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * 0.3 * u_pointer.z;

  // two-stage domain warp — the curl that makes it read as ink, not fog
  vec2 p = uv * u_scale.x + m;
  vec2 q = vec2(
    fbm(p + vec2(t * 0.16, -t * 0.1)),
    fbm(p + vec2(4.2, 1.3) - vec2(t * 0.12))
  );
  float r = fbm(p + q * 2.0 + vec2(-t * 0.08, t * 0.05));
  float wisp = pow(smoothstep(0.3, 0.8, r), 1.6);
  float hue = q.x * 0.9 + r * 0.35 + u_hue.x + t * 0.015;
  float fade = exp(-distance(uv, vec2(0.5 * aspect, 0.5)) * 0.7);

  vec3 col = vec3(0.008, 0.008, 0.012);
  col += sk_vivid(sk_palette(hue), u_sat.x) * wisp * fade * 0.9;
  col += sk_vivid(sk_palette(hue + 0.4), u_sat.x)
    * sk_pulse(uv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.7, 0.16) * 0.4;
  o_color = vec4(col, 1.0);
}
`,
};
