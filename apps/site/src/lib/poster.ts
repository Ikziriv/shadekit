import {
  GLSL_VERTEX,
  buildGlslFragment,
  defaultUniformValues,
  layoutUniforms,
  writeUniform,
  type ShaderDefinition,
  type UniformValue,
} from '@ikziriv/core';
import { compileShader } from './gridRenderer';

export interface PosterText {
  /** Big centered line. */
  headline: string;
  /** Smaller line under the headline. */
  subline: string;
  /** Bottom-left footer. */
  url: string;
  /** Bottom-right footer. */
  credit: string;
}

/** A user-supplied image composited onto the poster, between the shader and the text. */
export interface PosterImageLayer {
  bitmap: ImageBitmap;
  /** 'background' covers the poster under the scrim; 'logo' stamps top-right above it. */
  mode: 'background' | 'logo';
  /** 0..1. */
  opacity: number;
  /** Only applied in 'background' mode — a logo always draws normally. */
  blend: GlobalCompositeOperation;
}

/** Typographic controls for the text overlay. Wordmark + footer stay mono. */
export interface PosterType {
  /** CSS font family list for headline + subline. */
  display: string;
  /** Multiplies the auto-fit text sizes (0.5–1.6). */
  scale: number;
  /** Letter-spacing as a fraction of font size (0 = default, 0.1 ≈ +100 tracking). */
  tracking: number;
  /** Headline line-height multiplier (default 1.08). */
  lineHeight: number;
  /** Vertical anchor of the text block: -1 top, 0 center, +1 bottom. */
  offsetY: number;
}

export const defaultPosterType = (): PosterType => ({
  display: '"Inter", system-ui, sans-serif',
  scale: 1,
  tracking: 0,
  lineHeight: 1.08,
  offsetY: 0,
});

interface CompiledProgram {
  program: WebGLProgram;
  layout: ReturnType<typeof layoutUniforms>;
  uniforms: Float32Array<ArrayBuffer>;
}

/**
 * Renders one shader into an offscreen WebGL2 canvas at exact export pixels,
 * blits it to a public 2D canvas, and draws the poster text overlay on top.
 * The same canvas is the live preview and the PNG/video export surface, so
 * what you see is exactly what ships.
 */
export class PosterRenderer {
  /** Composite canvas — append to the DOM for preview, read back for export. */
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private offscreen: HTMLCanvasElement;
  private gl: WebGL2RenderingContext;
  private vs: WebGLShader;
  private vao: WebGLVertexArrayObject;
  private ubo: WebGLBuffer;
  private uboBytes = 0;
  private programs = new Map<string, CompiledProgram>();
  private def: ShaderDefinition;
  private values: Record<string, UniformValue>;
  private text: PosterText;
  private imageLayer: PosterImageLayer | null = null;
  private type: PosterType = defaultPosterType();
  private raf = 0;
  private t0 = -1;
  private lastNow = -1;
  private recording = false;
  /** True while recordMp4 steps the clock — the live loop must not draw over it. */
  private stepping = false;
  private reducedMotion =
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(def: ShaderDefinition, presetUniforms: Record<string, UniformValue>, text: PosterText) {
    this.def = def;
    this.values = { ...defaultUniformValues(def), ...presetUniforms };
    this.text = text;
    this.canvas = document.createElement('canvas');
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas unavailable');
    this.ctx = ctx;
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
  }

  setStyle(def: ShaderDefinition, presetUniforms: Record<string, UniformValue>): void {
    this.def = def;
    this.values = { ...defaultUniformValues(def), ...presetUniforms };
  }

  setText(text: PosterText): void {
    this.text = text;
    if (this.reducedMotion && !this.raf) this.renderFrame(0, 0);
  }

  /** Attach, replace, or clear (null) the composited image layer. */
  setImageLayer(layer: PosterImageLayer | null): void {
    if (this.imageLayer && this.imageLayer !== layer) this.imageLayer.bitmap.close();
    this.imageLayer = layer;
    if (this.reducedMotion && !this.raf) this.renderFrame(0, 0);
  }

