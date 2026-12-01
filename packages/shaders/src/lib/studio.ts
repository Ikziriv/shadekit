/** Shared studio lighting & alabaster/graphite grading for architectural shaders, WGSL + GLSL twins. */

export const WGSL_STUDIO = /* wgsl */ `
// Grazing studio key light: returns (wrapDiff, spec, fresnel).
fn sk_studio_light(n: vec3f) -> vec3f {
  let lKey = normalize(vec3f(-0.48, 0.62, 0.62));
  let wrapDiff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  let spec = pow(clamp(dot(n, normalize(lKey + vec3f(0.0, 0.0, 1.0))), 0.0, 1.0), 20.0);
  let fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.4);
  return vec3f(wrapDiff, spec, fres);
}

// Dual-theme architectural surface grading: sculpted alabaster (tone=1) vs graphite (tone=0).
fn sk_studio_shade(pal: vec3f, luma: vec3f, seam: f32, trough: f32, dof: f32, tone: f32) -> vec3f {
  let wrapDiff = luma.x;
  let spec = luma.y;
  let fres = luma.z;
  let seamSharp = mix(seam, seam * 0.45, dof);

  let alabaster = mix(vec3f(0.835, 0.855, 0.885), vec3f(0.96, 0.965, 0.975), wrapDiff);
  let lightCol = mix(alabaster, pal, 0.15)
    - vec3f(0.065, 0.075, 0.095) * trough * (1.0 - dof * 0.5)
    + vec3f(0.11, 0.115, 0.125) * seamSharp
    + vec3f(0.055) * (spec + fres * 0.45);

  let graphite = vec3f(0.014, 0.016, 0.022) + pal * (wrapDiff * 0.13 + fres * 0.16);
  let darkCol = graphite
    + mix(pal, vec3f(0.92, 0.94, 0.98), 0.72) * seamSharp * 0.52
    + vec3f(0.85, 0.9, 1.0) * spec * 0.18;

  return mix(darkCol, lightCol, tone);
}
`;

export const GLSL_STUDIO = /* glsl */ `
// Grazing studio key light: returns (wrapDiff, spec, fresnel).
vec3 sk_studio_light(vec3 n) {
  vec3 lKey = normalize(vec3(-0.48, 0.62, 0.62));
  float wrapDiff = clamp(dot(n, lKey) * 0.5 + 0.5, 0.0, 1.0);
  float spec = pow(clamp(dot(n, normalize(lKey + vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 20.0);
  float fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.4);
  return vec3(wrapDiff, spec, fres);
}

// Dual-theme architectural surface grading: sculpted alabaster (tone=1) vs graphite (tone=0).
vec3 sk_studio_shade(vec3 pal, vec3 luma, float seam, float trough, float dof, float tone) {
  float wrapDiff = luma.x;
  float spec = luma.y;
  float fres = luma.z;
  float seamSharp = mix(seam, seam * 0.45, dof);

  vec3 alabaster = mix(vec3(0.835, 0.855, 0.885), vec3(0.96, 0.965, 0.975), wrapDiff);
  vec3 lightCol = mix(alabaster, pal, 0.15)
    - vec3(0.065, 0.075, 0.095) * trough * (1.0 - dof * 0.5)
    + vec3(0.11, 0.115, 0.125) * seamSharp
    + vec3(0.055) * (spec + fres * 0.45);

  vec3 graphite = vec3(0.014, 0.016, 0.022) + pal * (wrapDiff * 0.13 + fres * 0.16);
  vec3 darkCol = graphite
    + mix(pal, vec3(0.92, 0.94, 0.98), 0.72) * seamSharp * 0.52
    + vec3(0.85, 0.9, 1.0) * spec * 0.18;

  return mix(darkCol, lightCol, tone);
}
`;
