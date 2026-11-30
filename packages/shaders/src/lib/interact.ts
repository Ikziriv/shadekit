/** Shared pointer / pulse / scroll helpers, WGSL + GLSL twins. */

export const WGSL_INTERACT = /* wgsl */ `
// Pointer position in aspect-corrected space (for uv.x *= aspect).
fn sk_mouse(aspect: f32) -> vec2f {
  return vec2f(uni.mouse.x * aspect, uni.mouse.y);
}
// Soft radial glow around m; ~1 at center, radius is the 1/e width.
fn sk_glow(uv: vec2f, m: vec2f, radius: f32) -> f32 {
  let d = distance(uv, m);
  return exp(-d * d / max(radius * radius, 1e-4));
}
// Expanding press ring. p is uni.pulse (xy center, z strength, w age).
fn sk_pulse(uv: vec2f, p: vec4f, speed: f32, width: f32) -> f32 {
  let d = distance(uv, p.xy);
  return (1.0 - smoothstep(0.0, width, abs(d - p.w * speed))) * p.z;
}
// Warp uv toward pointer velocity (uni.pointer.xy); amt ~0.03..0.15.
fn sk_bend(uv: vec2f, m: vec2f, vel: vec2f, amt: f32) -> vec2f {
  let d = uv - m;
  return uv - vel * amt * exp(-dot(d, d) * 8.0);
}
`;

export const GLSL_INTERACT = /* glsl */ `
// Pointer position in aspect-corrected space (for uv.x *= aspect).
vec2 sk_mouse(float aspect) {
  return vec2(u_mouse.x * aspect, u_mouse.y);
}
// Soft radial glow around m; ~1 at center, radius is the 1/e width.
float sk_glow(vec2 uv, vec2 m, float radius) {
  float d = distance(uv, m);
  return exp(-d * d / max(radius * radius, 1e-4));
}
// Expanding press ring. p is u_pulse (xy center, z strength, w age).
float sk_pulse(vec2 uv, vec4 p, float speed, float width) {
  float d = distance(uv, p.xy);
  return (1.0 - smoothstep(0.0, width, abs(d - p.w * speed))) * p.z;
}
// Warp uv toward pointer velocity (u_pointer.xy); amt ~0.03..0.15.
vec2 sk_bend(vec2 uv, vec2 m, vec2 vel, float amt) {
  vec2 d = uv - m;
  return uv - vel * amt * exp(-dot(d, d) * 8.0);
}
`;
