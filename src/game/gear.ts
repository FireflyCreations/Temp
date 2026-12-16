/** Gear: permanent run-long passives from elites, traders and events. Effects live in engine.ts. */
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
  // Build-changing gear
  { id: 'powderKeg', name: 'Powder Keg', text: 'Whenever you Overheat, deal 10 damage to the enemy.' },
  { id: 'coolingFins', name: 'Cooling Fins', text: 'The first time you vent Heat each turn, gain 4 Block.' },
  { id: 'holster', name: 'Quick-Draw Holster', text: 'Draw 1 extra card each turn.' },
  { id: 'lockbox', name: 'Iron Lockbox', text: 'Gain 50% more Scrip.' },
  { id: 'brassKnuckles', name: 'Brass Knuckles', text: 'Attacks that cost 0 deal 2 more damage per hit.' },
  { id: 'stolenBadge', name: 'Stolen Badge', text: 'Enemies start each fight with 2 Exposed.' },
  { id: 'whiskeyFlask', name: 'Whiskey Flask', text: 'Whenever you Overheat, heal 4 HP.' },
  { id: 'grapnel', name: 'Grappling Hook', text: 'Gain 8 Block on the first turn of each fight.' },
  { id: 'fuelCell', name: 'Spare Fuel Cell', text: 'Every 3rd turn of a fight, gain 1 Energy.' },
  { id: 'smugglersMap', name: "Smuggler's Map", text: 'Trader prices are 25% lower.' },
  { id: 'tinStar', name: 'Tin Star', text: 'Gain 10 max HP when you pick this up.' },
  { id: 'pocketWatch', name: 'Pocket Watch', text: 'If you play 3 or fewer cards in a turn, draw 2 extra next turn.' },
];

export const GEAR: Record<string, GearDef> = Object.fromEntries(defs.map((d) => [d.id, d]));
export const GEAR_IDS = defs.map((d) => d.id);
