import type { CardType, Rarity } from './types';

// ── Heat rules (kept here so cards, engine and UI agree) ─────────────────────
export const MAX_HEAT = 10;
/** At this much Heat or more you are Hot: each attack hit deals HOT_BONUS more. */
export const HOT_THRESHOLD = 4;
export const HOT_BONUS = 2;
/** Ending your turn at this much Heat or more overheats the ship. */
export const REDLINE = 7;

/** The operations a card can perform. The engine supplies the implementation. */
export interface PlayContext {
  heat(): number;
  attack(damage: number, times?: number): void;
  block(amount: number): void;
  heatUp(amount: number): void;
  /** Vents up to `amount` Heat (all of it if omitted). Returns how much was vented. */
  vent(amount?: number): number;
  draw(count: number): void;
  exposeEnemy(amount: number): void;
  heal(amount: number): void;
  gainEnergy(amount: number): void;
  energyNextTurn(amount: number): void;
  addPower(power: 'tunedEngine' | 'ironNerve', amount: number): void;
}

/** Everything the card illustration needs. Rendered by src/ui/CardArt.tsx. */
export interface CardArtSpec {
  sky: [string, string];
  scene: 'desert' | 'space' | 'planet' | 'saloon' | 'engine' | 'nebula' | 'canyon';
  /** The subject of the picture. */
  hero: string;
  /** A smaller second subject, placed off to the side. */
  sidekick?: string;
  /** Color of the sun, planet or glow in the scene. */
  glow: string;
}

export interface CardDef {
  id: string;
  name: string;
  cost: number;
  type: CardType;
  rarity: Rarity;
  text: string;
  quote: string;
  art: CardArtSpec;
  /** Exhausted cards leave the deck for the rest of the fight. */
  exhaust?: boolean;
  play(ctx: PlayContext): void;
}

