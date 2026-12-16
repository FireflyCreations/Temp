import {
  CARDS,
  HOT_BONUS,
  HOT_THRESHOLD,
  MAX_HEAT,
  REDLINE,
  REWARD_POOL,
  STARTER_DECK,
  type PlayContext,
} from './cards';
import { BOSS_ENEMY, ELITE_ENEMIES, ENEMIES, NORMAL_ENEMIES, RUN_MAP } from './enemies';
import { GEAR_IDS } from './gear';
import { Rng } from './rng';
import type {
  CardInstance,
  CombatState,
  EnemyMove,
  EnemyState,
  GameAction,
  GameState,
  Statuses,
} from './types';

export const STARTING_HP = 70;
export const HAND_SIZE = 5;
export const MAX_HAND = 10;
export const BASE_ENERGY = 3;
export const REST_HEAL_FRACTION = 0.3;
const LOG_LENGTH = 8;

const noStatuses = (): Statuses => ({ exposed: 0, rattled: 0, strength: 0 });

export function initialState(): GameState {
  return {
    phase: 'title',
    seed: 1,
    floor: 0,
    hp: STARTING_HP,
    maxHp: STARTING_HP,
    deck: [],
    nextUid: 1,
    combat: null,
    rewardOptions: [],
    log: [],
    events: [],
    seenEnemies: [],
    gear: [],
    newGear: null,
  };
}

