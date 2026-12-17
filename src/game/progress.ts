/**
 * Meta-progression that persists between runs: Reputation (XP) and ranks,
 * unlocks, achievements, and Wanted Levels (difficulty tiers).
 * Pure functions only; the app saves the Profile to device storage.
 */
import { cardsLockedAt } from './cards';
import { CREW_IDS } from './crew';
import { CONTRACT, todayKey } from './daily';
import { JOBS, JOB_IDS } from './jobs';
import { MAX_WANTED } from './engine';
import type { GameState } from './types';

export interface Profile {
  version: 1;
  xp: number;
  achievements: string[];
  /** Highest Wanted Level the player may pick. Winning at the top level unlocks the next. */
  maxWanted: number;
  runs: number;
  wins: number;
  winsByCrew: Record<string, number>;
  /** Jobs completed at least once. Missing in profiles saved before jobs existed. */
  jobsWon?: string[];
  bestWanted: number;
  /** Bounty contracts completed, all time. */
  contractsDone?: number;
  /** Date key of the last daily run finished, and the streak of consecutive days. */
  dailyLast?: string;
  dailyStreak?: number;
  /** True once the first-fight tutorial has been finished or skipped. */
  tutorialDone?: boolean;
}

export const newProfile = (): Profile => ({
  version: 1,
  xp: 0,
  achievements: [],
  maxWanted: 0,
  runs: 0,
  wins: 0,
  winsByCrew: {},
  jobsWon: [],
  bestWanted: -1,
  contractsDone: 0,
  dailyStreak: 0,
});

// ── Ranks & unlocks ──────────────────────────────────────────────────────────

export interface Rank {
  name: string;
  xp: number;
  unlocks: string;
}

export const RANKS: Rank[] = [
  { name: 'Drifter', xp: 0, unlocks: 'Nadia and Zeke join the crew roster.' },
  { name: 'Smuggler', xp: 100, unlocks: 'Gus Ferreira, the job "The Payroll Convoy", and Redline cards that thrive on Heat.' },
  { name: 'Outlaw', xp: 300, unlocks: 'Dr. Ines Albescu, the job "Sanctuary", and Cool Hand and Gunslinger cards.' },
  { name: 'Desperado', xp: 550, unlocks: 'The rares Showdown, Iron Nerve and Full Burn, plus Scrapper cards like Dig In and Salvage.' },
  { name: 'Gunrunner', xp: 800, unlocks: 'New rares: Scorched Earth, Meltdown, Deadeye and Ice in Your Veins.' },
  { name: 'Rim Baron', xp: 1100, unlocks: 'The last rares: High Noon, Second Wind and Rally the Crew.' },
  { name: 'Legend of the Rim', xp: 1500, unlocks: 'A golden frame for your title screen. You earned it.' },
];

export function rankIndex(xp: number): number {
  let i = 0;
  while (i + 1 < RANKS.length && xp >= RANKS[i + 1].xp) i++;
  return i;
}

const CREW_RANK: Record<string, number> = { nadia: 0, zeke: 0, gus: 1, ines: 2 };

export function unlockedCrew(p: Profile): string[] {
  const r = rankIndex(p.xp);
  return CREW_IDS.filter((id) => r >= CREW_RANK[id]);
}

export function crewUnlockRank(id: string): Rank {
  return RANKS[CREW_RANK[id]];
}

export function unlockedJobs(p: Profile): string[] {
  const r = rankIndex(p.xp);
  return JOB_IDS.filter((id) => r >= JOBS[id].rank);
}

export function lockedCards(p: Profile): string[] {
  return cardsLockedAt(rankIndex(p.xp));
}

// ── Achievements ─────────────────────────────────────────────────────────────

