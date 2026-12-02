// Development only (dev.html is not part of the build): a contact sheet of flat motifs.
//   dev.html?c=rat,slug&k=santa,tree&scale=6&rig=1
// c: creature ids (default all), k: costume ids (default all, 'none' for the bare creature),
// scale: pixels per stitch column, rig=1: draw the rig on top.
// Each file is imported on its own, so one broken file does not take the sheet down.
import { Painter, ROW_H } from './painter';
import type { Costume, Creature, Motif } from './types';

const params = new URLSearchParams(location.search);
const scale = Number(params.get('scale') ?? 6);
const showRig = params.get('rig') === '1';
const sheet = document.querySelector<HTMLElement>('#sheet');
if (sheet === null) throw new Error('Missing #sheet');

const creatureFiles = import.meta.glob<{ default: Creature }>('./creatures/*.ts');
const costumeFiles = import.meta.glob<{ default: Costume }>('./costumes/*.ts');

async function load<T>(files: Record<string, () => Promise<{ default: T }>>, ids: string[] | null): Promise<Map<string, T | Error>> {
  const out = new Map<string, T | Error>();
  for (const [path, importer] of Object.entries(files)) {
    const id = path.replace(/^.*\/(.+)\.ts$/, '$1');
    if (ids !== null && !ids.includes(id)) continue;
    try {
      out.set(id, (await importer()).default);
    } catch (e) {
      out.set(id, e instanceof Error ? e : new Error(String(e)));
    }
  }
  for (const id of ids ?? []) {
    if (id !== 'none' && !out.has(id)) out.set(id, new Error(`no file ${id}.ts`));
  }
  return out;
}

function draw(motif: Motif, creature: Creature): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const sh = scale * ROW_H;
  canvas.width = motif.cols * scale;
  canvas.height = Math.round(motif.rows * sh);
  const ctx = canvas.getContext('2d');
  if (ctx === null) throw new Error('no 2d context');
  // Two loud backgrounds, to check that the figure reads on both.
  ctx.fillStyle = '#0f7a3d';
  ctx.fillRect(0, 0, canvas.width / 2, canvas.height);
  ctx.fillStyle = '#c2183a';
  ctx.fillRect(canvas.width / 2, 0, canvas.width / 2, canvas.height);
  for (let r = 0; r < motif.rows; r++) {
    for (let c = 0; c < motif.cols; c++) {
      const cell = motif.cells[r * motif.cols + c] ?? null;
      if (cell === null) continue;
      ctx.fillStyle = cell === 'outline' ? '#fff8e0' : cell;
      ctx.fillRect(c * scale, Math.floor(r * sh), scale, Math.ceil(sh));
    }
  }
  if (showRig) {
    const g = creature.rig;
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#00e5ff';
    const box = (x: number, y: number, w: number, h: number): void =>
      ctx.strokeRect((x - w / 2) * scale, (y - h / 2) * scale, w * scale, h * scale);
    box(g.face.x, g.face.y, g.face.w, g.face.h);
    box(g.torso.x, g.torso.y, g.torso.w, g.torso.h);
    ctx.strokeStyle = '#ffee00';
    const bar = (x: number, y: number, w: number): void => {
      ctx.beginPath();
      ctx.moveTo((x - w / 2) * scale, y * scale);
      ctx.lineTo((x + w / 2) * scale, y * scale);
      ctx.stroke();
    };
    bar(g.crown.x, g.crown.y, g.crown.w);
    bar(g.chin.x, g.chin.y, g.chin.w);
    bar(g.feet.x, g.feet.y, g.feet.w);
    ctx.fillStyle = '#ff00ff';
    for (const h of [g.handL, g.handR]) ctx.fillRect(h.x * scale - 3, h.y * scale - 3, 6, 6);
  }
  return canvas;
}

function figure(label: string, content: HTMLElement): void {
  const fig = document.createElement('figure');
  const cap = document.createElement('figcaption');
  cap.textContent = label;
  fig.append(cap, content);
  sheet!.append(fig);
}

function failure(label: string, e: unknown): void {
  const div = document.createElement('div');
  div.className = 'err';
  div.textContent = e instanceof Error ? `${e.message}` : String(e);
  figure(label, div);
  console.error(`${label}: ${div.textContent}`);
}

const creatureIds = params.get('c')?.split(',') ?? null;
const costumeIds = params.get('k')?.split(',') ?? null;
const cs = await load(creatureFiles, creatureIds);
const ks: Map<string, Costume | Error> = await load(costumeFiles, costumeIds);
if (costumeIds?.includes('none')) ks.set('none', { id: 'none', name: 'none', order: 0 });

for (const [cid, creature] of cs) {
  for (const [kid, costume] of ks) {
    const label = `${cid} + ${kid}`;
    if (creature instanceof Error) {
      failure(label, creature);
      continue;
    }
    if (costume instanceof Error) {
      failure(label, costume);
      continue;
    }
    try {
      const p = new Painter();
      costume.behind?.(p, creature.rig);
      creature.body(p);
      costume.wear?.(p, creature.rig);
      creature.face(p);
      costume.top?.(p, creature.rig);
      figure(label, draw(p.finish(), creature));
    } catch (e) {
      failure(label, e);
    }
  }
}
(window as unknown as { __ready: boolean }).__ready = true;
