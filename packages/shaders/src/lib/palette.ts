/** Shared cosine-palette helpers, WGSL + GLSL twins. */

export const WGSL_PALETTE = /* wgsl */ `
// IQ cosine palette — smooth rainbow ramp for chromatic effects.
// t=0.0 → ember/orange, 0.33 → green, 0.67 → violet-blue.
fn sk_palette(t: f32) -> vec3f {
  return vec3f(0.5) + vec3f(0.5) * cos(6.2831 * (t + vec3f(0.0, 0.33, 0.67)));
}
// Desaturate toward luminance — sat 0 is a mono sheen, 1 is full vivid.
fn sk_vivid(c: vec3f, sat: f32) -> vec3f {
  let l = dot(c, vec3f(0.299, 0.587, 0.114));
  return mix(vec3f(l), c, sat);
}
`;

export const GLSL_PALETTE = /* glsl */ `
// IQ cosine palette — smooth rainbow ramp for chromatic effects.
// t=0.0 → ember/orange, 0.33 → green, 0.67 → violet-blue.
vec3 sk_palette(float t) {
  return vec3(0.5) + vec3(0.5) * cos(6.2831 * (t + vec3(0.0, 0.33, 0.67)));
}
// Desaturate toward luminance — sat 0 is a mono sheen, 1 is full vivid.
vec3 sk_vivid(vec3 c, float sat) {
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  return mix(vec3(l), c, sat);
}
`;
