import type { Painter, Pt } from '../painter';
import type { Costume, Rig } from '../types';

const GREEN = '#22b14c';
const GREEN_DARK = '#0e6e2c';
const RED = '#e3212f';
const WHITE = '#ffffff';
const BLACK = '#17171c';
const GOLD = '#ffd21f';
const COCOA = '#7a4a21';

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

const elf: Costume = {
  id: 'elf',
  name: 'Off-duty elf',
  order: 30,
  wear(p: Painter, rig: Rig): void {
    const { torso, chin, feet } = rig;
    const { x, y, w, h } = torso;
    const top = Math.max(y - h / 2, chin.y + 0.5);
    // A creature that is mostly face still gets a tunic with a chest, at the cost of shorter stockings.
    const hem = Math.max(Math.min(top + 10, feet.y - 5.5), top + 6, Math.min(y + h * 0.15, feet.y - 9));
    const half = Math.min(w / 2 + 1.5, x - 1.5, 62.5 - x);

    // Stockings: red and white stripes from the hem down. The right one has given up and slid to the ankle.
    const ground = Math.min(feet.y, 62);
    const legX = Math.min(w * 0.22, feet.w * 0.3);
    for (const s of [-1, 1]) {
      const lx = x + s * legX;
      const from = s === -1 ? hem : ground - 6.4;
      const lw = s === -1 ? 4 : 5.4;
      let i = 0;
      for (let ly = from; ly < ground - 1; ly += 1.7, i++) {
        p.rect(lx - lw / 2, ly, lw, Math.min(1.7, ground - 1 - ly), i % 2 === 0 ? RED : WHITE);
      }
    }

    // Curly-toed shoes, toes pointing outwards.
    for (const s of [-1, 1]) {
      const sx = clamp(x + s * (legX + 2), 9.5, 54.5);
      const sy = ground - 0.8;
      p.ellipse(sx, sy, 4.4, 2, RED);
      const tipX = sx + s * 5.5;
      p.bezier(sx + s * 3, sy + 0.4, tipX + s * 1.5, sy, tipX, sy - 3.6, 1.7, RED);
      p.circle(tipX - s * 0.4, sy - 4.2, 1.3, GOLD);
    }

    // Tunic: narrow shoulders, flared jagged hem.
    p.poly(
      [
        [x - half * 0.72, top],
        [x + half * 0.72, top],
        [x + half, hem],
        [x - half, hem],
      ],
      GREEN,
    );
    const teeth = Math.max(4, Math.round(half / 2));
    for (let t = 0; t < teeth; t++) {
      const a = x - half + (2 * half * t) / teeth;
      const b = x - half + (2 * half * (t + 1)) / teeth;
      p.poly(
        [
          [a, hem - 0.1],
          [b, hem - 0.1],
          [(a + b) / 2, hem + 2.6],
        ],
        GREEN,
      );
    }
    // Belt: unbuckled since the shift ended, so it sags to one side and one end hangs.
    const beltY = top + (hem - top) * 0.62;
    p.line(x - half * 0.88, beltY - 1.2, x + half * 0.92, beltY + 1.4, 2.2, BLACK);
    p.line(x + half * 0.35, beltY + 1, x + half * 0.5, beltY + 5, 1.6, BLACK);
    p.rect(x - 2.2, beltY - 2, 4.4, 4.2, GOLD);
    p.rect(x - 0.9, beltY - 0.8, 1.8, 1.8, GREEN_DARK);
    // Name badge, pinned crooked.
    // Only where the tunic is tall enough to have a chest.
    if (hem - top > 9) {
      const bx = x - half * 0.55;
      p.poly(
        [
          [bx, top + 3.2],
          [bx + 4.2, top + 4.2],
          [bx + 3.7, top + 6.8],
          [bx - 0.5, top + 5.8],
        ],
        WHITE,
      );
      p.dot(bx + 1, top + 4.9, RED);
    }

    // Jagged red collar, wider than the neck, with one gold bell that survived.
    const cw = Math.min(Math.max(chin.w + 5, w * 0.6), 2 * half);
    const cy = Math.max(top - 1, chin.y);
    const points = 5;
    const drop = Math.min(4.2, (hem - top) * 0.3);
    for (let t = 0; t < points; t++) {
      const a = chin.x - cw / 2 + (cw * t) / points;
      const b = chin.x - cw / 2 + (cw * (t + 1)) / points;
      p.poly(
        [
          [a - 0.2, cy],
          [b + 0.2, cy],
          [(a + b) / 2, cy + drop],
        ],
        RED,
      );
    }
    p.rect(chin.x - cw / 2, cy - 0.4, cw, 1.3, RED);
    p.circle(chin.x - cw / 2 + cw / (2 * points), cy + drop + 0.2, 0.9, GOLD);
  },
  top(p: Painter, rig: Rig): void {
    const { crown, face, headgear } = rig;
    const crowded = headgear === 'top-ears' || headgear === 'antennae' || headgear === 'eyestalks';
    const w = crown.w * (crowded ? 0.75 : 1);
    const cos = Math.cos(crown.tilt);
    const sin = Math.sin(crown.tilt);
    // Hat space: dx to the viewer's right, dy up from the crown, turned by the tilt, kept on the sweater.
    const at = (dx: number, dy: number): Pt => [
      clamp(crown.x + dx * cos + dy * sin, 2, 62),
      clamp(crown.y + dx * sin - dy * cos, 2, 62),
    ];
    // Pointy hat that has lost the will to point.
    let bell: Pt;
    if (headgear === 'none') {
      // It folds over to the right and the bell dangles off the tip.
      const fall = Math.min(w / 2 + 7, 13);
      p.poly([at(w / 2, -1), at(-w / 2, -1), at(-w * 0.3, 6), at(1, 9.5), at(w / 2 + 1, 8.5), at(fall, 2.5), at(w / 2 + 1.5, 5)], GREEN);
      p.line(...at(1, 8.5), ...at(w / 2 + 1, 5.2), 0.9, GREEN_DARK);
      bell = at(fall + 0.3, 0.4);
    } else {
      // Next to ears, antennae or eyestalks there is no room to flop sideways: the tip folds down the front.
      p.poly([at(w / 2, -1), at(-w / 2, -1), at(-w * 0.28, 5.5), at(0.6, 9.5), at(w * 0.34, 5.5)], GREEN);
      p.line(...at(0.6, 8.6), ...at(w * 0.2 + 0.4, 5), 0.9, GREEN_DARK);
      bell = at(w * 0.2 + 0.6, 3.4);
    }
    p.line(...at(-w / 2 - 0.5, -1), ...at(w / 2 + 0.5, -1), 2.6, RED);
    // The bell, kept out of the face box.
    let bx = clamp(bell[0], 3.9, 60.1);
    const by = clamp(bell[1], 3.9, 60.1);
    const faceRight = face.x + face.w / 2;
    if (headgear === 'none' && by > face.y - face.h / 2 - 2 && bx < faceRight + 2.5) {
      // Pushed off a wide face: the tip of the hat stretches after it, so the bell never floats.
      const from = bx;
      bx = Math.min(faceRight + 2.5, 60.1);
      p.line(from - 1, by + 1.6, bx, by, 1.5, GREEN);
    }
    p.circle(bx, by, 1.9, GOLD);
    p.dot(bx, by + 0.6, BLACK);

    // End-of-shift cocoa in the right hand, steaming. Pushed sideways if the hand is in front of the face.
    let mx = rig.handR.x + 1;
    const my = clamp(rig.handR.y - 1, 11, 60);
    const inFaceRows = my - 8.5 < face.y + face.h / 2 && my + 3 > face.y - face.h / 2;
    if (inFaceRows && mx - 3 < face.x + face.w / 2) mx = face.x + face.w / 2 + 3.5;
    mx = clamp(mx, 4, 58.5);
    p.rect(mx - 2.5, my - 2.5, 5, 5, WHITE);
    p.rect(mx - 2.5, my - 2.5, 5, 1.3, COCOA);
    p.rect(mx - 2.5, my + 0.4, 5, 1, RED);
    p.line(mx + 2.8, my - 1, mx + 4, my + 0.2, 0.9, WHITE);
    p.line(mx + 4, my + 0.2, mx + 2.8, my + 1.6, 0.9, WHITE);
    p.path(
      [
        [mx - 0.5, my - 4.6],
        [mx + 1, my - 5.8],
        [mx - 0.5, my - 7],
        [mx + 1, my - 8.2],
      ],
      0.6,
      WHITE,
    );
  },
};

export default elf;
