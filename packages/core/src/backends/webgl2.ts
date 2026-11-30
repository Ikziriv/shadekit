import type { ShaderDefinition } from '../types.js';
import { GLSL_VERTEX, buildGlslFragment } from '../programs.js';
import type { UniformLayout } from '../uniforms.js';
import type { RenderBackend } from './backend.js';

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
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

export class WebGL2Backend implements RenderBackend {
  readonly kind = 'webgl2' as const;
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram;
  private ubo: WebGLBuffer;
  private vao: WebGLVertexArrayObject;

  constructor(
    canvas: HTMLCanvasElement,
    def: ShaderDefinition,
    layout: UniformLayout,
  ) {
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      desynchronized: true,
      powerPreference: 'high-performance',
    });
    if (!gl) throw new Error('WebGL2 unavailable');
    this.gl = gl;

    const vs = compile(gl, gl.VERTEX_SHADER, GLSL_VERTEX);
    const fs = compile(gl, gl.FRAGMENT_SHADER, buildGlslFragment(def));
    const program = gl.createProgram()!;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(`Program link failed: ${gl.getProgramInfoLog(program)}`);
    }
    this.program = program;

    // Every field is one vec4 slot, so the std140 block is byte-identical
    // to the WGSL uniform buffer — one binding, one bufferSubData a frame.
    const block = gl.getUniformBlockIndex(program, 'Params');
    // A shader that touches no uniforms can have the block optimized out.
    if (block !== gl.INVALID_INDEX) gl.uniformBlockBinding(program, block, 0);
    this.ubo = gl.createBuffer()!;
    gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo);
    gl.bufferData(gl.UNIFORM_BUFFER, layout.size * 4, gl.DYNAMIC_DRAW);
    gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.ubo);

    gl.useProgram(program);
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
  }

  resize(width: number, height: number): void {
    this.gl.viewport(0, 0, width, height);
  }

  writeUniforms(data: Float32Array<ArrayBuffer>): void {
    const gl = this.gl;
    gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo);
    gl.bufferSubData(gl.UNIFORM_BUFFER, 0, data);
  }

  render(): void {
    this.gl.drawArrays(this.gl.TRIANGLES, 0, 3);
  }

  destroy(): void {
    const gl = this.gl;
    // Delete only what this backend owns — loseContext() would poison
    // the canvas for the next instance mounted on it.
    gl.deleteProgram(this.program);
    gl.deleteBuffer(this.ubo);
    gl.deleteVertexArray(this.vao);
  }
}
