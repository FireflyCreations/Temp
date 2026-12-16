/** Gear: permanent run-long passives, dropped by elites. Effects live in engine.ts. */
export interface GearDef {
  id: string;
  name: string;
  text: string;
}

const defs: GearDef[] = [
  { id: 'luckyCoin', name: 'Lucky Coin', text: 'Gain 1 extra Energy on the first turn of each fight.' },
  { id: 'heatSink', name: 'Salvaged Heat Sink', text: 'You only Overheat at 8+ Heat instead of 7+.' },
  { id: 'spurs', name: 'Silver Spurs', text: 'Start each fight with 3 Heat.' },
  { id: 'medkit', name: 'Field Medkit', text: 'Heal 6 HP after each fight.' },
  { id: 'bandolier', name: 'Bandolier', text: 'Draw 2 extra cards on the first turn of each fight.' },
  { id: 'armorPlate', name: 'Hull Plating', text: 'Start each turn with 3 Block.' },
];

export const GEAR: Record<string, GearDef> = Object.fromEntries(defs.map((d) => [d.id, d]));
export const GEAR_IDS = defs.map((d) => d.id);
