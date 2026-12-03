import {
  ShaderInstance,
  type ShaderDefinition,
  type ShaderOptions,
  type UniformValue,
} from '@ikziriv/core';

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
  if (typeof customElements === 'undefined' || customElements.get(tag)) return;

  const uniformAttrs = new Set<string>(['postfx', 'postfx2']);
  for (const def of Object.values(shaders)) {
    for (const key of Object.keys(def.uniforms ?? {})) uniformAttrs.add(key);
  }

  // Cap active lazy instances so WebGL2 context limits (~16) are never hit on
  // large grids; WebGPU shares one device so it can comfortably hold more.
  const hasWebGPU = typeof navigator !== 'undefined' && 'gpu' in navigator;
  const maxActive = instanceOptions.backend === 'webgl2' || !hasWebGPU ? 12 : 24;
  const activePool = new Set<SkShader>();
  const viewTargets = new WeakMap<Element, SkShader>();
  const viewObserver =
    typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              viewTargets.get(entry.target)?.setInView(entry.isIntersecting);
            }
          },
          { rootMargin: '200px 0px' },
        )
      : null;

  function evictOverflow(keep: SkShader): void {
    if (activePool.size <= maxActive) return;
    // Only evict offscreen elements — never blank out a card currently in view.
    for (const candidate of activePool) {
      if (activePool.size <= maxActive) break;
      if (candidate !== keep && !candidate.isInView) candidate.release();
    }
  }

  class SkShader extends HTMLElement implements ShaderElement {
    static get observedAttributes(): string[] {
      return ['shader', 'style', 'eager', ...uniformAttrs];
    }

    instance?: ShaderInstance;
    isInView = false;
    private canvas?: HTMLCanvasElement;
    private shaderName?: string;

    private get isEager(): boolean {
      return this.hasAttribute('eager') || viewObserver === null;
    }

    connectedCallback(): void {
      this.canvas ??= document.createElement('canvas');
      this.canvas.style.cssText = 'display:block;width:100%;height:100%;';
      if (!this.canvas.parentElement) this.appendChild(this.canvas);
      if (this.isEager) {
        this.isInView = true;
        this.mountCurrent();
      } else if (viewObserver) {
        viewTargets.set(this, this);
        viewObserver.observe(this);
      }
    }

    disconnectedCallback(): void {
      viewObserver?.unobserve(this);
      this.isInView = false;
      this.release();
    }

    setInView(visible: boolean): void {
      this.isInView = visible;
      if (visible) {
        this.mountCurrent();
      } else if (activePool.size > maxActive) {
        this.release();
      }
    }

    release(): void {
      activePool.delete(this);
      this.instance?.destroy();
      this.instance = undefined;
      this.shaderName = undefined;
    }

    attributeChangedCallback(name: string, _old: string | null, value: string | null): void {
      if (name === 'eager') {
        if (this.hasAttribute('eager') && this.isConnected) {
          viewObserver?.unobserve(this);
          this.isInView = true;
          this.mountCurrent();
        }
      } else if (name === 'shader' || name === 'style') {
        this.mountCurrent();
      } else if (value !== null) {
        this.instance?.updateUniforms({ [name]: parseAttr(value) });
      }
    }

    private mountCurrent(): void {
      if (!this.canvas || !this.isConnected) return;
      if (!this.isEager && !this.isInView) return;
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
      if (name === this.shaderName && !preset && this.instance) {
        if (!this.isEager) {
          activePool.delete(this);
          activePool.add(this);
        }
        return;
      }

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
        if (!this.isEager) {
          activePool.delete(this);
          activePool.add(this);
        }
        return;
      }
      this.instance?.destroy();
      this.instance = new ShaderInstance(def, instanceOptions);
      this.instance.mount(this.canvas);
      this.shaderName = name;
      this.instance.ready.then((inst) => inst.updateUniforms(props));

      if (!this.isEager) {
        activePool.delete(this);
        activePool.add(this);
        evictOverflow(this);
      }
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
