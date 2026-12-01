import { getSharedDevice } from './device.js';
import { acquireScroll, getScrollTick, getScrollX, getScrollY, releaseScroll } from './input.js';
import { observeVisibility, unobserveVisibility } from './observer.js';
import { addTicker, removeTicker } from './ticker.js';
import type { ShaderDefinition, ShaderOptions, UniformValue } from './types.js';
import {
  defaultUniformValues,
  layoutUniforms,
  writeUniform,
  POSTFX_KEY,
  POSTFX2_KEY,
  type UniformLayout,
} from './uniforms.js';
import type { RenderBackend } from './backends/backend.js';

export class ShaderInstance {
  readonly shader: ShaderDefinition;
  /** Resolves after mount() finishes backend + pipeline init. */
  ready: Promise<this> = Promise.resolve(this);

  private canvas!: HTMLCanvasElement;
  private backend!: RenderBackend;
  private layout!: UniformLayout;
  private uniforms!: Float32Array<ArrayBuffer>;
  private values: Record<string, UniformValue> = {};
  private opts: Required<Omit<ShaderOptions, 'onError'>> & Pick<ShaderOptions, 'onError'>;

  private visible = true;
  private mounted = false;
  private paused: boolean;
  private uniformsDirty = true;
  private isStatic = false;
  private renderedStatic = false;
  private rafTick = (time: number, dt: number) => this.tick(time, dt);

  private ro?: ResizeObserver;
  private onPointerEnter?: () => void;
  private onPointerMove?: (e: PointerEvent) => void;
  private onPointerDown?: (e: PointerEvent) => void;
  private onPointerUp?: () => void;
  private pointer = { x: 0.5, y: 0.5 };
  private pointerTarget = { x: 0.5, y: 0.5 };
  private hover = 0;
  private hoverTarget = 0;
  private down = 0;
  private pulse = { x: 0.5, y: 0.5, strength: 0, age: 10 };
  private usesScroll = false;
  private scrollAcquired = false;
  private docTop = 0;
  private docLeft = 0;
  private elW = 1;
  private elH = 1;
  /** Scroll tick the cached rect was captured at — stale rects refresh lazily. */
  private rectStamp = -1;
  private lastScrollY = 0;
  private scrollProgress = 0;
  private scrollVel = 0;
  /** Input snapshot at last render; lets static shaders sleep between changes. */
  private inputSnap = new Float64Array(7);
  private dpr = 1;
  private frameCount = 0;
  private frameCost = 0;
  private lastTime = 0;

  constructor(shader: ShaderDefinition, options: ShaderOptions = {}) {
    this.shader = shader;
    this.opts = {
      backend: options.backend ?? 'auto',
      maxDpr: options.maxDpr ?? 2,
      pointer: options.pointer ?? true,
      paused: options.paused ?? false,
      respectReducedMotion: options.respectReducedMotion ?? true,
      frameBudget: options.frameBudget ?? 17,
      onError: options.onError,
    };
    this.paused = this.opts.paused;
    this.values = defaultUniformValues(shader);
  }

  mount(canvas: HTMLCanvasElement): Promise<this> {
    if (this.mounted) return this.ready;
    this.canvas = canvas;
    this.layout = layoutUniforms(this.shader);
    this.uniforms = new Float32Array(this.layout.size);
    for (const key of this.layout.keys) {
      const v = this.values[key];
      if (v !== undefined) writeUniform(this.uniforms, this.layout, key, v);
    }
    this.isStatic = !this.shader.wgsl.includes('uni.time') && !this.shader.glsl.includes('u_time');
    this.usesScroll =
      this.shader.wgsl.includes('uni.scroll') || this.shader.glsl.includes('u_scroll');

    this.ready = (async () => {
      try {
        await this.initBackend();
        this.start();
      } catch (e) {
        this.opts.onError?.(e);
        throw e;
      }
      return this;
    })();
    // Don't surface an unhandled rejection when the caller never awaits ready.
    this.ready.catch(() => {});
    this.mounted = true;
    return this.ready;
  }

  private async initBackend(): Promise<void> {
    const want = this.opts.backend;
    if (want !== 'webgl2') {
      const device = await getSharedDevice();
      if (device) {
        const { WebGPUBackend } = await import('./backends/webgpu.js');
        this.backend = await WebGPUBackend.create(this.canvas, device, this.shader, this.uniforms.length);
        return;
      }
    }
    if (want === 'webgpu') throw new Error('WebGPU unavailable and backend forced to webgpu');
    const { WebGL2Backend } = await import('./backends/webgl2.js');
    this.backend = new WebGL2Backend(this.canvas, this.shader, this.layout);
  }

