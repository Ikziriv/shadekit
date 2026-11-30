import type { ShaderDefinition } from '../types.js';
import { WGSL_VERTEX, buildWgslFragment } from '../programs.js';
import type { RenderBackend } from './backend.js';

// Pipelines depend only on shader code + surface format, so they are shared
// across every instance of the same effect and compiled exactly once.
const pipelineCache = new Map<string, Promise<GPURenderPipeline>>();

export class WebGPUBackend implements RenderBackend {
  readonly kind = 'webgpu' as const;
  private ctx!: GPUCanvasContext;
  private pipeline!: GPURenderPipeline;
  private buffer!: GPUBuffer;
  private bindGroup!: GPUBindGroup;

  constructor(
    private device: GPUDevice,
    private def: ShaderDefinition,
    private uniformFloats: number,
  ) {}

  static async create(
    canvas: HTMLCanvasElement,
    device: GPUDevice,
    def: ShaderDefinition,
    uniformFloats: number,
  ): Promise<WebGPUBackend> {
    const ctx = canvas.getContext('webgpu');
    if (!ctx) throw new Error('webgpu canvas context unavailable');
    const backend = new WebGPUBackend(device, def, uniformFloats);
    backend.ctx = ctx;

    const format = navigator.gpu.getPreferredCanvasFormat();
    ctx.configure({
      device,
      format,
      alphaMode: 'premultiplied',
    });

    let promise = pipelineCache.get(def.name);
    if (!promise) {
      const vertex = device.createShaderModule({ code: WGSL_VERTEX });
      const fragment = device.createShaderModule({ code: buildWgslFragment(def) });
      promise = device.createRenderPipelineAsync({
        layout: 'auto',
        vertex: { module: vertex, entryPoint: 'vs_main' },
        fragment: {
          module: fragment,
          entryPoint: 'fs_main',
          targets: [{ format }],
        },
        primitive: { topology: 'triangle-list' },
      });
      promise.catch(() => pipelineCache.delete(def.name));
      pipelineCache.set(def.name, promise);
    }
    backend.pipeline = await promise;

    backend.buffer = device.createBuffer({
      size: Math.max(16, backend.uniformFloats * 4),
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
    backend.bindGroup = device.createBindGroup({
      layout: backend.pipeline.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer: backend.buffer } }],
    });
    return backend;
  }

  resize(_width: number, _height: number): void {
    // Canvas width/height attributes are set by the instance; WebGPU picks
    // them up on the next getCurrentTexture() — no reconfigure needed.
  }

  writeUniforms(data: Float32Array<ArrayBuffer>): void {
    this.device.queue.writeBuffer(this.buffer, 0, data);
  }

  render(): void {
    const encoder = this.device.createCommandEncoder();
    const pass = encoder.beginRenderPass({
      colorAttachments: [
        {
          view: this.ctx.getCurrentTexture().createView(),
          loadOp: 'clear',
          storeOp: 'store',
          clearValue: { r: 0, g: 0, b: 0, a: 1 },
        },
      ],
    });
    pass.setPipeline(this.pipeline);
    pass.setBindGroup(0, this.bindGroup);
    pass.draw(3);
    pass.end();
    this.device.queue.submit([encoder.finish()]);
  }

  destroy(): void {
    this.buffer?.destroy();
    this.ctx?.unconfigure();
  }
}
