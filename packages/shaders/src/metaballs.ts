import type { ShaderDefinition } from '@ikziriv/core';
import { GLSL_INTERACT, WGSL_INTERACT } from './lib/interact.js';

export const metaballs: ShaderDefinition = {
  name: 'metaballs',
  uniforms: {
    speed: { size: 1, default: 0.6 },
    size: { size: 1, default: 0.02 },
    color: { size: 3, default: [0.55, 0.6, 0.85] },
  },
  wgsl: /* wgsl */ `
${WGSL_INTERACT}
@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  let aspect = uni.resolution.x / uni.resolution.y;
  let uv = (in.uv - 0.5) * vec2f(aspect, 1.0);
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * vec2f(aspect, 1.0);

  var field = 0.0;
  for (var i = 0; i < 4; i++) {
    let fi = f32(i);
    let c = vec2f(
      sin(t * (0.6 + fi * 0.23) + fi * 1.7) * 0.32,
      cos(t * (0.5 + fi * 0.19) + fi * 2.9) * 0.3,
    ) + m * 0.25 + uni.pointer.xy * vec2f(aspect, 1.0) * 0.05;
    let d = distance(uv, c);
    field += uni.size.x / (d * d + 0.0001);
  }
  // hover attracts a faint blob, press pulls a strong one to the cursor
  let dm = distance(uv, m);
  field += uni.size.x * (uni.pointer.z * 0.4 + uni.pointer.w * 2.0) / (dm * dm + 0.004);

  let body = smoothstep(0.95, 1.05, field);
  let rim = smoothstep(0.7, 0.95, field) - body;
  var col = vec3f(0.02, 0.02, 0.03);
  col += uni.color.xyz * rim * 0.35;
  col += uni.color.xyz * body * (0.75 + field * 0.06);
  let p = vec4f((uni.pulse.xy - 0.5) * vec2f(aspect, 1.0), uni.pulse.zw);
  col += uni.color.xyz * sk_pulse(uv, p, 0.9, 0.14) * 0.4;
  return vec4f(col, 1.0);
}
`,
  glsl: /* glsl */ `
${GLSL_INTERACT}
void main() {
  float aspect = u_resolution.x / u_resolution.y;
  vec2 uv = (v_uv - 0.5) * vec2(aspect, 1.0);
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * vec2(aspect, 1.0);

  float field = 0.0;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    vec2 c = vec2(
      sin(t * (0.6 + fi * 0.23) + fi * 1.7) * 0.32,
      cos(t * (0.5 + fi * 0.19) + fi * 2.9) * 0.3
    ) + m * 0.25 + u_pointer.xy * vec2(aspect, 1.0) * 0.05;
    float d = distance(uv, c);
    field += u_size.x / (d * d + 0.0001);
  }
  // hover attracts a faint blob, press pulls a strong one to the cursor
  float dm = distance(uv, m);
  field += u_size.x * (u_pointer.z * 0.4 + u_pointer.w * 2.0) / (dm * dm + 0.004);

  float body = smoothstep(0.95, 1.05, field);
  float rim = smoothstep(0.7, 0.95, field) - body;
  vec3 col = vec3(0.02, 0.02, 0.03);
  col += u_color.xyz * rim * 0.35;
  col += u_color.xyz * body * (0.75 + field * 0.06);
  vec4 p = vec4((u_pulse.xy - 0.5) * vec2(aspect, 1.0), u_pulse.zw);
  col += u_color.xyz * sk_pulse(uv, p, 0.9, 0.14) * 0.4;
  o_color = vec4(col, 1.0);
}
`,
};
