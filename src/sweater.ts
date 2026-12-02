// The knit renderer: paints a whole flat-lay sweater, stitch by stitch, on a 1400 x 1400 canvas.
// One fabric: the creature, the slogan and the bands are colour changes in the same stitch grid.
// Order: sleeves, inside of the neck, body (over the sleeves), collar, then folds and shadows over everything.

import { buildBands, type Bands } from './bands';
import { GLYPH_H, lineStitches, lineWidth } from './font';
import { CW, PAD, RH, SPR_H, SPR_W, VARIANTS, luma, rng, shade, yarn } from './knit-yarn';
import type { Color, Palette, SweaterSpec } from './types';

interface Pt {
  x: number;
  y: number;
}

const SIZE = 1400;
const CX = SIZE / 2;

// The body panel, in stitches. Rows from the shoulder line down.
const COLS = 96;
const ROWS = 170;
const BX0 = CX - (COLS * CW) / 2;
const BY0 = 126;
const YOKE_ROWS = 25;
const TEXT_TOP = 28;
const MOTIF_COL = 16;
const MOTIF_ROW = 48;
const MOTIF_COLS = 64;
const MOTIF_ROWS = 76;
const TEXT_BOTTOM = 128;
const BAND_ROW = 148;
const BAND_ROWS = 11;
const HEM_ROW = 159;
/** How far the ribbing pulls the hem in, as a share of the width. */
const HEM_PULL = 0.045;
const HEM_Y = BY0 + HEM_ROW * RH;
const BOTTOM_Y = BY0 + ROWS * RH;

// The neck opening: half ellipses around (CX, BY0). The front dips, the back barely.
const NECK_RX = 150;
const NECK_RY = 106;
const COLLAR = 40;
const BACK_RISE = 30;
const BACK_DIP = 9;

const SHOULDER_DROP = 74;

// A sleeve: a strip of rows along an axis. It leaves the shoulder sideways, continuing the shoulder line,
// swings round the armpit (rows fan out from it) and then hangs straight down beside the body.
const SLEEVE = {
  /** Angle of the axis from straight down, at the shoulder and at the cuff. */
  a0: 1.27,
  a1: 0.045,
  /** Radius of the inner edge where it turns round the armpit. */
  pivot: 30,
  w0: 222,
  w1: 170,
  wc: 142,
  /** Rows after the turn, cuff included. */
  hang: 112,
  cuff: 13,
  cols: 30,
  /** Row pitch in the turn, as a share of RH: tighter on the axis, so the outer edge does not gape. */
  crowd: 0.74,
};

const smooth = (t: number): number => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};

interface Frame extends Pt {
  ang: number;
  half: number;
  /** Below 1 where the cuff gathers the stitches. */
  squeeze: number;
}

/** One frame per sleeve row (left sleeve; the right one is its mirror image), plus one to close the cuff. */
const FRAMES: Frame[] = (() => {
  const { a0, a1, pivot, w0, w1, wc, hang, cuff } = SLEEVE;
  const tip = { x: BX0, y: BY0 + SHOULDER_DROP };
  const half0 = w0 / 2;
  const nx = Math.cos(a0);
  const ny = Math.sin(a0);
  // The outer edge passes through the shoulder tip; the pivot sits just inside the body's side.
  const t = (nx * (pivot + w0) - 8) / ny;
  const centre = { x: tip.x - ny * t + nx * (pivot + w0), y: tip.y + nx * t + ny * (pivot + w0) };
  const radius = pivot + half0;
  const out: Frame[] = [];
  // Lead-in, mostly hidden under the body.
  const lead = Math.ceil((t + 50) / RH);
  for (let i = lead; i > 0; i--) {
    out.push({
      x: centre.x - nx * radius + ny * i * RH,
      y: centre.y - ny * radius - nx * i * RH,
      ang: a0,
      half: half0,
      squeeze: 1,
    });
  }
  const turnRows = Math.ceil((radius * (a0 - a1)) / (RH * SLEEVE.crowd));
  for (let j = 0; j <= turnRows; j++) {
    const ang = a0 + ((a1 - a0) * j) / turnRows;
    out.push({ x: centre.x - Math.cos(ang) * radius, y: centre.y - Math.sin(ang) * radius, ang, half: half0, squeeze: 1 });
  }
  let { x, y } = out[out.length - 1]!;
  const main = hang - cuff;
  for (let r = 1; r <= hang; r++) {
    x -= Math.sin(a1) * RH;
    y += Math.cos(a1) * RH;
    const plain = w0 + (w1 - w0) * Math.min(1, r / main);
    // The ribbing gathers the cuff.
    const w = plain + (wc - plain) * smooth((r - main + 1.5) / 3);
    // The last two rows turn the corner of the cuff's end.
    const round = r === hang ? 9 : r === hang - 1 ? 3 : 0;
    out.push({ x, y, ang: a1, half: (w - round) / 2, squeeze: w / plain });
  }
  return out;
})();
const SLEEVE_ROWS = FRAMES.length - 1;
const SLEEVE_MAIN = SLEEVE_ROWS - SLEEVE.cuff;

