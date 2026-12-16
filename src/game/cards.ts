import type { CardType, Powers, Rarity } from './types';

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
  addPower(power: keyof Powers, amount: number): void;
  /** Attack cards played this turn, including the one being played. */
  attacksThisTurn(): number;
  /** Cards in hand, not counting the one being played. */
  handSize(): number;
  currentBlock(): number;
  rattleEnemy(amount: number): void;
  gainStrength(amount: number): void;
  gainScrip(amount: number): void;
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
  /** Curses can't be played. */
  unplayable?: boolean;
  /** Player rank needed before this card shows up as a reward or in shops. */
  unlockRank?: number;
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
    text: 'Gain 5 Block. Heal 2 HP.',
    quote: '"Hold still. I said still."',
    play: (c) => {
      c.block(5);
      c.heal(2);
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
    unlockRank: 3,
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
    unlockRank: 3,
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
    unlockRank: 3,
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
  // ── Gunslinger: cheap attacks that reward playing many ────
  {
    id: 'snapShot', name: 'Snap Shot', cost: 0, type: 'attack', rarity: 'common',
    text: 'Deal 4 damage.', quote: 'Faster than thinking. Usually wiser, too.',
    play: (c) => c.attack(4),
  },
  {
    id: 'twinPistols', name: 'Twin Pistols', cost: 1, type: 'attack', rarity: 'common',
    text: 'Deal 5 damage twice.', quote: 'One for each bad idea.',
    play: (c) => c.attack(5, 2),
  },
  {
    id: 'quickReload', name: 'Quick Reload', cost: 0, type: 'skill', rarity: 'common',
    text: 'Draw 2 cards. Heat up 1.', quote: 'Spent brass rings off the deck plates.',
    play: (c) => {
      c.draw(2);
      c.heatUp(1);
    },
  },
  {
    id: 'ricochet', name: 'Ricochet', cost: 1, type: 'attack', rarity: 'uncommon', unlockRank: 2,
    text: 'Deal 5 damage, plus 4 for each other attack played this turn.', quote: 'Off the lamp, off the bell, into trouble.',
    play: (c) => c.attack(5 + 4 * (c.attacksThisTurn() - 1)),
  },
  {
    id: 'gunslingersRhythm', name: "Gunslinger's Rhythm", cost: 1, type: 'power', rarity: 'uncommon', unlockRank: 2,
    text: 'Every 3rd attack you play each turn gains 1 Energy and draws 1 card.', quote: 'Draw, fire, breathe. Draw, fire, breathe.',
    play: (c) => c.addPower('rhythm', 1),
  },
  {
    id: 'lastBullet', name: 'Last Bullet', cost: 1, type: 'attack', rarity: 'uncommon', unlockRank: 2,
    text: 'Deal 6 damage. If your hand is empty, deal 12 more.', quote: 'Make it count.',
    play: (c) => c.attack(c.handSize() === 0 ? 18 : 6),
  },
  {
    id: 'deadeye', name: 'Deadeye', cost: 2, type: 'power', rarity: 'rare', unlockRank: 4,
    text: 'While Hot, your hits deal 2 more damage.', quote: 'The hotter the barrel, the colder the eye.',
    play: (c) => c.addPower('deadeye', 2),
  },
  {
    id: 'highNoon', name: 'High Noon', cost: 2, type: 'attack', rarity: 'rare', unlockRank: 5,
    text: 'Deal 5 damage twice, plus once more for each other attack played this turn.', quote: 'The clock tower strikes. Everybody draws.',
    play: (c) => c.attack(5, 2 + (c.attacksThisTurn() - 1)),
  },

  // ── Redline: run hot and profit from Overheating ─────────
  {
    id: 'burnRubber', name: 'Burn Rubber', cost: 0, type: 'skill', rarity: 'common', unlockRank: 1,
    text: 'Heat up 2. Gain 5 Block.', quote: 'Leave nothing behind but scorch marks.',
    play: (c) => {
      c.heatUp(2);
      c.block(5);
    },
  },
  {
    id: 'redHaze', name: 'Red Haze', cost: 1, type: 'attack', rarity: 'common', unlockRank: 1,
    text: 'Deal 8 damage. If Hot, deal 4 more. Heat up 1.', quote: 'Everything looks like a target through the smoke.',
    play: (c) => {
      c.attack(c.heat() >= HOT_THRESHOLD ? 12 : 8);
      c.heatUp(1);
    },
  },
  {
    id: 'stokeTheFire', name: 'Stoke the Fire', cost: 0, type: 'attack', rarity: 'common', unlockRank: 1,
    text: 'Deal 4 damage. Heat up 1.', quote: 'Feed her coal and curses.',
    play: (c) => {
      c.attack(4);
      c.heatUp(1);
    },
  },
  {
    id: 'thrillSeeker', name: 'Thrill Seeker', cost: 1, type: 'skill', rarity: 'uncommon', unlockRank: 1,
    text: 'Heat up 3. Draw 2 cards. Gain 1 Energy.', quote: '"What\'s the worst that could happen?" Famous last words, every time.',
    play: (c) => {
      c.heatUp(3);
      c.draw(2);
      c.gainEnergy(1);
    },
  },
  {
    id: 'asbestosDuster', name: 'Asbestos Duster', cost: 1, type: 'power', rarity: 'uncommon', unlockRank: 1,
    text: 'Overheating deals 5 less damage to you. Gain 1 Strength.', quote: 'Fireproof, mostly. Itchy, definitely.',
    play: (c) => {
      c.addPower('fireproof', 5);
      c.gainStrength(1);
    },
  },
  {
    id: 'redlineRun', name: 'Redline Run', cost: 1, type: 'attack', rarity: 'uncommon', unlockRank: 1,
    text: 'Deal 4 damage twice. With 6+ Heat, deal 4 a third time.', quote: 'Needle pinned. Grin wide.',
    play: (c) => c.attack(4, c.heat() >= 6 ? 3 : 2),
  },
  {
    id: 'scorchedEarth', name: 'Scorched Earth', cost: 1, type: 'power', rarity: 'rare', unlockRank: 4,
    text: 'Whenever you Overheat, deal 3 damage per Heat to the enemy.', quote: 'If we burn, everybody burns.',
    play: (c) => c.addPower('scorchedEarth', 3),
  },
  {
    id: 'meltdown', name: 'Meltdown', cost: 2, type: 'attack', rarity: 'rare', unlockRank: 4,
    text: 'Deal 3 damage per Heat you have. Heat up 3.', quote: 'The gauge stopped making sense an hour ago.',
    play: (c) => {
      c.attack(3 * c.heat());
      c.heatUp(3);
    },
  },

  // ── Cool Hand: vent Heat for Block and damage ────────────
  {
    id: 'coolantShot', name: 'Coolant Shot', cost: 1, type: 'attack', rarity: 'common', unlockRank: 2,
    text: 'Vent up to 2 Heat. Deal 4 damage, plus 3 per Heat vented.', quote: 'A frozen round hits harder than you\'d think.',
    play: (c) => {
      const vented = c.vent(2);
      c.attack(4 + 3 * vented);
    },
  },
  {
    id: 'steamScreen', name: 'Steam Screen', cost: 1, type: 'skill', rarity: 'common', unlockRank: 2,
    text: 'Vent up to 2 Heat. Gain 6 Block. Apply 1 Rattled.', quote: 'Can\'t hit what you can\'t see.',
    play: (c) => {
      c.vent(2);
      c.block(6);
      c.rattleEnemy(1);
    },
  },
  {
    id: 'steadyHands', name: 'Steady Hands', cost: 1, type: 'power', rarity: 'uncommon', unlockRank: 2,
    text: 'At the start of each turn, vent 1 Heat and gain 2 Block.', quote: 'Slow is smooth. Smooth is alive.',
    play: (c) => c.addPower('steadyHands', 2),
  },
  {
    id: 'liquidNitrogen', name: 'Liquid Nitrogen', cost: 1, type: 'skill', rarity: 'uncommon', unlockRank: 2,
    text: 'Vent all Heat. Gain 2 Block per Heat vented. Apply 1 Exposed. Exhaust.', quote: 'Bought off a lab ship. No questions asked.',
    exhaust: true,
    play: (c) => {
      const vented = c.vent();
      c.block(2 * vented);
      c.exposeEnemy(1);
    },
  },
  {
    id: 'iceInVeins', name: 'Ice in Your Veins', cost: 0, type: 'skill', rarity: 'rare', unlockRank: 4,
    text: 'Vent all Heat. Next turn, gain 1 Energy per 3 Heat vented. Draw 1 card.', quote: 'Heart rate: forty. Pulse: steady. Trigger: ready.',
    play: (c) => {
      const vented = c.vent();
      c.energyNextTurn(Math.floor(vented / 3));
      c.draw(1);
    },
  },

  // ── Scrapper: tough, scrappy, and paid ───────────────────
  {
    id: 'shakedown', name: 'Shakedown', cost: 1, type: 'attack', rarity: 'common',
    text: 'Deal 8 damage. Gain 6 Scrip.', quote: '"Empty your pockets. Slowly."',
    play: (c) => {
      c.attack(8);
      c.gainScrip(6);
    },
  },
  {
    id: 'barBrawl', name: 'Bar Brawl', cost: 2, type: 'attack', rarity: 'common',
    text: 'Deal 14 damage. Gain 5 Block.', quote: 'Somebody always throws the first chair.',
    play: (c) => {
      c.attack(14);
      c.block(5);
    },
  },
  {
    id: 'gritTeeth', name: 'Grit Your Teeth', cost: 1, type: 'skill', rarity: 'common',
    text: 'Gain 8 Block. Heat up 1.', quote: 'Bite down. It passes. Most things do.',
    play: (c) => {
      c.block(8);
      c.heatUp(1);
    },
  },
  {
    id: 'digTrenches', name: 'Dig In', cost: 1, type: 'power', rarity: 'uncommon', unlockRank: 3,
    text: 'Keep up to 10 Block between turns.', quote: 'Sandbags, scrap and stubbornness.',
    play: (c) => c.addPower('entrench', 10),
  },
  {
    id: 'cargoDoorSlam', name: 'Cargo Door Slam', cost: 1, type: 'attack', rarity: 'uncommon', unlockRank: 3,
    text: 'Deal damage equal to your Block.', quote: 'Two tons of steel, one big lever.',
    play: (c) => c.attack(c.currentBlock()),
  },
  {
    id: 'bribe', name: 'Grease Palms', cost: 1, type: 'skill', rarity: 'uncommon', unlockRank: 3,
    text: 'Apply 2 Rattled. Gain 5 Block.', quote: 'Everybody has a price. His was low.',
    play: (c) => {
      c.rattleEnemy(2);
      c.block(5);
    },
  },
  {
    id: 'salvage', name: 'Salvage', cost: 0, type: 'skill', rarity: 'uncommon', unlockRank: 3,
    text: 'Draw 2 cards. Gain 10 Scrip. Exhaust.', quote: 'One crew\'s wreck is another crew\'s payday.',
    exhaust: true,
    play: (c) => {
      c.draw(2);
      c.gainScrip(10);
    },
  },
  {
    id: 'secondWind', name: 'Second Wind', cost: 1, type: 'skill', rarity: 'rare', unlockRank: 5,
    text: 'Heal 5 HP. Gain 12 Block. Exhaust.', quote: 'Down is not out.',
    exhaust: true,
    play: (c) => {
      c.heal(5);
      c.block(12);
    },
  },
  {
    id: 'rallyTheCrew', name: 'Rally the Crew', cost: 2, type: 'power', rarity: 'rare', unlockRank: 5,
    text: 'Gain 2 Strength (all your hits deal 2 more).', quote: '"We\'ve been in worse." "When?" "Shut up, that\'s when."',
    play: (c) => c.gainStrength(2),
  },

  // ── Curses: bad luck that clogs your hand ────────────────
  {
    id: 'bountyMark', name: 'Bounty Mark', cost: 0, type: 'curse', rarity: 'curse', unplayable: true,
    text: 'Unplayable. Remove it at a trader or rest stop.', quote: 'Your face, on every post office wall.',
    play: () => {},
  },
  {
    id: 'bruisedRibs', name: 'Bruised Ribs', cost: 0, type: 'curse', rarity: 'curse', unplayable: true,
    text: 'Unplayable. If this is in your hand at the end of your turn, lose 2 HP.', quote: 'Breathe shallow. Laugh never.',
    play: () => {},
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

/** Cards a player of this rank hasn't unlocked yet. */
export function cardsLockedAt(rank: number): string[] {
  return defs.filter((d) => (d.unlockRank ?? 0) > rank).map((d) => d.id);
}

/** Cards that unlock exactly at this rank, for the rank-up screen. */
export function cardsUnlockedAt(rank: number): string[] {
  return defs.filter((d) => (d.unlockRank ?? 0) === rank && rank > 0).map((d) => d.id);
}
