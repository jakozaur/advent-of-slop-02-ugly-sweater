import { ROW_H, type Ink, type Painter, type Pt } from '../painter';
import type { Costume, Rig } from '../types';

const PAPER = '#ff4fa8';
const SPOT = '#ffe14a';
const RIBBON = '#1f6fff';
const RIBBON_DARK = '#0b3fb0';
const TAPE = '#f4f7fb';
const TAPE_EDGE = '#9fb0c4';
const CARD = '#b98a4e';
const TAG = '#fff8e0';
const RED = '#e3212f';
const BLACK = '#17171c';

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

/** Remembers the stitches for which keep() is true, so that they can be put back over the wrapping. */
function remember(p: Painter, x0: number, y0: number, x1: number, y1: number, keep: (x: number, y: number) => boolean): () => void {
  const saved: [number, number, Ink][] = [];
  for (let y = Math.floor(y0 / ROW_H) * ROW_H + ROW_H / 2; y <= y1; y += ROW_H) {
    for (let x = Math.floor(x0) + 0.5; x <= x1; x += 1) {
      if (keep(x, y)) saved.push([x, y, p.at(x, y)]);
    }
  }
  return () => {
    for (const [x, y, ink] of saved) p.dot(x, y, ink);
  };
}

/** The box around the torso, shared by wear() and top(). */
function box(rig: Rig): { l: number; r: number; t: number; b: number } {
  const { torso, chin, feet } = rig;
  const b = clamp(torso.y + torso.h / 2 + 0.5, 14, Math.min(feet.y - 1, 62));
  const t = Math.min(Math.max(torso.y - torso.h / 2, chin.y + 0.5), b - 10);
  return { l: Math.max(torso.x - torso.w / 2 - 2.5, 1.5), r: Math.min(torso.x + torso.w / 2 + 2.5, 62.5), t, b };
}

const present: Costume = {
  id: 'present',
  name: 'Badly wrapped present',
  order: 40,
  wear(p: Painter, rig: Rig): void {
    const { l, r, t, b } = box(rig);
    const cx = (l + r) / 2;
    const cy = (t + b) / 2;
    const tear = Math.min(6, (r - l) * 0.25, (b - t) * 0.3);
    // Torn corners (top left, bottom right) and hand holes show whatever was there before the wrapping.
    const { handL, handR } = rig;
    const unwrap = remember(p, l, t, r, b, (x, y) => {
      if (x - l + (y - t) < tear) return true;
      if (r - x + (b - y) < tear * 0.8) return true;
      return [handL, handR].some((hd) => (x - hd.x) ** 2 + (y - hd.y) ** 2 < 2.1 * 2.1);
    });

    p.rect(l, t, r - l, b - t, PAPER);
    // Loud spots, on a staggered grid anchored to the box.
    let row = 0;
    for (let y = t + 2; y < b - 0.8; y += 3.4, row++) {
      for (let x = l + 1.6 + (row % 2) * 2.2; x < r - 0.8; x += 4.4) p.circle(x, y, 1, SPOT);
    }
    // Ribbon cross: the vertical band is off centre and the horizontal one slopes.
    const vx = cx - (r - l) * 0.08;
    p.rect(vx - 1.6, t, 3.2, b - t, RIBBON);
    p.poly(
      [
        [l, cy - 2.4],
        [r, cy - 0.4],
        [r, cy + 2.6],
        [l, cy + 0.6],
      ],
      RIBBON,
    );
    p.rect(vx - 1.6, cy - 1.6, 3.2, 3.2, RIBBON_DARK);
    // Sticky tape, far too much of it: long off-white strips slapped on at angles, each with a dark cut end.
    const tapes: [number, number, number, number][] = [
      [0.76, 0.2, 7, -1.2],
      [0.26, 0.82, 7, 1.2],
    ];
    for (const [fx, fy, dx, dy] of tapes) {
      const ax = clamp(l + (r - l) * fx, l + 4, r - 4);
      const ay = clamp(t + (b - t) * fy, t + 2, b - 2);
      p.poly(
        [
          [ax - dx / 2, ay - dy / 2 - 1.1],
          [ax + dx / 2, ay + dy / 2 - 1.1],
          [ax + dx / 2, ay + dy / 2 + 1.1],
          [ax - dx / 2, ay - dy / 2 + 1.1],
        ],
        TAPE,
      );
      p.rect(ax + dx / 2 - 1, ay + dy / 2 - 1.1, 1, 2.2, TAPE_EDGE);
    }
    // Cardboard along the tears, then the creature back through the holes.
    p.line(l + tear, t, l, t + tear, 1.2, CARD);
    p.line(r - tear * 0.8, b - 0.4, r - 0.4, b - tear * 0.8, 1.2, CARD);
    unwrap();
  },
  top(p: Painter, rig: Rig): void {
    const { crown, face, headgear } = rig;
    const { r, t, b } = box(rig);

    // Gift tag on a string from the ribbon, hanging off the right edge of the box.
    const tx = Math.min(r + 0.5, 59.5);
    const ty = clamp((t + b) / 2 + 5, 6, 58);
    p.line(tx - 3.5, ty - 5, tx, ty - 2.5, 0.7, BLACK);
    p.poly(
      [
        [tx - 1.2, ty - 3.4],
        [tx + 1.6, ty - 3],
        [tx + 3, ty - 1.2],
        [tx + 2, ty + 3.8],
        [tx - 2.8, ty + 3],
      ],
      TAG,
    );
    p.dot(tx + 0.3, ty - 1.8, BLACK);
    p.line(tx - 1.4, ty + 0.6, tx + 1.2, ty + 1, 0.6, RED);
    p.line(tx - 1.4, ty + 2.2, tx + 0.2, ty + 2.4, 0.6, RED);

    // The bow: oversized and lopsided. One fat loop standing up, one small loop sagging, tails askew.
    const crowded = headgear === 'top-ears' || headgear === 'antennae' || headgear === 'eyestalks';
    const s = clamp(crown.w * 0.5, 4.5, 8) * (crowded || headgear === 'side-ears' ? 0.75 : 1);
    const rot = crown.tilt - 0.18;
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    // Nothing of the bow may come lower than the top of the face box.
    const floor = Math.min(face.y - face.h / 2 - 0.5, crown.y + 1.5);
    const at = (dx: number, dy: number): Pt => [
      clamp(crown.x + dx * cos + dy * sin, 2, 62),
      clamp(crown.y - 1 + dx * sin - dy * cos, 2, floor),
    ];
    // Loops lie almost flat, either side of the knot: standing up they read as a second pair of ears.
    const big = at(-s * 1.05, s * 0.4);
    const small = at(s * 0.85, s * 0.2);
    p.line(...at(0, 0), ...at(-s * 0.5, -1.6), 1.6, RIBBON_DARK);
    p.line(...at(0, 0), ...at(s * 0.9, -1.4), 1.6, RIBBON_DARK);
    p.ellipse(big[0], big[1], s, s * 0.55, RIBBON, rot + 0.2);
    p.ellipse(big[0], big[1], s * 0.5, s * 0.2, RIBBON_DARK, rot + 0.2);
    p.ellipse(small[0], small[1], s * 0.66, s * 0.4, RIBBON, rot - 0.15);
    p.ellipse(small[0], small[1], s * 0.3, s * 0.14, RIBBON_DARK, rot - 0.15);
    const knot = at(0, 0.6);
    p.circle(knot[0], knot[1], Math.max(1.5, s * 0.26), SPOT);
  },
};

export default present;
