// Painted illustrations generated with FLUX 3.1 (prompts in scripts/art-prompts.json).
// Metro needs static require() calls, so every image is listed here.
import type { ImageSourcePropType } from 'react-native';

export const CARD_ART: Record<string, ImageSourcePropType> = {
  quickDraw: require('../../assets/art/cards/quickDraw.jpg'),
  takeCover: require('../../assets/art/cards/takeCover.jpg'),
  revEngine: require('../../assets/art/cards/revEngine.jpg'),
  hotShot: require('../../assets/art/cards/hotShot.jpg'),
  fanTheHammer: require('../../assets/art/cards/fanTheHammer.jpg'),
  flashbang: require('../../assets/art/cards/flashbang.jpg'),
  coolantFlush: require('../../assets/art/cards/coolantFlush.jpg'),
  spinAYarn: require('../../assets/art/cards/spinAYarn.jpg'),
  callOut: require('../../assets/art/cards/callOut.jpg'),
  hunkerDown: require('../../assets/art/cards/hunkerDown.jpg'),
  scattergun: require('../../assets/art/cards/scattergun.jpg'),
  blowTheVents: require('../../assets/art/cards/blowTheVents.jpg'),
  stashedCredits: require('../../assets/art/cards/stashedCredits.jpg'),
  planAhead: require('../../assets/art/cards/planAhead.jpg'),
  ductTape: require('../../assets/art/cards/ductTape.jpg'),
  tunedEngine: require('../../assets/art/cards/tunedEngine.jpg'),
  showdown: require('../../assets/art/cards/showdown.jpg'),
  ironNerve: require('../../assets/art/cards/ironNerve.jpg'),
  fullBurn: require('../../assets/art/cards/fullBurn.jpg'),
  juryRig: require('../../assets/art/cards/juryRig.jpg'),
  overclock: require('../../assets/art/cards/overclock.jpg'),
  barrelRoll: require('../../assets/art/cards/barrelRoll.jpg'),
  afterburner: require('../../assets/art/cards/afterburner.jpg'),
  heavyOrdnance: require('../../assets/art/cards/heavyOrdnance.jpg'),
  coveringFire: require('../../assets/art/cards/coveringFire.jpg'),
  triage: require('../../assets/art/cards/triage.jpg'),
  adrenalineShot: require('../../assets/art/cards/adrenalineShot.jpg'),
};

/** Extra paintings for starter cards you hold several copies of. */
export const CARD_ART_VARIANTS: Record<string, ImageSourcePropType[]> = {
  quickDraw: [
    require('../../assets/art/cards/quickDraw.jpg'),
    require('../../assets/art/cards/quickDraw_2.jpg'),
    require('../../assets/art/cards/quickDraw_3.jpg'),
  ],
  takeCover: [require('../../assets/art/cards/takeCover.jpg'), require('../../assets/art/cards/takeCover_2.jpg')],
  revEngine: [require('../../assets/art/cards/revEngine.jpg'), require('../../assets/art/cards/revEngine_2.jpg')],
};

/** The painting for one card; copies of the same card cycle through variants by instance. */
export function cardArt(defId: string, uid?: string): ImageSourcePropType {
  const variants = CARD_ART_VARIANTS[defId];
  if (!variants || !uid) return CARD_ART[defId];
  const n = parseInt(uid.replace(/\D/g, ''), 10) || 0;
  return variants[n % variants.length];
}

export const CREW_ART: Record<string, ImageSourcePropType> = {
  gus: require('../../assets/art/crew/gus.jpg'),
  nadia: require('../../assets/art/crew/nadia.jpg'),
  zeke: require('../../assets/art/crew/zeke.jpg'),
  ines: require('../../assets/art/crew/ines.jpg'),
};

export const ENEMY_ART: Record<string, ImageSourcePropType> = {
  claimJumpers: require('../../assets/art/enemies/claimJumpers.jpg'),
  rustlerDrones: require('../../assets/art/enemies/rustlerDrones.jpg'),
  bountyHunter: require('../../assets/art/enemies/bountyHunter.jpg'),
  dustDevil: require('../../assets/art/enemies/dustDevil.jpg'),
  enforcer: require('../../assets/art/enemies/enforcer.jpg'),
  marshal: require('../../assets/art/enemies/marshal.jpg'),
};

export const SCREEN_ART: Record<string, ImageSourcePropType> = {
  title: require('../../assets/art/screens/title.jpg'),
  rest: require('../../assets/art/screens/rest.jpg'),
  victory: require('../../assets/art/screens/victory.jpg'),
  defeat: require('../../assets/art/screens/defeat.jpg'),
};

export const GEAR_ART: Record<string, ImageSourcePropType> = {
  luckyCoin: require('../../assets/art/gear/luckyCoin.jpg'),
  heatSink: require('../../assets/art/gear/heatSink.jpg'),
  spurs: require('../../assets/art/gear/spurs.jpg'),
  medkit: require('../../assets/art/gear/medkit.jpg'),
  bandolier: require('../../assets/art/gear/bandolier.jpg'),
  armorPlate: require('../../assets/art/gear/armorPlate.jpg'),
};

export const JOB_ART: Record<string, ImageSourcePropType> = {
  longHaul: require('../../assets/art/jobs/longHaul.jpg'),
  payroll: require('../../assets/art/jobs/payroll.jpg'),
  sanctuary: require('../../assets/art/jobs/sanctuary.jpg'),
};

export const EVENT_ART: Record<string, ImageSourcePropType> = {
  stowaway: require('../../assets/art/events/stowaway.jpg'),
  spoilage: require('../../assets/art/events/spoilage.jpg'),
  insideMan: require('../../assets/art/events/insideMan.jpg'),
  doubleCross: require('../../assets/art/events/doubleCross.jpg'),
  checkpoint: require('../../assets/art/events/checkpoint.jpg'),
  fever: require('../../assets/art/events/fever.jpg'),
};
