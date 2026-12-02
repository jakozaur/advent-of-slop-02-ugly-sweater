// The contract between creatures, costumes, slogans, palettes and the sweater renderer.
// Everything is drawn in "motif units": a 64 x 64 square, x to the right, y down, (0, 0) top left.
// The Painter turns that into knit stitches (64 columns x 76 rows; a stitch is wider than it is tall).

import type { Painter } from './painter';

/** A yarn colour, always '#rrggbb'. */
export type Color = string;

export interface Point {
  x: number;
  y: number;
}

/**
 * Where a creature's parts are, so that any costume fits any creature.
 * Conventions every creature follows: it stands upright, facing the viewer, centred near x = 32,
 * the crown is at y >= 13 (hats need the room above), the feet are at y <= 60, and nothing is drawn
 * outside 2..62 on either axis. "L" is the viewer's left (smaller x).
 */
export interface Rig {
  /** Top of the head, where a hat sits. w: usable width for a brim. tilt: radians, 0 is upright. */
  crown: { x: number; y: number; w: number; tilt: number };
  /** Centre and size of what must stay visible: eyes, nose, mouth. Costumes do not cover this box. */
  face: { x: number; y: number; w: number; h: number };
  /** Just under the mouth: beards, scarves, bow ties and collars hang from here. w: jaw or neck width. */
  chin: { x: number; y: number; w: number };
  /** Centre and size of the torso. Clothing covers this. */
  torso: { x: number; y: number; w: number; h: number };
  /** Tips of the front limbs (or where they would be), for held props. */
  handL: Point;
  handR: Point;
  /** The ground line under the creature. */
  feet: { x: number; y: number; w: number };
  /** What sticks out of the head, so that hats and antlers can work around it. */
  headgear: 'none' | 'side-ears' | 'top-ears' | 'antennae' | 'eyestalks';
}

/**
 * A creature. Painted in two passes so that clothing can go between them:
 * costume.behind -> creature.body -> costume.wear -> creature.face -> costume.top
 */
export interface Creature {
  id: string;
  /** Dropdown label, e.g. "Dumpster rat". */
  name: string;
  /** Position in the dropdown, lowest first. */
  order: number;
  rig: Rig;
  /** Everything except the features that must survive clothing: silhouette, limbs, tail, ears. */
  body(p: Painter): void;
  /** Eyes, nose, mouth, teeth, whiskers, antennae: what makes it recognisably this creature. */
  face(p: Painter): void;
}

/** A costume. It only knows the rig, never the creature. Every pass is optional. */
export interface Costume {
  id: string;
  /** Dropdown label, e.g. "Bargain-bin Santa". */
  name: string;
  order: number;
  /** Behind the creature: wings, a sack, a halo glow, a tree silhouette. */
  behind?(p: Painter, rig: Rig): void;
  /** On the torso, over the body, under the face: coats, wrapping, belts. */
  wear?(p: Painter, rig: Rig): void;
  /** In front of everything: hats, beards, held props. Keep rig.face visible. */
  top?(p: Painter, rig: Rig): void;
}

/** The finished creature in costume, as stitches. Row-major, cols * rows entries. */
export interface Motif {
  cols: number;
  rows: number;
  /** A yarn colour, 'outline' (the 1-stitch contour added around the figure), or null (sweater shows). */
  cells: (Color | 'outline' | null)[];
}

/**
 * Knitted text above and below the creature. Each of top and bottom has 1 or 2 lines.
 * A line has at most 14 characters, from: A-Z 0-9 space . , ! ? ' - & :
 */
export interface Slogan {
  id: string;
  /** Dropdown label: the whole slogan in sentence case. */
  name: string;
  order: number;
  top: string[];
  bottom: string[];
}

/** The yarns of the sweater itself. Loud, and clashing on purpose. */
export interface Palette {
  id: string;
  /** Dropdown label, e.g. "Radioactive eggnog". */
  name: string;
  order: number;
  /** The main body colour. */
  base: Color;
  /** Pattern bands and sleeves. accentA and accentB must both contrast with base. */
  accentA: Color;
  accentB: Color;
  accentC: Color;
  /** Collar, cuffs and hem. */
  rib: Color;
  /** The contour around the creature. Must contrast with base. */
  outline: Color;
  /** Slogan letters. Must contrast with base. */
  text: Color;
}

export interface SweaterSpec {
  motif: Motif;
  slogan: Slogan;
  palette: Palette;
  /** Seeds every random choice (yarn variation, fuzz, pattern picks), so a link reproduces the sweater. */
  seed: number;
}
