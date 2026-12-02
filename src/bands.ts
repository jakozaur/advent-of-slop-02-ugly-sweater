// Fair-isle pattern bands: stacks of small repeating figures, picked from a seeded generator.
// A band only says which yarn slot a stitch uses; the sweater maps slots to palette colours.

/** 0: the base yarn, 1 to 3: accentA, accentB, accentC. */
export type Slot = 0 | 1 | 2 | 3;

/** Yarn slot at a column (0 is the centre line of the panel, negative to the left) and a row of the stack. */
export type Bands = (col: number, row: number) => Slot;

interface Pattern {
  name: string;
  /** '.' background, '1' and '2' the two foreground yarns. Every row has the same length: the repeat. */
  rows: string[];
}

const PATTERNS: Pattern[] = [
  { name: 'snowflake', rows: ['...1.....', '.1.1.1...', '..121....', '1122211..', '..121....', '.1.1.1...', '...1.....'] },
  { name: 'tree', rows: ['...1....', '..111...', '..111...', '.11111..', '.11111..', '1111111.', '...2....'] },
  { name: 'heart', rows: ['.11.11..', '1111111.', '1111111.', '.11111..', '..111...', '...1....'] },
  { name: 'diamond', rows: ['...1....', '..111...', '.11211..', '1122211.', '.11211..', '..111...', '...1....'] },
  { name: 'zigzag', rows: ['1....1', '11..11', '.1111.', '..11..'] },
  { name: 'ricrac', rows: ['1...', '.1.1', '..1.'] },
  { name: 'checks', rows: ['11..', '11..', '..11', '..11'] },
  { name: 'candy', rows: ['11..', '.11.', '..11', '1..1'] },
  { name: 'dots', rows: ['1...', '....', '..2.'] },
  { name: 'pips', rows: ['1.2.'] },
  { name: 'crosses', rows: ['.1...2', '111.2.', '.1...2'] },
];

interface Strip {
  rows: string[];
  bg: Slot;
  fg1: Slot;
  fg2: Slot;
}

function pick<T>(rnd: () => number, items: readonly T[]): T {
  const item = items[Math.floor(rnd() * items.length)];
  if (item === undefined) throw new Error('bands: nothing to pick from');
  return item;
}

/**
 * A stack of bands `height` rows tall. `loud` is the share of bands knitted on an accent background
 * instead of the base yarn (sleeves want most of them, the body fewer).
 */
export function buildBands(rnd: () => number, height: number, loud: number): Bands {
  const table: { strip: Strip; row: number }[] = [];
  const solid = (slot: Slot): Strip => ({ rows: ['.'], bg: slot, fg1: slot, fg2: slot });
  const push = (strip: Strip): void => {
    for (let r = 0; r < strip.rows.length && table.length < height; r++) table.push({ strip, row: r });
  };
  let last = '';
  let lastBg: Slot = 0;
  while (table.length < height) {
    const left = height - table.length;
    const onAccent = rnd() < loud;
    const pad = onAccent ? 2 : 0;
    const fits = PATTERNS.filter((p) => p.rows.length + pad <= left && p.name !== last);
    if (fits.length === 0) {
      // Too little room for a figure: finish with plain stripes.
      const slot = pick<Slot>(rnd, [1, 2]);
      push(solid(slot === lastBg ? 0 : slot));
      lastBg = 0;
      continue;
    }
    const pat = pick(rnd, fits);
    last = pat.name;
    let strip: Strip;
    if (onAccent) {
      const bg = pick<Slot>(rnd, ([1, 2, 3] as const).filter((s) => s !== lastBg));
      const others = ([0, 1, 2, 3] as const).filter((s) => s !== bg);
      const fg1 = pick<Slot>(rnd, others);
      const fg2 = pick<Slot>(rnd, others.filter((s) => s !== fg1));
      const blank = '.'.repeat(pat.rows[0]!.length);
      strip = { rows: [blank, ...pat.rows, blank], bg, fg1, fg2 };
      lastBg = bg;
    } else {
      // On the base yarn only accentA and accentB are sure to show.
      const fg1 = pick<Slot>(rnd, [1, 2]);
      const fg2 = pick<Slot>(rnd, fg1 === 1 ? [2, 3] : [1, 3]);
      strip = { rows: pat.rows, bg: 0, fg1, fg2 };
      lastBg = 0;
    }
    push(strip);
    // A breather, sometimes with a thin stripe in it.
    if (!onAccent) push(solid(0));
    if (rnd() < 0.6) {
      push(solid(pick<Slot>(rnd, ([1, 2, 3] as const).filter((s) => s !== lastBg))));
      push(solid(0));
      lastBg = 0;
    }
  }
  return (col, row) => {
    const entry = table[row];
    if (entry === undefined) throw new Error(`bands: row ${row} is outside the ${table.length} rows that were built`);
    const { strip } = entry;
    const line = strip.rows[entry.row]!;
    const w = line.length;
    // Centre the repeat on the panel's centre line, so that both halves mirror.
    const ch = line[(((col + (w >> 1)) % w) + w) % w];
    return ch === '1' ? strip.fg1 : ch === '2' ? strip.fg2 : strip.bg;
  };
}
