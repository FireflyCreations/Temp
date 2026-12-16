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
import { CONTRACTS } from './daily';
import { ELITE_ENEMIES, ELITE_TRAIT_IDS, ENEMIES, JOB_BOSS, NORMAL_ENEMIES } from './enemies';
import { CREW } from './crew';
import { ENCOUNTER_IDS, findEvent } from './encounters';
import { GEAR_IDS } from './gear';
import { JOBS, type EventEffect } from './jobs';
import { STORY_ROWS, generateMap } from './map';
import { Rng } from './rng';
import type {
  CardInstance,
  CombatState,
  EnemyMove,
  EnemyState,
  GameAction,
  GameState,
  ShopState,
  Statuses,
} from './types';

export const STARTING_HP = 70;
export const STARTING_SCRIP = 40;
export const MAX_WANTED = 5;

/** Wanted Levels: each tier keeps everything below it. */
export const WANTED_LEVELS = [
  { name: 'Drifter', text: 'The standard run.' },
  { name: 'Bounty Posted', text: 'Enemies have 6% more HP.' },
  { name: 'Armed & Dangerous', text: 'Elites start with +2 Strength.' },
  { name: 'Short Rations', text: 'Resting heals 20% instead of 30%.' },
  { name: 'Worn Hull', text: 'Start with 64 max HP instead of 70.' },
  { name: 'Last Stand', text: 'The boss has 15% more HP.' },
];
export const HAND_SIZE = 5;
export const MAX_HAND = 10;
export const BASE_ENERGY = 3;
export const REST_HEAL_FRACTION = 0.3;
const LOG_LENGTH = 8;

const noStatuses = (): Statuses => ({ exposed: 0, rattled: 0, strength: 0 });

