/**
 * Balance simulator. Plays full runs with heuristic bots using the real engine,
 * then reports win rate, where runs die, and how Heat behaves.
 *
 *   npm run sim -- 400 crew        # each crew member, plus reckless and no-card bots
 *   npm run sim -- 400 archetype   # bots that favor one card strategy
 *   npm run sim -- 400 wanted      # Wanted Levels 0-5
 *   npm run sim -- 400 daily       # every modifier on its own
 *   JOB=payroll npm run sim -- 400 crew
 */
import { CARDS, cardsLockedAt } from '../src/game/cards';
import { MODIFIERS } from '../src/game/daily';
import { findEvent } from '../src/game/encounters';
import { canPlay, currentMove, hitDamage, initialState, reachable, reduce, redline } from '../src/game/engine';
import { MAP_ROWS } from '../src/game/map';
import type { GameState, NodeKind } from '../src/game/types';

type Policy = 'smart' | 'noRewards' | 'reckless';

/** How much the bot values a card, before deck context. */
const PICK_VALUE: Record<string, number> = {
  showdown: 9, ironNerve: 6, fullBurn: 5, juryRig: 5, overclock: 6, barrelRoll: 6, afterburner: 6,
  heavyOrdnance: 7, coveringFire: 6, triage: 5, adrenalineShot: 6, scattergun: 8, blowTheVents: 7,
  stashedCredits: 7, planAhead: 6, tunedEngine: 6, ductTape: 4,
  hotShot: 6, fanTheHammer: 7, flashbang: 6, coolantFlush: 6, spinAYarn: 5, callOut: 5, hunkerDown: 5,
  snapShot: 5, twinPistols: 6, quickReload: 5, ricochet: 7, gunslingersRhythm: 6, lastBullet: 6, deadeye: 7, highNoon: 8,
  burnRubber: 5, redHaze: 6, stokeTheFire: 5, thrillSeeker: 6, asbestosDuster: 5, redlineRun: 6, scorchedEarth: 7, meltdown: 8,
  coolantShot: 6, steamScreen: 6, steadyHands: 6, liquidNitrogen: 6, iceInVeins: 6,
  shakedown: 5, barBrawl: 6, gritTeeth: 5, digTrenches: 6, cargoDoorSlam: 6, bribe: 5, salvage: 5, secondWind: 7, rallyTheCrew: 8,
};

/** Card strategies, for the archetype bots. */
const ARCHETYPE: Record<string, string[]> = {
  gunslinger: ['snapShot', 'twinPistols', 'quickReload', 'ricochet', 'gunslingersRhythm', 'lastBullet', 'deadeye', 'highNoon', 'fanTheHammer'],
  redline: ['burnRubber', 'redHaze', 'stokeTheFire', 'thrillSeeker', 'asbestosDuster', 'redlineRun', 'scorchedEarth', 'meltdown', 'hotShot', 'scattergun', 'fullBurn', 'tunedEngine'],
  coolHand: ['coolantShot', 'steamScreen', 'steadyHands', 'liquidNitrogen', 'iceInVeins', 'coolantFlush', 'blowTheVents', 'ironNerve', 'showdown'],
  scrapper: ['shakedown', 'barBrawl', 'gritTeeth', 'digTrenches', 'cargoDoorSlam', 'bribe', 'salvage', 'secondWind', 'rallyTheCrew', 'hunkerDown'],
};

let FAVOR: string[] = [];
const value = (id: string) => (PICK_VALUE[id] ?? 4) + (FAVOR.includes(id) ? 5 : 0);

function incoming(s: GameState): number {
  const c = s.combat!;
  let total = 0;
  for (const a of currentMove(c.enemy).actions) {
    if (a.kind === 'attack') total += hitDamage(a.damage, c.enemy.statuses, c.statuses) * (a.times ?? 1);
  }
  return Math.max(0, total - c.block);
}

