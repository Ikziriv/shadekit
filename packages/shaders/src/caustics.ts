import type { ShaderDefinition } from '@shadekit/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';

export const caustics: ShaderDefinition = {
  name: 'caustics',
  uniforms: {
    speed: { size: 1, default: 0.5 },
    scale: { size: 1, default: 1.0 },
    color: { size: 3, default: [0.35, 0.65, 0.9] },
  },
  wgsl: /* wgsl */ `
${WGSL_INTERACT}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  let aspect = uni.resolution.x / uni.resolution.y;
  let puv = in.uv * vec2f(aspect, 1.0);
  let uvb = sk_bend(puv, sk_mouse(aspect), uni.pointer.xy, 0.05);
  let uv = uvb / vec2f(aspect, 1.0) * uni.scale.x * 6.2831;
  let t = uni.time.x * uni.speed.x;
  var p = uv % vec2f(6.2831) - 250.0;
  var i = p;
  var c = 1.0;
  let inten = 0.005;
  for (var n = 0; n < 5; n++) {
    let t2 = t * (1.0 - 3.5 / f32(n + 1));
    i = p + vec2f(cos(t2 - i.x) + sin(t2 + i.y), sin(t2 - i.y) + cos(t2 + i.x));
    c += 1.0 / length(vec2f(p.x / (sin(i.x + t2) / inten), p.y / (cos(i.y + t2) / inten)));
  }
  c /= 5.0;
  c = 1.17 - pow(c, 1.4);
  let v = pow(abs(c), 8.0);
  var col = vec3f(0.01, 0.015, 0.03);
  col += uni.color.xyz * v;
  col *= 1.0 + sk_glow(puv, sk_mouse(aspect), 0.3) * 0.3 * uni.pointer.z;
  col += uni.color.xyz * sk_pulse(
    puv, uni.pulse * vec4f(aspect, 1.0, 1.0, 1.0), 0.8, 0.18,
  ) * 0.5;
  return vec4f(col, 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_INTERACT}

void main() {
  float aspect = u_resolution.x / u_resolution.y;
  vec2 puv = v_uv * vec2(aspect, 1.0);
  vec2 uvb = sk_bend(puv, sk_mouse(aspect), u_pointer.xy, 0.05);
  vec2 uv = uvb / vec2(aspect, 1.0) * u_scale.x * 6.2831;
  float t = u_time.x * u_speed.x;
  vec2 p = mod(uv, 6.2831) - 250.0;
  vec2 i = p;
  float c = 1.0;
  float inten = 0.005;
  for (int n = 0; n < 5; n++) {
    float t2 = t * (1.0 - 3.5 / float(n + 1));
    i = p + vec2(cos(t2 - i.x) + sin(t2 + i.y), sin(t2 - i.y) + cos(t2 + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + t2) / inten), p.y / (cos(i.y + t2) / inten)));
  }
  c /= 5.0;
  c = 1.17 - pow(c, 1.4);
  float v = pow(abs(c), 8.0);
  vec3 col = vec3(0.01, 0.015, 0.03);
  col += u_color.xyz * v;
  col *= 1.0 + sk_glow(puv, sk_mouse(aspect), 0.3) * 0.3 * u_pointer.z;
  col += u_color.xyz * sk_pulse(
    puv, u_pulse * vec4(aspect, 1.0, 1.0, 1.0), 0.8, 0.18
  ) * 0.5;
  o_color = vec4(col, 1.0);
}
`,
};
