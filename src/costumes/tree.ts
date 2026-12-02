import { ROW_H, type Ink, type Painter, type Pt } from '../painter';
import type { Costume, Rig } from '../types';

const GREEN = '#17a34a';
const GREEN_DARK = '#0b6b33';
const GOLD = '#ffd21f';
const ORANGE = '#ff8a00';
const TRUNK = '#7a4a21';
const POT = '#e02828';
const POT_DARK = '#9c1220';
const WHITE = '#ffffff';
const BAUBLES = ['#ff2d55', '#22d3ee', '#ffd21f', '#ff5fd2', '#ffffff', '#7c4dff'];

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

/** Remembers the stitches in a disc, so that a hand can poke back out through the branches. */
function remember(p: Painter, cx: number, cy: number, r: number): () => void {
  const saved: [number, number, Ink][] = [];
  for (let y = cy - r; y <= cy + r; y += ROW_H) {
    for (let x = cx - r; x <= cx + r; x += 1) {
      if ((x - cx) ** 2 + (y - cy) ** 2 > r * r) continue;
      const ink = p.at(x, y);
      if (ink !== null) saved.push([x, y, ink]);
    }
  }
  return () => {
    for (const [x, y, ink] of saved) p.dot(x, y, ink);
  };
}

const tree: Costume = {
  id: 'tree',
  name: 'Overdecorated Christmas tree',
  order: 20,
  wear(p: Painter, rig: Rig): void {
    const { torso, chin, feet } = rig;
    const x = torso.x;
    // Pot stands on the ground line; the tiers fill everything between it and the chin.
    const ground = clamp(feet.y + 0.5, 12, 63);
    const potH = 4;
    const bot = ground - potH - 1;
    const top = Math.min(chin.y + 0.5, bot - 12);
    // Two sizes too wide, but never off the sweater.
    const hw = Math.min(torso.w / 2 + 6, x - 1.5, 62.5 - x);
    const pokeL = remember(p, rig.handL.x, rig.handL.y, 2.1);
    const pokeR = remember(p, rig.handR.x, rig.handR.y, 2.1);

    // Trunk and pot. The pot is narrower than the stance, so the feet stick out beside it.
    const potW = clamp(feet.w * 0.45, 7, 14);
    p.rect(x - 2, bot - 1, 4, ground - bot, TRUNK);
    p.poly(
      [
        [x - potW / 2, ground - potH],
        [x + potW / 2, ground - potH],
        [x + potW / 2 - 1.5, ground],
        [x - potW / 2 + 1.5, ground],
      ],
      POT,
    );
    p.rect(x - potW / 2 - 0.5, ground - potH, potW + 1, 1.4, POT_DARK);

    // Three tiers, bottom first so that each one overlaps the one below.
    // A short torso (a creature that is mostly face) gets two fat tiers instead of three thin ones.
    const tiers = bot - top < 16 ? 2 : 3;
    const step = (bot - top) / tiers;
    const edge: { y: number; half: number }[] = [];
    for (let i = tiers - 1; i >= 0; i--) {
      const y0 = top + i * step - (i === 0 ? 0 : 1.5);
      const y1 = top + (i + 1) * step;
      const halfTop = hw * (0.3 + (0.34 * i) / (tiers - 1));
      const half = hw * (0.62 + (0.38 * i) / (tiers - 1));
      p.poly(
        [
          [x - halfTop, y0],
          [x + halfTop, y0],
          [x + half, y1 - 1.5],
          [x - half, y1 - 1.5],
        ],
        GREEN,
      );
      // Jagged needles along the bottom edge.
      const teeth = Math.max(3, Math.round(half / 2.2));
      for (let t = 0; t < teeth; t++) {
        const a = x - half + (2 * half * t) / teeth;
        const b = x - half + (2 * half * (t + 1)) / teeth;
        p.poly(
          [
            [a, y1 - 1.6],
            [b, y1 - 1.6],
            [(a + b) / 2, y1 + 0.6],
          ],
          GREEN,
        );
      }
      // Shadow under the tier above; its needles are painted over this later.
      if (i > 0) p.rect(x - halfTop + 0.5, y0 + 0.2, 2 * halfTop - 1, 2.6, GREEN_DARK);
      edge.unshift({ y: y1 - 1.5, half });
    }

    // Tinsel: one sagging swag per tier, alternating direction, gold then pink.
    edge.forEach((e, i) => {
      const s = i % 2 === 0 ? 1 : -1;
      const ink = i % 2 === 0 ? GOLD : '#ff5fd2';
      const ya = e.y - step * 0.75;
      const yb = e.y - step * 0.2;
      p.bezier(x - s * e.half * 0.7, ya, x, yb + 1, x + s * e.half * 0.85, yb, 1.1, ink);
    });

    // Far too many baubles: one under most needle tips plus a few in the middle.
    let n = 0;
    edge.forEach((e, i) => {
      const count = tiers === 2 ? 4 + i : 3 + i;
      for (let b = 0; b < count; b++) {
        const bx = x - e.half * 0.85 + (1.7 * e.half * b) / (count - 1);
        const by = e.y + (b % 2 === 0 ? 0.6 : -step * 0.45);
        const ink = BAUBLES[n++ % BAUBLES.length]!;
        p.circle(clamp(bx, 2.5, 61.5), by, 1.7, ink);
        if (ink !== WHITE) p.dot(clamp(bx, 2.5, 61.5) - 0.6, by - 0.6, WHITE);
      }
    });

    pokeL();
    pokeR();
  },
  top(p: Painter, rig: Rig): void {
    const { crown, headgear } = rig;
    // Leave room for whatever grows out of the top of the head.
    const crowded = headgear === 'top-ears' || headgear === 'antennae' || headgear === 'eyestalks';
    const r = clamp(crown.w * 0.42, 3.2, 5.8) * (crowded ? 0.8 : 1);
    const up: Pt = [Math.sin(crown.tilt), -Math.cos(crown.tilt)];
    const cx = clamp(crown.x + up[0] * (r + 0.5), r + 1.5, 62.5 - r);
    const cy = Math.max(crown.y + up[1] * (r + 0.5), r + 1.5);
    // The strap: an elastic band across the head, and a stub holding the star.
    const band = Math.min(crown.w / 2 + 1, 8);
    const bx = Math.cos(crown.tilt) * band;
    const by = Math.sin(crown.tilt) * band;
    p.line(crown.x - bx, crown.y + 0.6 - by, crown.x + bx, crown.y + 0.6 + by, 1.3, TRUNK);
    // The star, a little crooked.
    const rot = crown.tilt + 0.3;
    const pts: Pt[] = [];
    for (let i = 0; i < 10; i++) {
      const a = rot + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? r : r * 0.48;
      pts.push([cx + Math.sin(a) * rr, cy - Math.cos(a) * rr]);
    }
    p.poly(pts, GOLD);
    p.circle(cx, cy, r * 0.3, ORANGE);
  },
};

export default tree;