  private start(): void {
    // Scroll tracking feeds both u_scroll shaders and the pointer path's
    // cached-rect math — acquire before the first layout read.
    if (this.usesScroll || this.opts.pointer) {
      acquireScroll();
      this.scrollAcquired = true;
      this.lastScrollY = getScrollY();
    }
    this.applySize();
    this.backend.writeUniforms(this.uniforms);

    if (this.opts.respectReducedMotion && matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.paused = true;
      this.renderOnce(0, 0);
    }

    observeVisibility(this.canvas, (v) => {
      this.visible = v;
    });
    this.ro = new ResizeObserver(() => this.applySize());
    this.ro.observe(this.canvas);

    if (this.opts.pointer) {
      // Window-level so shaders behind overlays still react; "inside"
      // is derived from coordinates, which survives covered canvases.
      // Rect comes from cached document coords — one layout read per
      // scroll tick (or resize) instead of one per pointer event.
      const toUv = (e: PointerEvent, out: { x: number; y: number }): boolean => {
        if (getScrollTick() !== this.rectStamp || this.elW <= 1) this.refreshRect();
        out.x = (e.clientX - (this.docLeft - getScrollX())) / this.elW;
        out.y = 1 - (e.clientY - (this.docTop - getScrollY())) / this.elH;
        return out.x >= 0 && out.x <= 1 && out.y >= 0 && out.y <= 1;
      };
      // Refresh cached rect on pointerenter so layout shifts (tab switches,
      // font loads, dynamic grids) never leave stale hit-test coordinates.
      this.onPointerEnter = () => {
        this.refreshRect();
      };
      this.canvas.addEventListener('pointerenter', this.onPointerEnter, { passive: true });
      this.onPointerMove = (e: PointerEvent) => {
        this.hoverTarget = toUv(e, this.pointerTarget) ? 1 : 0;
      };
      this.onPointerDown = (e: PointerEvent) => {
        if (!toUv(e, this.pulse)) return;
        this.pulse.age = 0;
        this.down = 1;
        this.hoverTarget = 1;
      };
      this.onPointerUp = () => {
        this.down = 0;
      };
      addEventListener('pointermove', this.onPointerMove, { passive: true });
      addEventListener('pointerdown', this.onPointerDown, { passive: true });
      addEventListener('pointerup', this.onPointerUp, { passive: true });
      addEventListener('pointercancel', this.onPointerUp, { passive: true });
    }

    addTicker(this.rafTick);
    if (!this.paused) return;
    this.renderOnce(0, 0);
  }

  /** Re-reads the canvas rect into cached document coords. */
  private refreshRect(): DOMRect {
    const rect = this.canvas.getBoundingClientRect();
    this.docTop = rect.top + getScrollY();
    this.docLeft = rect.left + getScrollX();
    this.elW = Math.max(1, rect.width);
    this.elH = Math.max(1, rect.height);
    this.rectStamp = getScrollTick();
    return rect;
  }