const defs: CardDef[] = [
  // ── Starter ──────────────────────────────────────────────
  {
    id: 'quickDraw',
    name: 'Quick Draw',
    cost: 1,
    type: 'attack',
    rarity: 'starter',
    text: 'Deal 6 damage.',
    quote: '"I was never much for talkin\'."',
    art: { sky: ['#f6a04d', '#7a2e3b'], scene: 'desert', hero: '🔫', sidekick: '🌵', glow: '#ffd36b' },
    play: (c) => c.attack(6),
  },
  {
    id: 'takeCover',
    name: 'Take Cover',
    cost: 1,
    type: 'skill',
    rarity: 'starter',
    text: 'Gain 5 Block.',
    quote: 'Crates make fine friends in a firefight.',
    art: { sky: ['#5c6b8a', '#262a3d'], scene: 'canyon', hero: '📦', sidekick: '🪨', glow: '#c9d3e8' },
    play: (c) => c.block(5),
  },
  {
    id: 'revEngine',
    name: 'Rev the Engine',
    cost: 0,
    type: 'skill',
    rarity: 'starter',
    text: 'Heat up 2. Draw 1 card.',
    quote: 'She purrs. Mostly.',
    art: { sky: ['#3b1d2e', '#0f0a14'], scene: 'engine', hero: '⚙️', sidekick: '🔥', glow: '#ff7a3d' },
    play: (c) => {
      c.heatUp(2);
      c.draw(1);
    },
  },

  // ── Common ───────────────────────────────────────────────
  {
    id: 'hotShot',
    name: 'Hot Shot',
    cost: 1,
    type: 'attack',
    rarity: 'common',
    text: 'Deal 5 damage. Heat up 2.',
    quote: 'Barrel glows red. Aim stays true.',
    art: { sky: ['#ff8a3d', '#5a1630'], scene: 'desert', hero: '💥', sidekick: '🔫', glow: '#ffef8a' },
    play: (c) => {
      c.attack(5);
      c.heatUp(2);
    },
  },
  {
    id: 'fanTheHammer',
    name: 'Fan the Hammer',
    cost: 1,
    type: 'attack',
    rarity: 'common',
    text: 'Deal 3 damage 3 times.',
    quote: 'Six chambers. No plan.',
    art: { sky: ['#e0603a', '#2b1530'], scene: 'saloon', hero: '🤠', sidekick: '💨', glow: '#ffbf5e' },
    play: (c) => c.attack(3, 3),
  },
  {
    id: 'flashbang',
    name: 'Flashbang',
    cost: 1,
    type: 'attack',
    rarity: 'common',
    text: 'Deal 4 damage. Apply 1 Exposed. Draw 1 card.',
    quote: 'Close your eyes. No, the other ones.',
    art: { sky: ['#fff6c8', '#8a6bd1'], scene: 'saloon', hero: '✨', sidekick: '😵', glow: '#ffffff' },
    play: (c) => {
      c.attack(4);
      c.exposeEnemy(1);
      c.draw(1);
    },
  },
  {
    id: 'coolantFlush',
    name: 'Coolant Flush',
    cost: 1,
    type: 'skill',
    rarity: 'common',
    text: 'Vent up to 3 Heat. Gain 4 Block, plus 3 per Heat vented.',
    quote: 'Hiss of steam, sweet as a lullaby.',
    art: { sky: ['#5ad1e6', '#1a2d5a'], scene: 'engine', hero: '💨', sidekick: '❄️', glow: '#bff4ff' },
    play: (c) => {
      const vented = c.vent(3);
      c.block(4 + 3 * vented);
    },
  },
  {
    id: 'spinAYarn',
    name: 'Spin a Yarn',
    cost: 0,
    type: 'skill',
    rarity: 'common',
    text: 'Heat up 1. Draw 1 card.',
    quote: '"So there I was, out of fuel, out of luck..."',
    art: { sky: ['#c88a4a', '#3a2216'], scene: 'saloon', hero: '🥃', sidekick: '🃏', glow: '#ffcf7a' },
    play: (c) => {
      c.heatUp(1);
      c.draw(1);
    },
  },
  {
    id: 'callOut',
    name: 'Call Out',
    cost: 1,
    type: 'skill',
    rarity: 'common',
    text: 'Apply 2 Exposed. Gain 3 Block.',
    quote: '"You. Me. High noon. Ship time."',
    art: { sky: ['#ffcf6b', '#b5452f'], scene: 'desert', hero: '🫵', sidekick: '☀️', glow: '#fff1a8' },
    play: (c) => {
      c.exposeEnemy(2);
      c.block(3);
    },
  },
  {
    id: 'hunkerDown',
    name: 'Hunker Down',
    cost: 2,
    type: 'skill',
    rarity: 'common',
    text: 'Gain 12 Block.',
    quote: 'Bulkheads were built for days like this.',
    art: { sky: ['#4f5d75', '#151a26'], scene: 'space', hero: '🛡️', sidekick: '🛰️', glow: '#9fb3d9' },
    play: (c) => c.block(12),
  },

  // ── Uncommon ─────────────────────────────────────────────
  {
    id: 'scattergun',
    name: 'Scattergun',
    cost: 2,
    type: 'attack',
    rarity: 'uncommon',
    text: 'Deal 6 damage, plus 2 per Heat you have.',
    quote: 'Subtlety is for folks with time.',
    art: { sky: ['#ff6a3d', '#3d0f2a'], scene: 'canyon', hero: '💥', sidekick: '🐎', glow: '#ffd36b' },
    play: (c) => c.attack(6 + 2 * c.heat()),
  },
  {
    id: 'blowTheVents',
    name: 'Blow the Vents',
    cost: 1,
    type: 'attack',
    rarity: 'uncommon',
    text: 'Vent all Heat. Deal 4 damage per Heat vented.',
    quote: 'Point the exhaust at the problem.',
    art: { sky: ['#ff4f2e', '#14081f'], scene: 'space', hero: '🚀', sidekick: '🔥', glow: '#ff9a3d' },
    play: (c) => {
      const vented = c.vent();
      if (vented > 0) c.attack(4 * vented);
    },
  },
  {
    id: 'stashedCredits',
    name: 'Stashed Credits',
    cost: 0,
    type: 'skill',
    rarity: 'uncommon',
    text: 'Gain 1 Energy. Draw 2 cards. Exhaust.',
    quote: 'Hidden in the coffee tin. Nobody checks the coffee tin.',
    art: { sky: ['#e8c25a', '#4a3410'], scene: 'saloon', hero: '💰', sidekick: '☕', glow: '#fff0b0' },
    exhaust: true,
    play: (c) => {
      c.gainEnergy(1);
      c.draw(2);
    },
  },
  {
    id: 'planAhead',
    name: 'Plan Ahead',
    cost: 1,
    type: 'skill',
    rarity: 'uncommon',
    text: 'Gain 6 Block. Next turn, gain 1 Energy.',
    quote: 'The pilot drew the plan on a napkin. It mostly worked.',
    art: { sky: ['#6b8ad1', '#1b1f3d'], scene: 'planet', hero: '🗺️', sidekick: '✏️', glow: '#c7d6ff' },
    play: (c) => {
      c.block(6);
      c.energyNextTurn(1);
    },
  },
  {
    id: 'ductTape',
    name: 'Duct Tape',
    cost: 1,
    type: 'skill',
    rarity: 'uncommon',
    text: 'Heal 6 HP. Exhaust.',
    quote: 'Holds the hull. Holds the crew. Holds.',
    art: { sky: ['#9ad17a', '#1e3a2a'], scene: 'engine', hero: '🩹', sidekick: '🔧', glow: '#e4ffc9' },
    exhaust: true,
    play: (c) => c.heal(6),
  },
  {
    id: 'tunedEngine',
    name: 'Tuned Engine',
    cost: 1,
    type: 'power',
    rarity: 'uncommon',
    text: 'At the start of each turn, Heat up 1.',
    quote: 'The mechanic talks to it. It talks back.',
    art: { sky: ['#ff9a5a', '#2a0f1f'], scene: 'engine', hero: '🔧', sidekick: '💖', glow: '#ffb07a' },
    play: (c) => c.addPower('tunedEngine', 1),
  },

  // ── Rare ─────────────────────────────────────────────────
  {
    id: 'showdown',
    name: 'Showdown',
    cost: 3,
    type: 'attack',
    rarity: 'rare',
    text: 'Deal 16 damage. If you have 5+ Heat, vent 5 and deal 16 again.',
    quote: 'Tumbleweed rolls by. Somewhere, a harmonica.',
    art: { sky: ['#ffb347', '#6a1f3a'], scene: 'desert', hero: '🤠', sidekick: '🌵', glow: '#fff1a8' },
    play: (c) => {
      c.attack(16);
      if (c.heat() >= 5) {
        c.vent(5);
        c.attack(16);
      }
    },
  },
  {
    id: 'ironNerve',
    name: 'Iron Nerve',
    cost: 1,
    type: 'power',
    rarity: 'rare',
    text: 'Whenever you vent Heat, gain 2 Block per Heat vented.',
    quote: '"Panic\'s a luxury, and we\'re broke."',
    art: { sky: ['#8a7bd1', '#160f2e'], scene: 'nebula', hero: '🧑‍🚀', sidekick: '⭐', glow: '#e1d6ff' },
    play: (c) => c.addPower('ironNerve', 2),
  },
  {
    id: 'fullBurn',
    name: 'Full Burn',
    cost: 2,
    type: 'skill',
    rarity: 'rare',
    text: 'Double your Heat. Draw 2 cards. Exhaust.',
    quote: '"She\'ll hold together." — Nobody qualified to say so',
    art: { sky: ['#ff3d2e', '#0a0612'], scene: 'nebula', hero: '☄️', sidekick: '🚀', glow: '#ffcf6b' },
    exhaust: true,
    play: (c) => {
      c.heatUp(c.heat());
      c.draw(2);
    },
  },
];

export const CARDS: Record<string, CardDef> = Object.fromEntries(defs.map((d) => [d.id, d]));

export const STARTER_DECK: string[] = [
  'quickDraw', 'quickDraw', 'quickDraw', 'quickDraw', 'quickDraw',
  'takeCover', 'takeCover', 'takeCover',
  'revEngine', 'revEngine',
];

export const REWARD_POOL = {
  common: defs.filter((d) => d.rarity === 'common').map((d) => d.id),
  uncommon: defs.filter((d) => d.rarity === 'uncommon').map((d) => d.id),
  rare: defs.filter((d) => d.rarity === 'rare').map((d) => d.id),
};
