import { describe, expect, it } from 'vitest';
import {
  buildGlslFragment,
  buildWgslFragment,
  type ShaderDefinition,
} from '@ikziriv/core';
import { parser as glslParser } from '@shaderfrog/glsl-parser';
// wgsl_reflect's package "main" is CJS-syntax inside a type:module package —
// the bare specifier is unresolvable, so import the ESM bundle directly.
// @ts-expect-error no types are shipped for the module subpath
import { WgslReflect } from 'wgsl_reflect/wgsl_reflect.module.js';
import * as registry from './index.js';
import { styleCollections, styles } from './styles.js';

const defs = Object.values(registry).filter(
  (v): v is ShaderDefinition =>
    typeof v === 'object' && v !== null && 'wgsl' in v && 'glsl' in v,
);
const byName = new Map(defs.map((d) => [d.name, d]));
// Uniform slots every layout reserves — not part of a shader's own schema.
const RESERVED = new Set(['postfx', 'postfx2']);

describe('shader registry', () => {
  it('exports definitions with unique names', () => {
    expect(defs.length).toBeGreaterThan(0);
    expect(byName.size).toBe(defs.length);
  });
});

describe.each(defs.map((d) => [d.name, d] as const))('%s', (_name, def) => {
  it('builds valid WGSL', () => {
    const src = buildWgslFragment(def);
    expect(() => new WgslReflect(src)).not.toThrow();
    // Exactly one entry point after the post-fx wrap.
    expect(src.match(/@fragment/g)).toHaveLength(1);
    // @location must not survive onto the renamed source fn.
    expect(src).toMatch(/fn sk_fs_src\([^)]*\)\s*->\s*vec4f/);
  });

  it('builds valid GLSL', () => {
    const src = buildGlslFragment(def);
    expect(() => glslParser.parse(src)).not.toThrow();
    expect(def.glsl).toMatch(/\bo_color\b/);
    expect(def.glsl).not.toMatch(/\b(gl_FragColor|fragColor)\b/);
  });
});

describe('styles', () => {
  it('every preset targets an existing shader and uniform keys', () => {
    for (const [name, preset] of Object.entries(styles)) {
      const def = byName.get(preset.shader);
      expect(def, `style "${name}" → unknown shader "${preset.shader}"`).toBeDefined();
      for (const key of Object.keys(preset.uniforms)) {
        if (RESERVED.has(key)) continue;
        expect(
          def?.uniforms && key in def.uniforms,
          `style "${name}" sets unknown uniform "${key}" on "${preset.shader}"`,
        ).toBeTruthy();
      }
    }
  });

  it('style names follow the <engine>-<name> convention', () => {
    for (const [name, preset] of Object.entries(styles)) {
      expect(
        name.startsWith(`${preset.shader}-`),
        `"${name}" should be named "${preset.shader}-*"`,
      ).toBe(true);
    }
  });

  it('collections only reference existing styles', () => {
    for (const [coll, names] of Object.entries(styleCollections)) {
      for (const n of names) {
        expect(styles[n], `collection "${coll}" → unknown style "${n}"`).toBeDefined();
      }
    }
  });

  it('every shader has at least one preset and appears in a collection', () => {
    const styledShaders = new Set(Object.values(styles).map((p) => p.shader));
    const collectedShaders = new Set(
      Object.values(styleCollections)
        .flat()
        .map((n) => styles[n]?.shader),
    );
    for (const def of defs) {
      expect(styledShaders.has(def.name), `shader "${def.name}" has no presets in styles`).toBe(true);
      expect(collectedShaders.has(def.name), `shader "${def.name}" is not in any collection`).toBe(true);
    }
  });
});
