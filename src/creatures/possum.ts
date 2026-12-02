import type { Painter } from '../painter';
import type { Creature } from '../types';

const FUR = '#7d7d86';
const FUR_DARK = '#4e4e58';
const WHITE = '#ffffff';
const BLACK = '#17171c';
const PINK = '#f29bb0';
const NOSE = '#ff5d8f';
const MOUTH = '#8c1027';
const TONGUE = '#ff7a9c';

const possum: Creature = {
  id: 'possum',
  name: 'Screaming possum',
  order: 50,
  rig: {
    crown: { x: 32, y: 14, w: 14, tilt: 0 },
    face: { x: 32, y: 25, w: 18, h: 18 },
    chin: { x: 32, y: 35, w: 10 },
    torso: { x: 32, y: 47, w: 24, h: 22 },
    handL: { x: 15, y: 39 },
    handR: { x: 49, y: 39 },
    feet: { x: 32, y: 59, w: 26 },
    headgear: 'side-ears',
  },
  body(p: Painter): void {
    // Tail: bald, pink, curled like a question mark.
    p.bezier(42, 55, 60, 60, 58, 44, 2, PINK);
    p.bezier(58, 44, 57, 35, 52, 38, 2, PINK);
    // Ears: black, bald, leaf-shaped and small (big round ones say "panda"), pink where the light gets through.
    for (const s of [-1, 1]) {
      p.ellipse(32 + s * 11.5, 16.5, 2.7, 4.2, BLACK, s * 0.55);
      p.ellipse(32 + s * 11.8, 16.6, 1, 2.2, PINK, s * 0.55);
    }
    // Body, a scruffy pear.
    p.ellipse(32, 47, 12.5, 12, FUR);
    p.ellipse(32, 49, 7, 8.5, '#b4b4bc');
    // Grey hood behind the white face.
    p.ellipse(32, 23, 13, 9.5, FUR);
    // White heart-shaped face narrowing to the snout.
    p.poly(
      [
        [22, 20.5],
        [26, 16.5],
        [32, 21.5],
        [38, 16.5],
        [42, 20.5],
        [38.5, 32],
        [32, 36.5],
        [25.5, 32],
      ],
      WHITE,
    );
    // Arms thrown up in panic, pink hands.
    for (const s of [-1, 1]) {
      p.line(32 + s * 10, 43, 32 + s * 16, 39.5, 3, FUR_DARK);
      p.circle(32 + s * 17, 38.5, 1.8, PINK);
    }
    // Feet.
    for (const s of [-1, 1]) p.ellipse(32 + s * 7, 58.5, 5, 1.8, PINK);
  },
  face(p: Painter): void {
    // Eyes: black beads, wide with terror.
    for (const s of [-1, 1]) {
      p.circle(32 + s * 6.5, 20.5, 1.8, BLACK);
      p.dot(32 + s * 6.5 - 0.5, 19.6, WHITE);
    }
    // The scream.
    p.ellipse(32, 29.5, 5.6, 5.4, MOUTH);
    p.ellipse(32, 32.6, 3, 1.8, TONGUE);
    // Many small teeth, top and bottom.
    for (let i = -2; i <= 2; i++) {
      p.rect(31.5 + i * 2, 25, 1, Math.abs(i) === 2 ? 3.4 : 2, WHITE);
      if (Math.abs(i) < 2) p.rect(31.5 + i * 2, 32.6, 1, 1.8, WHITE);
    }
    // Nose.
    p.ellipse(32, 23.6, 2.2, 1.5, NOSE);
    // Whiskers.
    for (const s of [-1, 1]) {
      p.line(32 + s * 7, 27, 32 + s * 14, 25.5, 0.6, BLACK);
      p.line(32 + s * 7, 29, 32 + s * 14, 30.5, 0.6, BLACK);
    }
  },
};

export default possum;