function score(s: GameState, policy: Policy): number {
  if (s.phase !== 'combat') return s.phase === 'defeat' ? -1e6 : 1e6 + s.hp;
  const c = s.combat!;
  const p = c.powers;
  const overheat = c.heat >= redline(s) ? Math.max(0, c.heat - p.fireproof) : 0;
  // Redline payoffs: Overheating also blasts the enemy.
  const blast = c.heat >= redline(s) ? p.scorchedEarth * c.heat + (s.gear.includes('powderKeg') ? 10 : 0) : 0;
  return (
    -c.enemy.hp * 1.0 -
    c.enemy.block * 0.3 +
    s.hp * 1.2 -
    incoming(s) * 1.2 -
    (policy === 'reckless' ? 0 : overheat * 1.3) +
    blast * 0.9 +
    Math.min(c.heat, redline(s) - 1) * 0.6 +
    p.tunedEngine * 8 + p.ironNerve * 6 + p.scorchedEarth * 5 + p.deadeye * 4 + p.rhythm * 6 +
    p.steadyHands * 2 + p.entrench * 0.8 + p.fireproof * 1.5 + c.statuses.strength * 6 +
    c.bonusEnergyNextTurn * 4 +
    c.enemy.statuses.exposed * 2 +
    c.enemy.statuses.rattled * 1.5 +
    c.hand.length * 0.5
  );
}

function playTurn(s: GameState, policy: Policy): GameState {
  for (let guard = 0; guard < 30 && s.phase === 'combat'; guard++) {
    const c = s.combat!;
    let best: GameState | null = null;
    let bestScore = score(s, policy) - 0.01;
    for (const card of c.hand) {
      if (!canPlay(s, card.uid)) continue;
      const next = reduce(s, { type: 'PLAY_CARD', uid: card.uid });
      const sc = score(next, policy);
      if (sc > bestScore) {
        bestScore = sc;
        best = next;
      }
    }
    if (!best) break;
    s = best;
  }
  return s;
}

function chooseNode(s: GameState, seed: number): number {
  const opts = reachable(s);
  const row = s.pos ? s.pos.row + 1 : 0;
  const hpPct = s.hp / s.maxHp;
  const want = (k: NodeKind): number => {
    switch (k) {
      case 'fight': return hpPct > 0.35 ? 5 : 1;
      case 'elite': return hpPct > 0.7 ? 6 : -4;
      case 'event': return 3;
      case 'shop': return s.scrip >= 90 ? 6 : 1;
      case 'rest': return hpPct < 0.5 ? 8 : 0;
      default: return 0;
    }
  };
  let best = opts[0];
  let bestV = -1e9;
  for (const col of opts) {
    const v = want(s.map[row][col]!.kind) + ((seed * 31 + col * 17) % 7) / 10;
    if (v > bestV) {
      bestV = v;
      best = col;
    }
  }
  return best;
}

function shop(s: GameState, policy: Policy): GameState {
  const sh = s.shop!;
  if (s.hp < s.maxHp * 0.55 && !sh.healed && s.scrip >= sh.healPrice) s = reduce(s, { type: 'SHOP_HEAL' });
  const curse = s.deck.find((d) => CARDS[d.defId].rarity === 'curse');
  const weak = curse ?? s.deck.find((d) => d.defId === 'takeCover' || d.defId === 'quickDraw');
  if (weak && !s.shop!.removed && s.scrip >= s.shop!.removePrice + (curse ? 0 : 40)) s = reduce(s, { type: 'SHOP_REMOVE', uid: weak.uid });
  s.shop!.gear.forEach((g, i) => {
    if (!g.sold && s.scrip >= g.price) s = reduce(s, { type: 'BUY_GEAR', index: i });
  });
  if (policy !== 'noRewards') {
    const order = s.shop!.cards.map((c, i) => ({ ...c, i })).sort((a, b) => value(b.id) - value(a.id));
    for (const c of order) if (!c.sold && value(c.id) >= 6 && s.scrip >= c.price) s = reduce(s, { type: 'BUY_CARD', index: c.i });
  }
  return reduce(s, { type: 'LEAVE_SHOP' });
}

interface RunResult {
  won: boolean;
  row: number;
  hp: number;
  overheats: number;
}

