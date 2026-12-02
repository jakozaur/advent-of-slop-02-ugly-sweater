import type { Painter, Pt } from '../painter';
import type { Costume, Rig } from '../types';

const ANTLER = '#9a5b1e';
const ANTLER_LIGHT = '#e3a55a';
const BAND = '#2b1a10';
const WIRE = '#0b4d24';
const NOSE = '#ff1f2e';
const NOSE_DARK = '#a80f1c';
const ELASTIC = '#17171c';
const BLACK = '#17171c';
const WHITE = '#ffffff';
const PLUG = '#e9e9ee';
const BULBS = ['#ff2d2d', '#ffe135', '#2aa7ff', '#ff4fd8', '#ff8a1f'] as const;

const clamp = (v: number, lo = 1.5, hi = 62.5): number => Math.min(hi, Math.max(lo, v));

/** A wire with a bulb at every vertex after the first; colours cycle from `start`. */
function lights(p: Painter, pts: readonly Pt[], start: number): void {
  const safe = pts.map(([x, y]): Pt => [clamp(x), clamp(y)]);
  p.path(safe, 0.8, WIRE);
  safe.slice(1).forEach(([x, y], i) => {
    const ink = BULBS[(start + i) % BULBS.length];
    if (ink === undefined) throw new Error(`reindeer: no bulb colour for index ${start + i}`);
    p.circle(clamp(x, 3.7, 60.3), clamp(y, 3.7, 60.3), 1.6, ink);
  });
}

const reindeer: Costume = {
  id: 'reindeer',
  name: 'Tangled-lights reindeer',
  order: 50,
  wear(p: Painter, rig: Rig): void {
    const { x, y, w, h } = rig.torso;
    // One strand, worn like a sash from the right shoulder to the left hip: the torso stays in view.
    const half = w / 2 + 0.5;
    const top = y - h / 2 + 3;
    const bottom = y + h / 2 - Math.min(5, h * 0.25);
    const n = 4;
    const pts: Pt[] = [];
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      // Sags in the middle.
      pts.push([x + half - 2 * half * k, top + (bottom - top) * k + Math.sin(k * Math.PI) * 1.6]);
    }
    lights(p, pts, 3);
    // It is not even plugged in: the plug dangles past the hem.
    const [ex, ey] = pts[pts.length - 1]!;
    const px = clamp(ex - 1.5, 3, 61);
    const py = Math.min(60, Math.max(ey + 4, rig.feet.y - 2));
    p.line(clamp(ex), ey, px, py - 1.5, 0.8, WIRE);
    p.rect(px - 1.5, py - 1.5, 3, 2.6, PLUG);
    p.rect(px - 1.5, py + 1.1, 1, 1.7, BLACK);
    p.rect(px + 0.5, py + 1.1, 1, 1.7, BLACK);
  },
  top(p: Painter, rig: Rig): void {
    const { x, y, w, tilt } = rig.crown;
    const cos = Math.cos(tilt);
    const sin = Math.sin(tilt);
    // Crown-local coordinates (up is negative), turned by the head's tilt.
    const at = (lx: number, ly: number): Pt => [clamp(x + lx * cos - ly * sin), clamp(y + lx * sin + ly * cos)];

    // Antennae and top ears grow from the middle: antlers go out to the edges of the crown.
    // Eyestalks splay outwards: antlers stay narrow and upright between them.
    const stalks = rig.headgear === 'eyestalks';
    const edge = rig.headgear === 'antennae' || rig.headgear === 'top-ears';
    const base = edge ? w / 2 : stalks ? Math.max(2.5, w * 0.22) : Math.max(3.5, w * 0.34);
    const lean = stalks ? 1 : 4.5;
    const reach = stalks ? 0.45 : 1;
    const H = Math.min(12, y - 3.8);

    // Headband: a plastic hoop that is visibly too small.
    p.path([at(-w / 2 - 1.5, 3), at(-w / 4, 0.3), at(w / 4, 0.3), at(w / 2 + 1.5, 3)], 1.5, BAND);

    const tips: Pt[] = [];
    for (const s of [-1, 1]) {
      // The right antler is bent: cheap felt over wire.
      const bend = s === 1 ? 2.5 : 0;
      const root = at(s * base, 0.5);
      const low = at(s * (base + lean * 0.3), -H * 0.35);
      const mid = at(s * (base + lean * 0.6), -H * 0.65);
      const tip = at(s * (base + lean) + bend, -H + bend * 0.6);
      const prongLow = at(s * (base + lean * 0.3 + 5 * reach), -H * 0.62);
      const prongHigh = at(s * (base + lean * 0.6 + 5 * reach) + bend, -H * 0.97 + bend * 0.6);
      p.path([root, low, mid, tip], 3, ANTLER);
      p.path([low, prongLow], 2.2, ANTLER);
      p.path([mid, prongHigh], 2.2, ANTLER);
      p.path([root, low, mid, tip], 0.7, ANTLER_LIGHT);
      tips.push(tip);
    }
    const [tipL, tipR] = tips as [Pt, Pt];

    // Fairy lights: slung between the antlers, then down past the cheek to the sash.
    const f = rig.face;
    const cheek = clamp(Math.max(f.x + f.w / 2 + 2, x + w / 2 + 3), 3, 61);
    const t = rig.torso;
    lights(
      p,
      [tipL, at(0, -H * 0.45), tipR, [cheek, y + 3], [cheek + 0.5, (y + 3 + t.y - t.h / 2) / 2], [t.x + t.w / 2 + 0.5, t.y - t.h / 2 + 3]],
      0,
    );

    // The clown nose has slipped off the face: it hangs under the chin on its elastic, which runs up behind the cheeks.
    const c = rig.chin;
    const faceBottom = f.y + f.h / 2;
    const r = 3.2;
    const ny = Math.max(c.y + 1, faceBottom + r + 0.2);
    for (const s of [-1, 1]) {
      // Round the outside of the face box, never across it.
      const ex = clamp(f.x + s * (f.w / 2 + 0.6));
      p.path([[ex, f.y + f.h * 0.1], [ex, faceBottom - 1.5], [c.x + s * (r - 0.5), ny]], 0.6, ELASTIC);
    }
    p.circle(c.x, ny, r, NOSE_DARK);
    p.circle(c.x - 0.4, ny - 0.4, r - 0.7, NOSE);
    p.rect(c.x - 2, ny - 2.2, 1.6, 1.4, WHITE);
  },
};

export default reindeer;
