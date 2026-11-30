export interface RenderBackend {
  readonly kind: 'webgpu' | 'webgl2';
  resize(width: number, height: number): void;
  /** Uploads the packed vec4-slot uniform data. */
  writeUniforms(data: Float32Array<ArrayBuffer>): void;
  render(): void;
  destroy(): void;
}
