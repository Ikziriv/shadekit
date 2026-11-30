import type { UniformValue } from '@ikziriv/core';

/** A named preset: one engine + a uniform set. Use with `style` on <sk-shader>. */
export interface ShaderStyle {
  shader: string;
  uniforms: Record<string, UniformValue>;
}

type U = Record<string, UniformValue>;
const s = (shader: string, uniforms: U): ShaderStyle => ({ shader, uniforms });

/**
 * Named styles across 20 shader engines.
 * Naming: `<engine>-<name>`; e.g. `<sk-shader style="aurora-crimson">`.
 * `postfx` in uniforms is [grain, vignette, posterize, scanline].
 */
export const styles: Record<string, ShaderStyle> = {
  /* ---------------- aurora (9) ---------------- */
  'aurora-crimson': s('aurora', { speed: 0.35, intensity: 1.0, colors: [0.86, 0.29, 0.39] }),
  'aurora-ice': s('aurora', { speed: 0.3, intensity: 0.95, colors: [0.45, 0.72, 0.95] }),
  'aurora-mint': s('aurora', { speed: 0.35, intensity: 1.0, colors: [0.3, 0.9, 0.7] }),
  'aurora-royal': s('aurora', { speed: 0.3, intensity: 1.05, colors: [0.45, 0.35, 0.85] }),
  'aurora-ember': s('aurora', { speed: 0.45, intensity: 1.1, colors: [0.92, 0.38, 0.2] }),
  'aurora-abyss': s('aurora', { speed: 0.25, intensity: 0.85, colors: [0.15, 0.4, 0.6] }),
  'aurora-gold': s('aurora', { speed: 0.3, intensity: 1.0, colors: [0.9, 0.7, 0.32] }),
  'aurora-rose': s('aurora', { speed: 0.32, intensity: 0.9, colors: [0.88, 0.5, 0.62] }),
  'aurora-mono': s('aurora', { speed: 0.3, intensity: 0.9, colors: [0.8, 0.82, 0.85] }),

  /* ---------------- nebula (9) ---------------- */
  'nebula-violet': s('nebula', { speed: 0.5, scale: 2.6, tint: [0.45, 0.35, 0.75] }),
  'nebula-abyss': s('nebula', { speed: 0.4, scale: 3.0, tint: [0.15, 0.4, 0.65] }),
  'nebula-crimson': s('nebula', { speed: 0.5, scale: 2.6, tint: [0.75, 0.25, 0.35] }),
  'nebula-forest': s('nebula', { speed: 0.4, scale: 2.4, tint: [0.25, 0.55, 0.4] }),
  'nebula-ember': s('nebula', { speed: 0.55, scale: 2.8, tint: [0.85, 0.4, 0.2] }),
  'nebula-ice': s('nebula', { speed: 0.35, scale: 3.2, tint: [0.5, 0.7, 0.9] }),
  'nebula-rose': s('nebula', { speed: 0.45, scale: 2.5, tint: [0.8, 0.45, 0.55] }),
  'nebula-mono': s('nebula', { speed: 0.4, scale: 2.7, tint: [0.55, 0.55, 0.6] }),
  'nebula-gold': s('nebula', { speed: 0.45, scale: 2.6, tint: [0.8, 0.6, 0.3] }),

  /* ---------------- gradient (9) ---------------- */
  'gradient-dusk': s('gradient', {
    speed: 0.4, spread: 0.75,
    colorA: [0.85, 0.3, 0.4], colorB: [0.25, 0.5, 0.85], colorC: [0.5, 0.35, 0.8],
  }),
  'gradient-lagoon': s('gradient', {
    speed: 0.35, spread: 0.8,
    colorA: [0.15, 0.7, 0.65], colorB: [0.2, 0.45, 0.8], colorC: [0.3, 0.85, 0.6],
  }),
  'gradient-sunset': s('gradient', {
    speed: 0.45, spread: 0.75,
    colorA: [0.95, 0.45, 0.25], colorB: [0.85, 0.25, 0.45], colorC: [0.55, 0.3, 0.75],
  }),
  'gradient-mono': s('gradient', {
    speed: 0.3, spread: 0.85,
    colorA: [0.35, 0.35, 0.4], colorB: [0.6, 0.6, 0.65], colorC: [0.2, 0.2, 0.25],
  }),
  'gradient-candy': s('gradient', {
    speed: 0.5, spread: 0.7,
    colorA: [0.9, 0.4, 0.65], colorB: [0.45, 0.55, 0.95], colorC: [0.95, 0.7, 0.4],
  }),
  'gradient-forest': s('gradient', {
    speed: 0.35, spread: 0.8,
    colorA: [0.2, 0.5, 0.35], colorB: [0.45, 0.65, 0.3], colorC: [0.15, 0.4, 0.45],
  }),
  'gradient-arctic': s('gradient', {
    speed: 0.3, spread: 0.85,
    colorA: [0.55, 0.75, 0.95], colorB: [0.75, 0.85, 0.95], colorC: [0.4, 0.55, 0.85],
  }),
  'gradient-wine': s('gradient', {
    speed: 0.4, spread: 0.75,
    colorA: [0.55, 0.2, 0.35], colorB: [0.75, 0.35, 0.3], colorC: [0.4, 0.25, 0.55],
  }),
  'gradient-neon': s('gradient', {
    speed: 0.55, spread: 0.7,
    colorA: [0.3, 0.95, 0.75], colorB: [0.55, 0.35, 0.95], colorC: [0.9, 0.3, 0.55],
  }),

  /* ---------------- plasma (8) ---------------- */
  'plasma-cyan': s('plasma', { speed: 0.6, scale: 7.0, tint: [0.4, 0.85, 1.0] }),
  'plasma-deep': s('plasma', { speed: 0.4, scale: 9.0, tint: [0.5, 0.6, 1.0] }),
  'plasma-lava': s('plasma', { speed: 0.7, scale: 6.0, tint: [1.0, 0.5, 0.3] }),
  'plasma-arctic': s('plasma', { speed: 0.45, scale: 8.0, tint: [0.7, 0.85, 1.0] }),
  'plasma-void': s('plasma', { speed: 0.35, scale: 10.0, tint: [0.6, 0.5, 0.85] }),
  'plasma-candy': s('plasma', { speed: 0.65, scale: 6.5, tint: [1.0, 0.6, 0.85] }),
  'plasma-forest': s('plasma', { speed: 0.5, scale: 7.5, tint: [0.5, 0.85, 0.5] }),
  'plasma-static': s('plasma', { speed: 0.25, scale: 12.0, tint: [0.85, 0.85, 0.85] }),
  'plasma-mono': s('plasma', { speed: 0.4, scale: 8.0, saturation: 0.0 }),

  /* ---------------- grid (8) ---------------- */
  'grid-mint': s('grid', { speed: 1.0, density: 26, radius: 0.28, color: [0.4, 1.0, 0.8] }),
  'grid-fine': s('grid', { speed: 0.8, density: 40, radius: 0.2, color: [0.5, 0.8, 1.0] }),
  'grid-coarse': s('grid', { speed: 1.2, density: 16, radius: 0.35, color: [0.9, 0.7, 0.4] }),
  'grid-crimson': s('grid', { speed: 1.0, density: 26, radius: 0.3, color: [0.9, 0.4, 0.5] }),
  'grid-calm': s('grid', { speed: 0.5, density: 22, radius: 0.25, color: [0.6, 0.7, 0.9] }),
  'grid-dense': s('grid', { speed: 1.1, density: 48, radius: 0.18, color: [0.8, 0.6, 1.0] }),
  'grid-pulse': s('grid', { speed: 1.6, density: 24, radius: 0.32, color: [1.0, 0.6, 0.4] }),
  'grid-drift': s('grid', { speed: 0.6, density: 30, radius: 0.26, color: [0.6, 0.8, 0.9] }),
  'grid-mono': s('grid', { speed: 0.8, density: 30, radius: 0.26, color: [0.75, 0.76, 0.8] }),

  /* ---------------- waves (8) ---------------- */
  'waves-cyan': s('waves', { speed: 0.5, color: [0.3, 0.75, 0.9] }),
  'waves-crimson': s('waves', { speed: 0.5, color: [0.85, 0.3, 0.4] }),
  'waves-mint': s('waves', { speed: 0.4, color: [0.35, 0.85, 0.6] }),
  'waves-gold': s('waves', { speed: 0.45, color: [0.9, 0.7, 0.3] }),
  'waves-violet': s('waves', { speed: 0.5, color: [0.6, 0.4, 0.9] }),
  'waves-mono': s('waves', { speed: 0.4, color: [0.7, 0.72, 0.78] }),
  'waves-slow': s('waves', { speed: 0.25, color: [0.45, 0.6, 0.85] }),
  'waves-fast': s('waves', { speed: 0.8, color: [0.35, 0.8, 0.85] }),

  /* ---------------- ripple (8) ---------------- */
  'ripple-cyan': s('ripple', { speed: 0.6, frequency: 24, color: [0.3, 0.65, 0.85] }),
  'ripple-tight': s('ripple', { speed: 0.7, frequency: 40, color: [0.35, 0.7, 0.9] }),
  'ripple-wide': s('ripple', { speed: 0.5, frequency: 14, color: [0.4, 0.6, 0.9] }),
  'ripple-crimson': s('ripple', { speed: 0.6, frequency: 24, color: [0.85, 0.3, 0.4] }),
  'ripple-mint': s('ripple', { speed: 0.55, frequency: 22, color: [0.3, 0.8, 0.6] }),
  'ripple-gold': s('ripple', { speed: 0.5, frequency: 20, color: [0.85, 0.68, 0.3] }),
  'ripple-slow': s('ripple', { speed: 0.3, frequency: 18, color: [0.5, 0.55, 0.8] }),
  'ripple-mono': s('ripple', { speed: 0.6, frequency: 26, color: [0.65, 0.68, 0.72] }),

  /* ---------------- kaleido (8) ---------------- */
  'kaleido-violet': s('kaleido', { speed: 0.4, segments: 8, color: [0.7, 0.4, 0.8] }),
  'kaleido-hex': s('kaleido', { speed: 0.35, segments: 6, color: [0.45, 0.6, 0.9] }),
  'kaleido-dozen': s('kaleido', { speed: 0.45, segments: 12, color: [0.85, 0.5, 0.6] }),
  'kaleido-ember': s('kaleido', { speed: 0.5, segments: 8, color: [0.9, 0.45, 0.25] }),
  'kaleido-mint': s('kaleido', { speed: 0.4, segments: 10, color: [0.35, 0.8, 0.6] }),
  'kaleido-mono': s('kaleido', { speed: 0.35, segments: 8, color: [0.6, 0.62, 0.68] }),
  'kaleido-spin': s('kaleido', { speed: 0.7, segments: 7, color: [0.6, 0.45, 0.85] }),
  'kaleido-abyss': s('kaleido', { speed: 0.3, segments: 9, color: [0.2, 0.45, 0.7] }),

  /* ---------------- dither (8) ---------------- */
  'dither-violet': s('dither', {
    speed: 0.3, pixels: 4, colorA: [0.05, 0.05, 0.1], colorB: [0.75, 0.5, 0.85],
  }),
  'dither-terminal': s('dither', {
    speed: 0.25, pixels: 3, colorA: [0.02, 0.06, 0.03], colorB: [0.3, 0.85, 0.45],
  }),
  'dither-crimson': s('dither', {
    speed: 0.3, pixels: 4, colorA: [0.06, 0.03, 0.05], colorB: [0.85, 0.3, 0.4],
  }),
  'dither-paper': s('dither', {
    speed: 0.2, pixels: 5, colorA: [0.08, 0.08, 0.1], colorB: [0.85, 0.84, 0.8],
  }),
  'dither-coarse': s('dither', {
    speed: 0.35, pixels: 8, colorA: [0.04, 0.05, 0.09], colorB: [0.5, 0.6, 0.95],
  }),
  'dither-amber': s('dither', {
    speed: 0.3, pixels: 4, colorA: [0.07, 0.05, 0.03], colorB: [0.9, 0.65, 0.25],
  }),
  'dither-fine': s('dither', {
    speed: 0.25, pixels: 2, colorA: [0.03, 0.04, 0.08], colorB: [0.55, 0.7, 0.9],
  }),
  'dither-dusk': s('dither', {
    speed: 0.3, pixels: 4, colorA: [0.05, 0.04, 0.1], colorB: [0.75, 0.45, 0.6],
  }),

  /* ---------------- beams (8) ---------------- */
  'beams-gold': s('beams', { speed: 0.35, rays: 14, color: [0.85, 0.7, 0.4] }),
  'beams-ice': s('beams', { speed: 0.3, rays: 12, color: [0.55, 0.75, 0.95] }),
  'beams-crimson': s('beams', { speed: 0.4, rays: 16, color: [0.85, 0.35, 0.45] }),
  'beams-mint': s('beams', { speed: 0.35, rays: 14, color: [0.4, 0.85, 0.65] }),
  'beams-wide': s('beams', { speed: 0.3, rays: 8, color: [0.7, 0.6, 0.9] }),
  'beams-tight': s('beams', { speed: 0.45, rays: 24, color: [0.6, 0.7, 0.9] }),
  'beams-slow': s('beams', { speed: 0.2, rays: 14, color: [0.8, 0.68, 0.45] }),
  'beams-mono': s('beams', { speed: 0.35, rays: 14, color: [0.68, 0.7, 0.75] }),

  /* ---------------- marble (8) ---------------- */
  'marble-stone': s('marble', { speed: 0.25, scale: 3.0, color: [0.65, 0.6, 0.55] }),
  'marble-onyx': s('marble', { speed: 0.2, scale: 3.5, color: [0.35, 0.35, 0.42] }),
  'marble-rose': s('marble', { speed: 0.28, scale: 3.0, color: [0.8, 0.5, 0.55] }),
  'marble-jade': s('marble', { speed: 0.25, scale: 3.2, color: [0.35, 0.65, 0.5] }),
  'marble-lapis': s('marble', { speed: 0.25, scale: 3.0, color: [0.35, 0.45, 0.75] }),
  'marble-gold': s('marble', { speed: 0.3, scale: 2.8, color: [0.8, 0.65, 0.35] }),
  'marble-fine': s('marble', { speed: 0.25, scale: 5.0, color: [0.6, 0.62, 0.68] }),
  'marble-coarse': s('marble', { speed: 0.3, scale: 2.0, color: [0.7, 0.55, 0.45] }),

  /* ---------------- field (8) ---------------- */
  'field-ice': s('field', { speed: 0.6, color: [0.7, 0.8, 0.95] }),
  'field-warm': s('field', { speed: 0.55, color: [0.95, 0.8, 0.6] }),
  'field-mint': s('field', { speed: 0.6, color: [0.6, 0.9, 0.75] }),
  'field-crimson': s('field', { speed: 0.65, color: [0.9, 0.5, 0.55] }),
  'field-fast': s('field', { speed: 1.1, color: [0.7, 0.8, 0.95] }),
  'field-drift': s('field', { speed: 0.3, color: [0.6, 0.65, 0.8] }),
  'field-violet': s('field', { speed: 0.6, color: [0.75, 0.6, 0.9] }),
  'field-mono': s('field', { speed: 0.5, color: [0.75, 0.76, 0.8] }),

  /* ---------------- voronoi (9) ---------------- */
  'voronoi-frost': s('voronoi', { speed: 0.4, scale: 4.0, color: [0.5, 0.6, 0.9] }),
  'voronoi-ember': s('voronoi', { speed: 0.45, scale: 4.5, color: [0.9, 0.45, 0.3] }),
  'voronoi-violet': s('voronoi', { speed: 0.4, scale: 4.0, color: [0.65, 0.45, 0.9] }),
  'voronoi-jade': s('voronoi', { speed: 0.35, scale: 4.5, color: [0.4, 0.8, 0.6] }),
  'voronoi-dense': s('voronoi', { speed: 0.5, scale: 7.0, color: [0.6, 0.7, 0.95] }),
  'voronoi-neon': s('voronoi', { speed: 0.55, scale: 5.0, color: [0.4, 0.95, 0.9] }),
  'voronoi-slow': s('voronoi', { speed: 0.15, scale: 3.5, color: [0.7, 0.65, 0.8] }),
  'voronoi-ghost': s('voronoi', { speed: 0.3, scale: 4.0, color: [0.45, 0.48, 0.55], postfx: [0.1, 0.35, 0, 0] }),
  'voronoi-mono': s('voronoi', { speed: 0.35, scale: 4.5, color: [0.7, 0.72, 0.78] }),

  /* ---------------- caustics (9) ---------------- */
  'caustics-pool': s('caustics', { speed: 0.5, scale: 1.0, color: [0.35, 0.65, 0.9] }),
  'caustics-deep': s('caustics', { speed: 0.35, scale: 0.8, color: [0.2, 0.45, 0.7], postfx: [0, 0.4, 0, 0] }),
  'caustics-ember': s('caustics', { speed: 0.5, scale: 1.0, color: [0.9, 0.5, 0.25] }),
  'caustics-violet': s('caustics', { speed: 0.45, scale: 1.1, color: [0.6, 0.4, 0.9] }),
  'caustics-calm': s('caustics', { speed: 0.25, scale: 0.7, color: [0.5, 0.6, 0.75] }),
  'caustics-bright': s('caustics', { speed: 0.6, scale: 1.2, color: [0.8, 0.9, 1.0] }),
  'caustics-abyss': s('caustics', { speed: 0.3, scale: 0.9, color: [0.15, 0.3, 0.5], postfx: [0, 0.45, 0, 0] }),
  'caustics-gold': s('caustics', { speed: 0.45, scale: 1.0, color: [0.85, 0.65, 0.3] }),
  'caustics-mono': s('caustics', { speed: 0.4, scale: 1.0, color: [0.7, 0.72, 0.76] }),

  /* ---------------- metaballs (9) ---------------- */
  'metaballs-mercury': s('metaballs', { speed: 0.6, size: 0.02, color: [0.55, 0.6, 0.85] }),
  'metaballs-ember': s('metaballs', { speed: 0.65, size: 0.022, color: [0.9, 0.45, 0.3] }),
  'metaballs-mint': s('metaballs', { speed: 0.6, size: 0.02, color: [0.45, 0.85, 0.65] }),
  'metaballs-violet': s('metaballs', { speed: 0.55, size: 0.024, color: [0.65, 0.45, 0.9] }),
  'metaballs-gold': s('metaballs', { speed: 0.5, size: 0.022, color: [0.85, 0.65, 0.3] }),
  'metaballs-crimson': s('metaballs', { speed: 0.6, size: 0.02, color: [0.9, 0.4, 0.5] }),
  'metaballs-slow': s('metaballs', { speed: 0.25, size: 0.03, color: [0.6, 0.65, 0.8] }),
  'metaballs-ghost': s('metaballs', { speed: 0.5, size: 0.018, color: [0.5, 0.52, 0.58], postfx: [0.12, 0.3, 0, 0] }),
  'metaballs-mono': s('metaballs', { speed: 0.55, size: 0.022, color: [0.72, 0.74, 0.78] }),

  /* ---------------- starfield (9) ---------------- */
  'starfield-blue': s('starfield', { speed: 0.5, density: 14, color: [0.6, 0.7, 0.95] }),
  'starfield-warm': s('starfield', { speed: 0.5, density: 14, color: [0.95, 0.85, 0.65] }),
  'starfield-dense': s('starfield', { speed: 0.55, density: 24, color: [0.8, 0.82, 0.9] }),
  'starfield-fast': s('starfield', { speed: 1.2, density: 14, color: [0.85, 0.88, 0.95] }),
  'starfield-slow': s('starfield', { speed: 0.2, density: 14, color: [0.7, 0.75, 0.9] }),
  'starfield-violet': s('starfield', { speed: 0.5, density: 16, color: [0.7, 0.6, 0.95] }),
  'starfield-ember': s('starfield', { speed: 0.5, density: 14, color: [0.95, 0.6, 0.4] }),
  'starfield-deep': s('starfield', { speed: 0.4, density: 10, color: [0.45, 0.5, 0.7], postfx: [0.05, 0.4, 0, 0] }),
  'starfield-mono': s('starfield', { speed: 0.45, density: 16, color: [0.8, 0.82, 0.85] }),

  /* ---------------- halftone (9) ---------------- */
  'halftone-newsprint': s('halftone', { speed: 0.4, density: 30, color: [0.85, 0.85, 0.88], postfx: [0.08, 0.35, 0, 0] }),
  'halftone-ember': s('halftone', { speed: 0.45, density: 28, color: [0.9, 0.5, 0.3] }),
  'halftone-blue': s('halftone', { speed: 0.4, density: 30, color: [0.5, 0.65, 0.95] }),
  'halftone-dense': s('halftone', { speed: 0.45, density: 48, color: [0.75, 0.78, 0.85] }),
  'halftone-fine': s('halftone', { speed: 0.35, density: 60, color: [0.7, 0.72, 0.8] }),
  'halftone-violet': s('halftone', { speed: 0.4, density: 30, color: [0.65, 0.5, 0.9] }),
  'halftone-mint': s('halftone', { speed: 0.4, density: 32, color: [0.5, 0.85, 0.7] }),
  'halftone-gold': s('halftone', { speed: 0.4, density: 30, color: [0.85, 0.7, 0.35] }),
  'halftone-mono': s('halftone', { speed: 0.35, density: 34, color: [0.75, 0.76, 0.8] }),

  /* ---------------- contour (9) ---------------- */
  'contour-topo': s('contour', { speed: 0.3, scale: 2.5, lines: 14, color: [0.7, 0.72, 0.8] }),
  'contour-abyss': s('contour', { speed: 0.25, scale: 2.2, lines: 12, color: [0.3, 0.5, 0.7] }),
  'contour-ember': s('contour', { speed: 0.3, scale: 2.5, lines: 14, color: [0.9, 0.5, 0.3] }),
  'contour-dense': s('contour', { speed: 0.3, scale: 3.0, lines: 24, color: [0.65, 0.68, 0.78] }),
  'contour-fine': s('contour', { speed: 0.25, scale: 3.5, lines: 30, color: [0.6, 0.63, 0.72] }),
  'contour-violet': s('contour', { speed: 0.3, scale: 2.5, lines: 14, color: [0.65, 0.5, 0.9] }),
  'contour-gold': s('contour', { speed: 0.3, scale: 2.5, lines: 14, color: [0.85, 0.68, 0.35] }),
  'contour-ghost': s('contour', { speed: 0.2, scale: 2.0, lines: 10, color: [0.5, 0.52, 0.58], postfx: [0.1, 0.35, 0, 0] }),
  'contour-mono': s('contour', { speed: 0.28, scale: 2.5, lines: 16, color: [0.72, 0.74, 0.78] }),

  /* ---------------- glitch (9) ---------------- */
  'glitch-signal': s('glitch', { speed: 0.8, intensity: 0.5, scale: 4.0, color: [0.7, 0.75, 0.85] }),
  'glitch-terminal': s('glitch', { speed: 0.9, intensity: 0.55, scale: 5.0, color: [0.4, 0.9, 0.5], postfx: [0.05, 0.2, 0, 0.35] }),
  'glitch-violet': s('glitch', { speed: 0.8, intensity: 0.5, scale: 4.0, color: [0.65, 0.5, 0.9] }),
  'glitch-harsh': s('glitch', { speed: 1.2, intensity: 0.85, scale: 5.0, color: [0.85, 0.85, 0.9] }),
  'glitch-subtle': s('glitch', { speed: 0.5, intensity: 0.25, scale: 3.5, color: [0.65, 0.68, 0.78] }),
  'glitch-ember': s('glitch', { speed: 0.85, intensity: 0.5, scale: 4.0, color: [0.9, 0.5, 0.3] }),
  'glitch-blue': s('glitch', { speed: 0.8, intensity: 0.5, scale: 4.0, color: [0.45, 0.6, 0.95] }),
  'glitch-vhs': s('glitch', { speed: 0.7, intensity: 0.6, scale: 4.0, color: [0.7, 0.72, 0.8], postfx: [0.12, 0.3, 0, 0.6] }),
  'glitch-mono': s('glitch', { speed: 0.7, intensity: 0.4, scale: 4.0, color: [0.72, 0.74, 0.78] }),

  /* ---------------- flowfield (9) ---------------- */
  'flowfield-silk': s('flowfield', { speed: 0.4, scale: 3.0, color: [0.6, 0.62, 0.72] }),
  'flowfield-ember': s('flowfield', { speed: 0.45, scale: 3.0, color: [0.9, 0.5, 0.3] }),
  'flowfield-abyss': s('flowfield', { speed: 0.35, scale: 2.8, color: [0.25, 0.45, 0.65] }),
  'flowfield-violet': s('flowfield', { speed: 0.4, scale: 3.0, color: [0.65, 0.5, 0.9] }),
  'flowfield-mint': s('flowfield', { speed: 0.4, scale: 3.0, color: [0.5, 0.85, 0.7] }),
  'flowfield-gold': s('flowfield', { speed: 0.4, scale: 3.2, color: [0.85, 0.68, 0.35] }),
  'flowfield-calm': s('flowfield', { speed: 0.2, scale: 2.5, color: [0.55, 0.6, 0.7] }),
  'flowfield-ghost': s('flowfield', { speed: 0.3, scale: 3.0, color: [0.5, 0.52, 0.58], postfx: [0.08, 0.3, 0, 0] }),
  'flowfield-mono': s('flowfield', { speed: 0.35, scale: 3.0, color: [0.72, 0.74, 0.78] }),

  /* ---------------- silk (8) ---------------- */
  'silk-mono': s('silk', { speed: 0.35, scale: 2.2, color: [0.65, 0.65, 0.7] }),
  'silk-ember': s('silk', { speed: 0.4, scale: 2.4, color: [0.88, 0.45, 0.3] }),
  'silk-abyss': s('silk', { speed: 0.3, scale: 2.6, color: [0.2, 0.4, 0.65] }),
  'silk-mint': s('silk', { speed: 0.35, scale: 2.2, color: [0.4, 0.8, 0.65] }),
  'silk-rose': s('silk', { speed: 0.35, scale: 2.0, color: [0.85, 0.5, 0.6] }),
  'silk-gold': s('silk', { speed: 0.3, scale: 2.4, color: [0.85, 0.68, 0.35] }),
  'silk-violet': s('silk', { speed: 0.35, scale: 2.3, color: [0.65, 0.5, 0.85] }),
  'silk-ice': s('silk', { speed: 0.28, scale: 2.5, color: [0.55, 0.75, 0.9] }),

  /* ---------------- liquid (8) ---------------- */
  'liquid-chrome': s('liquid', { speed: 0.3, scale: 2.8, color: [0.6, 0.63, 0.7] }),
  'liquid-gold': s('liquid', { speed: 0.3, scale: 2.6, color: [0.85, 0.68, 0.35] }),
  'liquid-ember': s('liquid', { speed: 0.35, scale: 3.0, color: [0.88, 0.4, 0.28] }),
  'liquid-abyss': s('liquid', { speed: 0.25, scale: 3.2, color: [0.2, 0.4, 0.65] }),
  'liquid-mint': s('liquid', { speed: 0.3, scale: 2.8, color: [0.4, 0.8, 0.65] }),
  'liquid-rose': s('liquid', { speed: 0.3, scale: 2.6, color: [0.85, 0.5, 0.6] }),
  'liquid-violet': s('liquid', { speed: 0.3, scale: 2.8, color: [0.65, 0.5, 0.85] }),
  'liquid-slow': s('liquid', { speed: 0.15, scale: 3.0, color: [0.65, 0.68, 0.75] }),

  /* ---------------- moire (8) ---------------- */
  'moire-mono': s('moire', { speed: 0.4, density: 32, color: [0.7, 0.72, 0.78] }),
  'moire-cyan': s('moire', { speed: 0.45, density: 34, color: [0.4, 0.8, 0.9] }),
  'moire-ember': s('moire', { speed: 0.4, density: 30, color: [0.88, 0.5, 0.35] }),
  'moire-violet': s('moire', { speed: 0.4, density: 32, color: [0.65, 0.5, 0.85] }),
  'moire-dense': s('moire', { speed: 0.45, density: 52, color: [0.6, 0.7, 0.9] }),
  'moire-fine': s('moire', { speed: 0.35, density: 44, color: [0.7, 0.72, 0.8] }),
  'moire-slow': s('moire', { speed: 0.2, density: 28, color: [0.6, 0.65, 0.75] }),
  'moire-gold': s('moire', { speed: 0.4, density: 30, color: [0.85, 0.68, 0.35] }),

  /* ---------------- prism (8) ---------------- */
  'prism-mono': s('prism', { speed: 0.35, scale: 3.0, spread: 0.6, color: [0.7, 0.72, 0.78] }),
  'prism-ember': s('prism', { speed: 0.4, scale: 3.0, spread: 1.1, color: [0.85, 0.5, 0.35] }),
  'prism-abyss': s('prism', { speed: 0.3, scale: 3.4, spread: 0.9, color: [0.2, 0.4, 0.65] }),
  'prism-neon': s('prism', { speed: 0.45, scale: 3.0, spread: 1.3, color: [0.4, 0.9, 0.85] }),
  'prism-cyan': s('prism', { speed: 0.4, scale: 3.2, spread: 1.0, color: [0.4, 0.75, 0.9] }),
  'prism-violet': s('prism', { speed: 0.35, scale: 3.0, spread: 1.1, color: [0.65, 0.5, 0.85] }),
  'prism-wide': s('prism', { speed: 0.35, scale: 2.2, spread: 1.5, color: [0.7, 0.7, 0.8] }),
  'prism-tight': s('prism', { speed: 0.4, scale: 4.5, spread: 0.7, color: [0.65, 0.7, 0.85] }),

  /* ---------------- particles (8) ---------------- */
  'particles-mono': s('particles', { speed: 0.4, density: 9, color: [0.72, 0.74, 0.8] }),
  'particles-ember': s('particles', { speed: 0.45, density: 9, color: [0.9, 0.55, 0.35] }),
  'particles-cyan': s('particles', { speed: 0.4, density: 9, color: [0.4, 0.8, 0.9] }),
  'particles-gold': s('particles', { speed: 0.35, density: 8, color: [0.85, 0.7, 0.4] }),
  'particles-dense': s('particles', { speed: 0.4, density: 15, color: [0.65, 0.7, 0.85] }),
  'particles-drift': s('particles', { speed: 0.2, density: 8, color: [0.6, 0.65, 0.75] }),
  'particles-violet': s('particles', { speed: 0.4, density: 9, color: [0.65, 0.55, 0.85] }),
  'particles-fine': s('particles', { speed: 0.35, density: 12, color: [0.7, 0.75, 0.85] }),

  /* ---------------- spiral (8) ---------------- */
  'spiral-mono': s('spiral', { speed: 0.4, arms: 4, color: [0.68, 0.7, 0.76] }),
  'spiral-ember': s('spiral', { speed: 0.45, arms: 4, color: [0.88, 0.45, 0.3] }),
  'spiral-abyss': s('spiral', { speed: 0.3, arms: 5, color: [0.2, 0.4, 0.65] }),
  'spiral-neon': s('spiral', { speed: 0.5, arms: 3, color: [0.4, 0.9, 0.85] }),
  'spiral-violet': s('spiral', { speed: 0.4, arms: 4, color: [0.65, 0.5, 0.85] }),
  'spiral-gold': s('spiral', { speed: 0.35, arms: 4, color: [0.85, 0.68, 0.35] }),
  'spiral-slow': s('spiral', { speed: 0.2, arms: 6, color: [0.6, 0.65, 0.75] }),
  'spiral-tight': s('spiral', { speed: 0.45, arms: 7, color: [0.65, 0.7, 0.85] }),

  /* ---------------- graded (postfx2: hueShift, contrast, brightness, invert) ---------------- */
  'caustics-xray': s('caustics', { speed: 0.4, scale: 1.0, color: [0.5, 0.6, 0.75], postfx2: [0, 0.2, 0, 1] }),
  'voronoi-duotone': s('voronoi', { speed: 0.4, scale: 4.5, color: [0.6, 0.65, 0.8], postfx2: [2.4, 0.3, 0, 0] }),
  'plasma-hue': s('plasma', { speed: 0.5, scale: 7.5, postfx2: [3.14, 0.2, 0, 0] }),
  'grid-invert': s('grid', { speed: 0.9, density: 28, radius: 0.26, postfx2: [0, 0, 0, 1] }),
  'flowfield-duotone': s('flowfield', { speed: 0.35, scale: 3.0, color: [0.65, 0.68, 0.75], postfx2: [2.6, 0.4, 0.05, 0] }),
  'glitch-xray': s('glitch', { speed: 0.8, intensity: 0.5, scale: 4.0, postfx: [0.05, 0.2, 0, 0.4], postfx2: [0, 0.3, 0, 1] }),
};