function closedPath(pts: readonly Pt[]): Path2D {
  const path = new Path2D();
  pts.forEach((p, i) => (i === 0 ? path.moveTo(p.x, p.y) : path.lineTo(p.x, p.y)));
  path.closePath();
  return path;
}

/** A soft-edged stroke without ctx.filter (Safari has none): thin transparent layers, widest first. */
function softLine(ctx: CanvasRenderingContext2D, pts: readonly Pt[], color: string, width: number, alpha: number): void {
  const layers = 7;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha / layers;
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  for (let i = layers; i >= 1; i--) {
    ctx.lineWidth = (width * i) / layers;
    ctx.stroke();
  }
  ctx.restore();
}

function curve(p0: Pt, c: Pt, p1: Pt, n = 14): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = (1 - t) * (1 - t);
    const b = 2 * (1 - t) * t;
    out.push({ x: a * p0.x + b * c.x + t * t * p1.x, y: a * p0.y + b * c.y + t * t * p1.y });
  }
  return out;
}

/**
 * The fuzzy halo: stray fibres leaving a closed outline, in the colour of the yarn they grow from.
 * colors is parallel to pts.
 */
function fuzz(ctx: CanvasRenderingContext2D, pts: readonly Pt[], colors: readonly Color[], rnd: () => number): void {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % pts.length]!;
    area += a.x * b.y - b.x * a.y;
  }
  const out = area > 0 ? 1 : -1;
  const paths = new Map<Color, Path2D>();
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % pts.length]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len === 0) continue;
    const nx = ((b.y - a.y) / len) * out;
    const ny = (-(b.x - a.x) / len) * out;
    const color = colors[i]!;
    // An empty colour marks a stretch that is a seam, not an edge.
    if (color === '') continue;
    let path = paths.get(color);
    if (path === undefined) {
      path = new Path2D();
      paths.set(color, path);
    }
    for (let d = rnd() * 1.6; d < len; d += 0.7 + rnd() * 1.3) {
      const x = a.x + ((b.x - a.x) * d) / len - nx * 1.5;
      const y = a.y + ((b.y - a.y) * d) / len - ny * 1.5;
      const turn = (rnd() - 0.5) * 2.6;
      // Mostly a short nap, now and then a long stray.
      const reach = 2 + rnd() * 4.5 + (rnd() < 0.09 ? 5 + rnd() * 9 : 0);
      const fx = nx * Math.cos(turn) - ny * Math.sin(turn);
      const fy = nx * Math.sin(turn) + ny * Math.cos(turn);
      const kink = (rnd() - 0.5) * reach * 1.3;
      path.moveTo(x, y);
      path.quadraticCurveTo(x + fx * reach * 0.5 - fy * kink, y + fy * reach * 0.5 + fx * kink, x + fx * reach, y + fy * reach);
    }
  }
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = 0.9;
  ctx.globalAlpha = 0.55;
  for (const [color, path] of paths) {
    ctx.strokeStyle = shade(color, luma(color) < 0.25 ? 0.12 : -0.06);
    ctx.stroke(path);
  }
  ctx.restore();
}

/**
 * The nap: loose fibres lying on the fabric, each in the colour of the stitch it grows from, so that
 * colours bleed a little over their neighbours the way wool does.
 */
class Nap {
  private readonly paths = new Map<Color, Path2D>();

  constructor(private readonly rnd: () => number) {}

  /** Maybe grows a hair from a stitch whose top left corner is at (x, y). */
  grow(color: Color, x: number, y: number): void {
    const { rnd } = this;
    if (rnd() > 0.4) return;
    let path = this.paths.get(color);
    if (path === undefined) {
      path = new Path2D();
      this.paths.set(color, path);
    }
    const x0 = x + rnd() * CW;
    const y0 = y + rnd() * RH;
    const a = rnd() * Math.PI * 2;
    const len = 3 + rnd() * rnd() * 11;
    const bend = (rnd() - 0.5) * len * 1.2;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    path.moveTo(x0, y0);
    path.quadraticCurveTo(x0 + dx * len * 0.5 - dy * bend, y0 + dy * len * 0.5 + dx * bend, x0 + dx * len, y0 + dy * len);
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineWidth = 0.85;
    ctx.globalAlpha = 0.4;
    for (const [color, path] of this.paths) {
      ctx.strokeStyle = shade(color, luma(color) > 0.8 ? -0.12 : 0.3);
      ctx.stroke(path);
    }
    ctx.restore();
  }
}

function stamp(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, v: number, x: number, y: number, h = SPR_H): void {
  ctx.drawImage(img, v * SPR_W, 0, SPR_W, SPR_H, x - PAD, y - PAD, SPR_W, h);
}