  private applySize(): void {
    const rect = this.refreshRect();
    this.dpr = Math.min(globalThis.devicePixelRatio || 1, this.opts.maxDpr);
    const w = Math.max(1, Math.round(rect.width * this.dpr));
    const h = Math.max(1, Math.round(rect.height * this.dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.backend.resize(w, h);
      this.renderedStatic = false;
    }
  }

  private tick(time: number, dt: number): void {
    if (!this.visible || this.paused) return;
    // Frame-rate independent damping toward the pointer target.
    const f = 1 - Math.exp(-10 * dt);
    this.pointer.x += (this.pointerTarget.x - this.pointer.x) * f;
    this.pointer.y += (this.pointerTarget.y - this.pointer.y) * f;
    this.hover += (this.hoverTarget - this.hover) * f;
    this.pulse.age += dt;
    this.pulse.strength = Math.exp(-2.2 * this.pulse.age);
    if (this.usesScroll) this.trackScroll(dt);

    if (this.isStatic && this.renderedStatic && !this.uniformsDirty && !this.inputMoved()) {
      // Sleeping static shaders render nothing — no GPU cost to measure.
      return;
    }
    this.renderOnce(time, dt);
    this.measure(dt);
  }

  private trackScroll(dt: number): void {
    const y = getScrollY();
    const vh = Math.max(1, globalThis.innerHeight || 1);
    const dy = y - this.lastScrollY;
    this.lastScrollY = y;
    const inst = dt > 0 ? dy / vh / dt : 0; // viewport-heights/s
    this.scrollVel += (inst - this.scrollVel) * (1 - Math.exp(-6 * dt));
    this.scrollProgress = Math.min(1, Math.max(0, (y + vh - this.docTop) / (vh + this.elH)));
  }

  /** Did interactive inputs change since the last rendered frame? */
  private inputMoved(): boolean {
    const s = this.inputSnap;
    return (
      Math.abs(s[0] - this.pointer.x) > 1e-4 ||
      Math.abs(s[1] - this.pointer.y) > 1e-4 ||
      Math.abs(s[2] - this.hover) > 1e-3 ||
      s[3] !== this.down ||
      Math.abs(s[4] - this.pulse.strength) > 1e-3 ||
      Math.abs(s[5] - this.scrollProgress) > 1e-4 ||
      Math.abs(s[6] - this.scrollVel) > 1e-3
    );
  }

  private renderOnce(time: number, dt: number): void {
    this.lastTime = time;
    writeUniform(this.uniforms, this.layout, 'time', [time, dt, 0, 0]);
    writeUniform(this.uniforms, this.layout, 'resolution', [
      this.canvas.width,
      this.canvas.height,
      this.dpr,
      0,
    ]);
    writeUniform(this.uniforms, this.layout, 'mouse', [
      this.pointer.x,
      this.pointer.y,
      this.pointerTarget.x,
      this.pointerTarget.y,
    ]);
    // pointer velocity ≈ target−smoothed lag, scaled to ~uv/s;
    // z counts touch-presses as engaged so taps still wake shaders
    writeUniform(this.uniforms, this.layout, 'pointer', [
      (this.pointerTarget.x - this.pointer.x) * 8,
      (this.pointerTarget.y - this.pointer.y) * 8,
      Math.max(this.hover, this.down),
      this.down,
    ]);
    writeUniform(this.uniforms, this.layout, 'pulse', [
      this.pulse.x,
      this.pulse.y,
      this.pulse.strength,
      this.pulse.age,
    ]);
    writeUniform(this.uniforms, this.layout, 'scroll', [
      this.scrollProgress,
      this.scrollVel,
      0,
      0,
    ]);
    const s = this.inputSnap;
    s[0] = this.pointer.x;
    s[1] = this.pointer.y;
    s[2] = this.hover;
    s[3] = this.down;
    s[4] = this.pulse.strength;
    s[5] = this.scrollProgress;
    s[6] = this.scrollVel;
    if (this.uniformsDirty) {
      for (const key of Object.keys(this.values)) {
        writeUniform(this.uniforms, this.layout, key, this.values[key]);
      }
      this.uniformsDirty = false;
    }
    this.backend.writeUniforms(this.uniforms);
    this.backend.render();
    this.renderedStatic = true;
  }

  /** Adaptive quality: if we keep missing the budget, step DPR down. */
  private measure(dt: number): void {
    this.frameCost += dt * 1000;
    if (++this.frameCount < 120) return;
    const avg = this.frameCost / this.frameCount;
    this.frameCount = 0;
    this.frameCost = 0;
    if (avg > this.opts.frameBudget && this.opts.maxDpr > 1) {
      this.opts.maxDpr = Math.max(1, this.opts.maxDpr - 0.5);
      this.applySize();
    }
  }

  updateUniforms(props: Record<string, UniformValue>): void {
    let changed = false;
    for (const [key, value] of Object.entries(props)) {
      // Builtin fields (time/resolution/mouse) are engine-managed;
      // postfx/postfx2 are reserved slots outside the shader schema.
      const known =
        key === POSTFX_KEY || key === POSTFX2_KEY || key in (this.shader.uniforms ?? {});
      if (!known) continue;
      if (this.values[key] !== undefined && sameValue(this.values[key], value)) continue;
      this.values[key] = value;
      changed = true;
    }
    if (changed) {
      this.uniformsDirty = true;
      this.renderedStatic = false;
      if (this.backend && (this.paused || !this.visible)) this.renderOnce(this.lastTime, 0);
    }
  }

  play(): void {
    this.paused = false;
  }

  pause(): void {
    this.paused = true;
  }

  destroy(): void {
    removeTicker(this.rafTick);
    unobserveVisibility(this.canvas);
    this.ro?.disconnect();
    if (this.onPointerEnter) this.canvas.removeEventListener('pointerenter', this.onPointerEnter);
    if (this.onPointerMove) removeEventListener('pointermove', this.onPointerMove);
    if (this.onPointerDown) removeEventListener('pointerdown', this.onPointerDown);
    if (this.onPointerUp) {
      removeEventListener('pointerup', this.onPointerUp);
      removeEventListener('pointercancel', this.onPointerUp);
    }
    if (this.scrollAcquired) {
      releaseScroll();
      this.scrollAcquired = false;
    }
    this.backend?.destroy();
    this.mounted = false;
  }
}

function sameValue(a: UniformValue, b: UniformValue): boolean {
  if (typeof a === 'number' || typeof b === 'number') return a === b;
  return a.length === b.length && a.every((v, i) => v === b[i]);
}
