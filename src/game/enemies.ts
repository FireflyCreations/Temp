import type { EnemyDef } from './types';

const defs: EnemyDef[] = [
  {
    id: 'claimJumpers',
    minRow: 0,
    name: 'Claim Jumpers',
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
    minRow: 0,
    name: 'Rustler Drones',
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
    minRow: 2,
    name: 'Bounty Hunter',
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
    minRow: 1,
    name: 'Dust Devil',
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
    id: 'coyotePack',
    name: 'Coyote Pack',
    maxHp: 22,
    tier: 'normal',
    minRow: 0,
    flavor: 'Gene-spliced desert dogs, bred for herding and very bad at it.',
    moves: [
      { name: 'Snap', actions: [{ kind: 'attack', damage: 3, times: 2 }] },
      { name: 'Howl', actions: [{ kind: 'strength', amount: 1 }, { kind: 'attack', damage: 4 }] },
      { name: 'Lunge', actions: [{ kind: 'attack', damage: 7 }] },
    ],
  },
  {
    id: 'snakeOil',
    name: 'Snake-Oil Salesman',
    maxHp: 30,
    tier: 'normal',
    minRow: 1,
    flavor: 'Sells a tonic for every ailment, and a few ailments for every tonic.',
    moves: [
      { name: 'Miracle Tonic', actions: [{ kind: 'block', amount: 6 }, { kind: 'strength', amount: 1 }] },
      { name: 'Sales Pitch', actions: [{ kind: 'debuff', status: 'exposed', amount: 2 }, { kind: 'attack', damage: 4 }] },
      { name: 'Bottle to the Head', actions: [{ kind: 'attack', damage: 9 }] },
    ],
  },
  {
    id: 'gunsmokeGang',
    name: 'Gunsmoke Gang',
    maxHp: 36,
    tier: 'normal',
    minRow: 2,
    flavor: 'Four brothers, one brain cell, plenty of ammunition.',
    moves: [
      { name: 'Volley', actions: [{ kind: 'attack', damage: 4, times: 2 }] },
      { name: 'Behind the Wagon', actions: [{ kind: 'block', amount: 8 }, { kind: 'attack', damage: 5 }] },
      { name: 'Dynamite', actions: [{ kind: 'attack', damage: 13 }] },
    ],
  },
  {
    id: 'skyPirates',
    name: 'Sky Pirates',
    maxHp: 34,
    tier: 'normal',
    minRow: 2,
    flavor: 'A rust-bucket skiff full of grappling hooks and bad intentions.',
    moves: [
      { name: 'Boarding Hooks', actions: [{ kind: 'attack', damage: 5 }, { kind: 'heat', amount: 2 }] },
      { name: 'Deck Cannon', actions: [{ kind: 'attack', damage: 11 }] },
      { name: 'Smoke Screen', actions: [{ kind: 'block', amount: 8 }, { kind: 'debuff', status: 'rattled', amount: 1 }] },
    ],
  },
  {
    id: 'mineMech',
    name: 'Runaway Mining Mech',
    maxHp: 46,
    tier: 'normal',
    minRow: 3,
    flavor: 'Its operator jumped out two days ago. Nobody told the mech.',
    moves: [
      { name: 'Drill', actions: [{ kind: 'attack', damage: 12 }] },
      { name: 'Steam Vent', actions: [{ kind: 'heat', amount: 3 }, { kind: 'block', amount: 10 }] },
      { name: 'Ore Crusher', actions: [{ kind: 'attack', damage: 6, times: 2 }] },
    ],
  },
  {
    id: 'deserter',
    name: 'Concord Deserter',
    maxHp: 40,
    tier: 'normal',
    minRow: 4,
    flavor: 'Walked away from the army. Kept the rifle, the armor and the temper.',
    moves: [
      { name: 'Rifle Burst', actions: [{ kind: 'attack', damage: 4, times: 3 }] },
      { name: 'Field Dressing', actions: [{ kind: 'block', amount: 12 }] },
      { name: 'Engine Jammer', actions: [{ kind: 'heat', amount: 4 }, { kind: 'attack', damage: 6 }] },
    ],
  },
  {
    id: 'kesslerTwins',
    name: 'The Kessler Twins',
    maxHp: 58,
    tier: 'elite',
    flavor: 'Bounty hunters who finish each other\'s sentences, and targets.',
    moves: [
      { name: 'Crossfire', actions: [{ kind: 'attack', damage: 6, times: 2 }] },
      { name: 'Reload', actions: [{ kind: 'block', amount: 8 }, { kind: 'strength', amount: 2 }] },
      { name: 'Twin Barrage', actions: [{ kind: 'attack', damage: 3, times: 4 }] },
    ],
  },
  {
    id: 'repoMan',
    name: 'Silas Pryce, Repo Man',
    maxHp: 145,
    tier: 'boss',
    flavor: 'The Land Office\'s collector, strapped into a walking loader with a lien on everything.',
    moves: [
      { name: 'Repossess', actions: [{ kind: 'attack', damage: 10 }, { kind: 'heat', amount: 2 }] },
      { name: 'Lien Notice', actions: [{ kind: 'debuff', status: 'exposed', amount: 2 }, { kind: 'block', amount: 12 }] },
      { name: 'Hydraulic Fist', actions: [{ kind: 'attack', damage: 16 }] },
      { name: 'Collections', actions: [{ kind: 'attack', damage: 4, times: 4 }] },
    ],
  },
  {
    id: 'ironWagon',
    name: 'The Iron Wagon',
    maxHp: 162,
    tier: 'boss',
    flavor: 'The convoy\'s command hauler: a fortress on treads with the payroll vault inside.',
    moves: [
      { name: 'Turret Sweep', actions: [{ kind: 'attack', damage: 5, times: 3 }] },
      { name: 'Armor Up', actions: [{ kind: 'block', amount: 18 }, { kind: 'strength', amount: 1 }] },
      { name: 'Ram', actions: [{ kind: 'attack', damage: 19 }] },
      { name: 'Exhaust Choke', actions: [{ kind: 'heat', amount: 4 }, { kind: 'debuff', status: 'rattled', amount: 1 }] },
    ],
  },
  {
    id: 'marshal',
    name: 'Marshal Kade',
    maxHp: 138,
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

/** Each job ends with its own boss. */
export const JOB_BOSS: Record<string, string> = {
  longHaul: 'repoMan',
  payroll: 'ironWagon',
  sanctuary: 'marshal',
};

/** Elites roll one trait, so the same elite plays differently run to run. Effects live in engine.ts. */
export const ELITE_TRAITS: Record<string, { name: string; text: string }> = {
  armored: { name: 'Armored', text: 'Gains 5 Block at the start of each of its turns.' },
  vicious: { name: 'Vicious', text: 'Starts the fight with 2 extra Strength.' },
  tough: { name: 'Tough', text: 'Has 25% more HP.' },
  spiked: { name: 'Spiked', text: 'Each hit you land on it deals 1 damage back to you.' },
};
export const ELITE_TRAIT_IDS = Object.keys(ELITE_TRAITS);