/** 2 x 2 ribbing: two raised columns, two sunk ones. */
function ribColor(palette: Palette, col: number): Color {
  return ((col + 1) >> 1) & 1 ? palette.rib : shade(palette.rib, -0.3);
}

function slotColors(p: Palette): [Color, Color, Color, Color] {
  return [p.base, p.accentA, p.accentB, p.accentC];
}

function check(spec: SweaterSpec): void {
  const { motif, slogan, palette } = spec;
  if (motif.cols !== MOTIF_COLS || motif.rows !== MOTIF_ROWS)
    throw new Error(`renderSweater: motif must be ${MOTIF_COLS} x ${MOTIF_ROWS} stitches, got ${motif.cols} x ${motif.rows}`);
  if (motif.cells.length !== motif.cols * motif.rows)
    throw new Error(`renderSweater: motif has ${motif.cells.length} cells, expected ${motif.cols * motif.rows}`);
  for (const [where, lines] of [['top', slogan.top] as const, ['bottom', slogan.bottom] as const]) {
    if (lines.length < 1 || lines.length > 2)
      throw new Error(`renderSweater: slogan '${slogan.id}' has ${lines.length} ${where} lines, expected 1 or 2`);
  }
  for (const [key, value] of Object.entries(palette)) {
    if (key === 'id' || key === 'name' || key === 'order') continue;
    if (typeof value !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(value))
      throw new Error(`renderSweater: palette '${palette.id}' ${key} must be '#rrggbb', got '${String(value)}'`);
  }
  if (!Number.isFinite(spec.seed)) throw new Error(`renderSweater: seed must be a number, got '${String(spec.seed)}'`);
}

/** The colour of every body stitch, row-major. */
function bodyGrid(spec: SweaterSpec): Color[] {
  const { motif, slogan, palette } = spec;
  const grid = new Array<Color>(COLS * ROWS).fill(palette.base);
  // Stitches that carry the picture or the words: decoration keeps its distance from them.
  const busy = new Uint8Array(COLS * ROWS);
  const slots = slotColors(palette);

  const band = (bands: Bands, row0: number, rows: number): void => {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < COLS; c++) {
        const i = (row0 + r) * COLS + c;
        grid[i] = slots[bands(c - COLS / 2, r)];
        busy[i] = 1;
      }
    }
  };
  band(buildBands(rng(spec.seed + 101), YOKE_ROWS, 0.45), 0, YOKE_ROWS);
  band(buildBands(rng(spec.seed + 202), BAND_ROWS, 0.45), BAND_ROW, BAND_ROWS);

  // The letters get a dropped shadow in a second yarn, always a darker shade of the ground: under light
  // letters it lifts them, under dark ones it thickens the stroke. (A pale shadow under dark letters
  // filled their counters and thinned them at page size.)
  const shadow = shade(palette.base, luma(palette.text) > luma(palette.base) ? -0.45 : -0.3);
  const text = (lines: string[], row0: number): void => {
    // Room for two lines; a single one sits in the middle of it.
    const first = row0 + (lines.length === 1 ? 5 : 0);
    lines.forEach((line, n) => {
      const col0 = Math.floor((COLS - lineWidth(line)) / 2);
      const row = first + n * (GLYPH_H + 3);
      const stitches = lineStitches(line);
      // A dropped shadow in a darker yarn gives the thin letters some weight.
      for (const [c, r] of stitches) {
        const i = (row + r + 1) * COLS + col0 + c + 1;
        grid[i] = shadow;
        busy[i] = 1;
      }
      for (const [c, r] of stitches) {
        const i = (row + r) * COLS + col0 + c;
        grid[i] = palette.text;
        busy[i] = 1;
      }
    });
  };
  text(slogan.top, TEXT_TOP);
  text(slogan.bottom, TEXT_BOTTOM);

  for (let r = 0; r < MOTIF_ROWS; r++) {
    for (let c = 0; c < MOTIF_COLS; c++) {
      const cell = motif.cells[r * MOTIF_COLS + c] ?? null;
      if (cell === null) continue;
      const i = (MOTIF_ROW + r) * COLS + MOTIF_COL + c;
      grid[i] = cell === 'outline' ? palette.outline : cell.toLowerCase();
      busy[i] = 1;
    }
  }

  // "Lice": single contrast stitches in a lattice over the plain ground, the classic filler.
  const near = (c: number, r: number): boolean => {
    for (let dr = -3; dr <= 3; dr++) {
      for (let dc = -3; dc <= 3; dc++) {
        const cc = c + dc;
        const rr = r + dr;
        if (cc >= 0 && cc < COLS && rr >= 0 && rr < ROWS && busy[rr * COLS + cc] === 1) return true;
      }
    }
    return false;
  };
  for (let r = YOKE_ROWS; r < BAND_ROW; r++) {
    for (let c = 0; c < COLS; c++) {
      const on = (r % 8 === 2 && (c + 2) % 8 === 0) || (r % 8 === 6 && (c + 6) % 8 === 0);
      if (on && !near(c, r)) grid[r * COLS + c] = palette.accentC;
    }
  }

  for (let r = HEM_ROW; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) grid[r * COLS + c] = ribColor(palette, c);
  }
  return grid;
}

