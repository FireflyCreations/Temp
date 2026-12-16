import type { ImageSourcePropType } from 'react-native';

// Static requires so Metro bundles every painting. Generated from assets/art/.

export const CARD_ART: Record<string, ImageSourcePropType> = {
  adrenalineShot: require('../../assets/art/cards/adrenalineShot.jpg'),
  afterburner: require('../../assets/art/cards/afterburner.jpg'),
  asbestosDuster: require('../../assets/art/cards/asbestosDuster.jpg'),
  barBrawl: require('../../assets/art/cards/barBrawl.jpg'),
  barrelRoll: require('../../assets/art/cards/barrelRoll.jpg'),
  blowTheVents: require('../../assets/art/cards/blowTheVents.jpg'),
  bountyMark: require('../../assets/art/cards/bountyMark.jpg'),
  bribe: require('../../assets/art/cards/bribe.jpg'),
  bruisedRibs: require('../../assets/art/cards/bruisedRibs.jpg'),
  burnRubber: require('../../assets/art/cards/burnRubber.jpg'),
  callOut: require('../../assets/art/cards/callOut.jpg'),
  cargoDoorSlam: require('../../assets/art/cards/cargoDoorSlam.jpg'),
  coolantFlush: require('../../assets/art/cards/coolantFlush.jpg'),
  coolantShot: require('../../assets/art/cards/coolantShot.jpg'),
  coveringFire: require('../../assets/art/cards/coveringFire.jpg'),
  deadeye: require('../../assets/art/cards/deadeye.jpg'),
  digTrenches: require('../../assets/art/cards/digTrenches.jpg'),
  ductTape: require('../../assets/art/cards/ductTape.jpg'),
  fanTheHammer: require('../../assets/art/cards/fanTheHammer.jpg'),
  flashbang: require('../../assets/art/cards/flashbang.jpg'),
  fullBurn: require('../../assets/art/cards/fullBurn.jpg'),
  gritTeeth: require('../../assets/art/cards/gritTeeth.jpg'),
  gunslingersRhythm: require('../../assets/art/cards/gunslingersRhythm.jpg'),
  heavyOrdnance: require('../../assets/art/cards/heavyOrdnance.jpg'),
  highNoon: require('../../assets/art/cards/highNoon.jpg'),
  hotShot: require('../../assets/art/cards/hotShot.jpg'),
  hunkerDown: require('../../assets/art/cards/hunkerDown.jpg'),
  iceInVeins: require('../../assets/art/cards/iceInVeins.jpg'),
  ironNerve: require('../../assets/art/cards/ironNerve.jpg'),
  juryRig: require('../../assets/art/cards/juryRig.jpg'),
  lastBullet: require('../../assets/art/cards/lastBullet.jpg'),
  liquidNitrogen: require('../../assets/art/cards/liquidNitrogen.jpg'),
  meltdown: require('../../assets/art/cards/meltdown.jpg'),
  overclock: require('../../assets/art/cards/overclock.jpg'),
  planAhead: require('../../assets/art/cards/planAhead.jpg'),
  quickDraw: require('../../assets/art/cards/quickDraw.jpg'),
  quickReload: require('../../assets/art/cards/quickReload.jpg'),
  rallyTheCrew: require('../../assets/art/cards/rallyTheCrew.jpg'),
  redHaze: require('../../assets/art/cards/redHaze.jpg'),
  redlineRun: require('../../assets/art/cards/redlineRun.jpg'),
  revEngine: require('../../assets/art/cards/revEngine.jpg'),
  ricochet: require('../../assets/art/cards/ricochet.jpg'),
  salvage: require('../../assets/art/cards/salvage.jpg'),
  scattergun: require('../../assets/art/cards/scattergun.jpg'),
  scorchedEarth: require('../../assets/art/cards/scorchedEarth.jpg'),
  secondWind: require('../../assets/art/cards/secondWind.jpg'),
  shakedown: require('../../assets/art/cards/shakedown.jpg'),
  showdown: require('../../assets/art/cards/showdown.jpg'),
  snapShot: require('../../assets/art/cards/snapShot.jpg'),
  spinAYarn: require('../../assets/art/cards/spinAYarn.jpg'),
  stashedCredits: require('../../assets/art/cards/stashedCredits.jpg'),
  steadyHands: require('../../assets/art/cards/steadyHands.jpg'),
  steamScreen: require('../../assets/art/cards/steamScreen.jpg'),
  stokeTheFire: require('../../assets/art/cards/stokeTheFire.jpg'),
  takeCover: require('../../assets/art/cards/takeCover.jpg'),
  thrillSeeker: require('../../assets/art/cards/thrillSeeker.jpg'),
  triage: require('../../assets/art/cards/triage.jpg'),
  tunedEngine: require('../../assets/art/cards/tunedEngine.jpg'),
  twinPistols: require('../../assets/art/cards/twinPistols.jpg'),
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
  ines: require('../../assets/art/crew/ines.jpg'),
  nadia: require('../../assets/art/crew/nadia.jpg'),
  zeke: require('../../assets/art/crew/zeke.jpg'),
};

