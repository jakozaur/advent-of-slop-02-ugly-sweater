// Yarn: colour maths, the seeded generator, and the stitch sprites.
// A stitch is drawn once per colour (a few variants) into a small atlas and then stamped thousands of times.

import type { Color } from './types';

/** Width of a stitch column in canvas pixels. */
export const CW = 8.4;
/** Height of a stitch row: the motif is 64 x 76 stitches and must come out square. */
export const RH = (CW * 64) / 76;
export const VARIANTS = 8;
/** Empty margin around the cell inside a sprite: legs and fibres stick out of their cell. */
export const PAD = 3;
export const SPR_W = Math.ceil(CW) + 2 * PAD;
export const SPR_H = Math.ceil(RH * 1.45) + 2 * PAD;

/** mulberry32: small, fast, good enough for wool. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function channels(hex: Color): [number, number, number] {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) throw new Error(`knit: colour must be '#rrggbb', got '${hex}'`);
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

/** Darker for f < 0 (towards black), lighter for f > 0 (towards a warm white). f in -1..1. */
export function shade(hex: Color, f: number): Color {
  const [r, g, b] = channels(hex);
  const to = f < 0 ? [0, 0, 0] : [255, 250, 240];
  const k = Math.min(1, Math.abs(f));
  const mix = (v: number, t: number): string =>
    Math.round(v + (t - v) * k)
      .toString(16)
      .padStart(2, '0');
  return `#${mix(r, to[0]!)}${mix(g, to[1]!)}${mix(b, to[2]!)}`;
}

