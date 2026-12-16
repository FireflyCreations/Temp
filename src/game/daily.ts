/**
 * Daily runs and bounty contracts: reasons to come back that change how a run plays.
 * Modifier effects live in engine.ts; contracts are scored in progress.ts.
 */
import { CREW_IDS } from './crew';
import { JOB_IDS } from './jobs';
import { Rng } from './rng';
import type { GameState } from './types';

export interface Modifier {
  id: string;
  name: string;
  text: string;
}

export const MODIFIERS: Modifier[] = [
  { id: 'hotStart', name: 'Hot Start', text: 'Start each fight with 3 Heat.' },
  { id: 'glassCannon', name: 'Glass Cannon', text: 'Your hits deal 2 more damage. Start with 15 less max HP.' },
  { id: 'deepPockets', name: 'Deep Pockets', text: 'Start with 150 Scrip.' },
  { id: 'noQuarter', name: 'No Quarter', text: 'Normal fights offer only 1 card, but pay double Scrip.' },
  { id: 'bountyHunt', name: 'Bounty Hunt', text: 'More elites on the map, and they pay double Scrip.' },
  { id: 'shortFuse', name: 'Short Fuse', text: "You're Hot at 3+ Heat, but you Overheat at 6+." },
  { id: 'sixShooter', name: 'Six-Shooter', text: 'Draw 6 cards each turn. Enemies have 15% more HP.' },
  { id: 'markedMan', name: 'Marked Man', text: 'Start with a Bounty Mark curse and a random rare card.' },
];
export const MODIFIER: Record<string, Modifier> = Object.fromEntries(MODIFIERS.map((m) => [m.id, m]));

/** Today's date as a key, e.g. "2026-12-16". Uses the device's local date. */
export function todayKey(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export interface DailySetup {
  key: string;
  seed: number;
  crew: string;
  job: string;
  modifiers: string[];
}

/** Everyone gets the same daily run on the same date. */
export function dailySetup(key = todayKey()): DailySetup {
  const seed = Number(key.replace(/-/g, '')) * 7 + 13;
  const rng = new Rng(seed);
  const mods = rng.shuffle(MODIFIERS.map((m) => m.id)).slice(0, 2);
  return { key, seed, crew: rng.pick(CREW_IDS), job: rng.pick(JOB_IDS), modifiers: mods };
}

// ── Bounty contracts ─────────────────────────────────────────────────────────

export interface Contract {
  id: string;
  name: string;
  text: string;
  xp: number;
  /** Checked when the run ends. */
  done(run: GameState, won: boolean): boolean;
}

export const CONTRACTS: Contract[] = [
  { id: 'coolRunning', name: 'Cool Running', text: 'Win without Overheating.', xp: 60, done: (r, w) => w && r.stats.overheats === 0 },
  { id: 'lightLoad', name: 'Light Load', text: 'Win with 14 or fewer cards.', xp: 60, done: (r, w) => w && r.deck.length <= 14 },
  { id: 'eliteHunter', name: 'Elite Hunter', text: 'Defeat 2 or more elites.', xp: 50, done: (r) => r.stats.elitesWon >= 2 },
  { id: 'bigSpender', name: 'Big Spender', text: 'Spend 200+ Scrip at traders.', xp: 40, done: (r) => r.stats.scripSpent >= 200 },
  { id: 'noRest', name: 'No Rest for the Wicked', text: 'Win without healing at a rest stop.', xp: 60, done: (r, w) => w && r.stats.restHeals === 0 },
  { id: 'sharpshooter', name: 'Sharpshooter', text: 'Deal 30+ damage with a single card.', xp: 40, done: (r) => r.stats.maxCardDamage >= 30 },
  { id: 'collector', name: 'Collector', text: 'Finish a run with 4 or more Gear.', xp: 50, done: (r) => r.gear.length >= 4 },
];
export const CONTRACT: Record<string, Contract> = Object.fromEntries(CONTRACTS.map((c) => [c.id, c]));