export interface Achievement {
  id: string;
  name: string;
  text: string;
  xp: number;
  /** Checked once at the end of each run. */
  earned(run: GameState, won: boolean, p: Profile): boolean;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'firstBlood', name: 'First Blood', text: 'Win your first fight.', xp: 10, earned: (r) => r.stats.fightsWon >= 1 },
  { id: 'eliteSlayer', name: 'Badge Breaker', text: 'Defeat the Concord Enforcer.', xp: 20, earned: (r) => r.stats.elitesWon >= 1 },
  { id: 'freeAndClear', name: 'Free and Clear', text: 'Win a run.', xp: 50, earned: (_r, won) => won },
  { id: 'bigIron', name: 'Big Iron', text: 'Deal 30+ damage with a single card.', xp: 25, earned: (r) => r.stats.maxCardDamage >= 30 },
  { id: 'hotStreak', name: 'Hot Streak', text: 'Play 3 attacks in one turn while Hot.', xp: 20, earned: (r) => r.stats.maxHotAttacks >= 3 },
  { id: 'untouchable', name: 'Untouchable', text: 'Win 3 fights in one run without losing HP.', xp: 30, earned: (r) => r.stats.flawlessFights >= 3 },
  { id: 'coolHead', name: 'Cool Head', text: 'Win a run without ever Overheating.', xp: 40, earned: (r, won) => won && r.stats.overheats === 0 },
  { id: 'redliner', name: 'Redliner', text: 'Overheat 3+ times in a run and still win.', xp: 40, earned: (r, won) => won && r.stats.overheats >= 3 },
  { id: 'travelLight', name: 'Travel Light', text: 'Win a run with 13 or fewer cards in your deck.', xp: 40, earned: (r, won) => won && r.deck.length <= 13 },
  { id: 'wholeCrew', name: 'The Whole Crew', text: 'Win a run with each of the four crew members.', xp: 100, earned: (_r, _w, p) => CREW_IDS.every((id) => (p.winsByCrew[id] ?? 0) > 0) },
  { id: 'everyJob', name: 'Every Job on the Rim', text: 'Complete all three jobs.', xp: 80, earned: (_r, _w, p) => JOB_IDS.every((id) => (p.jobsWon ?? []).includes(id)) },
  { id: 'mostWanted', name: 'Most Wanted', text: 'Win at Wanted Level 3 or higher.', xp: 60, earned: (r, won) => won && r.wanted >= 3 },
  { id: 'dailyRider', name: 'Daily Rider', text: 'Finish a Daily Run.', xp: 20, earned: (r) => r.daily },
  { id: 'contractor', name: 'Contractor', text: 'Complete 5 bounty contracts.', xp: 60, earned: (_r, _w, p) => (p.contractsDone ?? 0) >= 5 },
  { id: 'trader', name: 'Big Spender', text: 'Spend 300 Scrip in a single run.', xp: 30, earned: (r) => r.stats.scripSpent >= 300 },
  { id: 'legend', name: 'Legend of the Rim', text: 'Win at Wanted Level 5.', xp: 100, earned: (r, won) => won && r.wanted >= 5 },
];

// ── End of run ───────────────────────────────────────────────────────────────

export interface RunReward {
  profile: Profile;
  xpLines: { label: string; xp: number }[];
  newAchievements: Achievement[];
  rankUp: Rank | null;
  wantedUnlocked: number | null;
  /** The bounty contract, if it was completed. */
  contractDone: string | null;
}

/** Score a finished run and fold it into the profile. */
export function finishRun(prev: Profile, run: GameState): RunReward {
  const won = run.phase === 'victory';
  const p: Profile = { ...prev, winsByCrew: { ...prev.winsByCrew }, achievements: [...prev.achievements], jobsWon: [...(prev.jobsWon ?? [])] };
  p.runs += 1;
  if (won) {
    p.wins += 1;
    if (run.crew) p.winsByCrew[run.crew] = (p.winsByCrew[run.crew] ?? 0) + 1;
    p.bestWanted = Math.max(p.bestWanted, run.wanted);
    if (!p.jobsWon!.includes(run.job)) p.jobsWon!.push(run.job);
  }

  const xpLines: RunReward['xpLines'] = [];
  const base = run.stats.fightsWon * 8 + run.stats.elitesWon * 10 + (won ? 40 : 0);
  xpLines.push({ label: `Fights won (${run.stats.fightsWon})`, xp: run.stats.fightsWon * 8 });
  if (run.stats.elitesWon) xpLines.push({ label: 'Elite bounty', xp: run.stats.elitesWon * 10 });
  if (won) xpLines.push({ label: 'Job complete', xp: 40 });
  if (run.wanted > 0) xpLines.push({ label: `Wanted Level ${run.wanted} bonus`, xp: Math.round(base * 0.2 * run.wanted) });

  const contract = run.contract ? CONTRACT[run.contract] : null;
  const contractDone = contract && contract.done(run, won) ? contract.id : null;
  if (contract && contractDone) {
    p.contractsDone = (p.contractsDone ?? 0) + 1;
    xpLines.push({ label: `Contract: ${contract.name}`, xp: contract.xp });
  }

  if (run.daily) {
    const key = todayKey();
    if (p.dailyLast !== key) {
      p.dailyStreak = p.dailyLast === yesterdayKey() ? (p.dailyStreak ?? 0) + 1 : 1;
      p.dailyLast = key;
      xpLines.push({ label: `Daily Run (streak ${p.dailyStreak})`, xp: 25 + Math.min(25, 5 * (p.dailyStreak - 1)) + (won ? 50 : 0) });
    }
  }

  const newAchievements = ACHIEVEMENTS.filter((a) => !p.achievements.includes(a.id) && a.earned(run, won, p));
  for (const a of newAchievements) {
    p.achievements.push(a.id);
    xpLines.push({ label: `Achievement: ${a.name}`, xp: a.xp });
  }

  const rankBefore = rankIndex(p.xp);
  p.xp += xpLines.reduce((sum, l) => sum + l.xp, 0);
  const rankAfter = rankIndex(p.xp);

  let wantedUnlocked: number | null = null;
  if (won && !run.daily && run.wanted >= p.maxWanted && p.maxWanted < MAX_WANTED) {
    p.maxWanted += 1;
    wantedUnlocked = p.maxWanted;
  }

  return { profile: p, xpLines, newAchievements, rankUp: rankAfter > rankBefore ? RANKS[rankAfter] : null, wantedUnlocked, contractDone };
}

function yesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return todayKey(d);
}

/** Whether today's daily run still pays its bonus. */
export function dailyAvailable(p: Profile): boolean {
  return p.dailyLast !== todayKey();
}