  setType(type: PosterType): void {
    this.type = type;
    if (this.reducedMotion && !this.raf) this.renderFrame(0, 0);
  }

  /** Resize the poster to exact export pixels. */
  resize(width: number, height: number): void {
    this.canvas.width = width;
    this.canvas.height = height;
    this.offscreen.width = width;
    this.offscreen.height = height;
    if (this.reducedMotion) this.renderFrame(0, 0);
  }

  start(): void {
    if (this.raf || this.reducedMotion) return;
    this.raf = requestAnimationFrame(this.loop);
  }

  stop(): void {
    if (!this.raf) return;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.t0 = -1;
  }

  private loop = (now: number): void => {
    this.raf = 0;
    if (this.t0 < 0) this.t0 = now;
    const dt = this.lastNow < 0 ? 1 / 60 : Math.min((now - this.lastNow) * 0.001, 0.1);
    this.lastNow = now;
    if (!this.stepping) this.renderFrame((now - this.t0) * 0.001, dt);
    if (!this.recording || !this.reducedMotion) {
      this.raf = requestAnimationFrame(this.loop);
    }
  };

  /** Render one frame: shader → composite → text overlay. */
  renderFrame(time: number, dt: number): void {
    const compiled = this.getProgram(this.def);
    if (!compiled) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    if (w < 1 || h < 1) return;
    const gl = this.gl;
    const { program, layout, uniforms } = compiled;

    writeUniform(uniforms, layout, 'time', [time, dt, 0, 0]);
    writeUniform(uniforms, layout, 'resolution', [w, h, 1, 0]);
    writeUniform(uniforms, layout, 'mouse', [0.5, 0.5, 0.5, 0.5]);
    writeUniform(uniforms, layout, 'pointer', [0, 0, 0, 0]);
    writeUniform(uniforms, layout, 'pulse', [0.5, 0.5, 0, 10]);
    writeUniform(uniforms, layout, 'scroll', [0, 0, 0, 0]);
    for (const [key, val] of Object.entries(this.values)) {
      writeUniform(uniforms, layout, key, val);
    }

    const bytes = uniforms.byteLength;
    gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo);
    if (bytes > this.uboBytes) {
      gl.bufferData(gl.UNIFORM_BUFFER, bytes, gl.DYNAMIC_DRAW);
      this.uboBytes = bytes;
    }
    gl.bufferSubData(gl.UNIFORM_BUFFER, 0, uniforms);
    gl.viewport(0, 0, w, h);
    gl.useProgram(program);
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    this.ctx.drawImage(this.offscreen, 0, 0, w, h);
    const layer = this.imageLayer;
    if (layer && layer.mode === 'background') this.drawImageCover(layer);
    this.drawOverlay();
    if (layer && layer.mode === 'logo') this.drawImageLogo(layer);
  }

  /** Cover-fit draw over the whole poster, honoring opacity and blend mode. */
  private drawImageCover(layer: PosterImageLayer): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const { bitmap } = layer;
    const s = Math.max(w / bitmap.width, h / bitmap.height);
    const dw = bitmap.width * s;
    const dh = bitmap.height * s;
    ctx.save();
    ctx.globalAlpha = layer.opacity;
    ctx.globalCompositeOperation = layer.blend;
    ctx.drawImage(bitmap, (w - dw) / 2, (h - dh) / 2, dw, dh);
    ctx.restore();
  }

  /** Top-right stamp, sized off the same unit as the wordmark. */
  private drawImageLogo(layer: PosterImageLayer): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const u = Math.min(w, this.canvas.height);
    const pad = u * 0.075;
    const dh = u * 0.085;
    const dw = (layer.bitmap.width / layer.bitmap.height) * dh;
    ctx.save();
    ctx.globalAlpha = layer.opacity;
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = u * 0.006;
    ctx.drawImage(layer.bitmap, w - pad - dw, pad, dw, dh);
    ctx.restore();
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
      console.warn(`PosterRenderer: failed to compile "${def.name}"`, e);
      return null;
    }
  }

  private drawOverlay(): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const u = Math.min(w, h);
    const pad = u * 0.075;

    // Legibility scrims — bottom for the footer, a whisper up top for the wordmark.
    const gh = h * 0.3;
    let g = ctx.createLinearGradient(0, h - gh, 0, h);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = g;
    ctx.fillRect(0, h - gh, w, gh);
    const th = h * 0.16;
    g = ctx.createLinearGradient(0, 0, 0, th);
    g.addColorStop(0, 'rgba(0,0,0,0.35)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, th);

    const ink = '#f4f4f5';
    const dim = 'rgba(244,244,245,0.72)';
    const mute = 'rgba(244,244,245,0.55)';
    const t = this.type;
    const su = u * t.scale;
    const mono = (size: number, weight = 500) => `${weight} ${size}px "JetBrains Mono", monospace`;
    const disp = (size: number, weight = 800) => `${weight} ${size}px ${t.display}`;
    const canSpace = 'letterSpacing' in ctx;
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = u * 0.006;
    ctx.textBaseline = 'alphabetic';

    // Wordmark — top left, matching the site's lowercase mark.
    ctx.textAlign = 'left';
    ctx.font = mono(u * 0.021, 600);
    ctx.fillStyle = dim;
    ctx.fillText('◆ shadekit', pad, pad + u * 0.021);

    // Center stack — headline sized to fit, subline optional. letterSpacing is
    // set before measuring so wrapping accounts for the tracking.
    const headline = this.text.headline.trim();
    const subline = this.text.subline.trim();
    ctx.textAlign = 'center';
    if (headline) {
      let size = su * 0.105;
      ctx.font = disp(size);
      if (canSpace) ctx.letterSpacing = `${t.tracking * size}px`;
      let lines = wrapLines(ctx, headline, w - pad * 2);
      while (size > su * 0.045 && lines.some((l) => ctx.measureText(l).width > w - pad * 2)) {
        size *= 0.94;
        ctx.font = disp(size);
        if (canSpace) ctx.letterSpacing = `${t.tracking * size}px`;
        lines = wrapLines(ctx, headline, w - pad * 2);
      }
      const lineH = size * t.lineHeight;
      const blockH = lines.length * lineH + (subline ? su * 0.052 : 0);
      let y = h / 2 - blockH / 2 + size * 0.82 + t.offsetY * h * 0.3;
      ctx.fillStyle = ink;
      for (const line of lines) {
        ctx.fillText(line, w / 2, y, w - pad * 1.6);
        y += lineH;
      }
      if (subline) {
        ctx.font = disp(su * 0.03, 400);
        if (canSpace) ctx.letterSpacing = `${t.tracking * su * 0.03}px`;
        ctx.fillStyle = dim;
        ctx.fillText(subline, w / 2, y + su * 0.012, w - pad * 1.8);
      }
    } else if (subline) {
      ctx.font = disp(su * 0.034, 400);
      if (canSpace) ctx.letterSpacing = `${t.tracking * su * 0.034}px`;
      ctx.fillStyle = dim;
      ctx.fillText(subline, w / 2, h / 2 + t.offsetY * h * 0.3, w - pad * 1.8);
    }
    if (canSpace) ctx.letterSpacing = '0px';

    // Footer — hairline, url left, credit right.
    const fy = h - pad;
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(pad, fy - u * 0.038, w - pad * 2, Math.max(1, u * 0.0011));
    ctx.shadowBlur = u * 0.006;
    ctx.font = mono(u * 0.02);
    ctx.fillStyle = mute;
    ctx.textAlign = 'left';
    ctx.fillText(this.text.url, pad, fy);
    ctx.textAlign = 'right';
    ctx.fillText(this.text.credit, w - pad, fy);
    ctx.shadowBlur = 0;
  }

  /** One fresh frame → PNG blob at full export pixels. */
  async exportPng(): Promise<Blob> {
    const now = performance.now();
    if (this.t0 < 0) this.t0 = now;
    this.renderFrame((now - this.t0) * 0.001, 1 / 60);
    return new Promise<Blob>((resolve, reject) =>
      this.canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG encode failed'))), 'image/png'),
    );
  }

  /**
   * Offline MP4 encode: steps the shader clock frame by frame and feeds each
   * composited frame to mediabunny's CanvasSource (WebCodecs H.264 inside).
   * Deterministic 30fps regardless of wall-clock speed. Returns null when the
   * platform lacks WebCodecs encoding.
   */
  async recordMp4(seconds: number, fps = 30, onProgress?: (p: number) => void): Promise<Blob | null> {
    if (typeof VideoEncoder === 'undefined') return null;
    const { Output, Mp4OutputFormat, BufferTarget, CanvasSource, QUALITY_HIGH } = await import('mediabunny');
    const source = new CanvasSource(this.canvas, { codec: 'avc', bitrate: QUALITY_HIGH });
    const output = new Output({
      format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
      target: new BufferTarget(),
    });
    output.addVideoTrack(source, { frameRate: fps });
    await output.start();

    this.recording = true;
    this.stepping = true;
    const total = Math.round(seconds * fps);
    const keyEvery = fps * 2;
    try {
      for (let i = 0; i < total; i++) {
        this.renderFrame(i / fps, 1 / fps);
        await source.add(i / fps, 1 / fps, { keyFrame: i % keyEvery === 0 });
        onProgress?.((i + 1) / total);
      }
      await output.finalize();
    } finally {
      this.stepping = false;
      this.recording = false;
    }
    const buffer = (output.target as InstanceType<typeof BufferTarget>).buffer;
    return buffer ? new Blob([buffer], { type: 'video/mp4' }) : null;
  }

  /**
   * Realtime fallback: captureStream + MediaRecorder, picking the best mime
   * the browser offers (mp4 on Safari/Chromium, webm elsewhere).
   */
  recordStream(seconds: number, fps = 30): Promise<{ blob: Blob; ext: 'mp4' | 'webm' }> {
    const mime = [
      'video/mp4;codecs="avc1.42E01E"',
      'video/mp4',
      'video/webm;codecs=vp9',
      'video/webm',
    ].find((m) => MediaRecorder.isTypeSupported(m));
    if (!mime) return Promise.reject(new Error('MediaRecorder cannot encode video here'));
    const stream = this.canvas.captureStream(fps);
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 12_000_000 });
    const chunks: BlobPart[] = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    this.recording = true;
    // Reduced-motion users get a static canvas — force the loop on while a
    // stream records or captureStream has no frames to pull.
    const wasReduced = this.reducedMotion;
    this.reducedMotion = false;
    this.start();
    const finish = () => {
      this.recording = false;
      this.reducedMotion = wasReduced;
    };
    return new Promise((resolve, reject) => {
      rec.onstop = () => {
        finish();
        const blob = new Blob(chunks, { type: mime.split(';')[0] });
        resolve({ blob, ext: mime.includes('mp4') ? 'mp4' : 'webm' });
      };
      rec.onerror = (e) => {
        finish();
        reject(e instanceof ErrorEvent ? e.error : new Error('Recording failed'));
      };
      rec.start(250);
      setTimeout(() => rec.state !== 'inactive' && rec.stop(), seconds * 1000);
    });
  }

  destroy(): void {
    this.stop();
    this.imageLayer?.bitmap.close();
    for (const { program } of this.programs.values()) this.gl.deleteProgram(program);
    this.programs.clear();
  }
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
