import type { ShaderDefinition } from './types.js';

export const WGSL_VERTEX = /* wgsl */ `
struct VertexOutput {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
}

@vertex
fn vs_main(@builtin(vertex_index) vi: u32) -> VertexOutput {
  var positions = array<vec2f, 3>(
    vec2f(-1.0, -1.0),
    vec2f(3.0, -1.0),
    vec2f(-1.0, 3.0),
  );
  var out: VertexOutput;
  let p = positions[vi];
  out.pos = vec4f(p, 0.0, 1.0);
  out.uv = p * 0.5 + 0.5;
  return out;
}
`;

export const GLSL_VERTEX = /* glsl */ `#version 300 es
out vec2 v_uv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  v_uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;

/**
 * Shared post block appended to every fragment: reads the reserved
 * `postfx` vec4 slot — x grain, y vignette, z posterize steps, w scanline.
 */
const WGSL_POST = /* wgsl */ `
fn sk_post(c: vec3f, uv: vec2f) -> vec3f {
  let f = uni.postfx;
  let f2 = uni.postfx2;
  var col = c;
  // grade: brightness → contrast → hue rotate → invert
  col += f2.z;
  col = (col - 0.5) * (1.0 + f2.y) + 0.5;
  let k = vec3f(0.57735);
  let ca = cos(f2.x);
  let sa = sin(f2.x);
  col = col * ca + cross(k, col) * sa + k * dot(k, col) * (1.0 - ca);
  col = mix(col, vec3f(1.0) - col, clamp(f2.w, 0.0, 1.0));
  // texture: scanline → vignette → posterize → grain
  let scan = 1.0 - f.w * 0.5 * (0.5 + 0.5 * sin(uv.y * uni.resolution.y * 3.14159));
  col *= scan;
  let vig = 1.0 - f.y * smoothstep(0.3, 0.72, distance(uv, vec2f(0.5)));
  col *= vig;
  let st = max(f.z, 1.0);
  let pz = floor(col * st + 0.5) / st;
  col = mix(col, pz, step(1.5, f.z));
  let g = fract(sin(dot(uv * (uni.time.x + 1.0), vec2f(12.9898, 78.233))) * 43758.5453) - 0.5;
  col += g * f.x;
  return clamp(col, vec3f(0.0), vec3f(1.0));
}
`;

const GLSL_POST = /* glsl */ `
vec3 sk_post(vec3 c, vec2 uv) {
  vec4 f = u_postfx;
  vec4 f2 = u_postfx2;
  vec3 col = c;
  col += f2.z;
  col = (col - 0.5) * (1.0 + f2.y) + 0.5;
  vec3 k = vec3(0.57735);
  float ca = cos(f2.x);
  float sa = sin(f2.x);
  col = col * ca + cross(k, col) * sa + k * dot(k, col) * (1.0 - ca);
  col = mix(col, vec3(1.0) - col, clamp(f2.w, 0.0, 1.0));
  float scan = 1.0 - f.w * 0.5 * (0.5 + 0.5 * sin(uv.y * u_resolution.y * 3.14159));
  col *= scan;
  float vig = 1.0 - f.y * smoothstep(0.3, 0.72, distance(uv, vec2(0.5)));
  col *= vig;
  float st = max(f.z, 1.0);
  vec3 pz = floor(col * st + 0.5) / st;
  col = mix(col, pz, step(1.5, f.z));
  float g = fract(sin(dot(uv * (u_time.x + 1.0), vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  col += g * f.x;
  return clamp(col, vec3(0.0), vec3(1.0));
}
`;

export function buildWgslFragment(def: ShaderDefinition): string {
  const fields = Object.keys(def.uniforms ?? {})
    .map((k) => `  ${k}: vec4f,`)
    .join('\n');
  // The shader's fs_main is renamed and wrapped so sk_post always runs.
  // Its @location(0) return attribute must go too — it's only valid on entry points.
  const body = def.wgsl
    .replace('@fragment', '')
    .replace('fn fs_main', 'fn sk_fs_src')
    .replace('-> @location(0) vec4f', '-> vec4f');
  return /* wgsl */ `
struct VertexOutput {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
}

struct Params {
  time: vec4f,
  resolution: vec4f,
  mouse: vec4f,
  pointer: vec4f,
  pulse: vec4f,
  scroll: vec4f,
${fields}
  postfx: vec4f,
  postfx2: vec4f,
}

@group(0) @binding(0) var<uniform> uni: Params;

${body}
${WGSL_POST}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  let c = sk_fs_src(in);
  return vec4f(sk_post(c.rgb, in.uv), c.a);
}
`;
}

export function buildGlslFragment(def: ShaderDefinition): string {
  const decls = Object.keys(def.uniforms ?? {})
    .map((k) => `  vec4 u_${k};`)
    .join('\n');
  const body = def.glsl.replace('void main', 'void sk_src_main');
  // std140 + all-vec4 fields: byte-identical to the WGSL uniform buffer,
  // so one Float32Array feeds both backends. The block is anonymous —
  // members stay in scope as bare u_* names, matching shader sources.
  return /* glsl */ `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 o_color;

layout(std140) uniform Params {
  vec4 u_time;
  vec4 u_resolution;
  vec4 u_mouse;
  vec4 u_pointer;
  vec4 u_pulse;
  vec4 u_scroll;
${decls}
  vec4 u_postfx;
  vec4 u_postfx2;
};

${body}
${GLSL_POST}

void main() {
  sk_src_main();
  o_color = vec4(sk_post(o_color.rgb, v_uv), o_color.a);
}
`;
}