export const ENEMY_ART: Record<string, ImageSourcePropType> = {
  bountyHunter: require('../../assets/art/enemies/bountyHunter.jpg'),
  claimJumpers: require('../../assets/art/enemies/claimJumpers.jpg'),
  coyotePack: require('../../assets/art/enemies/coyotePack.jpg'),
  deserter: require('../../assets/art/enemies/deserter.jpg'),
  dustDevil: require('../../assets/art/enemies/dustDevil.jpg'),
  enforcer: require('../../assets/art/enemies/enforcer.jpg'),
  gunsmokeGang: require('../../assets/art/enemies/gunsmokeGang.jpg'),
  ironWagon: require('../../assets/art/enemies/ironWagon.jpg'),
  kesslerTwins: require('../../assets/art/enemies/kesslerTwins.jpg'),
  marshal: require('../../assets/art/enemies/marshal.jpg'),
  mineMech: require('../../assets/art/enemies/mineMech.jpg'),
  repoMan: require('../../assets/art/enemies/repoMan.jpg'),
  rustlerDrones: require('../../assets/art/enemies/rustlerDrones.jpg'),
  skyPirates: require('../../assets/art/enemies/skyPirates.jpg'),
  snakeOil: require('../../assets/art/enemies/snakeOil.jpg'),
};

export const SCREEN_ART: Record<string, ImageSourcePropType> = {
  daily: require('../../assets/art/screens/daily.jpg'),
  defeat: require('../../assets/art/screens/defeat.jpg'),
  rest: require('../../assets/art/screens/rest.jpg'),
  title: require('../../assets/art/screens/title.jpg'),
  trader: require('../../assets/art/screens/trader.jpg'),
  victory: require('../../assets/art/screens/victory.jpg'),
};

export const GEAR_ART: Record<string, ImageSourcePropType> = {
  armorPlate: require('../../assets/art/gear/armorPlate.jpg'),
  bandolier: require('../../assets/art/gear/bandolier.jpg'),
  brassKnuckles: require('../../assets/art/gear/brassKnuckles.jpg'),
  coolingFins: require('../../assets/art/gear/coolingFins.jpg'),
  fuelCell: require('../../assets/art/gear/fuelCell.jpg'),
  grapnel: require('../../assets/art/gear/grapnel.jpg'),
  heatSink: require('../../assets/art/gear/heatSink.jpg'),
  holster: require('../../assets/art/gear/holster.jpg'),
  lockbox: require('../../assets/art/gear/lockbox.jpg'),
  luckyCoin: require('../../assets/art/gear/luckyCoin.jpg'),
  medkit: require('../../assets/art/gear/medkit.jpg'),
  pocketWatch: require('../../assets/art/gear/pocketWatch.jpg'),
  powderKeg: require('../../assets/art/gear/powderKeg.jpg'),
  smugglersMap: require('../../assets/art/gear/smugglersMap.jpg'),
  spurs: require('../../assets/art/gear/spurs.jpg'),
  stolenBadge: require('../../assets/art/gear/stolenBadge.jpg'),
  tinStar: require('../../assets/art/gear/tinStar.jpg'),
  whiskeyFlask: require('../../assets/art/gear/whiskeyFlask.jpg'),
};

export const JOB_ART: Record<string, ImageSourcePropType> = {
  longHaul: require('../../assets/art/jobs/longHaul.jpg'),
  payroll: require('../../assets/art/jobs/payroll.jpg'),
  sanctuary: require('../../assets/art/jobs/sanctuary.jpg'),
};

export const EVENT_ART: Record<string, ImageSourcePropType> = {
  bountyBoard: require('../../assets/art/events/bountyBoard.jpg'),
  cardSharp: require('../../assets/art/events/cardSharp.jpg'),
  chapel: require('../../assets/art/events/chapel.jpg'),
  checkpoint: require('../../assets/art/events/checkpoint.jpg'),
  companyMan: require('../../assets/art/events/companyMan.jpg'),
  derelict: require('../../assets/art/events/derelict.jpg'),
  distressCall: require('../../assets/art/events/distressCall.jpg'),
  doubleCross: require('../../assets/art/events/doubleCross.jpg'),
  fever: require('../../assets/art/events/fever.jpg'),
  gunsmith: require('../../assets/art/events/gunsmith.jpg'),
  homestead: require('../../assets/art/events/homestead.jpg'),
  insideMan: require('../../assets/art/events/insideMan.jpg'),
  junkyard: require('../../assets/art/events/junkyard.jpg'),
  outlawCamp: require('../../assets/art/events/outlawCamp.jpg'),
  preacher: require('../../assets/art/events/preacher.jpg'),
  prospector: require('../../assets/art/events/prospector.jpg'),
  saloonGame: require('../../assets/art/events/saloonGame.jpg'),
  silentShip: require('../../assets/art/events/silentShip.jpg'),
  spoilage: require('../../assets/art/events/spoilage.jpg'),
  stampede: require('../../assets/art/events/stampede.jpg'),
  stowaway: require('../../assets/art/events/stowaway.jpg'),
  surveyor: require('../../assets/art/events/surveyor.jpg'),
  tradingPost: require('../../assets/art/events/tradingPost.jpg'),
  travelingDoc: require('../../assets/art/events/travelingDoc.jpg'),
  youngGuard: require('../../assets/art/events/youngGuard.jpg'),
  youngGun: require('../../assets/art/events/youngGun.jpg'),
};
