import type { ShaderDefinition, UniformValue } from './types.js';

export const BUILTIN_KEYS = ['time', 'resolution', 'mouse', 'pointer', 'pulse', 'scroll'] as const;

/** Reserved post-processing slots appended to every layout. */
export const POSTFX_KEY = 'postfx';
export const POSTFX2_KEY = 'postfx2';
/** postfx: [grain, vignette, posterize, scanline]. postfx2: [hueShift(rad), contrast, brightness, invert]. */
export const POSTFX_DEFAULT = [0, 0, 0, 0] as const;
export const POSTFX2_DEFAULT = [0, 0, 0, 0] as const;

export interface UniformLayout {
  /** Field names in slot order (builtins first). */
  keys: string[];
  /** Float32 offset of each field's vec4 slot. */
  offsets: Record<string, number>;
  /** Total buffer size in floats (4 per field). */
  size: number;
  /** Component count per field. */
  sizes: Record<string, number>;
}

/**
 * One vec4 slot per uniform field. Uniform address-space alignment in
 * WGSL makes vec3 padding rules easy to get wrong; fixed vec4 slots keep
 * the WebGPU buffer and the WebGL `uniform4fv` path byte-identical.
 */
export function layoutUniforms(def: ShaderDefinition): UniformLayout {
  const keys: string[] = [...BUILTIN_KEYS];
  const sizes: Record<string, number> = {
    time: 4,
    resolution: 4,
    mouse: 4,
    pointer: 4,
    pulse: 4,
    scroll: 4,
  };
  for (const key of Object.keys(def.uniforms ?? {})) {
    if ((BUILTIN_KEYS as readonly string[]).includes(key)) {
      throw new Error(`Uniform name "${key}" is reserved (builtin)`);
    }
    keys.push(key);
    sizes[key] = def.uniforms![key].size;
  }
  keys.push(POSTFX_KEY, POSTFX2_KEY);
  sizes[POSTFX_KEY] = 4;
  sizes[POSTFX2_KEY] = 4;
  const offsets: Record<string, number> = {};
  keys.forEach((key, i) => (offsets[key] = i * 4));
  return { keys, offsets, size: keys.length * 4, sizes };
}

export function defaultUniformValues(def: ShaderDefinition): Record<string, UniformValue> {
  const out: Record<string, UniformValue> = {};
  for (const [key, u] of Object.entries(def.uniforms ?? {})) out[key] = u.default;
  out[POSTFX_KEY] = POSTFX_DEFAULT;
  out[POSTFX2_KEY] = POSTFX2_DEFAULT;
  return out;
}

/** Writes a uniform value into its vec4 slot; returns whether it changed. */
export function writeUniform(
  target: Float32Array,
  layout: UniformLayout,
  key: string,
  value: UniformValue,
): boolean {
  const offset = layout.offsets[key];
  if (offset === undefined) return false;
  const n = layout.sizes[key];
  let changed = false;
  for (let i = 0; i < 4; i++) {
    const v = i < n ? (typeof value === 'number' ? (i === 0 ? value : 0) : (value[i] ?? 0)) : 0;
    if (target[offset + i] !== v) {
      target[offset + i] = v;
      changed = true;
    }
  }
  return changed;
}
