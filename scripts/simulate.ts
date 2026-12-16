/**
 * Balance simulator. Plays thousands of full runs with a heuristic bot using the
 * real engine, then reports win rate, where runs die, and how Heat behaves.
 *
 *   npm run sim            # 2000 runs
 *   npm run sim -- 5000    # custom count
 */
import { CARDS } from '../src/game/cards';
import { ENEMIES, RUN_MAP } from '../src/game/enemies';
import { canPlay, currentMove, hitDamage, reduce, initialState, redline } from '../src/game/engine';
import type { GameState } from '../src/game/types';

type Policy = 'smart' | 'noRewards' | 'reckless';

/** How much the bot values a card as a reward, before deck context. */
const PICK_VALUE: Record<string, number> = {
  showdown: 9, ironNerve: 6, fullBurn: 5, juryRig: 5, overclock: 6, barrelRoll: 6, afterburner: 6,
  heavyOrdnance: 7, coveringFire: 6, triage: 5, adrenalineShot: 6, scattergun: 8, blowTheVents: 7,
  stashedCredits: 7, planAhead: 6, tunedEngine: 6, ductTape: 4,
  hotShot: 6, fanTheHammer: 7, flashbang: 6, coolantFlush: 6, spinAYarn: 5,
  callOut: 5, hunkerDown: 5,
};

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
  const overheat = c.heat >= redline(s) ? c.heat : 0;
  return (
    -c.enemy.hp * 1.0 -
    c.enemy.block * 0.3 +
    s.hp * 1.2 -
    incoming(s) * 1.2 -
    (policy === 'reckless' ? 0 : overheat * 1.3) +
    Math.min(c.heat, redline(s) - 1) * 0.6 +
    c.powers.tunedEngine * 8 +
    c.powers.ironNerve * 6 +
    c.bonusEnergyNextTurn * 4 +
    c.enemy.statuses.exposed * 2 +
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

interface RunResult {
  won: boolean;
  floor: number;
  hp: number;
  overheats: number;
  hpAfterFloor: number[];
}

function playRun(seed: number, policy: Policy, crew: string, wanted: number, locked: string[]): RunResult {
  let s = reduce(initialState(), { type: 'START_RUN', seed, crew, wanted, lockedCards: locked, job: JOB });
  let overheats = 0;
  const hpAfterFloor: number[] = [];
  for (let step = 0; step < 2000; step++) {
    if (s.phase === 'combat') {
      s = playTurn(s, policy);
      if (s.phase === 'combat') {
        s = reduce(s, { type: 'END_TURN' });
        overheats += s.events.filter((e) => e.kind === 'overheat').length;
      }
    } else if (s.phase === 'reward') {
      hpAfterFloor[s.floor] = s.hp;
      if (policy === 'noRewards') s = reduce(s, { type: 'PICK_REWARD', defId: null });
      else {
        const best = [...s.rewardOptions].sort((a, b) => PICK_VALUE[b] - PICK_VALUE[a])[0];
        s = reduce(s, { type: 'PICK_REWARD', defId: best });
      }
    } else if (s.phase === 'briefing') {
      s = reduce(s, { type: 'BEGIN_JOB' });
    } else if (s.phase === 'event') {
      if (s.event!.outcome === null) s = reduce(s, { type: 'CHOOSE_EVENT', choice: seed % 2 });
      else s = reduce(s, { type: 'CONTINUE' });
    } else if (s.phase === 'rest') {
      if (s.hp < s.maxHp * 0.75) s = reduce(s, { type: 'REST', choice: 'heal' });
      else {
        const weak = s.deck.find((d) => d.defId === 'takeCover') ?? s.deck[0];
        s = reduce(s, { type: 'REST', choice: 'remove', uid: weak.uid });
      }
    } else break;
  }
  return { won: s.phase === 'victory', floor: s.floor, hp: s.hp, overheats, hpAfterFloor };
}

function report(policy: Policy, runs: number, crew = 'none', wanted = 0, locked: string[] = []) {
  const results = Array.from({ length: runs }, (_, i) => playRun(1000 + i * 7919, policy, crew, wanted, locked));
  const wins = results.filter((r) => r.won);
  const deaths = new Array(RUN_MAP.length).fill(0);
  for (const r of results) if (!r.won) deaths[r.floor]++;
  const pct = (n: number) => `${((100 * n) / runs).toFixed(1)}%`;
  console.log(`\n=== ${policy} bot, crew ${crew}, Wanted ${wanted}, ${runs} runs ===`);
  console.log(`Win rate: ${pct(wins.length)}   avg HP left on wins: ${(wins.reduce((a, r) => a + r.hp, 0) / Math.max(1, wins.length)).toFixed(1)}`);
  console.log(`Overheats per run: ${(results.reduce((a, r) => a + r.overheats, 0) / runs).toFixed(2)}`);
  console.log('Deaths by floor:');
  RUN_MAP.forEach((kind, i) => console.log(`  ${i + 1}. ${kind.padEnd(7)} ${pct(deaths[i])}`));
  const avgHp = RUN_MAP.map((_, i) => {
    const xs = results.map((r) => r.hpAfterFloor[i]).filter((x) => x !== undefined);
    return xs.length ? (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(0) : '-';
  });
  console.log(`Avg HP after each fight: ${avgHp.join(' / ')}`);
}

const runs = Number(process.argv[2] ?? 1000);
const JOB = process.env.JOB ?? 'longHaul';
const mode = process.argv[3] ?? 'crew';
const RARES = ['showdown', 'ironNerve', 'fullBurn'];
if (mode === 'crew') {
  for (const crew of ['nadia', 'zeke', 'gus', 'ines']) report('smart', runs, crew, 0, RARES);
  report('reckless', runs, 'zeke', 0, RARES);
  report('noRewards', runs, 'zeke', 0, RARES);
} else if (mode === 'baseline') {
  report('smart', runs, 'none', 0, []);
  report('noRewards', runs, 'none', 0, []);
} else {
  for (let w = 0; w <= 5; w++) report('smart', runs, 'nadia', w);
}
void CARDS;
void ENEMIES;
