import type { Painter } from '../painter';
import type { Creature } from '../types';

const SHELL = '#9a4f1b';
const SHELL_DARK = '#5c2a0e';
const GLOSS = '#f0a45a';
const LID = '#19c3d9';
const LIPS = '#ff1458';
const WHITE = '#ffffff';
const BLACK = '#17171c';

const cockroach: Creature = {
  id: 'cockroach',
  name: 'Glamorous cockroach',
  order: 20,
  rig: {
    crown: { x: 32, y: 15, w: 14, tilt: 0 },
    face: { x: 32, y: 23.5, w: 18, h: 15 },
    chin: { x: 32, y: 31.5, w: 10 },
    torso: { x: 32, y: 45, w: 21, h: 24 },
    handL: { x: 13, y: 35 },
    handR: { x: 51, y: 35 },
    feet: { x: 32, y: 59.5, w: 22 },
    headgear: 'antennae',
  },
  body(p: Painter): void {
    for (const s of [-1, 1]) {
      // Upper pair: raised, ready to hold a drink.
      p.path(
        [
          [32 + s * 8, 38],
          [32 + s * 16, 40.5],
          [32 + s * 19, 35],
        ],
        1.8,
        SHELL_DARK,
      );
      // Middle pair: hands on hips.
      p.path(
        [
          [32 + s * 9, 44],
          [32 + s * 17.5, 47.5],
          [32 + s * 9, 51.5],
        ],
        1.8,
        SHELL_DARK,
      );
      // Legs, with a spiky foot.
      p.path(
        [
          [32 + s * 5, 54],
          [32 + s * 9, 56.5],
          [32 + s * 7, 59],
          [32 + s * 11, 59],
        ],
        1.8,
        SHELL_DARK,
      );
    }
    // Wing cases: one long glossy oval, split down the middle.
    p.ellipse(32, 45.5, 10, 12.5, SHELL);
    p.line(32, 38, 32, 58, 0.8, SHELL_DARK);
    p.bezier(26, 40, 24, 46, 26.5, 52, 1.6, GLOSS);
    p.line(37.5, 41, 38.5, 45, 1, GLOSS);
    // Neck shield.
    p.ellipse(32, 35, 8.5, 3.6, SHELL_DARK);
    // Head.
    p.ellipse(32, 23.5, 9.5, 8.5, SHELL);
    p.bezier(25, 21, 25.5, 17.5, 29, 16.5, 1, GLOSS);
  },
  face(p: Painter): void {
    // Antennae: long whips that leave the head at the sides, so a hat fits between them.
    for (const s of [-1, 1]) {
      p.bezier(32 + s * 7.5, 18, 32 + s * 13, 2, 32 + s * 27, 9, 1, SHELL_DARK);
      p.line(32 + s * 27, 9, 32 + s * 28.5, 13, 1, SHELL_DARK);
    }
    for (const s of [-1, 1]) {
      const ex = 32 + s * 4.6;
      // Heavy turquoise lids, half closed: she has seen worse.
      p.ellipse(ex, 21.6, 3.4, 3.1, LID);
      p.rect(ex - 3, 22.2, 6, 2.2, WHITE);
      p.rect(ex - 2, 24.2, 4, 0.8, WHITE);
      p.rect(ex - 3.4, 21.4, 6.8, 0.9, BLACK);
      p.rect(ex - 0.4 + s * 0.6, 22.2, 1.8, 1.7, BLACK);
      // Lashes, far longer than nature intended.
      p.line(ex + s * 3, 21, ex + s * 6, 18.6, 0.6, BLACK);
      p.line(ex + s * 1.6, 19.6, ex + s * 3.6, 16.4, 0.6, BLACK);
      p.line(ex - s * 0.4, 19, ex + s * 0.4, 15.8, 0.6, BLACK);
    }
    // Lipstick, slightly over the line.
    p.circle(30.6, 27.6, 1.5, LIPS);
    p.circle(33.4, 27.6, 1.5, LIPS);
    p.ellipse(32, 28.9, 3.3, 1.5, LIPS);
    p.rect(30, 28.2, 4, 0.8, BLACK);
    // Beauty mark.
    p.dot(37.5, 27.5, BLACK);
  },
};

export default cockroach;
