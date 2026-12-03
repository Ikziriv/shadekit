'use client';

import { useEffect, useRef } from 'react';
import {
  ShaderInstance,
  type ShaderDefinition,
  type ShaderOptions,
  type UniformValue,
} from '@ikziriv/core';

export interface ShaderProps extends ShaderOptions {
  shader: ShaderDefinition;
  className?: string;
  style?: React.CSSProperties;
  /** Uniform values; forwarded to updateUniforms() on change. */
  uniforms?: Record<string, UniformValue>;
}

export function Shader({ shader, className, style, uniforms, ...options }: ShaderProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const instanceRef = useRef<ShaderInstance>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const instance = new ShaderInstance(shader, optionsRef.current);
    instance.mount(canvas);
    instanceRef.current = instance;
    return () => {
      instance.destroy();
      instanceRef.current = null;
    };
  }, [shader]);

  useEffect(() => {
    if (uniforms) instanceRef.current?.updateUniforms(uniforms);
  }, [uniforms]);

  useEffect(() => {
    if (options.paused === undefined) return;
    if (options.paused) instanceRef.current?.pause();
    else instanceRef.current?.play();
  }, [options.paused]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ display: 'block', width: '100%', height: '100%', ...style }}
    />
  );
}
