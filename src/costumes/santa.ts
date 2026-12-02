import type { Painter, Pt } from '../painter';
import type { Costume, Rig } from '../types';

const RED = '#d81e2c';
const RED_DARK = '#9c1220';
const WHITE = '#ffffff';
const BLACK = '#17171c';
const GOLD = '#f4c430';

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

const santa: Costume = {
  id: 'santa',
  name: 'Bargain-bin Santa',
  order: 10,
  wear(p: Painter, rig: Rig): void {
    const { x, y, w, h } = rig.torso;
    // Coat: covers the torso, a little too big.
    p.ellipse(x, y, w / 2 + 1.5, h / 2 + 0.5, RED);
    // Below the belly it hangs straight, so the fur hem has coat above it along its whole width.
    p.rect(x - w / 2 - 1, y, w + 2, h / 2 - 0.4, RED);
    p.rect(x - 1.5, y - h / 2, 3, h, WHITE);
    p.rect(x - w / 2 - 1, y + h / 2 - 3, w + 2, 2.6, WHITE);
    // Belt and buckle.
    p.rect(x - w / 2 - 1, y + 1, w + 2, 3.4, BLACK);
    p.rect(x - 2.6, y + 0.4, 5.2, 4.6, GOLD);
    p.rect(x - 1.2, y + 1.6, 2.4, 2.2, BLACK);
  },
  top(p: Painter, rig: Rig): void {
    const { crown, headgear } = rig;
    // Ears, antennae and eyestalks leave no room for a floppy hat: there it stands stiff, narrower, pompom on top.
    const crowded = headgear === 'top-ears' || headgear === 'antennae' || headgear === 'eyestalks';
    const stiff = headgear !== 'none';
    const w = crown.w * (crowded ? 0.75 : 1);
    const cos = Math.cos(crown.tilt);
    const sin = Math.sin(crown.tilt);
    // Hat space: dx to the viewer's right, dy up from the crown, turned by the tilt, kept on the sweater.
    const at = (dx: number, dy: number, margin = 2): Pt => [
      clamp(crown.x + dx * cos + dy * sin, margin, 64 - margin),
      clamp(crown.y + dx * sin - dy * cos, margin, 64 - margin),
    ];
    if (stiff) {
      p.poly([at(-w / 2, -1), at(w / 2, -1), at(w * 0.22 + 1.6, 6), at(2.4, 9), at(0.2, 8.4)], RED);
      p.line(...at(1.4, 7.4), ...at(w * 0.3, 2.4), 1, RED_DARK);
      p.circle(...at(2.8, 9.4, 4.4), 2.4, WHITE);
    } else {
      // Flops over to the viewer's right.
      p.poly([at(-w / 2, -1), at(w / 2, -1), at(w / 2 + 6, 6), at(1, 11)], RED);
      p.line(...at(2, 9), ...at(w / 2 + 5, 5), 1, RED_DARK);
      p.circle(...at(w / 2 + 7, 4.5, 4.6), 2.6, WHITE);
    }
    p.line(...at(-w / 2 - 1, -1), ...at(w / 2 + 1, -1), 3, WHITE);
    // Beard: starts under the chin, so the whole mouth stays visible, and is short enough to leave some neck.
    const c = rig.chin;
    p.ellipse(c.x, c.y + 3.4, c.w / 2 + 2, 3.4, WHITE);
    p.circle(c.x - c.w / 2 - 1, c.y + 2, 2, WHITE);
    p.circle(c.x + c.w / 2 + 1, c.y + 2, 2, WHITE);
  },
};

export default santa;