export function initialState(): GameState {
  return {
    phase: 'title',
    crew: null,
    job: 'longHaul',
    event: null,
    map: [],
    pos: null,
    path: [],
    storyEvents: [],
    storyDone: 0,
    seenEvents: [],
    scrip: 0,
    scripGained: 0,
    shop: null,
    modifiers: [],
    daily: false,
    contract: null,
    wanted: 0,
    lockedCards: [],
    stats: {
      fightsWon: 0,
      elitesWon: 0,
      overheats: 0,
      maxCardDamage: 0,
      flawlessFights: 0,
      maxHotAttacks: 0,
      scripSpent: 0,
      restHeals: 0,
    },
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

const has = (s: GameState, mod: string) => s.modifiers.includes(mod);

/** Damage of one hit after strength, Hot, Rattled and Exposed. */
export function hitDamage(base: number, attacker: Statuses, target: Statuses, hot = false, extra = 0): number {
  let dmg = base + attacker.strength + (hot ? HOT_BONUS : 0) + extra;
  if (attacker.rattled > 0) dmg = Math.floor(dmg * 0.75);
  if (target.exposed > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

/** Heat at which ending your turn overheats, after gear, crew and modifiers. */
export function redline(s: GameState): number {
  return REDLINE + (s.gear.includes('heatSink') ? 1 : 0) + (s.crew === 'gus' ? 1 : 0) - (has(s, 'shortFuse') ? 1 : 0);
}

/** Enemies get tougher the deeper into the map you go. */
export function floorScaling(row: number, tier: string): { hpMult: number; strength: number } {
  if (tier === 'boss') return { hpMult: 1, strength: 0 };
  return { hpMult: 1 + 0.075 * row, strength: Math.floor(row / 3) };
}

export function isHot(c: CombatState): boolean {
  return c.heat >= (c.hotAt ?? HOT_THRESHOLD);
}

export function currentMove(enemy: EnemyState): EnemyMove {
  const moves = ENEMIES[enemy.defId].moves;
  return moves[enemy.moveIndex % moves.length];
}

export function canPlay(state: GameState, uid: string): boolean {
  const c = state.combat;
  if (state.phase !== 'combat' || !c) return false;
  const card = c.hand.find((h) => h.uid === uid);
  if (!card) return false;
  const def = CARDS[card.defId];
  return !def.unplayable && def.cost <= c.energy;
}

/** Map stops the player can travel to next. */
export function reachable(s: GameState): number[] {
  if (s.phase !== 'map') return [];
  if (!s.pos) return s.map[0].flatMap((n, i) => (n ? [i] : []));
  const node = s.map[s.pos.row][s.pos.col];
  return node ? node.next.filter((col) => s.map[s.pos!.row + 1]?.[col]) : [];
}

/** Trader price after gear discounts. */
export function price(s: GameState, base: number): number {
  return Math.round(base * (s.gear.includes('smugglersMap') ? 0.75 : 1));
}

// ── Reducer ──────────────────────────────────────────────────────────────────

export function reduce(prev: GameState, action: GameAction): GameState {
  const s: GameState = JSON.parse(JSON.stringify(prev));
  s.events = [];
  const rng = new Rng(s.seed);

  switch (action.type) {
    case 'START_RUN':
      return startRun(action);
    case 'BEGIN_JOB':
      if (s.phase !== 'briefing') return prev;
      s.phase = 'map';
      break;
    case 'CHOOSE_NODE': {
      if (!reachable(s).includes(action.col)) return prev;
      const row = s.pos ? s.pos.row + 1 : 0;
      s.pos = { row, col: action.col };
      s.path.push(action.col);
      s.floor = row;
      enterNode(s, rng);
      break;
    }
    case 'CHOOSE_EVENT': {
      if (s.phase !== 'event' || !s.event || s.event.outcome !== null) return prev;
      const choice = findEvent(s.event.id).choices[action.choice];
      if (!choice) return prev;
      if (choice.requires?.scrip && s.scrip < choice.requires.scrip) return prev;
      const before = { hp: s.hp, maxHp: s.maxHp, scrip: s.scrip, deck: s.deck.map((d) => d.uid), gear: [...s.gear] };
      const extra = applyEffects(s, rng, choice.effects);
      s.event.outcome = [choice.outcome, ...extra].join('\n\n');
      const changes: string[] = [];
      const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);
      if (s.maxHp !== before.maxHp) changes.push(`${signed(s.maxHp - before.maxHp)} max HP`);
      if (s.hp !== before.hp) changes.push(`${signed(s.hp - before.hp)} HP`);
      if (s.scrip !== before.scrip) changes.push(`${signed(s.scrip - before.scrip)} Scrip`);
      for (const c of s.deck.filter((d) => !before.deck.includes(d.uid))) changes.push(`${CARDS[c.defId].name} added to your deck`);
      for (const u of before.deck.filter((u) => !s.deck.some((d) => d.uid === u))) {
        const name = CARDS[prev.deck.find((d) => d.uid === u)!.defId].name;
        changes.push(`${name} removed from your deck`);
      }
      if (s.event.fight != null) changes.push('A fight is coming');
      s.event.changes = changes;
      s.event.gear = s.gear.find((g) => !before.gear.includes(g)) ?? null;
      break;
    }
    case 'CONTINUE': {
      if (s.phase !== 'event' || !s.event || s.event.outcome === null) return prev;
      const fight = s.event.fight;
      s.event = null;
      if (fight != null) {
        startCombat(s, rng, pickNormal(s, rng));
        s.combat!.bonusScrip = fight;
      } else afterNode(s);
      break;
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
      s.scripGained = 0;
      afterNode(s);
      break;
    case 'REST':
      if (s.phase !== 'rest') return prev;
      if (action.choice === 'heal') {
        const amount = Math.round(s.maxHp * (s.wanted >= 3 ? 0.2 : REST_HEAL_FRACTION));
        s.hp = Math.min(s.maxHp, s.hp + amount);
        s.stats.restHeals += 1;
        s.log.push(`You patch up the crew and heal ${amount} HP.`);
      } else {
        const i = s.deck.findIndex((d) => d.uid === action.uid);
        if (i < 0) return prev;
        const [removed] = s.deck.splice(i, 1);
        s.log.push(`You toss ${CARDS[removed.defId].name} out the airlock.`);
      }
      afterNode(s);
      break;
    case 'BUY_CARD': {
      const item = s.shop?.cards[action.index];
      if (s.phase !== 'shop' || !item || item.sold || s.scrip < item.price) return prev;
      spend(s, item.price);
      item.sold = true;
      addToDeck(s, item.id);
      break;
    }
    case 'BUY_GEAR': {
      const item = s.shop?.gear[action.index];
      if (s.phase !== 'shop' || !item || item.sold || s.scrip < item.price) return prev;
      spend(s, item.price);
      item.sold = true;
      gainGear(s, item.id);
      break;
    }
    case 'SHOP_REMOVE': {
      const shop = s.shop;
      const i = s.deck.findIndex((d) => d.uid === action.uid);
      if (s.phase !== 'shop' || !shop || shop.removed || i < 0 || s.scrip < shop.removePrice) return prev;
      spend(s, shop.removePrice);
      shop.removed = true;
      s.deck.splice(i, 1);
      break;
    }
    case 'SHOP_HEAL': {
      const shop = s.shop;
      if (s.phase !== 'shop' || !shop || shop.healed || s.scrip < shop.healPrice) return prev;
      spend(s, shop.healPrice);
      shop.healed = true;
      s.hp = Math.min(s.maxHp, s.hp + 20);
      break;
    }
    case 'LEAVE_SHOP':
      if (s.phase !== 'shop') return prev;
      s.shop = null;
      afterNode(s);
      break;
    case 'TO_TITLE':
      return initialState();
  }

  s.seed = rng.seed;
  s.log = s.log.slice(-LOG_LENGTH);
  return s;
}

// ── Run flow ─────────────────────────────────────────────────────────────────

function startRun(action: Extract<GameAction, { type: 'START_RUN' }>): GameState {
  const s = initialState();
  const rng = new Rng(action.seed);
  s.crew = CREW[action.crew] ? action.crew : null;
  s.job = action.job && JOBS[action.job] ? action.job : 'longHaul';
  s.wanted = Math.max(0, Math.min(MAX_WANTED, action.wanted ?? 0));
  s.lockedCards = action.lockedCards ?? [];
  s.modifiers = action.modifiers ?? [];
  s.daily = !!action.daily;
  s.scrip = has(s, 'deepPockets') ? 150 : STARTING_SCRIP;
  if (s.wanted >= 4) s.hp = s.maxHp = 64;
  if (has(s, 'glassCannon')) s.hp = s.maxHp = s.maxHp - 15;

  for (const id of STARTER_DECK) addToDeck(s, id);
  if (s.crew) {
    // Crew cards replace a Quick Draw and a Take Cover, so the deck stays at 10.
    for (const swap of ['quickDraw', 'takeCover']) s.deck.splice(s.deck.findIndex((d) => d.defId === swap), 1);
    for (const id of CREW[s.crew].cards) addToDeck(s, id);
  }
  if (has(s, 'markedMan')) {
    addToDeck(s, 'bountyMark');
    addToDeck(s, rng.pick(openPool(s, 'rare')));
  }

  const events = JOBS[s.job].events;
  s.storyEvents = [1, 2].map((act) => rng.pick(events.filter((e) => (e.act ?? 1) === act)).id);
  s.map = generateMap(rng, has(s, 'bountyHunt'));
  s.contract = rng.pick(CONTRACTS).id;
  s.log.push(`Job taken: ${JOBS[s.job].title}.`);
  s.phase = 'briefing';
  s.seed = rng.seed;
  return s;
}

function addToDeck(s: GameState, defId: string) {
  s.deck.push({ uid: `c${s.nextUid++}`, defId });
}

function addScrip(s: GameState, amount: number) {
  if (amount > 0 && s.gear.includes('lockbox')) amount = Math.round(amount * 1.5);
  s.scrip = Math.max(0, s.scrip + amount);
  return amount;
}

function spend(s: GameState, amount: number) {
  s.scrip -= amount;
  s.stats.scripSpent += amount;
}

function gainGear(s: GameState, id: string) {
  if (s.gear.includes(id)) return;
  s.gear.push(id);
  s.newGear = id;
  if (id === 'tinStar') {
    s.maxHp += 10;
    s.hp += 10;
  }
}

function randomGear(s: GameState, rng: Rng) {
  const unowned = GEAR_IDS.filter((g) => !s.gear.includes(g));
  if (unowned.length) gainGear(s, rng.pick(unowned));
}

function openPool(s: GameState, rarity: 'common' | 'uncommon' | 'rare'): string[] {
  const open = REWARD_POOL[rarity].filter((id) => !s.lockedCards.includes(id));
  return open.length ? open : REWARD_POOL[rarity];
}

/** Applies story-event effects. Returns any extra lines to show (gamble results). */
function applyEffects(s: GameState, rng: Rng, effects: EventEffect[]): string[] {
  const lines: string[] = [];
  for (const e of effects) {
    switch (e.kind) {
      case 'hp':
        // Story events can hurt, but never kill you outright.
        s.hp = e.amount > 0 ? Math.min(s.maxHp, s.hp + e.amount) : Math.max(1, s.hp + e.amount);
        break;
      case 'maxHp':
        s.maxHp = Math.max(10, s.maxHp + e.amount);
        s.hp = e.amount > 0 ? s.hp + e.amount : Math.min(s.hp, s.maxHp);
        break;
      case 'addCard':
        addToDeck(s, e.card);
        break;
      case 'randomCard':
        addToDeck(s, rng.pick(openPool(s, e.rarity)));
        break;
      case 'removeStarter': {
        let i = s.deck.findIndex((d) => CARDS[d.defId].rarity === 'curse');
        if (i < 0) i = s.deck.findIndex((d) => d.defId === 'quickDraw' || d.defId === 'takeCover');
        if (i >= 0) s.deck.splice(i, 1);
        break;
      }
      case 'gear':
        if (e.id && !s.gear.includes(e.id)) gainGear(s, e.id);
        else randomGear(s, rng);
        break;
      case 'scrip':
        addScrip(s, e.amount);
        break;
      case 'fight':
        s.event!.fight = e.bonusScrip ?? 0;
        break;
      case 'gamble': {
        const won = rng.next() < e.chance;
        lines.push(won ? e.winText : e.loseText, ...applyEffects(s, rng, won ? e.win : e.lose));
        break;
      }
    }
  }
  return lines;
}

function pickNormal(s: GameState, rng: Rng): string {
  const row = s.pos?.row ?? 0;
  const fits = NORMAL_ENEMIES.filter((id) => (ENEMIES[id].minRow ?? 0) <= row);
  const fresh = fits.filter((id) => !s.seenEnemies.includes(id));
  const id = rng.pick(fresh.length ? fresh : fits);
  s.seenEnemies.push(id);
  return id;
}

function enterNode(s: GameState, rng: Rng) {
  const node = s.map[s.pos!.row][s.pos!.col]!;
  s.newGear = null;
  switch (node.kind) {
    case 'fight':
      startCombat(s, rng, pickNormal(s, rng));
      break;
    case 'elite':
      startCombat(s, rng, rng.pick(ELITE_ENEMIES));
      break;
    case 'boss':
      startCombat(s, rng, JOB_BOSS[s.job] ?? 'marshal');
      break;
    case 'rest':
      s.phase = 'rest';
      break;
    case 'shop':
      s.shop = makeShop(s, rng);
      s.phase = 'shop';
      break;
    case 'event': {
      const fresh = ENCOUNTER_IDS.filter((id) => !s.seenEvents.includes(id));
      const id = rng.pick(fresh.length ? fresh : ENCOUNTER_IDS);
      s.seenEvents.push(id);
      s.event = { id, story: false, outcome: null };
      s.phase = 'event';
      break;
    }
  }
}

/** After a stop is done: play a pending story beat, else go back to the map. */
function afterNode(s: GameState) {
  s.combat = null;
  const due = STORY_ROWS.filter((r) => s.pos && s.pos.row >= r).length;
  if (s.storyDone < due && s.storyDone < s.storyEvents.length) {
    s.event = { id: s.storyEvents[s.storyDone], story: true, outcome: null };
    s.storyDone += 1;
    s.phase = 'event';
    return;
  }
  s.phase = 'map';
}

function makeShop(s: GameState, rng: Rng): ShopState {
  const cards: ShopState['cards'] = [];
  const slots: ['common' | 'uncommon' | 'rare', number][] = [
    ['common', 45],
    ['common', 45],
    ['uncommon', 70],
    ['uncommon', 70],
    ['rare', 120],
  ];
  for (const [rarity, base] of slots) {
    const pool = openPool(s, rarity).filter((id) => !cards.some((c) => c.id === id));
    if (!pool.length) continue;
    cards.push({ id: rng.pick(pool), price: price(s, base + rng.int(12)), sold: false });
  }
  const unowned = rng.shuffle(GEAR_IDS.filter((g) => !s.gear.includes(g))).slice(0, 2);
  return {
    cards,
    gear: unowned.map((id) => ({ id, price: price(s, 140 + rng.int(25)), sold: false })),
    removePrice: price(s, 60),
    removed: false,
    healPrice: price(s, 35),
    healed: false,
  };
}

function startCombat(s: GameState, rng: Rng, enemyId: string) {
  const def = ENEMIES[enemyId];
  const scaling = floorScaling(s.floor, def.tier);
  const trait = def.tier === 'elite' ? rng.pick(ELITE_TRAIT_IDS) : null;
  let hpMult = scaling.hpMult;
  if (s.wanted >= 1) hpMult *= 1.06;
  if (s.wanted >= 5 && def.tier === 'boss') hpMult *= 1.15;
  if (has(s, 'sixShooter')) hpMult *= 1.15;
  if (trait === 'tough') hpMult *= 1.25;
  const maxHp = Math.round(def.maxHp * hpMult);
  const strength =
    scaling.strength + (s.wanted >= 2 && def.tier === 'elite' ? 2 : 0) + (trait === 'vicious' ? 2 : 0);
  s.phase = 'combat';
  s.combat = {
    turn: 0,
    energy: BASE_ENERGY,
    maxEnergy: BASE_ENERGY,
    block: 0,
    heat: Math.min(
      MAX_HEAT,
      (s.gear.includes('spurs') ? 3 : 0) + (s.crew === 'gus' ? 2 : 0) + (has(s, 'hotStart') ? 3 : 0),
    ),
    hotAt: HOT_THRESHOLD - (has(s, 'shortFuse') ? 1 : 0),
    statuses: noStatuses(),
    powers: { tunedEngine: 0, ironNerve: 0, scorchedEarth: 0, fireproof: 0, deadeye: 0, rhythm: 0, steadyHands: 0, entrench: 0 },
    drawPile: rng.shuffle(s.deck),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    bonusEnergyNextTurn: s.gear.includes('luckyCoin') ? 1 : 0,
    bonusDrawNextTurn: s.gear.includes('bandolier') ? 2 : 0,
    attacksThisTurn: 0,
    attacksThisFight: 0,
    cardsThisTurn: 0,
    ventedThisTurn: false,
    hotAttacksThisTurn: 0,
    damageTakenThisFight: 0,
    bonusScrip: 0,
    enemy: {
      defId: enemyId,
      hp: maxHp,
      maxHp,
      block: 0,
      statuses: { ...noStatuses(), strength, exposed: s.gear.includes('stolenBadge') ? 2 : 0 },
      moveIndex: def.tier === 'normal' ? rng.int(def.moves.length) : 0,
      trait,
    },
  };
  s.log.push(`${def.name} blocks your way!`);
  startPlayerTurn(s, rng);
  if (s.gear.includes('grapnel')) s.combat!.block += 8;
}

function winCombat(s: GameState, rng: Rng) {
  const c = s.combat!;
  const def = ENEMIES[c.enemy.defId];
  s.log.push(`${def.name} is down. You strip the wreck for parts.`);
  s.stats.fightsWon += 1;
  if (def.tier === 'elite') s.stats.elitesWon += 1;
  if (c.damageTakenThisFight === 0) s.stats.flawlessFights += 1;
  if (s.gear.includes('medkit')) s.hp = Math.min(s.maxHp, s.hp + 6);
  if (s.crew === 'ines') s.hp = Math.min(s.maxHp, s.hp + 2);
  if (def.tier === 'boss') {
    s.combat = null;
    s.phase = 'victory';
    return;
  }
  let pay = def.tier === 'elite' ? 30 + rng.int(11) : 12 + rng.int(7);
  if (def.tier === 'normal' && has(s, 'noQuarter')) pay *= 2;
  if (def.tier === 'elite' && has(s, 'bountyHunt')) pay *= 2;
  s.scripGained = addScrip(s, pay + c.bonusScrip);
  if (def.tier === 'elite') randomGear(s, rng);
  s.combat = null;
  s.phase = 'reward';
  const options = rollRewards(rng, def.tier === 'elite', s.lockedCards);
  s.rewardOptions = def.tier === 'normal' && has(s, 'noQuarter') ? options.slice(0, 1) : options;
}

export function rollRewards(rng: Rng, elite: boolean, locked: string[] = []): string[] {
  const open = (ids: string[]) => {
    const o = ids.filter((id) => !locked.includes(id));
    return o.length ? o : ids;
  };
  const rare = REWARD_POOL.rare.filter((id) => !locked.includes(id));
  const picks: string[] = [];
  let guard = 0;
  while (picks.length < 3 && guard++ < 100) {
    const roll = rng.next();
    const rareChance = elite ? 0.25 : 0.06;
    const uncommonChance = elite ? 0.5 : 0.34;
    const pool =
      roll < rareChance && rare.length
        ? rare
        : roll < rareChance + uncommonChance
          ? open(REWARD_POOL.uncommon)
          : open(REWARD_POOL.common);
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

function gainBlock(s: GameState, amount: number) {
  if (amount <= 0) return;
  s.combat!.block += amount;
  s.events.push({ kind: 'block', amount });
}

/** Vents up to `amount` Heat (all if omitted) and triggers vent bonuses. */
function ventHeat(s: GameState, amount?: number): number {
  const c = s.combat!;
  const vented = Math.min(c.heat, amount ?? c.heat);
  c.heat -= vented;
  if (vented > 0) {
    if (c.powers.ironNerve > 0) gainBlock(s, vented * c.powers.ironNerve);
    if (!c.ventedThisTurn && s.gear.includes('coolingFins')) gainBlock(s, 4);
    c.ventedThisTurn = true;
  }
  return vented;
}

function startPlayerTurn(s: GameState, rng: Rng) {
  const c = s.combat!;
  c.turn += 1;
  c.block = Math.min(c.block, c.powers.entrench) + (s.gear.includes('armorPlate') ? 3 : 0) + (s.crew === 'nadia' ? 1 : 0);
  c.attacksThisTurn = 0;
  c.hotAttacksThisTurn = 0;
  c.cardsThisTurn = 0;
  c.ventedThisTurn = false;
  c.energy = c.maxEnergy + c.bonusEnergyNextTurn + (s.gear.includes('fuelCell') && c.turn % 3 === 0 ? 1 : 0);
  c.bonusEnergyNextTurn = 0;
  if (c.powers.tunedEngine > 0) c.heat = Math.min(MAX_HEAT, c.heat + c.powers.tunedEngine);
  if (c.powers.steadyHands > 0) {
    ventHeat(s, 1);
    gainBlock(s, c.powers.steadyHands);
  }
  const draw = HAND_SIZE + c.bonusDrawNextTurn + (s.gear.includes('holster') ? 1 : 0) + (has(s, 'sixShooter') ? 1 : 0);
  c.bonusDrawNextTurn = 0;
  drawCards(c, rng, draw);
}

function damagePlayer(s: GameState, amount: number) {
  if (amount <= 0) return;
  s.hp = Math.max(0, s.hp - amount);
  s.combat!.damageTakenThisFight += amount;
}

function playCard(s: GameState, rng: Rng, uid: string) {
  if (!canPlay(s, uid)) return;
  const c = s.combat!;
  const idx = c.hand.findIndex((h) => h.uid === uid);
  const [card] = c.hand.splice(idx, 1);
  const def = CARDS[card.defId];
  c.energy -= def.cost;
  c.cardsThisTurn += 1;

  // Trigger Happy: Zeke's bonus applies to the first hit of the first attack card each turn.
  let triggerBonus = s.crew === 'zeke' && def.type === 'attack' && c.attacksThisTurn === 0 ? 3 : 0;
  if (def.type === 'attack') {
    c.attacksThisTurn += 1;
    c.attacksThisFight += 1;
    if (isHot(c)) {
      c.hotAttacksThisTurn += 1;
      s.stats.maxHotAttacks = Math.max(s.stats.maxHotAttacks, c.hotAttacksThisTurn);
    }
    if (c.powers.rhythm > 0 && c.attacksThisTurn % 3 === 0) {
      c.energy += c.powers.rhythm;
      drawCards(c, rng, c.powers.rhythm);
    }
  }
  const flatBonus = (has(s, 'glassCannon') ? 2 : 0) + (def.cost === 0 && s.gear.includes('brassKnuckles') ? 2 : 0);
  const enemyHpBefore = c.enemy.hp + c.enemy.block;

  const ctx: PlayContext = {
    heat: () => c.heat,
    attack: (damage, times = 1) => {
      for (let i = 0; i < times && c.enemy.hp > 0; i++) {
        const hot = isHot(c);
        const extra = triggerBonus + flatBonus + (hot ? c.powers.deadeye : 0);
        const dmg = hitDamage(damage, c.statuses, c.enemy.statuses, hot, extra);
        triggerBonus = 0; // only the first hit
        const absorbed = Math.min(c.enemy.block, dmg);
        c.enemy.block -= absorbed;
        c.enemy.hp = Math.max(0, c.enemy.hp - (dmg - absorbed));
        s.events.push({ kind: 'enemyHit', amount: dmg - absorbed });
        if (c.enemy.trait === 'spiked') damagePlayer(s, 1);
      }
    },
    block: (amount) => gainBlock(s, amount),
    heatUp: (amount) => {
      c.heat = Math.min(MAX_HEAT, c.heat + amount);
    },
    vent: (amount) => ventHeat(s, amount),
    draw: (count) => drawCards(c, rng, count),
    exposeEnemy: (amount) => {
      c.enemy.statuses.exposed += amount;
    },
    rattleEnemy: (amount) => {
      c.enemy.statuses.rattled += amount;
    },
    gainStrength: (amount) => {
      c.statuses.strength += amount;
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
    attacksThisTurn: () => c.attacksThisTurn,
    handSize: () => c.hand.length,
    currentBlock: () => c.block,
    gainScrip: (amount) => {
      addScrip(s, amount);
    },
  };

  def.play(ctx);
  s.stats.maxCardDamage = Math.max(s.stats.maxCardDamage, enemyHpBefore - (c.enemy.hp + c.enemy.block));

  if (def.exhaust || def.type === 'power') c.exhaustPile.push(card);
  else c.discardPile.push(card);

  if (s.hp <= 0) return lose(s);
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
    const heat = c.heat;
    const burn = Math.max(0, (s.crew === 'gus' ? Math.floor(heat / 2) : heat) - c.powers.fireproof);
    damagePlayer(s, burn);
    s.stats.overheats += 1;
    c.heat = 0;
    s.events.push({ kind: 'overheat', amount: burn });
    s.log.push(`OVERHEAT! The engine scorches you for ${burn}.`);
    if (s.hp <= 0) return lose(s);
    if (s.gear.includes('whiskeyFlask')) s.hp = Math.min(s.maxHp, s.hp + 4);
    const blast = c.powers.scorchedEarth * heat + (s.gear.includes('powderKeg') ? 10 : 0);
    if (blast > 0) {
      c.enemy.hp = Math.max(0, c.enemy.hp - blast);
      s.events.push({ kind: 'enemyHit', amount: blast });
      if (c.enemy.hp <= 0) return winCombat(s, rng);
    }
  }

  // Curses that hurt while held.
  const ribs = c.hand.filter((h) => h.defId === 'bruisedRibs').length;
  if (ribs) {
    damagePlayer(s, 2 * ribs);
    if (s.hp <= 0) return lose(s);
  }
  if (s.gear.includes('pocketWatch') && c.cardsThisTurn <= 3) c.bonusDrawNextTurn += 2;

  c.discardPile.push(...c.hand);
  c.hand = [];
  tick(c.statuses);

  // Enemy turn.
  const enemy = c.enemy;
  const def = ENEMIES[enemy.defId];
  enemy.block = enemy.trait === 'armored' ? 5 : 0;
  const move = currentMove(enemy);
  for (const a of move.actions) {
    switch (a.kind) {
      case 'attack':
        for (let i = 0; i < (a.times ?? 1); i++) {
          const dmg = hitDamage(a.damage, enemy.statuses, c.statuses);
          const absorbed = Math.min(c.block, dmg);
          c.block -= absorbed;
          damagePlayer(s, dmg - absorbed);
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
      case 'heat':
        c.heat = Math.min(MAX_HEAT, c.heat + a.amount);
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
