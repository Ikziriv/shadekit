import {
  ShaderInstance,
  type ShaderDefinition,
  type ShaderOptions,
  type UniformValue,
} from '@shadekit/core';

export interface ShaderElement extends HTMLElement {
  /** The live engine instance (undefined until connected + mounted). */
  instance?: ShaderInstance;
}

export interface ShaderStyleLike {
  shader: string;
  uniforms: Record<string, UniformValue>;
}

/**
 * Defines `<sk-shader>` — works in Astro, plain HTML, and any framework
 * that renders custom elements.
 *
 *   <sk-shader shader="aurora" speed="0.4"></sk-shader>
 *   <sk-shader style="aurora-crimson"></sk-shader>
 *
 * `style` resolves a named preset (shader + uniforms) from the `styles`
 * registry. Attributes named after the shader's uniforms are parsed as
 * floats or JSON arrays and forwarded to updateUniforms() — they override
 * the preset's values.
 */
export function defineShaderElement(
  shaders: Record<string, ShaderDefinition>,
  options: { tag?: string; styles?: Record<string, ShaderStyleLike> } & ShaderOptions = {},
): void {
  const { tag = 'sk-shader', styles, ...instanceOptions } = options;
  if (customElements.get(tag)) return;

  const uniformAttrs = new Set<string>(['postfx', 'postfx2']);
  for (const def of Object.values(shaders)) {
    for (const key of Object.keys(def.uniforms ?? {})) uniformAttrs.add(key);
  }

  class SkShader extends HTMLElement implements ShaderElement {
    static get observedAttributes(): string[] {
      return ['shader', 'style', ...uniformAttrs];
    }

    instance?: ShaderInstance;
    private canvas?: HTMLCanvasElement;
    private shaderName?: string;

    connectedCallback(): void {
      this.canvas ??= document.createElement('canvas');
      this.canvas.style.cssText = 'display:block;width:100%;height:100%;';
      if (!this.canvas.parentElement) this.appendChild(this.canvas);
      this.mountCurrent();
    }

    disconnectedCallback(): void {
      this.instance?.destroy();
      this.instance = undefined;
      this.shaderName = undefined;
    }

    attributeChangedCallback(name: string, _old: string | null, value: string | null): void {
      if (name === 'shader' || name === 'style') {
        this.mountCurrent();
      } else if (value !== null) {
        this.instance?.updateUniforms({ [name]: parseAttr(value) });
      }
    }

    private mountCurrent(): void {
      if (!this.canvas || !this.isConnected) return;
      // `style` preset wins over `shader`; explicit uniform attrs override both.
      const styleName = this.getAttribute('style');
      const preset = styleName ? styles?.[styleName] : undefined;
      const name = preset?.shader ?? this.getAttribute('shader');
      if (styleName && !preset) {
        console.warn(`<${tag}>: unknown style "${styleName}"`);
        return;
      }
      if (!name) return;
      const def = shaders[name];
      if (!def) {
        console.warn(`<${tag}>: unknown shader "${name}"`);
        return;
      }
      if (name === this.shaderName && !preset) return;

      // defaults < preset < explicit attributes. Filling defaults lets a
      // same-engine swap reset keys the new preset doesn't set.
      const props: Record<string, UniformValue> = {};
      for (const [key, u] of Object.entries(def.uniforms ?? {})) {
        const attr = this.getAttribute(key);
        props[key] = attr !== null ? parseAttr(attr) : (preset?.uniforms[key] ?? u.default);
      }
      for (const key of ['postfx', 'postfx2']) {
        const attr = this.getAttribute(key);
        props[key] = attr !== null ? parseAttr(attr) : (preset?.uniforms[key] ?? [0, 0, 0, 0]);
      }

      if (this.instance?.shader === def) {
        // Same engine, new preset — swap uniforms, keep the pipeline warm.
        this.shaderName = name;
        this.instance.updateUniforms(props);
        return;
      }
      this.instance?.destroy();
      this.instance = new ShaderInstance(def, instanceOptions);
      this.instance.mount(this.canvas);
      this.shaderName = name;
      this.instance.ready.then((inst) => inst.updateUniforms(props));
    }
  }

  customElements.define(tag, SkShader);
}

function parseAttr(value: string): number | number[] {
  if (value.startsWith('[')) {
    try {
      const arr = JSON.parse(value);
      if (Array.isArray(arr)) return arr;
    } catch {
      /* fall through */
    }
  }
  const n = Number(value);
  return Number.isNaN(n) ? 0 : n;
}
