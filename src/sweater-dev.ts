// Development only (sweater-dev.html is not part of the build): the knit renderer on a neutral background.
//   sweater-dev.html?c=rat&k=santa&p=0&s=0&seed=7            one sweater at 1400 px
//   sweater-dev.html?size=600&n=4                            n sweaters at 600 px, cycling through the options
//   sweater-dev.html?crop=300,300,350,350&zoom=4             a magnified crop of the 1400 px render
//   &from=8 starts the cycle at the ninth combination; &ko=3 steps the costume independently.
//   &bg=%23222 changes the background.
import { composeMotif } from './compose';
import { palettes } from './palettes';
import { slogans } from './slogans';
import { renderSweater } from './sweater';
import type { Costume, Creature } from './types';

const q = new URLSearchParams(location.search);
const sheet = document.querySelector<HTMLElement>('#sheet');
if (sheet === null) throw new Error('Missing #sheet');
document.body.style.background = q.get('bg') ?? '#d9d4cc';

// Loaded one by one, so that a file another agent is still writing does not take the page down.
async function load<T>(files: Record<string, () => Promise<{ default: T }>>): Promise<T[]> {
  const out: T[] = [];
  for (const [path, importer] of Object.entries(files)) {
    try {
      out.push((await importer()).default);
    } catch (e) {
      console.warn(`skipped ${path}: ${String(e)}`);
    }
  }
  return out;
}
const byOrder = (a: { order: number }, b: { order: number }): number => a.order - b.order;
const creatures = (await load(import.meta.glob<{ default: Creature }>('./creatures/*.ts'))).sort(byOrder);
const costumes = (await load(import.meta.glob<{ default: Costume }>('./costumes/*.ts'))).sort(byOrder);

function pick<T extends { id: string }>(kind: string, items: T[], key: string | null, n: number): T {
  const item = key === null ? items[n % items.length] : (items.find((i) => i.id === key) ?? items[Number(key)]);
  if (item === undefined) throw new Error(`no ${kind} '${key}'`);
  return item;
}

const size = Number(q.get('size') ?? 1400);
const count = Number(q.get('n') ?? 1);
const crop = q.get('crop')?.split(',').map(Number);
const zoom = Number(q.get('zoom') ?? 4);

const from = Number(q.get('from') ?? 0);
const costumeStep = Number(q.get('ko') ?? 5);
for (let n = from; n < from + count; n++) {
  const creature = pick('creature', creatures, q.get('c'), n * 3);
  const costume = pick('costume', costumes, q.get('k'), n * costumeStep);
  const palette = pick('palette', palettes, q.get('p'), n);
  const slogan = pick('slogan', slogans, q.get('s'), n);
  const seed = Number(q.get('seed') ?? 7) + n;
  const canvas = document.createElement('canvas');
  const motif = composeMotif(creature, costume);
  const cold = performance.now();
  renderSweater(canvas, { motif, slogan, palette, seed });
  console.warn(`first render (builds the stitch sprites): ${(performance.now() - cold).toFixed(0)} ms`);
  const t0 = performance.now();
  renderSweater(canvas, { motif, slogan, palette, seed });
  console.warn(`${creature.id}+${costume.id}+${palette.id}+${slogan.id}: ${(performance.now() - t0).toFixed(0)} ms (second render)`);
  document.title = `${(performance.now() - t0).toFixed(0)} ms`;
  if (crop !== undefined) {
    const [x = 0, y = 0, w = 350, h = 350] = crop;
    const big = document.createElement('canvas');
    big.width = w * zoom;
    big.height = h * zoom;
    const g = big.getContext('2d')!;
    g.fillStyle = q.get('bg') ?? '#d9d4cc';
    g.fillRect(0, 0, big.width, big.height);
    g.imageSmoothingEnabled = false;
    g.drawImage(canvas, x, y, w, h, 0, 0, big.width, big.height);
    sheet.append(big);
  } else {
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    canvas.title = `${creature.id} ${costume.id} ${palette.id} ${slogan.id}`;
    sheet.append(canvas);
  }
}

// ?test=1: every glyph on one sweater. ?test=2: the same spec twice gives the same pixels, and a bad slogan fails loudly.
const test = q.get('test');
if (test !== null) {
  const motif = composeMotif(creatures[0]!, costumes[0]!);
  const palette = palettes[0]!;
  const spec = { motif, palette, seed: 5, slogan: { id: 't', name: 't', order: 0, top: ['ABCDEFGHIJKLMN', "OPQRSTUVWXYZ'-"], bottom: ['0123456789 .,!', '?&: WIDE LINE!'] } };
  const a = document.createElement('canvas');
  renderSweater(a, spec);
  a.style.width = '1400px';
  sheet.replaceChildren(a);
  if (crop !== undefined) {
    // The same magnified crop as above, of the glyph sheet.
    const [x = 0, y = 0, w = 350, h = 350] = crop;
    const big = document.createElement('canvas');
    big.width = w * zoom;
    big.height = h * zoom;
    const g = big.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    g.drawImage(a, x, y, w, h, 0, 0, big.width, big.height);
    sheet.replaceChildren(big);
  }
  if (test === '2') {
    const b = document.createElement('canvas');
    renderSweater(b, spec);
    console.warn(`deterministic: ${a.toDataURL() === b.toDataURL()}`);
    renderSweater(b, { ...spec, seed: 6 });
    console.warn(`seed changes it: ${a.toDataURL() !== b.toDataURL()}`);
    for (const top of [['NO lowercase'], ['FIFTEEN CHARS!!'], ['A', 'B', 'C']]) {
      try {
        renderSweater(b, { ...spec, slogan: { ...spec.slogan, top } });
        console.error(`no throw for ${JSON.stringify(top)}`);
      } catch (e) {
        console.warn(`throws: ${String(e)}`);
      }
    }
  }
}
