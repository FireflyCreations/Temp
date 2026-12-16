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

export interface CardDef {
  id: string;
  name: string;
  cost: number;
  type: CardType;
  rarity: Rarity;
  text: string;
  quote: string;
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
    play: (c) => {
      c.heatUp(2);
      c.draw(1);
    },
  },

  // ── Crew signatures (only from your chosen crew member) ──
  {
    id: 'juryRig',
    name: 'Jury-Rig',
    cost: 0,
    type: 'skill',
    rarity: 'crew',
    text: 'Vent up to 2 Heat. Gain 3 Block, plus 2 per Heat vented.',
    quote: '"Hand me that. No, the other bent thing."',
    play: (c) => {
      const vented = c.vent(2);
      c.block(3 + 2 * vented);
    },
  },
  {
    id: 'overclock',
    name: 'Overclock',
    cost: 1,
    type: 'skill',
    rarity: 'crew',
    text: 'Heat up 3. Gain 2 Energy.',
    quote: 'Gus calls it "persuasion."',
    play: (c) => {
      c.heatUp(3);
      c.gainEnergy(2);
    },
  },
  {
    id: 'barrelRoll',
    name: 'Barrel Roll',
    cost: 1,
    type: 'skill',
    rarity: 'crew',
    text: 'Gain 6 Block. Draw 1 card.',
    quote: '"Strap in. Or don\'t. Your funeral."',
    play: (c) => {
      c.block(6);
      c.draw(1);
    },
  },
  {
    id: 'afterburner',
    name: 'Afterburner',
    cost: 1,
    type: 'attack',
    rarity: 'crew',
    text: 'Heat up 2. Deal 4 damage twice.',
    quote: 'Nadia never met a throttle she didn\'t floor.',
    play: (c) => {
      c.heatUp(2);
      c.attack(4, 2);
    },
  },
  {
    id: 'heavyOrdnance',
    name: 'Heavy Ordnance',
    cost: 2,
    type: 'attack',
    rarity: 'crew',
    text: 'Deal 13 damage. Heat up 2.',
    quote: '"Ha! Did you see that? Do it again!"',
    play: (c) => {
      c.attack(13);
      c.heatUp(2);
    },
  },
  {
    id: 'coveringFire',
    name: 'Covering Fire',
    cost: 1,
    type: 'attack',
    rarity: 'crew',
    text: 'Deal 3 damage twice. Gain 4 Block.',
    quote: 'Go. Zeke\'s got you.',
    play: (c) => {
      c.attack(3, 2);
      c.block(4);
    },
  },
  {
    id: 'triage',
    name: 'Triage',
    cost: 1,
    type: 'skill',
    rarity: 'crew',
    text: 'Gain 5 Block. Heal 3 HP.',
    quote: '"Hold still. I said still."',
    play: (c) => {
      c.block(5);
      c.heal(3);
    },
  },
  {
    id: 'adrenalineShot',
    name: 'Adrenaline Shot',
    cost: 0,
    type: 'skill',
    rarity: 'crew',
    text: 'Gain 1 Energy. Draw 1 card. Exhaust.',
    quote: 'You will feel a small pinch. Then a large one.',
    exhaust: true,
    play: (c) => {
      c.gainEnergy(1);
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
