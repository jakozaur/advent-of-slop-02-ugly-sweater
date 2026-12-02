// Every file in creatures/, costumes/ is picked up by its default export. No list to maintain.
import type { Costume, Creature } from './types';

function collect<T extends { id: string; order: number }>(kind: string, mods: Record<string, { default: T }>): T[] {
  const items = Object.values(mods).map((m) => m.default);
  const seen = new Set<string>();
  for (const item of items) {
    if (seen.has(item.id)) throw new Error(`Duplicate ${kind} id '${item.id}'`);
    seen.add(item.id);
  }
  if (items.length === 0) throw new Error(`No ${kind} found`);
  return items.sort((a, b) => a.order - b.order);
}

export const creatures = collect<Creature>(
  'creature',
  import.meta.glob<{ default: Creature }>('./creatures/*.ts', { eager: true }),
);
export const costumes = collect<Costume>(
  'costume',
  import.meta.glob<{ default: Costume }>('./costumes/*.ts', { eager: true }),
);
