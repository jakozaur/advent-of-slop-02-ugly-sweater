import type { Color, Palette } from './types';

// Bases span the tacky spectrum. Outlines are light or dark extremes, never mid-tones, so that
// grey, brown and pink creatures in red, green and gold costumes stay readable on every base.
export const palettes: Palette[] = [
  { id: 'eggnog', name: 'Radioactive eggnog', order: 10, base: '#0b6b34', accentA: '#ffe14d', accentB: '#ff5a4d', accentC: '#ff7fd0', rib: '#ff3b3b', outline: '#fff8e0', text: '#ffe14d' },
  { id: 'cranberry', name: 'Corporate cranberry', order: 20, base: '#b3122f', accentA: '#5ff2d6', accentB: '#ffffff', accentC: '#0c2466', rib: '#0c2466', outline: '#ffffff', text: '#aaffee' },
  { id: 'custard', name: 'Custard emergency', order: 30, base: '#f2c21a', accentA: '#b0106e', accentB: '#0a7d8c', accentC: '#ffffff', rib: '#b0106e', outline: '#1f0633', text: '#3a0a5e' },
  { id: 'flamingo', name: 'Flamingo incident', order: 40, base: '#f0147f', accentA: '#d8ff3a', accentB: '#16e0ff', accentC: '#ff9a1f', rib: '#0a5c2e', outline: '#1b0540', text: '#12003a' },
  { id: 'bluescreen', name: 'Blue screen of Christmas', order: 50, base: '#1437e0', accentA: '#ff9a1f', accentB: '#ff4fa8', accentC: '#5cff7a', rib: '#ff9a1f', outline: '#ffffff', text: '#ffe600' },
  { id: 'sugarplum', name: 'Sugarplum hangover', order: 60, base: '#5b1a9e', accentA: '#c8ff2e', accentB: '#ff7a1a', accentC: '#16e0d0', rib: '#ff7a1a', outline: '#fff4fb', text: '#c8ff2e' },
  { id: 'cone', name: 'Traffic cone nativity', order: 70, base: '#ff7a00', accentA: '#5a0fa8', accentB: '#fff8e0', accentC: '#7dffe6', rib: '#5a0fa8', outline: '#1a0a3d', text: '#0d1466' },
  { id: 'toothpaste', name: 'Mulled toothpaste', order: 80, base: '#12c9b8', accentA: '#b8004f', accentB: '#5a1a9e', accentC: '#ffe14d', rib: '#b8004f', outline: '#2a0420', text: '#4a0638' },
];

const HEX = /^#[0-9a-f]{6}$/;

function luminance(c: Color): number {
  if (!HEX.test(c)) throw new Error(`palettes: '${c}' is not a lowercase #rrggbb colour`);
  const ch = (i: number): number => {
    const v = parseInt(c.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(1) + 0.7152 * ch(3) + 0.0722 * ch(5);
}

/** WCAG contrast ratio, 1 (same) to 21 (black on white). */
export function contrast(a: Color, b: Color): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

// Minimum contrast against the base: letters must read, the contour must hold, bands must show,
// and neither the filler stitches (accentC) nor the ribbing may melt into the body.
const MIN = { text: 4.5, outline: 3, accentA: 3, accentB: 2, accentC: 1.5, rib: 1.8 } as const;
const ids = new Set<string>();
for (const p of palettes) {
  if (ids.has(p.id)) throw new Error(`palettes: duplicate id '${p.id}'`);
  ids.add(p.id);
  for (const key of ['text', 'outline', 'accentA', 'accentB', 'accentC', 'rib'] as const) {
    const ratio = contrast(p[key], p.base);
    if (ratio < MIN[key]) throw new Error(`palettes: '${p.id}' ${key} ${p[key]} vs base ${p.base} is ${ratio.toFixed(2)}, need >= ${MIN[key]}`);
  }
}
