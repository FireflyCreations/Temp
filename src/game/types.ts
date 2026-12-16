export type CardType = 'attack' | 'skill' | 'power';
export type Rarity = 'starter' | 'crew' | 'common' | 'uncommon' | 'rare';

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
  | { kind: 'debuff'; status: 'exposed' | 'rattled'; amount: number };

export interface EnemyMove {
  name: string;
  actions: EnemyAction[];
}

export interface EnemyDef {
  id: string;
  name: string;
  maxHp: number;
  tier: 'normal' | 'elite' | 'boss';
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
}

export interface Powers {
  /** Heat up this much at the start of each turn. */
  tunedEngine: number;
  /** Gain this much Block per Heat vented. */
  ironNerve: number;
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
}

export type Phase = 'title' | 'briefing' | 'event' | 'combat' | 'reward' | 'rest' | 'victory' | 'defeat';

export type FloorKind = 'normal' | 'elite' | 'rest' | 'boss';

export interface GameState {
  phase: Phase;
  /** The crew member chosen for this run. */
  crew: string | null;
  /** The job (story) for this run. */
  job: string;
  /** The story event in progress: which of the job's events, and its outcome once chosen. */
  event: {
    index: number;
    outcome: string | null;
    /** Plain-language results of the choice, e.g. "-14 HP". */
    changes?: string[];
    /** Gear gained from the choice, if any. */
    gear?: string | null;
  } | null;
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
  | { type: 'START_RUN'; seed: number; crew: string; job?: string; wanted?: number; lockedCards?: string[] }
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
}
