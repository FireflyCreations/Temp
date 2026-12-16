export type CardType = 'attack' | 'skill' | 'power' | 'curse';
export type Rarity = 'starter' | 'crew' | 'common' | 'uncommon' | 'rare' | 'curse';

export interface Statuses {
  /** Takes 50% more attack damage. Ticks down at the end of its owner's turn. */
  exposed: number;
  /** Deals 25% less attack damage. Ticks down at the end of its owner's turn. */
  rattled: number;
  /** Adds to every hit of attack damage. Permanent for the fight. */
  strength: number;
}

export interface CardInstance {
  uid: string;
  defId: string;
}

export type EnemyAction =
  | { kind: 'attack'; damage: number; times?: number }
  | { kind: 'block'; amount: number }
  | { kind: 'strength'; amount: number }
  | { kind: 'debuff'; status: 'exposed' | 'rattled'; amount: number }
  /** Jams the player's engine: they Heat up this much. */
  | { kind: 'heat'; amount: number };

export interface EnemyMove {
  name: string;
  actions: EnemyAction[];
}

export interface EnemyDef {
  id: string;
  name: string;
  maxHp: number;
  tier: 'normal' | 'elite' | 'boss';
  /** Normals: the earliest map row they appear on (tougher ones show up later). */
  minRow?: number;
  /** Moves cycle in order, starting from a random offset for normals. */
  moves: EnemyMove[];
  flavor: string;
}

export interface EnemyState {
  defId: string;
  hp: number;
  maxHp: number;
  block: number;
  statuses: Statuses;
  moveIndex: number;
  /** Elite trait id (see ELITE_TRAITS), if any. */
  trait?: string | null;
}

export interface Powers {
  /** Heat up this much at the start of each turn. */
  tunedEngine: number;
  /** Gain this much Block per Heat vented. */
  ironNerve: number;
  /** When you Overheat, deal this much damage per Heat to the enemy. */
  scorchedEarth: number;
  /** Overheating deals this much less damage to you. */
  fireproof: number;
  /** Extra damage on each hit while Hot. */
  deadeye: number;
  /** Every 3rd attack each turn gains this much Energy. */
  rhythm: number;
  /** At the start of each turn, vent 1 Heat and gain this much Block. */
  steadyHands: number;
  /** Keep up to this much Block between turns. */
  entrench: number;
}

export interface CombatState {
  turn: number;
  energy: number;
  maxEnergy: number;
  block: number;
  heat: number;
  statuses: Statuses;
  powers: Powers;
  drawPile: CardInstance[];
  hand: CardInstance[];
  discardPile: CardInstance[];
  exhaustPile: CardInstance[];
  enemy: EnemyState;
  /** Attacks played this turn while Hot (for the Hot Streak achievement). */
  hotAttacksThisTurn: number;
  /** Damage the player took this fight, Overheat included. */
  damageTakenThisFight: number;
  /** Attack cards played this turn (for Trigger Happy). */
  attacksThisTurn: number;
  /** Cards that grant energy next turn add it here. */
  bonusEnergyNextTurn: number;
  /** Cards played this turn (for Pocket Watch). */
  cardsThisTurn: number;
  /** Whether you have vented yet this turn (for Cooling Fins). */
  ventedThisTurn: boolean;
  /** Attack cards played this fight (for ricochet-style cards). */
  attacksThisFight: number;
  /** Bonus cards to draw next turn (Pocket Watch). */
  bonusDrawNextTurn: number;
  /** Heat needed to be Hot this fight. */
  hotAt: number;
  /** Extra Scrip for winning this fight (bounties). */
  bonusScrip: number;
}

export type Phase = 'title' | 'briefing' | 'map' | 'event' | 'combat' | 'reward' | 'rest' | 'shop' | 'victory' | 'defeat';

export type NodeKind = 'fight' | 'elite' | 'event' | 'shop' | 'rest' | 'boss';

export interface MapNode {
  kind: NodeKind;
  /** Lanes (columns) in the next row this node connects to. */
  next: number[];
}

export interface ShopState {
  cards: { id: string; price: number; sold: boolean }[];
  gear: { id: string; price: number; sold: boolean }[];
  removePrice: number;
  removed: boolean;
  healPrice: number;
  healed: boolean;
}