function bodyOutline(): Pt[] {
  const hemX = BX0 + (COLS * CW * HEM_PULL) / 2;
  const tipY = BY0 + SHOULDER_DROP;
  // The viewer's left half, from the neck point round to the bottom. The shoulder tip stays sharp:
  // the sleeve's edge carries on from it.
  const left: Pt[] = [
    { x: CX - NECK_RX, y: BY0 },
    ...curve({ x: CX - NECK_RX, y: BY0 }, { x: (CX - NECK_RX + BX0) / 2, y: BY0 + SHOULDER_DROP * 0.42 }, { x: BX0, y: tipY }, 10),
  ];
  // Sides that are not ruled with a ruler.
  for (let y = tipY + 30; y < HEM_Y - 20; y += 30) left.push({ x: BX0 + 2.2 * Math.sin(y * 0.013) * smooth((y - tipY) / 300), y });
  left.push(
    ...curve({ x: BX0, y: HEM_Y - 14 }, { x: BX0 + 1, y: HEM_Y + 1 }, { x: hemX, y: HEM_Y + 9 }, 8),
    ...curve({ x: hemX, y: BOTTOM_Y - 10 }, { x: hemX, y: BOTTOM_Y + 2 }, { x: hemX + 12, y: BOTTOM_Y + 2 }, 6),
  );
  const right = left.map((p) => ({ x: SIZE - p.x, y: p.y })).reverse();
  // The neckline: the lower half of the neck ellipse, from the right neck point to the left one.
  const neck: Pt[] = [];
  for (let i = 1; i < 40; i++) {
    const phi = (Math.PI * i) / 40;
    neck.push({ x: CX + NECK_RX * Math.cos(phi), y: BY0 + NECK_RY * Math.sin(phi) });
  }
  return [...left, ...right, ...neck];
}

/** Where the sleeve's inner edge comes out from under the body. */
const ARMPIT_Y = (() => {
  for (const f of FRAMES) {
    const x = f.x + Math.cos(f.ang) * f.half;
    const y = f.y + Math.sin(f.ang) * f.half;
    if (x < BX0 && y > BY0 + SHOULDER_DROP) return y;
  }
  throw new Error('sweater: the sleeve never leaves the body');
})();

/** The point the left sleeve turns round. */
const PIVOT: Pt = (() => {
  const f = FRAMES.find((g) => g.ang < SLEEVE.a0);
  if (f === undefined) throw new Error('sweater: the sleeve never turns');
  const radius = SLEEVE.pivot + SLEEVE.w0 / 2;
  return { x: f.x + Math.cos(f.ang) * radius, y: f.y + Math.sin(f.ang) * radius };
})();

