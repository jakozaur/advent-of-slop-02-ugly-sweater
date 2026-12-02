import type { Painter } from '../painter';
import type { Creature } from '../types';

const WHITE = '#ffffff';
const SHADE = '#c9d3e6';
const ORANGE = '#ff8a00';
const ORANGE_DARK = '#c95a00';
const BLACK = '#17171c';
const MOUTH = '#8c1027';
const TONGUE = '#ff7a9c';

const goose: Creature = {
  id: 'goose',
  name: 'Furious goose',
  order: 60,
  // The neck is the gap between chin and torso: beards and scarves land on it, coats start below it.
  rig: {
    crown: { x: 32, y: 13, w: 11, tilt: 0 },
    face: { x: 32, y: 20, w: 14, h: 14 },
    chin: { x: 32, y: 28, w: 7 },
    torso: { x: 32, y: 47, w: 24, h: 20 },
    handL: { x: 13, y: 37 },
    handR: { x: 51, y: 37 },
    feet: { x: 32, y: 60, w: 22 },
    headgear: 'none',
  },
  body(p: Painter): void {
    // Legs and webbed feet.
    for (const s of [-1, 1]) {
      p.line(32 + s * 5, 54, 32 + s * 5, 58.5, 1.6, ORANGE_DARK);
      p.poly(
        [
          [32 + s * 5, 57],
          [32 + s * 11, 60],
          [32 + s * 1.5, 60],
        ],
        ORANGE,
      );
    }
    // Wings up like fists.
    for (const s of [-1, 1]) {
      p.poly(
        [
          [32 + s * 8, 41],
          [32 + s * 16, 36],
          [32 + s * 19, 40],
          [32 + s * 13, 52],
          [32 + s * 8, 51],
        ],
        SHADE,
      );
      p.circle(32 + s * 18, 37, 3.2, WHITE);
    }
    // Body: a fat egg.
    p.ellipse(32, 47, 11.5, 10, WHITE);
    p.ellipse(32, 51, 8, 5, SHADE);
    p.ellipse(32, 49.5, 8, 4.5, WHITE);
    // The neck, long and rigid with rage.
    p.rect(28.5, 22, 7, 18, WHITE);
    p.rect(34.5, 27, 1, 12, SHADE);
    // Head.
    p.ellipse(32, 19, 7.4, 6.4, WHITE);
  },
  face(p: Painter): void {
    // Eyes and furious brows.
    for (const s of [-1, 1]) {
      p.circle(32 + s * 3.8, 17.8, 1.3, BLACK);
      p.line(32 + s * 6, 14.6, 32 + s * 1.8, 16.4, 1.2, BLACK);
    }
    // Beak wide open, mid honk: upper bill, the red inside, lower bill.
    p.poly(
      [
        [26, 19.6],
        [38, 19.6],
        [35.5, 23],
        [28.5, 23],
      ],
      ORANGE,
    );
    p.ellipse(32, 24.6, 4, 2.8, MOUTH);
    p.rect(30.5, 25, 3, 1.6, TONGUE);
    p.bezier(27.2, 23.6, 32, 31.5, 36.8, 23.6, 2, ORANGE);
    p.dot(30.5, 20.6, ORANGE_DARK);
    p.dot(33.5, 20.6, ORANGE_DARK);
  },
};

export default goose;