export interface GameState {
  phase: Phase;
  /** The crew member chosen for this run. */
  crew: string | null;
  /** The job (story) for this run. */
  job: string;
  /** The story event or encounter in progress, and its outcome once chosen. */
  event: {
    id: string;
    /** True for the job's own story beats, false for random encounters. */
    story: boolean;
    outcome: string | null;
    /** Plain-language results of the choice, e.g. "-14 HP". */
    changes?: string[];
    /** Gear gained from the choice, if any. */
    gear?: string | null;
    /** Set when the outcome starts a fight; the value is its bonus Scrip. */
    fight?: number | null;
  } | null;
  /** The run's map: rows of up to 3 lanes; null where a lane has no node. */
  map: (MapNode | null)[][];
  /** Where the player is on the map; null before the first stop. */
  pos: { row: number; col: number } | null;
  /** Lanes visited, one per row so far (for drawing the route). */
  path: number[];
  /** The two job story events picked for this run (act 1, act 2). */
  storyEvents: string[];
  /** How many of storyEvents have played. */
  storyDone: number;
  /** Encounter ids already seen this run. */
  seenEvents: string[];
  /** Money for traders. */
  scrip: number;
  /** Scrip just earned, shown on the reward screen. */
  scripGained: number;
  shop: ShopState | null;
  /** Daily-run or special modifiers (ids from daily.ts). */
  modifiers: string[];
  /** True for the daily run. */
  daily: boolean;
  /** Optional bounty contract for bonus Reputation (id from daily.ts). */
  contract: string | null;
  /** Difficulty tier, 0 to MAX_WANTED. Each level adds the modifiers below it. */
  wanted: number;
  /** Reward cards not yet unlocked by the player's rank. */
  lockedCards: string[];
  /** Tallies for achievements and the end-of-run summary. */
  stats: RunStats;
  seed: number;
  floor: number;
  hp: number;
  maxHp: number;
  deck: CardInstance[];
  nextUid: number;
  combat: CombatState | null;
  rewardOptions: string[];
  log: string[];
  /** Short-lived messages for the UI (damage, overheat), cleared each action. */
  events: GameEvent[];
  /** Ids of normal enemies already fought, so a run doesn't repeat them. */
  seenEnemies: string[];
  /** Permanent passives for this run (ids from gear.ts). */
  gear: string[];
  /** Gear just found, shown on the reward screen. */
  newGear: string | null;
}

export type GameAction =
  | {
      type: 'START_RUN';
      seed: number;
      crew: string;
      job?: string;
      wanted?: number;
      lockedCards?: string[];
      modifiers?: string[];
      daily?: boolean;
    }
  | { type: 'CHOOSE_NODE'; col: number }
  | { type: 'BUY_CARD'; index: number }
  | { type: 'BUY_GEAR'; index: number }
  | { type: 'SHOP_REMOVE'; uid: string }
  | { type: 'SHOP_HEAL' }
  | { type: 'LEAVE_SHOP' }
  | { type: 'BEGIN_JOB' }
  | { type: 'CHOOSE_EVENT'; choice: number }
  | { type: 'CONTINUE' }
  | { type: 'PLAY_CARD'; uid: string }
  | { type: 'END_TURN' }
  | { type: 'PICK_REWARD'; defId: string | null }
  | { type: 'REST'; choice: 'heal' | 'remove'; uid?: string }
  | { type: 'TO_TITLE' };

export type GameEvent =
  | { kind: 'enemyHit'; amount: number }
  | { kind: 'playerHit'; amount: number }
  | { kind: 'overheat'; amount: number }
  | { kind: 'block'; amount: number };

export interface RunStats {
  fightsWon: number;
  elitesWon: number;
  overheats: number;
  /** Most damage dealt by a single card play. */
  maxCardDamage: number;
  /** Fights won without losing any HP. */
  flawlessFights: number;
  /** Most attacks played in one turn while Hot. */
  maxHotAttacks: number;
  scripSpent: number;
  /** Times the player chose to heal at a rest stop. */
  restHeals: number;
}
