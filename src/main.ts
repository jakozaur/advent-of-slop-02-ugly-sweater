// The catalogue page around the sweater: four dropdowns with locks, the hash as state, and the copy.
import { composeMotif } from './compose';
import { palettes } from './palettes';
import { costumes, creatures } from './registry';
import { slogans } from './slogans';
import { renderSweater } from './sweater';
import { catalogueCopy } from './ui-copy';

// Hash format: #creature=<id>&costume=<id>&slogan=<id>&yarn=<id>&seed=<1..999999>
const KEYS = ['creature', 'costume', 'slogan', 'yarn'] as const;
type Key = (typeof KEYS)[number];
type Ids = Record<Key, string>;

interface Option {
  id: string;
  name: string;
  order: number;
}

const OPTIONS: Record<Key, readonly Option[]> = {
  creature: creatures,
  costume: costumes,
  slogan: [...slogans].sort((a, b) => a.order - b.order),
  yarn: [...palettes].sort((a, b) => a.order - b.order),
};
const LABELS: Record<Key, string> = { creature: 'Creature', costume: 'Costume', slogan: 'Slogan', yarn: 'Yarn' };
const MAX_SEED = 999999;

function el<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (found === null) throw new Error(`Missing #${id} in index.html`);
  return found as T;
}

function byId<T extends { id: string }>(kind: string, items: readonly T[], id: string): T {
  const item = items.find((i) => i.id === id);
  if (item === undefined) throw new Error(`Unknown ${kind} id '${id}'`);
  return item;
}

function randomId(key: Key): string {
  const items = OPTIONS[key];
  const item = items[Math.floor(Math.random() * items.length)];
  if (item === undefined) throw new Error(`No ${key} options to choose from`);
  return item.id;
}

function randomSeed(): number {
  return 1 + Math.floor(Math.random() * MAX_SEED);
}

let canvas = el<HTMLCanvasElement>('sweater');
const status = el<HTMLParagraphElement>('status');
const selects = {} as Record<Key, HTMLSelectElement>;
const locks = {} as Record<Key, HTMLInputElement>;

// One order-form row per dropdown: label, select, and a tick box that keeps the choice through "Surprise me".
for (const key of KEYS) {
  const label = document.createElement('label');
  label.htmlFor = `pick-${key}`;
  label.textContent = LABELS[key];

  const select = document.createElement('select');
  select.id = `pick-${key}`;
  for (const option of OPTIONS[key]) select.add(new Option(option.name, option.id));
  select.addEventListener('change', () => {
    state.ids[key] = select.value;
    commit();
  });

  const keep = document.createElement('label');
  keep.className = 'keep';
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.id = `lock-${key}`;
  box.setAttribute('aria-label', `Keep this ${key} when surprising me`);
  const word = document.createElement('span');
  word.textContent = 'keep';
  word.setAttribute('aria-hidden', 'true');
  keep.append(box, word);

  el('rows').append(label, select, keep);
  selects[key] = select;
  locks[key] = box;
}

/**
 * Reads the hash. Missing parts are random; unknown ids are random too, with a warning that names them,
 * in the console and (through `problems`) on the order form.
 */
function readHash(problems: string[]): { ids: Ids; seed: number } {
  const params = new URLSearchParams(location.hash.slice(1));
  const ids = {} as Ids;
  for (const key of KEYS) {
    const id = params.get(key);
    if (id !== null && OPTIONS[key].some((o) => o.id === id)) {
      ids[key] = id;
      continue;
    }
    if (id !== null) {
      console.warn(`Unknown ${key} '${id}' in the link, picking a random one`);
      problems.push(`${key} '${id}'`);
    }
    ids[key] = randomId(key);
  }
  const raw = params.get('seed');
  const seed = Number(raw);
  if (raw !== null && /^\d+$/.test(raw) && seed >= 1 && seed <= MAX_SEED) return { ids, seed };
  if (raw !== null) {
    console.warn(`Bad seed '${raw}' in the link, picking a random one`);
    problems.push(`seed '${raw}'`);
  }
  return { ids, seed: randomSeed() };
}

/** The state the address bar asks for, and what to tell the customer if part of it was not in the catalogue. */
function fromHash(): { state: { ids: Ids; seed: number }; notice: string } {
  const problems: string[] = [];
  const read = readHash(problems);
  const notice = problems.length === 0 ? '' : `Not in this catalogue: ${problems.join(', ')}. We substituted at random.`;
  return { state: read, notice };
}

function hashOf(s: { ids: Ids; seed: number }): string {
  const params = new URLSearchParams();
  for (const key of KEYS) params.set(key, s.ids[key]);
  params.set('seed', String(s.seed));
  return `#${params.toString()}`;
}

const opened = fromHash();
let state = opened.state;