/** Perceived lightness, 0..1. */
export function luma(hex: Color): number {
  const [r, g, b] = channels(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

export interface Yarn {
  /** VARIANTS stitches side by side, each SPR_W x SPR_H. */
  img: HTMLCanvasElement;
  /** What shows between stitches. */
  gap: Color;
}

function strand(
  g: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  bow: number,
  width: number,
  color: Color,
  alpha: number,
): void {
  g.globalAlpha = alpha;
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  g.moveTo(x0, y0);
  // The leg bows outwards a little: yarn is a loop, not a stick.
  g.quadraticCurveTo((x0 + x1) / 2 + bow, (y0 + y1) / 2, x1, y1);
  g.stroke();
}

function fibres(g: CanvasRenderingContext2D, rnd: () => number, ox: number, color: Color, count: number): void {
  g.lineWidth = 0.6;
  for (let i = 0; i < count; i++) {
    const x = ox + PAD + rnd() * CW;
    const y = PAD + rnd() * RH * 1.1;
    const a = rnd() * Math.PI * 2;
    const len = 1.5 + rnd() * 4.5;
    g.globalAlpha = 0.2 + rnd() * 0.28;
    g.strokeStyle = shade(color, rnd() < 0.75 ? 0.28 : -0.25);
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(
      x + Math.cos(a + 0.7) * len * 0.6,
      y + Math.sin(a + 0.7) * len * 0.6,
      x + Math.cos(a) * len,
      y + Math.sin(a) * len,
    );
    g.stroke();
  }
}

function knitStitch(g: CanvasRenderingContext2D, rnd: () => number, ox: number, color: Color): void {
  // Restrained variation: dye lot, tension, tilt.
  const tone = (rnd() - 0.5) * 0.09;
  const width = CW * (0.45 + rnd() * 0.05);
  const mid = ox + PAD + CW / 2 + (rnd() - 0.5) * 0.5;
  const top = PAD - RH * 0.04 + (rnd() - 0.5) * 0.5;
  const bottom = PAD + RH * 1.22;
  const dark = shade(color, -0.62);
  for (const s of [-1, 1]) {
    const yarn = shade(color, tone - (s > 0 ? 0.05 : 0));
    const x0 = mid + s * CW * (0.34 + (rnd() - 0.5) * 0.04);
    // The legs cross at the bottom: that is what makes a V and not two sticks.
    const x1 = mid - s * CW * 0.1;
    const bow = s * 1.1;
    // Contact shadow, soft and low.
    strand(g, x0 + 0.4, top + 1.3, x1 + 0.4, bottom + 1.3, bow, width + 1.6, dark, 0.38);
    strand(g, x0 + 0.2, top + 0.7, x1 + 0.2, bottom + 0.7, bow, width + 0.6, dark, 0.55);
    // The yarn, then its shaded underside and a broad matte highlight.
    strand(g, x0, top, x1, bottom, bow, width, yarn, 1);
    strand(g, x0 + s * 0.5, top + 0.5, x1 + s * 0.3, bottom + 0.4, bow, width * 0.55, shade(yarn, -0.22), 0.5);
    strand(g, x0 - 0.5, top - 0.1, x1 - 0.5, bottom - 0.4, bow, width * 0.6, shade(yarn, 0.16), 0.55);
    strand(g, x0 - 0.7, top + 0.2, x1 - 0.7, bottom - 1.2, bow, width * 0.26, shade(yarn, 0.3), 0.3);
    // Plies: two faint twists across the leg.
    g.globalAlpha = 0.2;
    g.strokeStyle = shade(yarn, -0.4);
    g.lineWidth = 0.55;
    for (let k = 0; k < 3; k++) {
      const t = 0.14 + k * 0.24 + rnd() * 0.06;
      const cx = x0 + (x1 - x0) * t + bow * 2 * t * (1 - t);
      const cy = top + (bottom - top) * t;
      g.beginPath();
      g.moveTo(cx - width * 0.42, cy + s * 1.1);
      g.lineTo(cx + width * 0.42, cy - s * 1.1);
      g.stroke();
    }
  }
  fibres(g, rnd, ox, color, 6 + Math.floor(rnd() * 4));
}

function purlStitch(g: CanvasRenderingContext2D, rnd: () => number, ox: number, color: Color): void {
  const tone = (rnd() - 0.5) * 0.09;
  const yarn = shade(color, tone);
  const x = ox + PAD + CW / 2;
  const y = PAD + RH * 0.5 + (rnd() - 0.5) * 0.6;
  const half = CW * 0.42;
  const dark = shade(color, -0.6);
  const bump = (dy: number, width: number, c: Color, alpha: number): void => {
    g.globalAlpha = alpha;
    g.strokeStyle = c;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(x - half, y + 1.2 + dy);
    g.quadraticCurveTo(x, y - 2.2 + dy, x + half, y + 1.2 + dy);
    g.stroke();
  };
  bump(1.2, RH * 0.62, dark, 0.4);
  bump(0, RH * 0.5, yarn, 1);
  bump(-0.6, RH * 0.22, shade(yarn, 0.2), 0.45);
  fibres(g, rnd, ox, color, 3);
}

function atlas(color: Color, draw: (g: CanvasRenderingContext2D, rnd: () => number, ox: number, color: Color) => void, salt: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = SPR_W * VARIANTS;
  canvas.height = SPR_H;
  const g = canvas.getContext('2d');
  if (g === null) throw new Error('knit: no 2d context for the stitch atlas');
  g.lineCap = 'round';
  // Seeded by the colour, not by the sweater: the atlas is shared by every render.
  const rnd = rng(hash(color) + salt);
  for (let v = 0; v < VARIANTS; v++) {
    g.save();
    g.beginPath();
    g.rect(v * SPR_W, 0, SPR_W, SPR_H);
    g.clip();
    draw(g, rnd, v * SPR_W, color);
    g.restore();
  }
  return canvas;
}

const cache = new Map<string, Yarn>();

/**
 * The sprites for a yarn colour: 'knit' is the right side of the fabric (V stitches), 'purl' its back (bumps).
 * Built on first use and kept: there are only so many colours.
 */
export function yarn(color: Color, kind: 'knit' | 'purl' = 'knit'): Yarn {
  const key = kind + color;
  let y = cache.get(key);
  if (y === undefined) {
    y = { img: kind === 'knit' ? atlas(color, knitStitch, 1) : atlas(color, purlStitch, 2), gap: shade(color, -0.58) };
    cache.set(key, y);
  }
  return y;
}
