import type { Painter, Pt } from '../painter';
import type { Costume, Rig } from '../types';

const WHITE = '#ffffff';
const SHADE = '#a9cdf0';
const GOLD = '#ffd21f';
const GOLD_DARK = '#c98a00';
const WIRE = '#4a4a58';
const PATCH = '#ff5fb8';
const BLACK = '#17171c';

const clamp = (v: number, lo = 1.5, hi = 62.5): number => Math.min(hi, Math.max(lo, v));

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

const overlaps = (a: Box, b: Box): boolean => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

const angel: Costume = {
  id: 'angel',
  name: 'Crooked-halo angel',
  order: 60,
  behind(p: Painter, rig: Rig): void {
    const { x, y, w, h } = rig.torso;
    // Wings: three feathers a side, fanned from the shoulder blades. The left one droops.
    for (const s of [-1, 1]) {
      const ax = x + s * w * 0.25;
      const ay = y - h * 0.3 + (s === -1 ? 2.5 : 0);
      const room = s === -1 ? ax - 2.5 : 61.5 - ax;
      const L = Math.min(w / 2 + 11, room);
      const droop = s === -1 ? 0.3 : 0;
      const feathers: [number, number, number][] = [
        [-0.75 + droop, 1, 4.2],
        [-0.3 + droop, 0.85, 3.8],
        [0.2 + droop, 0.65, 3.4],
      ];
      for (const [a, k, ry] of feathers) {
        const len = (L * k) / 2;
        const cx = ax + s * Math.cos(a) * len;
        const cy = clamp(ay + Math.sin(a) * len, 2 + ry, 62 - ry);
        p.ellipse(cx, cy, len, ry, WHITE, s * a);
        // Quill line, so the feathers read as separate.
        p.line(ax + s * Math.cos(a) * len * 0.5, clamp(ay + Math.sin(a) * len * 0.5 + 1.2), ax + s * Math.cos(a) * len * 1.75, clamp(ay + Math.sin(a) * len * 1.75 + 1.2), 0.7, SHADE);
      }
    }
  },
  wear(p: Painter, rig: Rig): void {
    const { x, y, w, h } = rig.torso;
    const top = y - h / 2;
    // Gown: a bedsheet with a neck hole, cut far too short, so the wearer's lower half and limbs stay on show.
    const hem = y + h * 0.2;
    const sh = w * 0.36;
    const hw = Math.min(w / 2 + 1, x - 2, 62 - x);
    p.poly(
      [
        [x - sh, top],
        [x + sh, top],
        [x + hw, hem],
        [x - hw, hem],
      ],
      WHITE,
    );
    p.ellipse(x, top + 1, sh, 2.2, WHITE);
    // Folds and a hem that was cut with kitchen scissors.
    p.line(x - sh * 0.5, top + 5, x - hw * 0.6, hem - 2, 0.7, SHADE);
    p.line(x + sh * 0.6, top + 6, x + hw * 0.65, hem - 2, 0.7, SHADE);
    for (let i = 0; i < 5; i++) {
      const zx = x - hw + ((i + 0.5) * 2 * hw) / 5;
      p.poly(
        [
          [zx - hw / 5, hem + 0.1],
          [zx, hem - 2.2],
          [zx + hw / 5, hem + 0.1],
        ],
        i % 2 === 0 ? SHADE : WHITE,
      );
    }
    // Gold neckline and a rope belt with one end hanging.
    p.bezier(x - sh, top + 0.8, x, top + 5, x + sh, top + 0.8, 1.3, GOLD);
    const by = top + (hem - top) * 0.55;
    const bw = sh + (hw - sh) * ((by - top) / (hem - top));
    p.line(x - bw, by, x + bw, by, 1.5, GOLD);
    p.line(x - bw * 0.4, by, x - bw * 0.55, hem + 2, 1.2, GOLD);
    p.circle(x - bw * 0.4, by, 1.3, GOLD_DARK);
    // A patch, because the sheet had a hole.
    const px = x + bw * 0.25;
    const py = by + 1.6;
    p.rect(px, py, 3.4, 3, PATCH);
    p.dot(px + 0.5, py + 0.4, BLACK);
    p.dot(px + 2.6, py + 2.3, BLACK);
  },
  top(p: Painter, rig: Rig): void {
    const { x, y, w, tilt } = rig.crown;
    // Halo: a gold hoop on a coat-hanger wire, slid off to one side.
    // Ears and antennae get more clearance, and poke through the hoop if they must.
    const lift = rig.headgear === 'none' || rig.headgear === 'side-ears' ? 6 : 8;
    const rx = Math.max(5, Math.min(8, w * 0.48));
    const ry = 2.5;
    const rot = tilt + 0.3;
    const hx = clamp(x + w * 0.22 + Math.sin(tilt) * lift, 2 + rx, 62 - rx);
    const hy = Math.max(1.5 + ry + rx * Math.abs(Math.sin(rot)), y - lift);
    const ring: Pt[] = [];
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const ex = Math.cos(a) * rx;
      const ey = Math.sin(a) * ry;
      ring.push([clamp(hx + ex * Math.cos(rot) - ey * Math.sin(rot)), clamp(hy + ex * Math.sin(rot) + ey * Math.cos(rot))]);
    }
    const [lx, ly] = ring[12]!;
    // The wire comes up from behind the head with a kink in it.
    const wx = x - w * 0.3;
    p.path(
      [
        [wx, y + 1.5],
        [wx - 1.5, (y + ly) / 2 + 1],
        [wx + 0.5, (y + ly) / 2 - 0.5],
        [lx, ly],
      ],
      0.9,
      WIRE,
    );
    p.path(ring, 1.4, GOLD);
    p.path(ring.slice(1, 12), 0.6, GOLD_DARK);

    // A toy trumpet in the right hand, pointing wherever it does not hide the face.
    const h = rig.handR;
    const f = rig.face;
    const faceBox: Box = { x0: f.x - f.w / 2, y0: f.y - f.h / 2, x1: f.x + f.w / 2, y1: f.y + f.h / 2 };
    const dirs: Pt[] = [
      [0.55, -0.83],
      [0.9, -0.44],
      [1, 0],
      [0.8, 0.6],
      [-0.55, -0.83],
    ];
    const len = 9;
    const dir = dirs.find(([dx, dy]) => {
      const ex = h.x + dx * len;
      const ey = h.y + dy * len;
      const box: Box = { x0: Math.min(h.x, ex) - 3, y0: Math.min(h.y, ey) - 3, x1: Math.max(h.x, ex) + 3, y1: Math.max(h.y, ey) + 3 };
      return box.x0 >= 0.5 && box.x1 <= 63.5 && box.y0 >= 0.5 && box.y1 <= 63.5 && !overlaps(box, faceBox);
    });
    if (dir === undefined) throw new Error(`angel: no room for the trumpet at handR (${h.x}, ${h.y})`);
    const [dx, dy] = dir;
    const ex = h.x + dx * len;
    const ey = h.y + dy * len;
    p.line(h.x - dx * 1.5, h.y - dy * 1.5, ex, ey, 1.9, GOLD);
    // Bell: a flare across the end of the tube.
    p.poly(
      [
        [ex - dx * 4, ey - dy * 4],
        [ex - dy * 3.3, ey + dx * 3.3],
        [ex + dy * 3.3, ey - dx * 3.3],
      ],
      GOLD,
    );
    p.line(ex - dy * 2.9, ey + dx * 2.9, ex + dy * 2.9, ey - dx * 2.9, 0.8, GOLD_DARK);
    // Valves.
    p.dot(h.x + dx * 2.5 - dy * 1.2, h.y + dy * 2.5 + dx * 1.2, GOLD_DARK);
    p.dot(h.x + dx * 4 - dy * 1.2, h.y + dy * 4 + dx * 1.2, GOLD_DARK);
  },
};

export default angel;
