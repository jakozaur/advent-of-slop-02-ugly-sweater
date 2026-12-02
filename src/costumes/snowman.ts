import type { Painter, Pt } from '../painter';
import type { Costume, Rig } from '../types';

const SNOW = '#ffffff';
const SLUSH = '#bfe3f5';
const PUDDLE = '#4fb4ea';
const COAL = '#17171c';
const STICK = '#7a4a21';
const CARROT = '#ff7a00';
const LEAF = '#1faa3c';
const RED = '#e3172a';
const GREEN = '#12b04a';

const clamp = (v: number, lo = 1.5, hi = 62.5): number => Math.max(lo, Math.min(hi, v));

/** The vertical room the two snowballs get: from under the chin to the ground. */
function span(rig: Rig): { top: number; bot: number; h: number } {
  const t = rig.torso;
  const top = Math.max(t.y - t.h / 2, rig.chin.y + 1);
  const bot = Math.min(t.y + t.h / 2 + 1.5, rig.feet.y);
  if (bot - top < 4) throw new Error(`snowman: torso too flat to dress, got ${bot - top} units under the chin`);
  return { top, bot, h: bot - top };
}

const snowman: Costume = {
  id: 'snowman',
  name: 'Melting snowman',
  order: 70,
  behind(p: Painter, rig: Rig): void {
    // The puddle: wider than the creature, and still spreading to the viewer's right.
    const f = rig.feet;
    const y = Math.min(f.y + 0.5, 59.5);
    const l = clamp(f.x - f.w / 2 - 5, 2, 62);
    const r = clamp(f.x + f.w / 2 + 8, 2, 62);
    p.ellipse((l + r) / 2, y, (r - l) / 2, 2.6, PUDDLE);
    p.ellipse(clamp(r - 3, 4, 59), y + 1, 3, 1.6, PUDDLE);
    // Slush that has not finished melting.
    p.ellipse(f.x, y - 0.6, f.w / 2 + 1, 1.5, SLUSH);
  },
  wear(p: Painter, rig: Rig): void {
    const t = rig.torso;
    const s = span(rig);
    const loRx = t.w / 2 + 2.5;
    const loRy = s.h * 0.34;
    const loY = s.bot - loRy;
    const upRx = t.w * 0.38 + 1;
    const upRy = s.h * 0.27;
    const upY = s.top + upRy;

    // Stick arms: jammed into the top ball, out through the hands.
    for (const [side, hand] of [
      [-1, rig.handL],
      [1, rig.handR],
    ] as const) {
      const sx = t.x + side * upRx * 0.7;
      const ex = clamp(hand.x + side * 4);
      const ey = clamp(hand.y - 3);
      p.path(
        [
          [sx, upY],
          [hand.x, hand.y],
          [ex, ey],
        ],
        1.3,
        STICK,
      );
      // Only the right one keeps its twig fingers: the left hand is busy with the carrot.
      if (side === 1) {
        p.line(hand.x, hand.y, clamp(hand.x + 1), clamp(hand.y - 5), 1, STICK);
        p.line(hand.x, hand.y, clamp(hand.x + 5), clamp(hand.y + 1.5), 1, STICK);
      }
    }

    // Bottom ball: sagging, with a blue shadow and drips heading for the puddle.
    p.ellipse(t.x, loY, loRx, loRy, SLUSH);
    p.ellipse(t.x - 0.8, loY - 1, loRx - 1, loRy - 0.8, SNOW);
    for (const k of [-0.7, -0.1, 0.55]) {
      const dx = t.x + k * loRx;
      p.line(dx, loY, dx, Math.min(s.bot + 1.5 + Math.abs(k) * 2, rig.feet.y + 1), 2, SNOW);
    }
    // Top ball.
    p.ellipse(t.x, upY, upRx, upRy, SLUSH);
    p.ellipse(t.x - 0.6, upY - 0.6, upRx - 0.8, upRy - 0.6, SNOW);

    // Coal buttons, the lowest one sliding off.
    const r = Math.min(1.4, s.h / 12);
    p.circle(t.x, upY + upRy * 0.35, r, COAL);
    p.circle(t.x + 0.5, loY - loRy * 0.35, r, COAL);
    p.circle(t.x + 2.5, loY + loRy * 0.4, r, COAL);
  },
  top(p: Painter, rig: Rig): void {
    // Top hat: a size too small, but tall enough to be seen, perched off-centre where there is room for it.
    const c = rig.crown;
    const centred = rig.headgear === 'antennae' || rig.headgear === 'eyestalks' || rig.headgear === 'top-ears';
    const hw = Math.max(7, c.w * 0.6);
    const hh = Math.min(hw * 1.2, c.y - 2.5);
    const bx = c.x + (centred ? 0 : c.w * 0.14);
    const by = c.y + 0.4;
    const a = c.tilt + 0.22;
    const at = (u: number, v: number): Pt => [bx + u * Math.cos(a) + v * Math.sin(a), by + u * Math.sin(a) - v * Math.cos(a)];
    const quad = (u0: number, v0: number, u1: number, v1: number, ink: string): void =>
      p.poly([at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], ink);
    quad(-hw / 2, 0, hw / 2, hh, COAL);
    quad(-hw / 2, 1.3, hw / 2, 3.4, RED);
    const [lx, ly] = at(-hw / 2 - 2.2, 0.3);
    const [rx, ry] = at(hw / 2 + 2.2, 0.3);
    p.line(lx, ly, rx, ry, 1.7, COAL);

    // Scarf: under the mouth, never over it.
    const ch = rig.chin;
    const sy = Math.max(ch.y, rig.face.y + rig.face.h / 2);
    const sw = ch.w + 4;
    const sx = ch.x - sw / 2;
    const stripes = (x: number, y: number, w: number, h: number, alongX: boolean): void => {
      const n = Math.max(2, Math.round((alongX ? w : h) / 2));
      for (let i = 0; i < n; i++) {
        const ink = i % 2 === 0 ? RED : GREEN;
        if (alongX) p.rect(x + (i * w) / n, y, w / n, h, ink);
        else p.rect(x, y + (i * h) / n, w, h / n, ink);
      }
    };
    stripes(sx, sy, sw, 3, true);
    // The loose end hangs down the front, with a fringe.
    const tx = ch.x + sw / 2 - 4;
    const tl = Math.min(8, rig.feet.y - sy - 6);
    stripes(tx, sy + 2, 3.6, tl, false);
    for (const k of [0.4, 1.8, 3.2]) p.dot(tx + k, sy + 2 + tl + 0.3, RED);

    // The carrot: it fell off the face, so it is carried, point outwards.
    const h = rig.handL;
    const len = Math.min(9, h.x - 2);
    if (len < 3) throw new Error(`snowman: handL.x ${h.x} leaves no room for the carrot`);
    const tipY = clamp(h.y - len * 0.45);
    const tipX = h.x - len;
    p.line(h.x + 1.5, h.y + 0.8, h.x + 3, h.y - 1.4, 1, LEAF);
    p.line(h.x + 1.5, h.y + 0.8, h.x + 3.4, h.y + 1.6, 1, LEAF);
    p.poly(
      [
        [h.x + 1.5, h.y - 1.4],
        [h.x + 2.2, h.y + 2.2],
        [tipX, tipY],
      ],
      CARROT,
    );
  },
};

export default snowman;
