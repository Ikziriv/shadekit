import { describe, expect, it } from 'vitest';
import { layoutUniforms, writeUniform } from './uniforms.js';
import type { ShaderDefinition } from './types.js';

const def: ShaderDefinition = {
  name: 't',
  wgsl: '',
  glsl: '',
  uniforms: {
    speed: { size: 1, default: 1 },
    tint: { size: 3, default: [1, 0, 0] },
  },
};

describe('layoutUniforms', () => {
  it('gives builtins the first slots, schema fields after', () => {
    const l = layoutUniforms(def);
    expect(l.keys).toEqual([
      'time', 'resolution', 'mouse', 'pointer', 'pulse', 'scroll',
      'speed', 'tint', 'postfx', 'postfx2',
    ]);
    expect(l.offsets).toEqual({
      time: 0, resolution: 4, mouse: 8, pointer: 12, pulse: 16, scroll: 20,
      speed: 24, tint: 28, postfx: 32, postfx2: 36,
    });
    expect(l.size).toBe(40);
  });

  it('rejects schema keys that collide with builtins', () => {
    expect(() =>
      layoutUniforms({ name: 'x', wgsl: '', glsl: '', uniforms: { time: { size: 1, default: 0 } } }),
    ).toThrow(/reserved/);
  });
});

describe('writeUniform', () => {
  it('packs scalars into .x and pads the slot', () => {
    const l = layoutUniforms(def);
    const buf = new Float32Array(l.size);
    writeUniform(buf, l, 'speed', 2.5);
    expect([...buf.slice(24, 28)]).toEqual([2.5, 0, 0, 0]);
  });

  it('packs vec3 and reports no-change on identical writes', () => {
    const l = layoutUniforms(def);
    const buf = new Float32Array(l.size);
    expect(writeUniform(buf, l, 'tint', [1, 0, 0])).toBe(true);
    expect(writeUniform(buf, l, 'tint', [1, 0, 0])).toBe(false);
    expect([...buf.slice(28, 32)]).toEqual([1, 0, 0, 0]);
  });

  it('ignores unknown keys', () => {
    const l = layoutUniforms(def);
    expect(writeUniform(new Float32Array(l.size), l, 'nope', 1)).toBe(false);
  });
});
