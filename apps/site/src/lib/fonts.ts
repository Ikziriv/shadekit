/**
 * Font registry for the poster studio. Free fonts are either bundled with the
 * page or live on the system; professional fonts load from Google Fonts on
 * demand; user fonts come from file upload (FontFace). `ensureFont` guarantees
 * the faces are loaded before the renderer is told to use them.
 */
export interface PosterFont {
  id: string;
  label: string;
  tier: 'free' | 'pro' | 'user';
  /** CSS family list, quoted — drops straight into ctx.font. */
  family: string;
  /** Google Fonts css2 URL for lazy tiers. */
  css?: string;
  /** Weights to wait on via document.fonts.load before first draw. */
  weights: number[];
}

const gf = (family: string, weights: string) =>
  `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, '+')}:wght@${weights}&display=swap`;

export const FONTS: PosterFont[] = [
  { id: 'inter', label: 'Inter', tier: 'free', family: '"Inter", system-ui, sans-serif', weights: [400, 800] },
  { id: 'jetbrains', label: 'JetBrains Mono', tier: 'free', family: '"JetBrains Mono", monospace', weights: [400, 500, 600] },
  { id: 'system', label: 'System UI', tier: 'free', family: 'system-ui, sans-serif', weights: [] },
  { id: 'georgia', label: 'Georgia', tier: 'free', family: 'Georgia, "Times New Roman", serif', weights: [] },
  { id: 'space-grotesk', label: 'Space Grotesk', tier: 'pro', family: '"Space Grotesk", "Inter", sans-serif', css: gf('Space Grotesk', '400;700'), weights: [400, 700] },
  { id: 'archivo', label: 'Archivo', tier: 'pro', family: '"Archivo", "Inter", sans-serif', css: gf('Archivo', '400;800'), weights: [400, 800] },
  { id: 'bricolage', label: 'Bricolage Grotesque', tier: 'pro', family: '"Bricolage Grotesque", "Inter", sans-serif', css: gf('Bricolage Grotesque', '400;800'), weights: [400, 800] },
  { id: 'unbounded', label: 'Unbounded', tier: 'pro', family: '"Unbounded", sans-serif', css: gf('Unbounded', '400;800'), weights: [400, 800] },
  { id: 'syne', label: 'Syne', tier: 'pro', family: '"Syne", sans-serif', css: gf('Syne', '400;800'), weights: [400, 800] },
  { id: 'instrument-serif', label: 'Instrument Serif', tier: 'pro', family: '"Instrument Serif", Georgia, serif', css: gf('Instrument Serif', '400'), weights: [400] },
  { id: 'dm-serif', label: 'DM Serif Display', tier: 'pro', family: '"DM Serif Display", Georgia, serif', css: gf('DM Serif Display', '400'), weights: [400] },
  { id: 'playfair', label: 'Playfair Display', tier: 'pro', family: '"Playfair Display", Georgia, serif', css: gf('Playfair Display', '400;800'), weights: [400, 800] },
  { id: 'bebas', label: 'Bebas Neue', tier: 'pro', family: '"Bebas Neue", sans-serif', css: gf('Bebas Neue', '400'), weights: [400] },
  { id: 'outfit', label: 'Outfit', tier: 'pro', family: '"Outfit", "Inter", sans-serif', css: gf('Outfit', '400;800'), weights: [400, 800] },
  { id: 'space-mono', label: 'Space Mono', tier: 'pro', family: '"Space Mono", monospace', css: gf('Space Mono', '400;700'), weights: [400, 700] },
];

const loaded = new Set<string>();

/** Load a font's faces (and stylesheet for lazy tiers) exactly once. */
export async function ensureFont(font: PosterFont): Promise<void> {
  if (loaded.has(font.id)) return;
  if (font.css) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = font.css;
    document.head.appendChild(link);
  }
  await Promise.all(font.weights.map((w) => document.fonts.load(`${w} 40px ${font.family}`)));
  await document.fonts.ready;
  loaded.add(font.id);
}
