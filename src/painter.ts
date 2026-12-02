// Paints yarn colours straight onto the stitch grid: no antialiasing, no quantizing.
// A stitch takes the colour of the last shape that covers its centre.

import type { Color, Motif } from './types';

/** Size of the motif box in motif units. */
export const U = 64;
export const COLS = 64;
export const ROWS = 76;
/** Height of one row in motif units (a stitch is wider than it is tall). */
export const ROW_H = U / ROWS;

/** A colour, or null to unpick stitches back to bare sweater. */
export type Ink = Color | null;
export type Pt = readonly [number, number];

const OUTLINE = 1;

export class Painter {
  private readonly cells = new Uint16Array(COLS * ROWS);
  private readonly table: string[] = ['', 'outline'];
  private readonly ids = new Map<string, number>();

  private idOf(ink: Ink): number {
    if (ink === null) return 0;
    const key = ink.toLowerCase();
    if (!/^#[0-9a-f]{6}$/.test(key)) throw new Error(`Painter: colour must be '#rrggbb', got '${ink}'`);
    let id = this.ids.get(key);
    if (id === undefined) {
      id = this.table.length;
      this.table.push(key);
      this.ids.set(key, id);
    }
    return id;
  }

  private fill(inside: (x: number, y: number) => boolean, ink: Ink): void {
    const id = this.idOf(ink);
    for (let r = 0; r < ROWS; r++) {
      const y = (r + 0.5) * ROW_H;
      for (let c = 0; c < COLS; c++) {
        if (inside(c + 0.5, y)) this.cells[r * COLS + c] = id;
      }
    }
  }

  /** An ellipse centred on (cx, cy). rot turns it clockwise, in radians. */
  ellipse(cx: number, cy: number, rx: number, ry: number, ink: Ink, rot = 0): void {
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    this.fill((x, y) => {
      const dx = x - cx;
      const dy = y - cy;
      const u = (dx * cos + dy * sin) / rx;
      const v = (-dx * sin + dy * cos) / ry;
      return u * u + v * v <= 1;
    }, ink);
  }

  circle(cx: number, cy: number, r: number, ink: Ink): void {
    this.ellipse(cx, cy, r, r, ink);
  }

  /** A rectangle from its top left corner. */
  rect(x: number, y: number, w: number, h: number, ink: Ink): void {
    this.fill((px, py) => px >= x && px < x + w && py >= y && py < y + h, ink);
  }

  /** A filled polygon (even-odd). */
  poly(pts: readonly Pt[], ink: Ink): void {
    if (pts.length < 3) throw new Error(`Painter.poly: needs 3 points or more, got ${pts.length}`);
    this.fill((x, y) => {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i]!;
        const [xj, yj] = pts[j]!;
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      return inside;
    }, ink);
  }

  /** A straight stroke with round ends. Never thinner than one stitch. */
  line(x0: number, y0: number, x1: number, y1: number, width: number, ink: Ink): void {
    this.path(
      [
        [x0, y0],
        [x1, y1],
      ],
      width,
      ink,
    );
  }

  /** A stroke through all the points, with round joins. */
  path(pts: readonly Pt[], width: number, ink: Ink): void {
    if (pts.length < 2) throw new Error(`Painter.path: needs 2 points or more, got ${pts.length}`);
    const half = Math.max(width / 2, 0.55);
    this.fill((x, y) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, ay] = pts[i]!;
        const [bx, by] = pts[i + 1]!;
        const vx = bx - ax;
        const vy = by - ay;
        const len2 = vx * vx + vy * vy;
        const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / len2));
        const dx = x - (ax + t * vx);
        const dy = y - (ay + t * vy);
        if (dx * dx + dy * dy <= half * half) return true;
      }
      return false;
    }, ink);
  }

  /** A curved stroke: a quadratic Bezier from (x0, y0) to (x1, y1), pulled towards (cx, cy). */
  bezier(x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, width: number, ink: Ink): void {
    const pts: Pt[] = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const a = (1 - t) * (1 - t);
      const b = 2 * (1 - t) * t;
      const c = t * t;
      pts.push([a * x0 + b * cx + c * x1, a * y0 + b * cy + c * y1]);
    }
    this.path(pts, width, ink);
  }

  /** Exactly one stitch: the one that contains (x, y). For pupils, nostrils, sparkles. */
  dot(x: number, y: number, ink: Ink): void {
    const c = Math.floor(x);
    const r = Math.floor(y / ROW_H);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return;
    this.cells[r * COLS + c] = this.idOf(ink);
  }

  /** The colour of the stitch that contains (x, y), or null if it is bare. */
  at(x: number, y: number): Ink {
    const c = Math.floor(x);
    const r = Math.floor(y / ROW_H);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return null;
    const id = this.cells[r * COLS + c];
    return id === undefined || id === 0 ? null : this.table[id]!;
  }

  /** The motif, with a one-stitch contour around the figure so that it reads on any sweater. */
  finish(): Motif {
    const out: Motif['cells'] = new Array(COLS * ROWS).fill(null);
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const i = r * COLS + c;
        const id = this.cells[i]!;
        if (id !== 0) {
          out[i] = id === OUTLINE ? 'outline' : this.table[id]!;
          continue;
        }
        const near =
          (c > 0 && this.cells[i - 1] !== 0) ||
          (c < COLS - 1 && this.cells[i + 1] !== 0) ||
          (r > 0 && this.cells[i - COLS] !== 0) ||
          (r < ROWS - 1 && this.cells[i + COLS] !== 0);
        if (near) out[i] = 'outline';
      }
    }
    return { cols: COLS, rows: ROWS, cells: out };
  }
}
