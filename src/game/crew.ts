/** Crew: pick one at the start of a run. Each adds two signature cards and a passive. */
export interface CrewDef {
  id: string;
  name: string;
  role: string;
  bio: string;
  passiveName: string;
  passiveText: string;
  /** Signature cards added to the starting deck. */
  cards: string[];
}

const defs: CrewDef[] = [
  {
    id: 'gus',
    name: 'Gus Ferreira',
    role: 'Mechanic',
    bio: "Forty years keeping junk flying. Talks to the engine. Doesn't talk to you.",
    passiveName: 'Engine Whisperer',
    passiveText: 'Start each fight with 2 Heat. You Overheat at 8+ instead of 7+, for half damage.',
    cards: ['juryRig', 'overclock'],
  },
  {
    id: 'nadia',
    name: 'Nadia Volkova',
    role: 'Pilot',
    bio: 'Banned from three racing circuits. Still holds the records on all of them.',
    passiveName: 'Evasive Flying',
    passiveText: 'Start each turn with 1 Block.',
    cards: ['barrelRoll', 'afterburner'],
  },
  {
    id: 'zeke',
    name: 'Zeke Mbatha',
    role: 'Gunner',
    bio: 'Laughs at everything, especially when the shooting starts.',
    passiveName: 'Trigger Happy',
    passiveText: 'The first hit of your first attack each turn deals +2 damage.',
    cards: ['heavyOrdnance', 'coveringFire'],
  },
  {
    id: 'ines',
    name: 'Dr. Ines Albescu',
    role: 'Medic',
    bio: 'Twenty years of army field surgery. Nothing you do will impress her.',
    passiveName: 'Field Surgeon',
    passiveText: 'Heal 3 HP after each fight.',
    cards: ['triage', 'adrenalineShot'],
  },
];

export const CREW: Record<string, CrewDef> = Object.fromEntries(defs.map((d) => [d.id, d]));
export const CREW_IDS = defs.map((d) => d.id);
