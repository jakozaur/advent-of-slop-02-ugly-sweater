import type { Painter, Pt } from '../painter';
import { ROW_H, U } from '../painter';
import type { Costume, Rig } from '../types';

const BISCUIT = '#b5651d';
const BAKED = '#7d3f0e';
const ICING = '#ffffff';
const GUM_A = '#ff2e88';
const GUM_B = '#19c24a';
const GUM_C = '#ffd400';

const clamp = (v: number, lo = 1.5, hi = 62.5): number => Math.max(lo, Math.min(hi, v));

/** A white icing zigzag from (x0, y) to (x1, y), amp tall. */
function zigzag(p: Painter, x0: number, x1: number, y: number, amp: number): void {
  const n = Math.max(2, Math.round(Math.abs(x1 - x0) / 2.5));
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) pts.push([x0 + ((x1 - x0) * i) / n, y + (i % 2 === 0 ? amp : -amp)]);
  p.path(pts, 1, ICING);
}

/** The bite: three tooth scallops into the suit's right side, as [cx, cy, r]. */
function bite(rig: Rig): [number, number, number][] {
  const t = rig.torso;
  const edge = t.x + t.w / 2 + 2;
  const r = Math.max(2.8, Math.min(t.w, t.h) * 0.16);
  const y = t.y - t.h * 0.12;
  return [
    [edge + 0.2, y - r * 1.45, r],
    [edge - r * 0.8, y, r * 1.15],
    [edge + 0.2, y + r * 1.45, r],
  ];
}

const gingerbread: Costume = {
  id: 'gingerbread',
  name: 'Bitten gingerbread person',
  order: 80,
  behind(p: Painter, rig: Rig): void {
    const t = rig.torso;
    const f = rig.feet;
    // Hood: a biscuit head that the real head pokes through.
    const c = rig.crown;
    const top = Math.max(2, c.y - 5);
    const bot = rig.chin.y + 2;
    const rx = Math.min(Math.max(rig.face.w, c.w) / 2 + 4.5, 30);
    const ry = (bot - top) / 2;
    p.ellipse(rig.face.x, top + ry, rx, ry, BAKED);
    p.ellipse(rig.face.x, top + ry, rx - 0.9, ry - 0.9, BISCUIT);
    // Piped icing all the way round the rim: a decorated biscuit, not a fur hood.
    // It is behind the head, so it cannot hide the face.
    const steps = Math.max(12, Math.round(((rx + ry) * Math.PI) / 3.2));
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      p.circle(rig.face.x + Math.cos(a) * (rx - 2.2), top + ry + Math.sin(a) * (ry - 2.2), 0.95, ICING);
    }
    // Legs: short, fat and rounded, down to the ground.
    const legY = Math.min(f.y, 60);
    for (const s of [-1, 1]) {
      const lx = clamp(t.x + s * (t.w / 2 - 1), 5, 59);
      p.line(t.x + s * t.w * 0.2, t.y + t.h * 0.2, lx, legY - 2.5, 7, BISCUIT);
      zigzag(p, lx - 2.5, lx + 2.5, legY - 3.2, 0.7);
    }
    // The viewer's left arm. The right one has been eaten.
    const h = rig.handL;
    const ax = clamp(h.x - 2, 4.5, 59.5);
    p.line(t.x - t.w * 0.3, t.y - t.h * 0.25, ax, h.y, 6.5, BISCUIT);
    p.line(ax + 2.2, h.y - 2.6, ax + 2.2, h.y + 2.6, 1, ICING);
  },
  wear(p: Painter, rig: Rig): void {
    const t = rig.torso;
    const rx = t.w / 2 + 2;
    const ry = t.h / 2 + 0.5;
    const holes = bite(rig);
    const inHole = (x: number, y: number): boolean => holes.some(([cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r);

    // The suit: a flat biscuit with a darker baked edge.
    p.ellipse(t.x, t.y, rx, ry, BAKED);
    p.ellipse(t.x, t.y - 0.4, rx - 1, ry - 1, BISCUIT);
    // Icing: a zigzag hem and a wobbly collar.
    zigzag(p, t.x - rx * 0.72, t.x + rx * 0.72, t.y + ry * 0.62, 1);
    zigzag(p, t.x - rx * 0.55, t.x + rx * 0.3, t.y - ry * 0.7, 0.8);
    // Gumdrop buttons, off-centre because nobody measured.
    const gums = [GUM_A, GUM_B, GUM_C];
    const n = t.h >= 18 ? 3 : 2;
    const r = Math.min(1.7, t.h / 11);
    for (let i = 0; i < n; i++) {
      const gy = t.y - ry * 0.38 + (i * ry * 0.72) / Math.max(1, n - 1);
      p.circle(t.x - 1 + (i % 2), gy, r, gums[i]!);
    }

    // The bite goes through suit and wearer alike: a dark toothmarked rim, then a real hole.
    const cells: Pt[] = [];
    for (let y = ROW_H / 2; y < U; y += ROW_H) for (let x = 0.5; x < U; x++) cells.push([x, y]);
    for (const [x, y] of cells) {
      const inSuit = ((x - t.x) / rx) ** 2 + ((y - t.y) / ry) ** 2 <= 1;
      if (inSuit && holes.some(([cx, cy, hr]) => (x - cx) ** 2 + (y - cy) ** 2 <= (hr + 1.1) ** 2)) p.dot(x, y, BAKED);
    }
    for (const [x, y] of cells) if (inHole(x, y)) p.dot(x, y, null);

    // Whatever the bite cut loose (a hand, a wing tip) went with it: unpick the pieces no longer joined to the suit.
    const key = (x: number, y: number): number => Math.floor(y / ROW_H) * 64 + Math.floor(x);
    const flood = (seeds: Pt[]): Map<number, Pt> => {
      const seen = new Map<number, Pt>();
      const todo = [...seeds];
      while (todo.length > 0) {
        const [x, y] = todo.pop()!;
        if (x < 0 || x >= U || y < 0 || y >= U || seen.has(key(x, y)) || p.at(x, y) === null) continue;
        seen.set(key(x, y), [x, y]);
        todo.push([x - 1, y], [x + 1, y], [x, y - ROW_H], [x, y + ROW_H]);
      }
      return seen;
    };
    const attached = flood([[t.x - 0.5, t.y]]);
    const rimmed = cells.filter(
      ([x, y]) => !inHole(x, y) && (inHole(x - 1, y) || inHole(x + 1, y) || inHole(x, y - ROW_H) || inHole(x, y + ROW_H)),
    );
    for (const [x, y] of flood(rimmed).values()) if (!attached.has(key(x, y))) p.dot(x, y, null);
  },
  top(p: Painter, rig: Rig): void {
    const t = rig.torso;
    // Crumbs falling from the bite.
    const holes = bite(rig);
    const [bx, by] = [holes[1]![0], holes[1]![1]];
    const crumbs: [number, number, number][] = [
      [3.5, 2, 2],
      [1.5, 6, 1.4],
      [5.5, 8, 1.8],
    ];
    for (const [dx, dy, size] of crumbs) {
      const y = Math.min(by + dy, rig.feet.y - 1);
      p.rect(clamp(bx + dx, 2, 60), y, size, size * 0.85, dy > 5 ? BAKED : BISCUIT);
    }
    p.rect(clamp(t.x + t.w / 2 + 4, 2, 59), Math.min(rig.feet.y, 60) - 0.8, 2.6, 1.6, BISCUIT);
  },
};

export default gingerbread;
