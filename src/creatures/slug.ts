import type { Painter } from '../painter';
import type { Creature } from '../types';

const SKIN = '#e88a1a';
const SKIN_DARK = '#b55a0c';
const FOOT = '#ffd58a';
const SLIME = '#9ff5e0';
const WHITE = '#ffffff';
const SHINE = '#ffe9b8';
const BLACK = '#17171c';

const slug: Creature = {
  id: 'slug',
  name: 'Smug slug',
  order: 90,
  rig: {
    crown: { x: 30, y: 15, w: 10, tilt: 0 },
    face: { x: 30, y: 24, w: 16, h: 14 },
    chin: { x: 30, y: 32, w: 12 },
    // The reared-up front part is what gets dressed.
    torso: { x: 30, y: 44, w: 20, h: 22 },
    handL: { x: 19, y: 44 },
    handR: { x: 41, y: 44 },
    feet: { x: 34, y: 60, w: 30 },
    headgear: 'eyestalks',
  },
  body(p: Painter): void {
    // Slime trail: it has been everywhere, and wants you to know.
    p.rect(40, 58.2, 21, 2.4, SLIME);
    p.circle(59.5, 57.6, 1.6, SLIME);
    p.rect(58, 57, 1, 0.84, WHITE);
    // The rest of the slug, dragging along the floor.
    p.poly(
      [
        [30, 48],
        [44, 51],
        [57, 58.5],
        [57, 60],
        [22, 60],
      ],
      SKIN,
    );
    // Reared-up front: neck and chest.
    p.ellipse(30, 44, 9.5, 14, SKIN);
    // No neck: a slug is one tube from face to floor.
    p.rect(21.5, 26, 17, 14, SKIN);
    p.rect(20.5, 44, 19, 14, SKIN);
    // Mantle, the saddle on its back, showing at the shoulder.
    p.ellipse(41, 53, 7, 3.2, SKIN_DARK, 0.45);
    // Pale foot, facing us.
    p.ellipse(30, 47, 5, 10, FOOT);
    p.rect(21, 58.4, 35, 1.6, FOOT);
    // Head.
    p.ellipse(30, 23.5, 9.5, 9, SKIN);
    // Eyestalks: stalks only, the eyeballs belong to the face.
    p.line(25, 18, 17, 8, 2, SKIN);
    p.line(37, 20, 51, 13.5, 2, SKIN);
    // Lower feelers: two nubs under the cheeks.
    p.line(22, 28, 19.5, 30, 1.6, SKIN);
    p.line(38, 28, 40.5, 30, 1.6, SKIN);
  },
  face(p: Painter): void {
    // Eyes on stalks, one cocked lower. Half shut: nothing here impresses it.
    for (const [ex, ey] of [
      [16.5, 7],
      [52.5, 12],
    ] as const) {
      p.circle(ex, ey, 3.6, SKIN_DARK);
      p.ellipse(ex, ey + 1.6, 3.4, 2.1, WHITE);
      p.rect(Math.floor(ex) + 1, ey + 0.4, 2, 2.4, BLACK);
    }
    // The smirk: flat on one side, hooked up on the other, with a dimple.
    p.path(
      [
        [25, 26.4],
        [33, 26.4],
        [36, 24],
        [36.6, 21.6],
      ],
      1.2,
      BLACK,
    );
    p.line(37.5, 20.6, 38.5, 22.6, 0.8, SKIN_DARK);
    // Leopard spots, and a wet shine: it is moist and proud of it.
    for (const [x, y] of [
      [23.5, 21.5],
      [26.5, 30],
      [34.5, 30.5],
      [31, 17.5],
    ] as const) {
      p.rect(x, y, 2, 0.84, SKIN_DARK);
    }
    p.rect(24, 17.3, 3, 0.84, SHINE);
    p.dot(23.5, 18.6, SHINE);
  },
};

export default slug;
