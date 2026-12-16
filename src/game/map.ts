/**
 * The run map: a branching route of stops, generated from the run's seed.
 * Three lanes, ten rows. Row 0 is always a fight, the second-to-last row is a
 * rest stop and the last row is the job's boss. In between, the player picks a
 * path through fights, elites, encounters, traders and rest stops.
 */
import type { Rng } from './rng';
import type { MapNode, NodeKind } from './types';

export const MAP_ROWS = 10;
export const LANES = 3;
/** Job story beats play after finishing these rows. */
export const STORY_ROWS = [2, 6];

export const ROW_NAMES = [
  'Dry Gulch Station',
  'The Rattlesnake Belt',
  'Hollow Moon Mine',
  'Concord Checkpoint',
  'Copperhead Flats',
  'Last Chance Saloon',
  'The Shattered Ring',
  "Widow's Reach",
  'Quiet Orbit',
  'Bastion Prime',
];

export const NODE_LABEL: Record<NodeKind, string> = {
  fight: 'Fight',
  elite: 'Elite',
  event: 'Encounter',
  shop: 'Trader',
  rest: 'Rest',
  boss: 'Boss',
};

function pickKind(rng: Rng, row: number, eliteBoost: boolean): NodeKind {
  const weights: [NodeKind, number][] = [
    ['fight', 45],
    ['event', 22],
    ['elite', row >= 3 ? (eliteBoost ? 24 : 12) : 0],
    ['shop', row >= 2 ? 10 : 0],
    ['rest', row >= 4 && row <= 6 ? 11 : 0],
  ];
  const total = weights.reduce((a, [, w]) => a + w, 0);
  let roll = rng.next() * total;
  for (const [kind, w] of weights) {
    if ((roll -= w) < 0) return kind;
  }
  return 'fight';
}

export function generateMap(rng: Rng, eliteBoost = false): (MapNode | null)[][] {
  const rows: (MapNode | null)[][] = [];
  for (let r = 0; r < MAP_ROWS; r++) {
    const row: (MapNode | null)[] = [];
    for (let lane = 0; lane < LANES; lane++) {
      let kind: NodeKind;
      if (r === 0) kind = 'fight';
      else if (r === MAP_ROWS - 2) kind = 'rest';
      else kind = pickKind(rng, r, eliteBoost);
      row.push({ kind, next: [] });
    }
    // Avoid a row of three identical special stops.
    if (r > 0 && r < MAP_ROWS - 2 && row.every((n) => n!.kind === row[0]!.kind) && row[0]!.kind !== 'fight') {
      row[1]!.kind = 'fight';
    }
    rows.push(row);
  }
  // The boss sits alone in the middle lane.
  rows[MAP_ROWS - 1] = [null, { kind: 'boss', next: [] }, null];

  // Paths: each lane leads straight on, sometimes also to a neighbor.
  for (let r = 0; r < MAP_ROWS - 1; r++) {
    for (let lane = 0; lane < LANES; lane++) {
      const node = rows[r][lane];
      if (!node) continue;
      if (r === MAP_ROWS - 2) {
        node.next = [1];
        continue;
      }
      const next = new Set([lane]);
      if (lane === 1) {
        if (rng.next() < 0.6) next.add(0);
        if (rng.next() < 0.6) next.add(2);
      } else if (rng.next() < 0.55) {
        next.add(1);
      }
      node.next = [...next].sort();
    }
  }
  return rows;
}