// The renderer is only pixel-for-pixel reproducible on a canvas that has never been drawn on: in Chrome a second
// render on the same canvas differs in a few thousand pixels, and so does copying a finished render onto a used
// canvas. A link must reproduce the sweater exactly, so every sweater gets a new canvas element, which takes the
// place of the old one, exactly as on a freshly opened page.
function knit(spec: Parameters<typeof renderSweater>[1]): void {
  const fresh = document.createElement('canvas');
  fresh.id = canvas.id;
  fresh.setAttribute('role', 'img');
  // Asking first decides how the canvas is drawn: in software, always. Otherwise Chrome moves canvases off the
  // GPU once a page has read pixels back (Download PNG does), and the two rasterisers disagree on fine detail.
  if (fresh.getContext('2d', { willReadFrequently: true }) === null) throw new Error('No 2d context for the sweater');
  renderSweater(fresh, spec);
  canvas.replaceWith(fresh);
  canvas = fresh;
}

function text(id: string, value: string): void {
  el(id).textContent = value;
}

/** Shows the current state everywhere: address bar, dropdowns, sweater, copy. `notice` goes to the status line. */
function commit(notice = ''): void {
  // replaceState does not fire hashchange, so this never loops; it also keeps Back leaving the page.
  if (location.hash !== hashOf(state)) history.replaceState(null, '', hashOf(state));
  for (const key of KEYS) selects[key].value = state.ids[key];

  const creature = byId('creature', creatures, state.ids.creature);
  const costume = byId('costume', costumes, state.ids.costume);
  const slogan = byId('slogan', slogans, state.ids.slogan);
  const palette = byId('yarn', palettes, state.ids.yarn);
  knit({ motif: composeMotif(creature, costume), slogan, palette, seed: state.seed });
  canvas.setAttribute(
    'aria-label',
    `Knitted sweater in ${palette.name}: ${creature.name} dressed as ${costume.name}, with the words ${slogan.name}`,
  );

  const copy = catalogueCopy({ creature, costume, slogan, palette, seed: state.seed });
  text('product-name', copy.name);
  text('caption', `Fig. ${copy.code}. Shown actual ugliness. Model declined to be photographed.`);
  text('flash-price', copy.price);
  text('price', copy.price);
  text('was', copy.was);
  text('blurb', copy.blurb);
  text('terms', copy.terms);
  el('care').replaceChildren(
    ...copy.care.map((line) => {
      const li = document.createElement('li');
      li.textContent = line;
      return li;
    }),
  );
  el('reviews').replaceChildren(
    ...copy.reviews.map((review) => {
      const figure = document.createElement('figure');
      const stars = document.createElement('p');
      stars.className = 'stars';
      stars.textContent = '★'.repeat(review.stars) + '☆'.repeat(5 - review.stars);
      stars.setAttribute('aria-label', `${review.stars} out of 5 stars`);
      stars.setAttribute('role', 'img');
      const quote = document.createElement('blockquote');
      quote.textContent = review.text;
      const who = document.createElement('figcaption');
      who.textContent = review.who;
      figure.append(stars, quote, who);
      return figure;
    }),
  );
  document.title = `${copy.name} | Regrettable Knits`;
  status.textContent = notice;
}

function fileName(): string {
  const { creature, costume, slogan, yarn } = state.ids;
  return `regrettable-knits-${creature}-${costume}-${slogan}-${yarn}-${state.seed}.png`;
}

el('surprise').addEventListener('click', () => {
  for (const key of KEYS) if (!locks[key].checked) state.ids[key] = randomId(key);
  state.seed = randomSeed();
  commit();
  // Restart the one-shot wobble of the price flash, the only thing that moves on this page.
  const flash = document.querySelector<HTMLElement>('.flash');
  if (flash === null) throw new Error('Missing .flash in index.html');
  flash.classList.remove('wobble');
  void flash.offsetWidth;
  flash.classList.add('wobble');
});

el('download').addEventListener('click', () => {
  const name = fileName();
  canvas.toBlob((blob) => {
    if (blob === null) {
      status.textContent = `Download failed: the browser gave no PNG for ${name}.`;
      throw new Error(`Download failed: the canvas gave no PNG for ${name}`);
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    status.textContent = `Downloaded ${name}`;
  }, 'image/png');
});

function copyFailed(reason: unknown): void {
  status.textContent = 'Copy link failed: copy the address from the address bar instead.';
  console.error(`Copy link failed: ${String(reason)}`);
}

el('copy-link').addEventListener('click', () => {
  // Absent outside https and localhost, whatever the types say.
  const clipboard: Clipboard | undefined = navigator.clipboard;
  if (clipboard === undefined) {
    copyFailed('this browser offers no clipboard here');
    return;
  }
  clipboard.writeText(location.href).then(() => {
    status.textContent = 'Link copied. It reproduces this sweater.';
  }, copyFailed);
});

window.addEventListener('hashchange', () => {
  const next = fromHash();
  state = next.state;
  commit(next.notice);
});

commit(opened.notice);