function playRun(seed: number, policy: Policy, crew: string, wanted: number, locked: string[], modifiers: string[] = []): RunResult {
  let s = reduce(initialState(), { type: 'START_RUN', seed, crew, wanted, lockedCards: locked, job: JOB, modifiers });
  let overheats = 0;
  for (let step = 0; step < 3000; step++) {
    if (s.phase === 'combat') {
      s = playTurn(s, policy);
      if (s.phase === 'combat') {
        s = reduce(s, { type: 'END_TURN' });
        overheats += s.events.filter((e) => e.kind === 'overheat').length;
      }
    } else if (s.phase === 'reward') {
      if (policy === 'noRewards' || !s.rewardOptions.length) s = reduce(s, { type: 'PICK_REWARD', defId: null });
      else {
        const best = [...s.rewardOptions].sort((a, b) => value(b) - value(a))[0];
        s = reduce(s, { type: 'PICK_REWARD', defId: best });
      }
    } else if (s.phase === 'briefing') {
      s = reduce(s, { type: 'BEGIN_JOB' });
    } else if (s.phase === 'map') {
      s = reduce(s, { type: 'CHOOSE_NODE', col: chooseNode(s, seed + step) });
    } else if (s.phase === 'shop') {
      s = shop(s, policy);
    } else if (s.phase === 'event') {
      if (s.event!.outcome === null) {
        const choices = findEvent(s.event!.id).choices;
        const ok = choices.map((c, i) => ({ c, i })).filter(({ c }) => !c.requires?.scrip || s.scrip >= c.requires.scrip);
        s = reduce(s, { type: 'CHOOSE_EVENT', choice: ok[(seed + step) % ok.length].i });
      } else s = reduce(s, { type: 'CONTINUE' });
    } else if (s.phase === 'rest') {
      const curse = s.deck.find((d) => CARDS[d.defId].rarity === 'curse');
      if (s.hp < s.maxHp * 0.75 || !s.deck.length) s = reduce(s, { type: 'REST', choice: 'heal' });
      else {
        const weak = curse ?? s.deck.find((d) => d.defId === 'takeCover') ?? s.deck[0];
        s = reduce(s, { type: 'REST', choice: 'remove', uid: weak.uid });
      }
    } else break;
  }
  return { won: s.phase === 'victory', row: s.floor, hp: s.hp, overheats };
}

function report(label: string, policy: Policy, runs: number, crew: string, wanted: number, locked: string[], modifiers: string[] = []) {
  const results = Array.from({ length: runs }, (_, i) => playRun(1000 + i * 7919, policy, crew, wanted, locked, modifiers));
  const wins = results.filter((r) => r.won).length;
  const deaths = new Array(MAP_ROWS).fill(0);
  for (const r of results) if (!r.won) deaths[r.row]++;
  const pct = (n: number) => `${((100 * n) / runs).toFixed(1)}%`;
  console.log(
    `${label.padEnd(26)} win ${pct(wins).padStart(6)}  overheats/run ${(results.reduce((a, r) => a + r.overheats, 0) / runs).toFixed(2)}` +
      `  deaths by row ${deaths.map((d) => Math.round((100 * d) / runs)).join('/')}`,
  );
}

const runs = Number(process.argv[2] ?? 400);
const JOB = process.env.JOB ?? 'longHaul';
const mode = process.argv[3] ?? 'crew';
const RANK = Number(process.env.RANK ?? 2);
const locked = cardsLockedAt(RANK);
console.log(`Job ${JOB}, rank ${RANK}, ${runs} runs each`);
if (mode === 'crew') {
  for (const crew of ['nadia', 'zeke', 'gus', 'ines']) report(`smart ${crew}`, 'smart', runs, crew, 0, locked);
  report('reckless zeke', 'reckless', runs, 'zeke', 0, locked);
  report('noRewards zeke', 'noRewards', runs, 'zeke', 0, locked);
} else if (mode === 'archetype') {
  for (const [name, cards] of Object.entries(ARCHETYPE)) {
    FAVOR = cards;
    report(`favors ${name}`, 'smart', runs, 'nadia', 0, cardsLockedAt(6));
  }
} else if (mode === 'daily') {
  for (const m of MODIFIERS) report(`modifier ${m.id}`, 'smart', runs, 'nadia', 0, locked, [m.id]);
} else {
  for (let w = 0; w <= 5; w++) report(`wanted ${w}`, 'smart', runs, 'nadia', w, cardsLockedAt(6));
}
