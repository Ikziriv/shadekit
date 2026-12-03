import {
  GLSL_VERTEX,
  buildGlslFragment,
  defaultUniformValues,
  layoutUniforms,
  writeUniform,
  type ShaderDefinition,
  type UniformValue,
} from '@ikziriv/core';

interface CompiledProgram {
  program: WebGLProgram;
  layout: ReturnType<typeof layoutUniforms>;
  uniforms: Float32Array<ArrayBuffer>;
}

interface CardEntry {
  canvas: HTMLCanvasElement;
  ctx2d: CanvasRenderingContext2D;
  def: ShaderDefinition;
  values: Record<string, UniformValue>;
  visible: boolean;
  drawnOnce: boolean;
  pointer: { x: number; y: number };
  pointerTarget: { x: number; y: number };
  hover: number;
  hoverTarget: number;
  down: number;
  pulse: { x: number; y: number; strength: number; age: number };
}

export function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`Shader compile failed: ${log}`);
  }
  return shader;
}

/**
 * Renders an entire grid of shader preview cards using ONE shared WebGL2
 * offscreen context and blits each visible card to its lightweight 2D canvas.
 * Avoids browser WebGL context limits (8-16 contexts) so no card ever goes blank.
 */
export class SharedGridRenderer {
  private offscreen: HTMLCanvasElement;
  private gl: WebGL2RenderingContext;
  private vs: WebGLShader;
  private vao: WebGLVertexArrayObject;
  private ubo: WebGLBuffer;
  private uboBytes = 0;
  private programs = new Map<string, CompiledProgram>();
  private cards = new Map<HTMLCanvasElement, CardEntry>();
  private io: IntersectionObserver;
  private raf = 0;
  private lastNow = -1;
  private lastScrollY = typeof scrollY !== 'undefined' ? scrollY : 0;
  private scrollVel = 0;
  private reducedMotion =
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor() {
    this.offscreen = document.createElement('canvas');
    const gl = this.offscreen.getContext('webgl2', {
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
    });
    if (!gl) throw new Error('WebGL2 unavailable');
    this.gl = gl;
    this.vs = compileShader(gl, gl.VERTEX_SHADER, GLSL_VERTEX);
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    this.ubo = gl.createBuffer()!;
    gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo);
    gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.ubo);

    this.io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          const card = this.cards.get(en.target as HTMLCanvasElement);
          if (!card) continue;
          card.visible = en.isIntersecting;
          if (en.isIntersecting) {
            this.ensureRunning();
          }
        }
      },
      { rootMargin: '120px 0px' },
    );

    addEventListener('pointermove', this.onPointerMove, { passive: true });
    addEventListener('pointerdown', this.onPointerDown, { passive: true });
    addEventListener('pointerup', this.onPointerUp, { passive: true });
    addEventListener('pointercancel', this.onPointerUp, { passive: true });
  }

  add(canvas: HTMLCanvasElement, def: ShaderDefinition, presetUniforms: Record<string, UniformValue>): void {
    const ctx2d = canvas.getContext('2d');
    if (!ctx2d) return;
    const values: Record<string, UniformValue> = {
      ...defaultUniformValues(def),
      ...presetUniforms,
    };
    const entry: CardEntry = {
      canvas,
      ctx2d,
      def,
      values,
      visible: false,
      drawnOnce: false,
      pointer: { x: 0.5, y: 0.5 },
      pointerTarget: { x: 0.5, y: 0.5 },
      hover: 0,
      hoverTarget: 0,
      down: 0,
      pulse: { x: 0.5, y: 0.5, strength: 0, age: 10 },
    };
    this.cards.set(canvas, entry);
    this.io.observe(canvas);
  }

  clear(): void {
    this.io.disconnect();
    this.cards.clear();
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  private getProgram(def: ShaderDefinition): CompiledProgram | null {
    const cached = this.programs.get(def.name);
    if (cached) return cached;

    const gl = this.gl;
    try {
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, buildGlslFragment(def));
      const program = gl.createProgram()!;
      gl.attachShader(program, this.vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program);
        return null;
      }
      const block = gl.getUniformBlockIndex(program, 'Params');
      if (block !== gl.INVALID_INDEX) gl.uniformBlockBinding(program, block, 0);
      const layout = layoutUniforms(def);
      const uniforms = new Float32Array(layout.size);
      const compiled: CompiledProgram = { program, layout, uniforms };
      this.programs.set(def.name, compiled);
      return compiled;
    } catch (e) {
      console.warn(`SharedGridRenderer: failed to compile "${def.name}"`, e);
      return null;
    }
  }

  private onPointerMove = (e: PointerEvent): void => {
    for (const card of this.cards.values()) {
      if (!card.visible) continue;
      const rect = card.canvas.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) continue;
      const x = (e.clientX - rect.left) / rect.width;
      const y = 1 - (e.clientY - rect.top) / rect.height;
      const inside = x >= 0 && x <= 1 && y >= 0 && y <= 1;
      card.pointerTarget.x = x;
      card.pointerTarget.y = y;
      card.hoverTarget = inside ? 1 : 0;
    }
    if (this.reducedMotion) this.ensureRunning();
  };

  private onPointerDown = (e: PointerEvent): void => {
    for (const card of this.cards.values()) {
      if (!card.visible) continue;
      const rect = card.canvas.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) continue;
      const x = (e.clientX - rect.left) / rect.width;
      const y = 1 - (e.clientY - rect.top) / rect.height;
      if (x >= 0 && x <= 1 && y >= 0 && y <= 1) {
        card.pulse.x = x;
        card.pulse.y = y;
        card.pulse.age = 0;
        card.down = 1;
        card.hoverTarget = 1;
      }
    }
  };

  private onPointerUp = (): void => {
    for (const card of this.cards.values()) {
      card.down = 0;
    }
  };

  private ensureRunning(): void {
    if (!this.raf) {
      this.lastNow = -1;
      this.raf = requestAnimationFrame(this.frame);
    }
  }

  private frame = (now: number): void => {
    this.raf = 0;
    const time = now * 0.001;
    const dt = this.lastNow < 0 ? 0.016 : Math.min((now - this.lastNow) * 0.001, 0.1);
    this.lastNow = now;

    const vh = Math.max(1, innerHeight || 1);
    const sy = scrollY;
    const dy = sy - this.lastScrollY;
    this.lastScrollY = sy;
    const instVel = dt > 0 ? dy / vh / dt : 0;
    this.scrollVel += (instVel - this.scrollVel) * (1 - Math.exp(-6 * dt));

    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const damp = 1 - Math.exp(-10 * dt);
    const gl = this.gl;
    let anyVisible = false;

    for (const card of this.cards.values()) {
      if (!card.visible) continue;
      anyVisible = true;
      if (this.reducedMotion && card.drawnOnce && card.hoverTarget === 0 && card.pulse.strength < 0.01) {
        continue;
      }

      const rect = card.canvas.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) continue;
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (card.canvas.width !== w || card.canvas.height !== h) {
        card.canvas.width = w;
        card.canvas.height = h;
      }

      const compiled = this.getProgram(card.def);
      if (!compiled) continue;

      if (this.offscreen.width !== w || this.offscreen.height !== h) {
        this.offscreen.width = w;
        this.offscreen.height = h;
      }
      gl.viewport(0, 0, w, h);

      card.pointer.x += (card.pointerTarget.x - card.pointer.x) * damp;
      card.pointer.y += (card.pointerTarget.y - card.pointer.y) * damp;
      card.hover += (card.hoverTarget - card.hover) * damp;
      card.pulse.age += dt;
      card.pulse.strength = Math.exp(-2.2 * card.pulse.age);

      const scrollProg = Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height)));
      const { program, layout, uniforms } = compiled;

      writeUniform(uniforms, layout, 'time', [time, dt, 0, 0]);
      writeUniform(uniforms, layout, 'resolution', [w, h, dpr, 0]);
      writeUniform(uniforms, layout, 'mouse', [
        card.pointer.x,
        card.pointer.y,
        card.pointerTarget.x,
        card.pointerTarget.y,
      ]);
      writeUniform(uniforms, layout, 'pointer', [
        (card.pointerTarget.x - card.pointer.x) * 8,
        (card.pointerTarget.y - card.pointer.y) * 8,
        Math.max(card.hover, card.down),
        card.down,
      ]);
      writeUniform(uniforms, layout, 'pulse', [
        card.pulse.x,
        card.pulse.y,
        card.pulse.strength,
        card.pulse.age,
      ]);
      writeUniform(uniforms, layout, 'scroll', [scrollProg, this.scrollVel, 0, 0]);
      for (const [key, val] of Object.entries(card.values)) {
        writeUniform(uniforms, layout, key, val);
      }

      const bytes = uniforms.byteLength;
      gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo);
      if (bytes > this.uboBytes) {
        gl.bufferData(gl.UNIFORM_BUFFER, bytes, gl.DYNAMIC_DRAW);
        this.uboBytes = bytes;
      }
      gl.bufferSubData(gl.UNIFORM_BUFFER, 0, uniforms);

      gl.useProgram(program);
      gl.bindVertexArray(this.vao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      card.ctx2d.drawImage(this.offscreen, 0, 0, w, h);
      card.drawnOnce = true;
    }

    if (anyVisible && !this.reducedMotion) {
      this.raf = requestAnimationFrame(this.frame);
    }
  };
}
