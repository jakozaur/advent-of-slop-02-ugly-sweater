import { Painter } from './painter';
import type { Costume, Creature, Motif } from './types';

/** Dresses the creature: behind, body, clothing, face, then hats and props. */
export function composeMotif(creature: Creature, costume: Costume): Motif {
  const p = new Painter();
  costume.behind?.(p, creature.rig);
  creature.body(p);
  costume.wear?.(p, creature.rig);
  creature.face(p);
  costume.top?.(p, creature.rig);
  return p.finish();
}
