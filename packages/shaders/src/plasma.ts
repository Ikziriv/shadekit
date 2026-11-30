import type { ShaderDefinition } from '@shadekit/core';

export const plasma: ShaderDefinition = {
  name: 'plasma',
  uniforms: {
    speed: { size: 1, default: 0.6 },
    scale: { size: 1, default: 7.0 },
    saturation: { size: 1, default: 1.0 },
    tint: { size: 3, default: [1.0, 1.0, 1.0] },
  },
  wgsl: /* wgsl */ `
@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  var uv = (in.uv - 0.5) * vec2f(uni.resolution.x / uni.resolution.y, 1.0) * uni.scale.x;
  let t = uni.time.x * uni.speed.x;
  let m = (uni.mouse.xy - 0.5) * uni.scale.x * uni.pointer.z;

  let v = sin(uv.x * 0.9 + t)
    + sin((uv.y + t) * 0.7)
    + sin((uv.x + uv.y) * 0.6 + t)
    + sin(length(uv - m) * 1.2 - t * 1.4)
    + uni.pulse.z * 1.5;

  var col = vec3f(
    0.5 + 0.5 * sin(v + 0.0),
    0.5 + 0.5 * sin(v + 2.1),
    0.5 + 0.5 * sin(v + 4.2),
  );
  let luma = dot(col, vec3f(0.299, 0.587, 0.114));
  col = mix(vec3f(luma), col, uni.saturation.x) * uni.tint.xyz;
  return vec4f(col * 0.85, 1.0);
}
`,
  glsl: /* glsl */ `
void main() {
  vec2 uv = (v_uv - 0.5) * vec2(u_resolution.x / u_resolution.y, 1.0) * u_scale.x;
  float t = u_time.x * u_speed.x;
  vec2 m = (u_mouse.xy - 0.5) * u_scale.x * u_pointer.z;

  float v = sin(uv.x * 0.9 + t)
    + sin((uv.y + t) * 0.7)
    + sin((uv.x + uv.y) * 0.6 + t)
    + sin(length(uv - m) * 1.2 - t * 1.4)
    + u_pulse.z * 1.5;

  vec3 col = vec3(
    0.5 + 0.5 * sin(v + 0.0),
    0.5 + 0.5 * sin(v + 2.1),
    0.5 + 0.5 * sin(v + 4.2)
  );
  float luma = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(luma), col, u_saturation.x) * u_tint.xyz;
  o_color = vec4(col * 0.85, 1.0);
}
`,
};
