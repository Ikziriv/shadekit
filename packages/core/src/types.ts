/** Scalar/vector uniform value; stored one vec4 slot per field. */
export type UniformValue = number | readonly number[];

export interface UniformDef {
  /** Component count actually used (1..4); slot is always vec4. */
  size: 1 | 2 | 3 | 4;
  default: UniformValue;
}

export interface ShaderDefinition {
  /** Unique name; used for the shared pipeline cache. */
  name: string;
  /**
   * WGSL fragment body + helpers. Must define
   * `@fragment fn fs_main(in: VertexOutput) -> @location(0) vec4f`.
   * Access uniforms via `uni.time`, `uni.resolution`, `uni.mouse`,
   * `uni.pointer`, `uni.pulse`, `uni.scroll`, and `uni.<name>` for
   * each key in `uniforms` (all vec4f slots).
   *
   * mouse:   xy smoothed pointer uv, zw raw target.
   * pointer: xy pointer velocity (~uv/s), z hover 0..1, w pressed 0/1.
   * pulse:   xy last press uv, z strength decaying 1→0, w press age (s).
   * scroll:  x element progress through viewport 0..1, y scroll velocity
   *          (viewport-heights/s, damped).
   */
  wgsl: string;
  /**
   * GLSL ES 3.00 fragment body + helpers. Must define `void main()`
   * writing `o_color`. Uniforms are `u_time`, `u_resolution`,
   * `u_mouse`, `u_pointer`, `u_pulse`, `u_scroll`, and `u_<name>`
   * (all vec4, same packing as WGSL).
   */
  glsl: string;
  uniforms?: Record<string, UniformDef>;
}

export type BackendKind = 'webgpu' | 'webgl2';

export interface ShaderOptions {
  /** 'auto' prefers WebGPU and falls back to WebGL2. */
  backend?: 'auto' | BackendKind;
  /** Upper bound for devicePixelRatio. Default 2. */
  maxDpr?: number;
  /**
   * Track the pointer (window-level) and feed `mouse`, `pointer`
   * (velocity/hover/pressed) and `pulse` (press ring) builtins.
   */
  pointer?: boolean;
  /** Start paused (renders one frame). */
  paused?: boolean;
  /** Under prefers-reduced-motion, render one frame then pause. Default true. */
  respectReducedMotion?: boolean;
  /** Frame-budget (ms) that triggers adaptive DPR reduction. Default 17. */
  frameBudget?: number;
  onError?: (error: unknown) => void;
}