export const styleCount = Object.keys(styles).length;
export const styleNames = Object.keys(styles);

/** Curated mood collections — importable subsets of the full registry. */
export const styleCollections: Record<string, string[]> = {
  mono: [
    'aurora-mono', 'nebula-mono', 'gradient-mono', 'plasma-mono', 'grid-mono',
    'waves-mono', 'ripple-mono', 'kaleido-mono', 'beams-mono', 'field-mono',
    'voronoi-mono', 'caustics-mono', 'metaballs-mono', 'starfield-mono',
    'halftone-mono', 'contour-mono', 'glitch-mono', 'flowfield-mono',
    'dither-paper', 'marble-onyx',
    'silk-mono', 'liquid-chrome', 'moire-mono', 'prism-mono',
    'particles-mono', 'spiral-mono',
  ],
  ember: [
    'aurora-ember', 'plasma-lava', 'grid-pulse', 'voronoi-ember',
    'caustics-ember', 'metaballs-ember', 'starfield-ember', 'halftone-ember',
    'contour-ember', 'glitch-ember', 'flowfield-ember', 'field-warm',
    'silk-ember', 'liquid-ember', 'moire-ember', 'particles-ember',
    'spiral-ember',
  ],
  abyss: [
    'aurora-abyss', 'nebula-abyss', 'plasma-void', 'caustics-abyss',
    'contour-abyss', 'flowfield-abyss', 'starfield-deep', 'field-drift',
    'beams-slow', 'marble-onyx',
    'silk-abyss', 'liquid-abyss', 'prism-abyss', 'spiral-abyss',
  ],
  neon: [
    'waves-cyan', 'plasma-cyan', 'grid-dense', 'voronoi-neon',
    'glitch-terminal', 'beams-tight', 'field-mint', 'halftone-mint',
    'dither-terminal', 'kaleido-mint',
    'prism-neon', 'spiral-neon', 'moire-cyan', 'particles-cyan',
  ],
};
