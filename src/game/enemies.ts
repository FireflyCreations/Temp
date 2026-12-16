import type { EnemyDef, FloorKind } from './types';

const defs: EnemyDef[] = [
  {
    id: 'claimJumpers',
    name: 'Claim Jumpers',
    portrait: '🦹',
    maxHp: 30,
    tier: 'normal',
    flavor: 'Two prospectors who decided your cargo was their claim.',
    moves: [
      { name: 'Pickaxe Swing', actions: [{ kind: 'attack', damage: 7 }] },
      { name: 'Dig In', actions: [{ kind: 'block', amount: 7 }, { kind: 'attack', damage: 4 }] },
      { name: 'Pickaxe Swing', actions: [{ kind: 'attack', damage: 7 }] },
    ],
  },
  {
    id: 'rustlerDrones',
    name: 'Rustler Drones',
    portrait: '🛸',
    maxHp: 24,
    tier: 'normal',
    flavor: 'Cheap, buzzing, and very interested in your fuel cells.',
    moves: [
      { name: 'Strafing Run', actions: [{ kind: 'attack', damage: 2, times: 3 }] },
      { name: 'Ram', actions: [{ kind: 'attack', damage: 8 }] },
    ],
  },
  {
    id: 'bountyHunter',
    name: 'Bounty Hunter',
    portrait: '🥷',
    maxHp: 40,
    tier: 'normal',
    flavor: 'Somebody put a price on your crew. He means to collect.',
    moves: [
      { name: 'Rifle Shot', actions: [{ kind: 'attack', damage: 9 }] },
      { name: 'Cold Stare', actions: [{ kind: 'debuff', status: 'rattled', amount: 2 }] },
      { name: 'Point Blank', actions: [{ kind: 'attack', damage: 12 }] },
    ],
  },
  {
    id: 'dustDevil',
    name: 'Dust Devil',
    portrait: '🌪️',
    maxHp: 34,
    tier: 'normal',
    flavor: 'Not weather. Something lives in the storm, and it bites.',
    moves: [
      { name: 'Whirl Up', actions: [{ kind: 'block', amount: 10 }] },
      { name: 'Sandblast', actions: [{ kind: 'attack', damage: 6 }, { kind: 'debuff', status: 'exposed', amount: 1 }] },
      { name: 'Gale Force', actions: [{ kind: 'attack', damage: 10 }] },
    ],
  },
  {
    id: 'enforcer',
    name: 'Concord Enforcer',
    portrait: '🤖',
    maxHp: 54,
    tier: 'elite',
    flavor: 'Seven feet of corporate plating with a warrant for your arrest.',
    moves: [
      { name: 'Lock On', actions: [{ kind: 'strength', amount: 2 }, { kind: 'block', amount: 6 }] },
      { name: 'Shock Baton', actions: [{ kind: 'attack', damage: 10 }] },
      { name: 'Suppress', actions: [{ kind: 'attack', damage: 4, times: 2 }, { kind: 'debuff', status: 'rattled', amount: 1 }] },
    ],
  },
  {
    id: 'marshal',
    name: 'Marshal Kade',
    portrait: '👮',
    maxHp: 100,
    tier: 'boss',
    flavor: 'The Concord\'s finest. Polished boots, polished gun, no mercy.',
    moves: [
      { name: 'Executive Order', actions: [{ kind: 'attack', damage: 12 }] },
      { name: 'Call the Cruiser', actions: [{ kind: 'block', amount: 15 }, { kind: 'strength', amount: 2 }] },
      { name: 'Rapid Fire', actions: [{ kind: 'attack', damage: 5, times: 3 }] },
      { name: 'Comms Blackout', actions: [{ kind: 'debuff', status: 'rattled', amount: 2 }, { kind: 'attack', damage: 8 }] },
    ],
  },
];

export const ENEMIES: Record<string, EnemyDef> = Object.fromEntries(defs.map((d) => [d.id, d]));

export const NORMAL_ENEMIES = defs.filter((d) => d.tier === 'normal').map((d) => d.id);
export const ELITE_ENEMIES = defs.filter((d) => d.tier === 'elite').map((d) => d.id);
export const BOSS_ENEMY = 'marshal';

/** The shape of a run, one entry per floor. */
export const RUN_MAP: FloorKind[] = ['normal', 'normal', 'normal', 'elite', 'normal', 'rest', 'boss'];

export const FLOOR_NAMES = [
  'Dry Gulch Station',
  'The Rattlesnake Belt',
  'Hollow Moon Mine',
  'Concord Checkpoint',
  'Last Chance Saloon',
  'Quiet Orbit',
  'Bastion Prime',
];