/** Damage of one hit after strength, Hot, Rattled and Exposed. */
export function hitDamage(base: number, attacker: Statuses, target: Statuses, hot = false): number {
  let dmg = base + attacker.strength + (hot ? HOT_BONUS : 0);
  if (attacker.rattled > 0) dmg = Math.floor(dmg * 0.75);
  if (target.exposed > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

/** Heat at which ending your turn overheats, after gear. */
export function redline(s: GameState): number {
  return REDLINE + (s.gear.includes('heatSink') ? 1 : 0);
}

/** Enemies get tougher the deeper the run goes. */
export function floorScaling(floor: number, tier: string): { hpMult: number; strength: number } {
  if (tier === 'boss') return { hpMult: 1, strength: 0 };
  return { hpMult: 1 + 0.08 * floor, strength: Math.floor(floor / 2) };
}

export function isHot(c: CombatState): boolean {
  return c.heat >= HOT_THRESHOLD;
}

export function currentMove(enemy: EnemyState): EnemyMove {
  const moves = ENEMIES[enemy.defId].moves;
  return moves[enemy.moveIndex % moves.length];
}

export function canPlay(state: GameState, uid: string): boolean {
  const c = state.combat;
  if (state.phase !== 'combat' || !c) return false;
  const card = c.hand.find((h) => h.uid === uid);
  return !!card && CARDS[card.defId].cost <= c.energy;
}

// ── Reducer ──────────────────────────────────────────────────────────────────

export function reduce(prev: GameState, action: GameAction): GameState {
  const s: GameState = JSON.parse(JSON.stringify(prev));
  s.events = [];
  const rng = new Rng(s.seed);

  switch (action.type) {
    case 'START_RUN': {
      const fresh = initialState();
      fresh.seed = action.seed;
      const r = new Rng(action.seed);
      for (const id of STARTER_DECK) addToDeck(fresh, id);
      fresh.log.push('The Tumbleweed lifts off. Seven stops to the edge of the map.');
      enterFloor(fresh, r);
      fresh.seed = r.seed;
      return fresh;
    }
    case 'PLAY_CARD':
      playCard(s, rng, action.uid);
      break;
    case 'END_TURN':
      if (s.phase === 'combat') endTurn(s, rng);
      break;
    case 'PICK_REWARD':
      if (s.phase !== 'reward') return prev;
      if (action.defId && s.rewardOptions.includes(action.defId)) {
        addToDeck(s, action.defId);
        s.log.push(`${CARDS[action.defId].name} joins your deck.`);
      }
      s.rewardOptions = [];
      advanceFloor(s, rng);
      break;
    case 'REST':
      if (s.phase !== 'rest') return prev;
      if (action.choice === 'heal') {
        const amount = Math.round(s.maxHp * REST_HEAL_FRACTION);
        s.hp = Math.min(s.maxHp, s.hp + amount);
        s.log.push(`You patch up the crew and heal ${amount} HP.`);
      } else {
        const i = s.deck.findIndex((d) => d.uid === action.uid);
        if (i < 0) return prev;
        const [removed] = s.deck.splice(i, 1);
        s.log.push(`You toss ${CARDS[removed.defId].name} out the airlock.`);
      }
      advanceFloor(s, rng);
      break;
    case 'TO_TITLE':
      return initialState();
  }

  s.seed = rng.seed;
  s.log = s.log.slice(-LOG_LENGTH);
  return s;
}

// ── Run flow ─────────────────────────────────────────────────────────────────

function addToDeck(s: GameState, defId: string) {
  s.deck.push({ uid: `c${s.nextUid++}`, defId });
}

function advanceFloor(s: GameState, rng: Rng) {
  s.floor += 1;
  if (s.floor >= RUN_MAP.length) {
    s.phase = 'victory';
    s.combat = null;
    return;
  }
  enterFloor(s, rng);
}

function enterFloor(s: GameState, rng: Rng) {
  const kind = RUN_MAP[s.floor];
  if (kind === 'rest') {
    s.phase = 'rest';
    s.combat = null;
    return;
  }
  let enemyId: string;
  if (kind === 'boss') enemyId = BOSS_ENEMY;
  else if (kind === 'elite') enemyId = rng.pick(ELITE_ENEMIES);
  else {
    const fresh = NORMAL_ENEMIES.filter((id) => !s.seenEnemies.includes(id));
    enemyId = rng.pick(fresh.length ? fresh : NORMAL_ENEMIES);
    s.seenEnemies.push(enemyId);
  }
  startCombat(s, rng, enemyId);
}

function startCombat(s: GameState, rng: Rng, enemyId: string) {
  const def = ENEMIES[enemyId];
  const scaling = floorScaling(s.floor, def.tier);
  const maxHp = Math.round(def.maxHp * scaling.hpMult);
  const firstTurnEnergy = s.gear.includes('luckyCoin') ? 1 : 0;
  s.phase = 'combat';
  s.newGear = null;
  s.combat = {
    turn: 0,
    energy: BASE_ENERGY,
    maxEnergy: BASE_ENERGY,
    block: 0,
    heat: s.gear.includes('spurs') ? 3 : 0,
    statuses: noStatuses(),
    powers: { tunedEngine: 0, ironNerve: 0 },
    drawPile: rng.shuffle(s.deck),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    bonusEnergyNextTurn: firstTurnEnergy,
    enemy: {
      defId: enemyId,
      hp: maxHp,
      maxHp,
      block: 0,
      statuses: { ...noStatuses(), strength: scaling.strength },
      moveIndex: def.tier === 'normal' ? rng.int(def.moves.length) : 0,
    },
  };
  s.log.push(`${def.name} blocks your way!`);
  startPlayerTurn(s, rng);
  if (s.gear.includes('bandolier')) drawCards(s.combat!, rng, 2);
}

function winCombat(s: GameState, rng: Rng) {
  const c = s.combat!;
  const def = ENEMIES[c.enemy.defId];
  s.log.push(`${def.name} is down. You strip the wreck for parts.`);
  s.combat = null;
  if (s.gear.includes('medkit')) s.hp = Math.min(s.maxHp, s.hp + 6);
  if (def.tier === 'elite') {
    const unowned = GEAR_IDS.filter((g) => !s.gear.includes(g));
    if (unowned.length) {
      const g = rng.pick(unowned);
      s.gear.push(g);
      s.newGear = g;
    }
  }
  if (def.tier === 'boss') {
    s.phase = 'victory';
    return;
  }
  s.phase = 'reward';
  s.rewardOptions = rollRewards(rng, def.tier === 'elite');
}

export function rollRewards(rng: Rng, elite: boolean): string[] {
  const picks: string[] = [];
  let guard = 0;
  while (picks.length < 3 && guard++ < 100) {
    const roll = rng.next();
    const rareChance = elite ? 0.25 : 0.06;
    const uncommonChance = elite ? 0.5 : 0.34;
    const pool =
      roll < rareChance
        ? REWARD_POOL.rare
        : roll < rareChance + uncommonChance
          ? REWARD_POOL.uncommon
          : REWARD_POOL.common;
    const id = rng.pick(pool);
    if (!picks.includes(id)) picks.push(id);
  }
  return picks;
}

// ── Combat ───────────────────────────────────────────────────────────────────

function drawCards(c: CombatState, rng: Rng, count: number) {
  for (let i = 0; i < count; i++) {
    if (c.hand.length >= MAX_HAND) return;
    if (c.drawPile.length === 0) {
      if (c.discardPile.length === 0) return;
      c.drawPile = rng.shuffle(c.discardPile);
      c.discardPile = [];
    }
    c.hand.push(c.drawPile.pop()!);
  }
}

function startPlayerTurn(s: GameState, rng: Rng) {
  const c = s.combat!;
  c.turn += 1;
  c.block = s.gear.includes('armorPlate') ? 3 : 0;
  c.energy = c.maxEnergy + c.bonusEnergyNextTurn;
  c.bonusEnergyNextTurn = 0;
  if (c.powers.tunedEngine > 0) c.heat = Math.min(MAX_HEAT, c.heat + c.powers.tunedEngine);
  drawCards(c, rng, HAND_SIZE);
}

function playCard(s: GameState, rng: Rng, uid: string) {
  if (!canPlay(s, uid)) return;
  const c = s.combat!;
  const idx = c.hand.findIndex((h) => h.uid === uid);
  const [card] = c.hand.splice(idx, 1);
  const def = CARDS[card.defId];
  c.energy -= def.cost;

  const gainBlock = (amount: number) => {
    if (amount <= 0) return;
    c.block += amount;
    s.events.push({ kind: 'block', amount });
  };

  const ctx: PlayContext = {
    heat: () => c.heat,
    attack: (damage, times = 1) => {
      for (let i = 0; i < times && c.enemy.hp > 0; i++) {
        const dmg = hitDamage(damage, c.statuses, c.enemy.statuses, isHot(c));
        const absorbed = Math.min(c.enemy.block, dmg);
        c.enemy.block -= absorbed;
        c.enemy.hp = Math.max(0, c.enemy.hp - (dmg - absorbed));
        s.events.push({ kind: 'enemyHit', amount: dmg - absorbed });
      }
    },
    block: gainBlock,
    heatUp: (amount) => {
      c.heat = Math.min(MAX_HEAT, c.heat + amount);
    },
    vent: (amount) => {
      const vented = Math.min(c.heat, amount ?? c.heat);
      c.heat -= vented;
      if (vented > 0 && c.powers.ironNerve > 0) gainBlock(vented * c.powers.ironNerve);
      return vented;
    },
    draw: (count) => drawCards(c, rng, count),
    exposeEnemy: (amount) => {
      c.enemy.statuses.exposed += amount;
    },
    heal: (amount) => {
      s.hp = Math.min(s.maxHp, s.hp + amount);
    },
    gainEnergy: (amount) => {
      c.energy += amount;
    },
    energyNextTurn: (amount) => {
      c.bonusEnergyNextTurn += amount;
    },
    addPower: (power, amount) => {
      c.powers[power] += amount;
    },
  };

  def.play(ctx);

  if (def.exhaust || def.type === 'power') c.exhaustPile.push(card);
  else c.discardPile.push(card);

  if (c.enemy.hp <= 0) winCombat(s, rng);
}

function tick(st: Statuses) {
  st.exposed = Math.max(0, st.exposed - 1);
  st.rattled = Math.max(0, st.rattled - 1);
}

function endTurn(s: GameState, rng: Rng) {
  const c = s.combat!;

  // Overheat: the engine bites back, straight through your Block.
  if (c.heat >= redline(s)) {
    const burn = c.heat;
    s.hp = Math.max(0, s.hp - burn);
    c.heat = 0;
    s.events.push({ kind: 'overheat', amount: burn });
    s.log.push(`OVERHEAT! The engine scorches you for ${burn}.`);
    if (s.hp <= 0) return lose(s);
  }

  c.discardPile.push(...c.hand);
  c.hand = [];
  tick(c.statuses);

  // Enemy turn.
  const enemy = c.enemy;
  const def = ENEMIES[enemy.defId];
  enemy.block = 0;
  const move = currentMove(enemy);
  for (const a of move.actions) {
    switch (a.kind) {
      case 'attack':
        for (let i = 0; i < (a.times ?? 1); i++) {
          const dmg = hitDamage(a.damage, enemy.statuses, c.statuses);
          const absorbed = Math.min(c.block, dmg);
          c.block -= absorbed;
          s.hp = Math.max(0, s.hp - (dmg - absorbed));
          s.events.push({ kind: 'playerHit', amount: dmg - absorbed });
        }
        break;
      case 'block':
        enemy.block += a.amount;
        break;
      case 'strength':
        enemy.statuses.strength += a.amount;
        break;
      case 'debuff':
        c.statuses[a.status] += a.amount;
        break;
    }
  }
  s.log.push(`${def.name} uses ${move.name}.`);
  tick(enemy.statuses);
  enemy.moveIndex += 1;

  if (s.hp <= 0) return lose(s);
  startPlayerTurn(s, rng);
}

function lose(s: GameState) {
  s.phase = 'defeat';
  s.log.push('The Tumbleweed goes dark...');
}

export function deckOf(cards: CardInstance[]): string[] {
  return cards.map((c) => CARDS[c.defId].name);
}
