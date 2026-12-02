import type { Painter } from '../painter';
import type { Creature } from '../types';

const FUR = '#8f8a80';
const FUR_LIGHT = '#eee8da';
const MASK = '#2b2729';
const NOSE = '#17171c';
const WHITE = '#ffffff';
const BONE = '#ffffff';
const SLIME = '#9be01c';
const FISH = '#ff8a2a';

const raccoon: Creature = {
  id: 'raccoon',
  name: 'Trash panda',
  order: 40,
  rig: {
    crown: { x: 32, y: 14.5, w: 15, tilt: 0 },
    face: { x: 32, y: 23.5, w: 24, h: 16 },
    chin: { x: 32, y: 32.5, w: 13 },
    torso: { x: 32, y: 46.5, w: 24, h: 23 },
    handL: { x: 15.5, y: 37.5 },
    handR: { x: 48.5, y: 37.5 },
    feet: { x: 32, y: 59.5, w: 24 },
    headgear: 'top-ears',
  },
  body(p: Painter): void {
    // Ringed tail: fat beads along a curve, alternating colours.
    for (let i = 0; i <= 26; i++) {
      const t = i / 26;
      const a = (1 - t) * (1 - t);
      const b = 2 * (1 - t) * t;
      const c = t * t;
      const x = a * 40 + b * 61 + c * 56;
      const y = a * 55 + b * 59 + c * 42;
      const ring = Math.floor(i / 4) % 2 === 1 || i >= 24;
      p.circle(x, y, 3.6 - t * 0.6, ring ? MASK : FUR);
    }
    // Ears.
    for (const s of [-1, 1]) {
      p.circle(32 + s * 9.5, 15, 4.6, FUR);
      p.circle(32 + s * 9.5, 15.2, 2.5, MASK);
    }
    // Feet.
    for (const s of [-1, 1]) p.ellipse(32 + s * 7, 58.6, 5, 1.8, MASK);
    // Body, with a bin-juice stain on the belly.
    p.ellipse(32, 47, 12, 12, FUR);
    p.ellipse(32, 48.5, 7.5, 8.5, FUR_LIGHT);
    p.ellipse(34, 50, 2.6, 1.8, SLIME);
    p.rect(35, 50, 1, 3.4, SLIME);
    // Head with cheek tufts.
    p.ellipse(32, 23.5, 12, 9, FUR);
    for (const s of [-1, 1]) {
      p.poly(
        [
          [32 + s * 9, 21],
          [32 + s * 16, 27.5],
          [32 + s * 8, 31],
        ],
        FUR,
      );
    }
    // Arms up, palms out: "it was like that when I got here".
    for (const s of [-1, 1]) {
      p.line(32 + s * 10.5, 42, 32 + s * 16, 39, 3, FUR);
      p.circle(32 + s * 16.5, 37.6, 2, MASK);
      p.rect(32 + s * 16.5 - 2, 34.6, 1, 2, MASK);
      p.rect(32 + s * 16.5 - 0.5, 34, 1, 2, MASK);
      p.rect(32 + s * 16.5 + 1, 34.6, 1, 2, MASK);
    }
  },
  face(p: Painter): void {
    // Pale brows above the mask.
    for (const s of [-1, 1]) p.ellipse(32 + s * 6, 19.6, 5.6, 3.2, FUR_LIGHT, s * 0.35);
    // Bandit mask.
    for (const s of [-1, 1]) p.ellipse(32 + s * 6.2, 22.2, 5.8, 3.3, MASK, s * 0.35);
    p.rect(29, 20.5, 6, 2.6, MASK);
    // Muzzle and nose.
    p.ellipse(32, 28, 5.6, 3.8, FUR_LIGHT);
    p.ellipse(32, 25.6, 2.2, 1.5, NOSE);
    // Shifty eyes: both looking at the exit.
    for (const s of [-1, 1]) {
      const ex = 32 + s * 5.6;
      p.circle(ex, 22, 2.2, WHITE);
      p.rect(ex - 2, 21.4, 1.6, 1.7, NOSE);
    }
    // The evidence: a fish skeleton, still in the mouth.
    p.line(33, 29.6, 46, 29.6, 0.8, BONE);
    for (const x of [38.5, 40.5, 42.5]) p.rect(x, 27.1, 1, 5, BONE);
    // The tail still has its skin on: white bone would vanish into a pale contour.
    p.poly(
      [
        [45, 29.6],
        [49.5, 26.2],
        [49.5, 33],
      ],
      FISH,
    );
    p.line(30, 29.6, 33, 29.6, 0.8, NOSE);
  },
};

export default raccoon;