function drawSleeve(ctx: CanvasRenderingContext2D, spec: SweaterSpec, bands: Bands, mirror: boolean, rnd: () => number): void {
  const { palette } = spec;
  const slots = slotColors(palette);
  const mx = (x: number): number => (mirror ? SIZE - x : x);
  const main = SLEEVE_MAIN;
  const colorAt = (c: number, r: number): Color => (r >= main ? ribColor(palette, c) : slots[bands(c - SLEEVE.cols / 2, r)]);

  const outer: Pt[] = [];
  const inner: Pt[] = [];
  const axis: Pt[] = [];
  const outerColors: Color[] = [];
  const innerColors: Color[] = [];
  FRAMES.forEach((f, r) => {
    const cos = Math.cos(f.ang);
    const sin = Math.sin(f.ang);
    outer.push({ x: mx(f.x - cos * f.half), y: f.y - sin * f.half });
    inner.push({ x: mx(f.x + cos * f.half), y: f.y + sin * f.half });
    axis.push({ x: mx(f.x), y: f.y });
    const row = Math.min(r, SLEEVE_ROWS - 1);
    const reach = Math.floor(f.half / (CW * f.squeeze));
    outerColors.push(colorAt(Math.max(0, SLEEVE.cols / 2 - reach), row));
    innerColors.push(colorAt(Math.min(SLEEVE.cols - 1, SLEEVE.cols / 2 + reach - 1), row));
  });
  const outline = [...outer, ...inner.slice().reverse()];
  const outlineColors = [...outerColors, ...innerColors.slice().reverse()];

  ctx.save();
  ctx.clip(closedPath(outline));
  ctx.fillStyle = shade(palette.base, -0.6);
  ctx.fillRect(0, 0, SIZE, SIZE);
  const nap = new Nap(rnd);
  const frame = (f: Frame): void => {
    const cos = Math.cos(f.ang);
    const sin = Math.sin(f.ang);
    ctx.setTransform(mirror ? -cos : cos, sin, mirror ? sin : -sin, cos, mx(f.x), f.y);
  };
  // What shows between the stitches, then the stitches: the tip of every V has to survive the row below.
  for (let pass = 0; pass < 2; pass++) {
    for (let r = 0; r < SLEEVE_ROWS; r++) {
      const f = FRAMES[r]!;
      const next = FRAMES[r + 1]!;
      const turn = next.ang - f.ang;
      const pitch = Math.hypot(next.x - f.x, next.y - f.y);
      frame(f);
      const step = CW * f.squeeze;
      for (let c = 0; c < SLEEVE.cols; c++) {
        const x = (c - SLEEVE.cols / 2) * step;
        if (x > f.half + 2 || x + step < -f.half - 2) continue;
        const y = yarn(colorAt(c, r));
        // On the outside of the bend the rows fan out: stretch the stitch to keep them closed.
        const stretch = Math.max(1, (pitch + (x + step / 2) * turn) / RH);
        if (pass === 0) {
          ctx.fillStyle = y.gap;
          ctx.fillRect(x - 0.5, -0.5, step + 1, RH * stretch + 1.5);
        } else {
          const v = Math.floor(rnd() * VARIANTS);
          stamp(ctx, y.img, v, x + (rnd() - 0.5) * 0.7, (rnd() - 0.5) * 0.6, SPR_H * stretch);
          // Hairs are drawn later, untransformed: find the stitch on the canvas.
          nap.grow(colorAt(c, r), mx(f.x + x * Math.cos(f.ang)) - (mirror ? CW : 0), f.y + x * Math.sin(f.ang));
        }
      }
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  nap.draw(ctx);

  // A sleeve is a tube: dark towards both edges, darkest in the underarm.
  softLine(ctx, outer, '#000', 80, 0.36);
  softLine(ctx, inner, '#000', 100, 0.5);
  softLine(ctx, axis.map((p) => ({ x: p.x - (mirror ? -1 : 1) * 12, y: p.y - 6 })), '#fff', 70, 0.1);
  softLine(ctx, [{ x: mx(BX0 + 20), y: ARMPIT_Y - 30 }, { x: mx(BX0 - 6), y: ARMPIT_Y + 90 }], '#000', 100, 0.5);
  // Where the ribbing gathers the cuff.
  const cuff = FRAMES[main]!;
  const cc = Math.cos(cuff.ang) * (cuff.half + 6);
  const cs = Math.sin(cuff.ang) * (cuff.half + 6);
  softLine(ctx, [{ x: mx(cuff.x - cc), y: cuff.y - cs }, { x: mx(cuff.x + cc), y: cuff.y + cs }], '#000', 16, 0.42);
  // Creases fanning out from the armpit, where the sleeve was folded down.
  for (let k = 0; k < 4; k++) {
    const ang = SLEEVE.a0 - 0.15 - k * 0.3 - rnd() * 0.12;
    const reach = SLEEVE.pivot + SLEEVE.w0 * (0.35 + rnd() * 0.45);
    const from = { x: mx(PIVOT.x - Math.cos(ang) * (SLEEVE.pivot - 6)), y: PIVOT.y - Math.sin(ang) * (SLEEVE.pivot - 6) };
    const to = { x: mx(PIVOT.x - Math.cos(ang + 0.12) * reach), y: PIVOT.y - Math.sin(ang + 0.12) * reach };
    softLine(ctx, [from, to], '#000', 24, 0.22);
    softLine(ctx, [{ x: from.x, y: from.y - 12 }, { x: to.x, y: to.y - 12 }], '#fff', 18, 0.08);
  }
  ctx.restore();
  fuzz(ctx, outline, outlineColors, rnd);
}

/** A band of ribbing bent round the neck: every column of stitches points from the inner edge to the outer one. */
function ribArc(
  ctx: CanvasRenderingContext2D,
  inner: (phi: number) => Pt,
  outer: (phi: number) => Pt,
  from: number,
  to: number,
  raised: Color,
  rnd: () => number,
): Pt[] {
  const sunk = shade(raised, -0.36);
  const n = 48;
  const edgeIn: Pt[] = [];
  const edgeOut: Pt[] = [];
  let length = 0;
  for (let i = 0; i <= n; i++) {
    const phi = from + ((to - from) * i) / n;
    edgeIn.push(inner(phi));
    edgeOut.push(outer(phi));
    if (i > 0) {
      const a = edgeIn[i - 1]!;
      const b = edgeIn[i]!;
      const c = edgeOut[i - 1]!;
      const d = edgeOut[i]!;
      length += (Math.hypot(b.x - a.x, b.y - a.y) + Math.hypot(d.x - c.x, d.y - c.y)) / 2;
    }
  }
  const outline = [...edgeOut, ...edgeIn.slice().reverse()];
  ctx.save();
  ctx.clip(closedPath(outline));
  ctx.fillStyle = shade(raised, -0.62);
  ctx.fillRect(0, 0, SIZE, SIZE);
  // An even count of columns of about 0.8 of a stitch (ribbing is tight), so that the pattern closes.
  const columns = Math.round(length / (CW * 0.8) / 2) * 2;
  for (let i = 0; i < columns; i++) {
    const phi = from + ((to - from) * (i + 0.5)) / columns;
    const a = inner(phi);
    const b = outer(phi);
    const along = Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2;
    const rows = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / RH) + 1;
    const y = yarn(i % 2 === 0 ? raised : sunk);
    ctx.setTransform(Math.cos(along), Math.sin(along), -Math.sin(along), Math.cos(along), a.x, a.y);
    for (let k = -1; k < rows; k++) stamp(ctx, y.img, Math.floor(rnd() * VARIANTS), -CW / 2, k * RH);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // The band is a roll: dark along both edges, a broad light along the middle.
  softLine(ctx, edgeIn, '#000', 26, 0.5);
  softLine(ctx, edgeOut, '#000', 22, 0.45);
  softLine(ctx, edgeIn.map((p, i) => ({ x: (p.x + edgeOut[i]!.x) / 2, y: (p.y + edgeOut[i]!.y) / 2 })), '#fff', 20, 0.14);
  ctx.restore();
  return outline;
}

/** A woven label, sewn on with four visible stitches. */
function label(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, turn: number, lines: [string, string], thread: Color): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(-w / 2 + 1, -h / 2 + 2, w + 1, h + 1.5);
  ctx.fillStyle = '#f3ecd9';
  ctx.fillRect(-w / 2, -h / 2, w, h);
  // The weave.
  ctx.strokeStyle = 'rgba(120, 100, 70, 0.16)';
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  for (let i = -h / 2 + 1; i < h / 2; i += 1.5) {
    ctx.moveTo(-w / 2, i);
    ctx.lineTo(w / 2, i);
  }
  ctx.stroke();
  ctx.fillStyle = '#2a2420';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${Math.round(h * 0.36)}px system-ui, sans-serif`;
  ctx.fillText(lines[0], 0, -h * 0.15);
  ctx.font = `700 ${Math.round(h * 0.2)}px system-ui, sans-serif`;
  ctx.fillText(lines[1], 0, h * 0.24);
  ctx.strokeStyle = thread;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const px = (sx * w) / 2;
      const py = (sy * h) / 2;
      ctx.moveTo(px - sx * 4, py - sy * 4);
      ctx.lineTo(px + sx * 2, py + sy * 2);
    }
  }
  ctx.stroke();
  ctx.restore();
}

function drawNeckInside(ctx: CanvasRenderingContext2D, palette: Palette, rnd: () => number): void {
  // The back of the sweater, seen through the neck: the wrong side of the fabric, in shadow.
  const hole: Pt[] = [];
  for (let i = 0; i <= 40; i++) {
    const phi = (Math.PI * i) / 40;
    hole.push({ x: CX + NECK_RX * Math.cos(phi), y: BY0 + NECK_RY * Math.sin(phi) });
  }
  for (let i = 40; i >= 0; i--) {
    const phi = (Math.PI * i) / 40;
    hole.push({ x: CX + NECK_RX * Math.cos(phi), y: BY0 - BACK_RISE * Math.sin(phi) });
  }
  const inside = shade(palette.base, -0.3);
  const y = yarn(inside, 'purl');
  ctx.save();
  ctx.clip(closedPath(hole));
  ctx.fillStyle = y.gap;
  ctx.fillRect(0, 0, SIZE, SIZE);
  for (let r = -5; r * RH < NECK_RY; r++) {
    for (let c = -19; c < 19; c++) {
      stamp(ctx, y.img, Math.floor(rnd() * VARIANTS), CX + c * CW + (rnd() - 0.5) * 0.6, BY0 + r * RH + (rnd() - 0.5) * 0.6);
    }
  }
  const shadow = ctx.createLinearGradient(0, BY0 - BACK_RISE, 0, BY0 + NECK_RY);
  shadow.addColorStop(0, 'rgba(0, 0, 0, 0.2)');
  shadow.addColorStop(1, 'rgba(0, 0, 0, 0.62)');
  ctx.fillStyle = shadow;
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.restore();
}

function drawBody(ctx: CanvasRenderingContext2D, spec: SweaterSpec, rnd: () => number): void {
  const { palette } = spec;
  const grid = bodyGrid(spec);
  const outline = bodyOutline();
  // Slow waves through the whole panel: hand knitting is never square.
  const ph = [rnd() * 6.3, rnd() * 6.3, rnd() * 6.3, rnd() * 6.3];
  const place = (c: number, r: number): [number, number] => {
    let x = BX0 + c * CW + 1.4 * Math.sin(r * 0.083 + ph[0]!) * Math.sin(c * 0.047 + ph[1]!);
    const y = BY0 + r * RH + 1.7 * Math.sin(c * 0.071 + r * 0.019 + ph[2]!) + 0.7 * Math.sin(c * 0.23 + ph[3]!);
    // The ribbing pulls the hem in, stitches and all.
    const k = 1 - HEM_PULL * smooth((r - HEM_ROW + 2) / 3);
    x = CX + (x + CW / 2 - CX) * k - CW / 2;
    return [x, y];
  };

  const nap = new Nap(rnd);
  ctx.save();
  ctx.clip(closedPath(outline));
  ctx.fillStyle = shade(palette.base, -0.6);
  ctx.fillRect(0, 0, SIZE, SIZE);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const [x, y] = place(c, r);
      ctx.fillStyle = yarn(grid[r * COLS + c]!).gap;
      ctx.fillRect(x - 0.6, y - 0.6, CW + 1.2, RH + 1.2);
    }
  }
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const [x, y] = place(c, r);
      const v = Math.floor(rnd() * VARIANTS);
      stamp(ctx, yarn(grid[r * COLS + c]!).img, v, x + (rnd() - 0.5) * 0.7, y + (rnd() - 0.5) * 0.6);
      nap.grow(grid[r * COLS + c]!, x, y);
    }
  }
  nap.draw(ctx);
  // Dye lots: whole rows a touch lighter or darker.
  let drift = 0;
  for (let r = 0; r < ROWS; r++) {
    drift = drift * 0.8 + (rnd() - 0.5) * 0.07;
    ctx.fillStyle = drift > 0 ? `rgba(255, 250, 240, ${drift.toFixed(3)})` : `rgba(0, 0, 0, ${(-drift).toFixed(3)})`;
    ctx.fillRect(BX0 - 4, BY0 + r * RH, COLS * CW + 8, RH);
  }

  // Roundness: the panel falls away towards its free edges (not towards the armhole seams).
  for (const sx of [-1, 1]) {
    const x = CX + (sx * COLS * CW) / 2;
    softLine(ctx, [{ x, y: ARMPIT_Y + 30 }, { x, y: BOTTOM_Y }], '#000', 130, 0.42);
    softLine(ctx, [{ x: CX + sx * NECK_RX, y: BY0 - 4 }, { x, y: BY0 + SHOULDER_DROP - 4 }], '#000', 50, 0.3);
  }
  softLine(ctx, [{ x: CX - 120, y: BY0 + 200 }, { x: CX - 140, y: HEM_Y - 80 }], '#fff', 300, 0.07);
  // The ribbing bites in at the top of the hem.
  softLine(ctx, [{ x: BX0 - 10, y: HEM_Y + 1 }, { x: SIZE - BX0 + 10, y: HEM_Y + 1 }], '#000', 15, 0.42);
  softLine(ctx, [{ x: BX0, y: BOTTOM_Y + 4 }, { x: SIZE - BX0, y: BOTTOM_Y + 4 }], '#000', 26, 0.3);
  // The collar sits on top and shades the fabric under it.
  const under: Pt[] = [];
  for (let i = 0; i <= 40; i++) {
    const phi = (Math.PI * i) / 40;
    under.push({ x: CX + (NECK_RX + 2) * Math.cos(phi), y: BY0 + (NECK_RY + 2) * Math.sin(phi) });
  }
  softLine(ctx, under, '#000', 30, 0.5);
  // Armhole seams: a narrow groove from the shoulder tip to the armpit, and the underarm in shadow.
  for (const sx of [-1, 1]) {
    const x = CX + sx * ((COLS * CW) / 2 - 1);
    softLine(ctx, [{ x, y: BY0 + SHOULDER_DROP }, { x, y: ARMPIT_Y }], '#000', 12, 0.5);
    softLine(ctx, [{ x, y: ARMPIT_Y - 20 }, { x, y: ARMPIT_Y + 120 }], '#000', 110, 0.3);
  }
  ctx.restore();

  const colors = outline.map((p) => {
    const r = Math.max(0, Math.min(ROWS - 1, Math.floor((p.y - BY0) / RH)));
    const c = Math.max(0, Math.min(COLS - 1, Math.floor((p.x - BX0) / CW)));
    const seam = Math.abs(p.x - CX) > (COLS * CW) / 2 - 6 && p.y > BY0 + SHOULDER_DROP + 3 && p.y < ARMPIT_Y;
    return seam ? '' : grid[r * COLS + c]!;
  });
  fuzz(ctx, outline, colors, rnd);
}

/** Fuzz colours for a ribArc outline (outer edge, then inner edge reversed): the two ends are seams, not edges. */
function collarFuzz(outline: readonly Pt[], color: Color): Color[] {
  const half = outline.length / 2;
  return outline.map((_, i) => (i === half - 1 || i === outline.length - 1 ? '' : color));
}

function drawCollar(ctx: CanvasRenderingContext2D, palette: Palette, front: boolean, rnd: () => number): void {
  const inRx = NECK_RX - COLLAR;
  if (front) {
    const outline = ribArc(
      ctx,
      (phi) => ({ x: CX + inRx * Math.cos(phi), y: BY0 + (NECK_RY - COLLAR) * Math.sin(phi) }),
      (phi) => ({ x: CX + (NECK_RX + 3) * Math.cos(phi), y: BY0 + (NECK_RY + 3) * Math.sin(phi) }),
      -0.16,
      Math.PI + 0.16,
      palette.rib,
      rnd,
    );
    fuzz(ctx, outline, collarFuzz(outline, palette.rib), rnd);
  } else {
    // The back of the collar, seen from inside: same ribbing, in the shade.
    const color = shade(palette.rib, -0.22);
    const outline = ribArc(
      ctx,
      (phi) => ({ x: CX + inRx * Math.cos(phi), y: BY0 - BACK_DIP * Math.sin(phi) }),
      (phi) => ({ x: CX + (NECK_RX + 3) * Math.cos(phi), y: BY0 + (BACK_RISE + 3) * Math.sin(phi) }),
      Math.PI,
      2 * Math.PI,
      color,
      rnd,
    );
    fuzz(ctx, outline, collarFuzz(outline, color), rnd);
  }
}

/** Broad shading over the finished knitting: the garment was folded once, and lies a little rumpled. */
function drawFolds(ctx: CanvasRenderingContext2D, rnd: () => number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  const fold = (pts: Pt[], width: number, depth: number): void => {
    softLine(ctx, pts, '#000', width, depth);
    softLine(ctx, pts.map((p) => ({ x: p.x - width * 0.3, y: p.y - width * 0.6 })), '#fff', width * 1.3, depth * 0.4);
  };
  // Drag lines from both underarms towards the belly.
  for (const s of [-1, 1]) {
    const x0 = CX + s * (COLS * CW * 0.5 - 20);
    const y0 = ARMPIT_Y + 30 + rnd() * 60;
    const x1 = CX + s * (40 + rnd() * 120);
    const y1 = y0 + 330 + rnd() * 160;
    fold(curve({ x: x0, y: y0 }, { x: (x0 + x1) / 2 + s * 40, y: (y0 + y1) / 2 + 60 }, { x: x1, y: y1 }), 60, 0.2);
  }
  // The crease of having been folded in half in a drawer.
  const yc = BY0 + ROWS * RH * (0.5 + rnd() * 0.1);
  fold(curve({ x: BX0 - 20, y: yc + 8 }, { x: CX + (rnd() - 0.5) * 200, y: yc - 14 }, { x: SIZE - BX0 + 20, y: yc + 10 }), 34, 0.17);
  // One more wrinkle, wherever.
  const wx = CX + (rnd() - 0.5) * 400;
  const wy = BY0 + 780 + rnd() * 260;
  fold(curve({ x: wx - 150, y: wy - 20 }, { x: wx, y: wy + 40 }, { x: wx + 170, y: wy - 30 }), 44, 0.13);
  // Light from the top left.
  const light = ctx.createLinearGradient(200, 100, 1200, 1300);
  light.addColorStop(0, 'rgba(255, 250, 235, 0.08)');
  light.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
  light.addColorStop(1, 'rgba(0, 0, 0, 0.16)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.restore();
}

export function renderSweater(canvas: HTMLCanvasElement, spec: SweaterSpec): void {
  check(spec);
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  if (ctx === null) throw new Error('renderSweater: no 2d context');
  const { palette } = spec;
  const rnd = rng(spec.seed + 1);

  // Both sleeves share their bands, as on a real sweater; the stitches differ.
  const sleeveBands = buildBands(rng(spec.seed + 303), SLEEVE_MAIN, 0.62);
  drawSleeve(ctx, spec, sleeveBands, false, rnd);
  drawSleeve(ctx, spec, sleeveBands, true, rnd);
  drawNeckInside(ctx, palette, rnd);
  drawCollar(ctx, palette, false, rnd);
  // Sewn on after the back of the collar, so that the collar's fuzz does not lie across the label.
  label(ctx, CX, BY0 + BACK_DIP + 17, 66, 36, 0.03, ['XXL', '100% REGRET'], '#c9c2ae');
  drawBody(ctx, spec, rnd);
  drawCollar(ctx, palette, true, rnd);
  label(ctx, BX0 + 118, HEM_Y + 40, 92, 40, -0.05, ['HAND WASH', 'OR JUST BURN IT'], '#f3ecd9');
  drawFolds(ctx, rnd);

  // A soft shadow on whatever the page puts underneath.
  ctx.save();
  ctx.globalCompositeOperation = 'destination-over';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 12;
  ctx.drawImage(canvas, 0, 0);
  ctx.restore();
}
