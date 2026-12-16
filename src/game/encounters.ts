/**
 * Random encounters for the map's "?" stops. Any job can meet any of these;
 * a run never sees the same one twice. All original to Rimrunners.
 */
import { JOBS, type StoryEvent } from './jobs';

const defs: StoryEvent[] = [
  {
    id: 'derelict',
    title: 'Derelict Freighter',
    text:
      'A freighter drifts dead across the shipping lane, hatches open, cargo lights still blinking. ' +
      'Could be salvage. Could be a trap. Out here it is usually both.',
    choices: [
      {
        label: 'Board her',
        hint: 'A gamble: 60% find Gear, 40% lose 10 HP.',
        outcome: 'You suit up and cycle the airlock.',
        effects: [
          {
            kind: 'gamble',
            chance: 0.6,
            win: [{ kind: 'gear' }],
            lose: [{ kind: 'hp', amount: -10 }],
            winText: "The crew is long gone, but they left the captain's locker full.",
            loseText: 'Scavenger drones were nesting in the hold. You get out with your life and most of your suit.',
          },
        ],
      },
      {
        label: 'Strip the hull from outside',
        hint: 'Gain 25 Scrip.',
        outcome: 'Copper wiring, two hull plates and a radio that still works. Not glamorous. Pays the fuel bill.',
        effects: [{ kind: 'scrip', amount: 25 }],
      },
    ],
  },
  {
    id: 'saloonGame',
    title: 'A Friendly Game',
    text:
      'The Silver Spittoon has a poker table, a piano with nine working keys and a dealer named Ma Kettle who has never been accused of cheating to her face.',
    choices: [
      {
        label: 'Buy in',
        hint: 'Pay 25 Scrip. A gamble: 50% win 70 Scrip.',
        requires: { scrip: 25 },
        outcome: 'Ma deals you in with a smile that has seen a lot of fools.',
        effects: [
          { kind: 'scrip', amount: -25 },
          {
            kind: 'gamble',
            chance: 0.5,
            win: [{ kind: 'scrip', amount: 70 }],
            lose: [],
            winText: 'You walk out with a fat purse. Ma tips her hat. "Come back and lose it sometime."',
            loseText: 'Ma takes your scrip with real affection.',
          },
        ],
      },
      {
        label: 'Just have a drink',
        hint: 'Pay 10 Scrip. Heal 8 HP.',
        requires: { scrip: 10 },
        outcome: 'The whiskey is terrible and exactly what you needed.',
        effects: [{ kind: 'scrip', amount: -10 }, { kind: 'hp', amount: 8 }],
      },
      { label: 'Keep moving', hint: 'Nothing happens.', outcome: 'Smart. Probably.', effects: [] },
    ],
  },
  {
    id: 'travelingDoc',
    title: 'The Traveling Doctor',
    text: "Doc Ambrose runs a clinic out of a converted ore hauler. He'll treat anyone who can pay, and lie to the Concord about anyone who tips.",
    choices: [
      {
        label: 'Pay for treatment',
        hint: 'Pay 35 Scrip. Heal 20 HP.',
        requires: { scrip: 35 },
        outcome: 'Stitches, a splint, and a lecture about your lifestyle.',
        effects: [{ kind: 'scrip', amount: -35 }, { kind: 'hp', amount: 20 }],
      },
      {
        label: 'Buy his special tonic',
        hint: 'Pay 20 Scrip. Add Duct Tape to your deck.',
        requires: { scrip: 20 },
        outcome: '"Mostly antiseptic," he says. "Partly adhesive. Don\'t drink it."',
        effects: [{ kind: 'scrip', amount: -20 }, { kind: 'addCard', card: 'ductTape' }],
      },
      { label: 'Wave and fly on', hint: 'Nothing happens.', outcome: 'He waves back with a bone saw.', effects: [] },
    ],
  },
  {
    id: 'gunsmith',
    title: 'The Gunsmith',
    text: 'Old Tomasina builds custom sidearms in a cave on Copperhead Flats. Her waiting list is two years long. Her price for skipping it is cash.',
    choices: [
      {
        label: 'Commission a piece',
        hint: 'Pay 50 Scrip. Gain a random rare card.',
        requires: { scrip: 50 },
        outcome: 'She works through the night and hands it over without a word. It fits your hand like it grew there.',
        effects: [{ kind: 'scrip', amount: -50 }, { kind: 'randomCard', rarity: 'rare' }],
      },
      {
        label: 'Sell her your spare parts',
        hint: 'Gain 30 Scrip. Lose 3 max HP.',
        outcome: "She pays fair for the ship's backup regulators. You'll probably never need them.",
        effects: [{ kind: 'scrip', amount: 30 }, { kind: 'maxHp', amount: -3 }],
      },
    ],
  },
  {
    id: 'distressCall',
    title: 'Distress Call',
    text: 'A weak signal from a homestead moon: "Anybody. Please. Our water rig failed." It could be real. Out here it could also be bait.',
    choices: [
      {
        label: 'Answer it',
        hint: 'A gamble: 50% heal 10 HP and gain 25 Scrip, 50% it is an ambush (fight).',
        outcome: 'You set down by the water rig.',
        effects: [
          {
            kind: 'gamble',
            chance: 0.5,
            win: [{ kind: 'hp', amount: 10 }, { kind: 'scrip', amount: 25 }],
            lose: [{ kind: 'fight' }],
            winText: 'A real family, a real broken pump. Gus fixes it in an hour and they feed you like royalty.',
            loseText: 'The family is three men with rifles and a recording. Guns up.',
          },
        ],
      },
      { label: 'Fly on', hint: 'Nothing happens.', outcome: 'You switch off the radio and try not to think about it.', effects: [] },
    ],
  },
  {
    id: 'prospector',
    title: 'The Old Prospector',
    text: 'A prospector with one tooth and a mule named Duchess flags you down. He has a map to the richest seam on the Rim, he says, and he will sell it cheap.',
    choices: [
      {
        label: 'Buy the map',
        hint: 'Pay 30 Scrip. A gamble: 40% gain 100 Scrip.',
        requires: { scrip: 30 },
        outcome: 'You follow the map to a crater on the dark side of the moon.',
        effects: [
          { kind: 'scrip', amount: -30 },
          {
            kind: 'gamble',
            chance: 0.4,
            win: [{ kind: 'scrip', amount: 100 }],
            lose: [],
            winText: 'Gold. Real gold, in a real seam. The old man was telling the truth.',
            loseText: 'The crater is full of other people holding the same map.',
          },
        ],
      },
      {
        label: 'Give him a ride',
        hint: 'Add a random common card to your deck.',
        outcome: "He tells stories the whole way and leaves you a trick he learned in the war. Duchess eats a seat cushion.",
        effects: [{ kind: 'randomCard', rarity: 'common' }],
      },
    ],
  },
  {
    id: 'tradingPost',
    title: 'Abandoned Trading Post',
    text: 'The sign says OPEN. The door hangs off one hinge. The shelves are still stocked, mostly, and nobody has been here in a year.',
    choices: [
      {
        label: 'Search the back room',
        hint: 'Gain a random uncommon card. Add Bruised Ribs (a curse).',
        outcome: 'You find something good under a collapsed shelf, which then collapses further, onto you.',
        effects: [{ kind: 'randomCard', rarity: 'uncommon' }, { kind: 'addCard', card: 'bruisedRibs' }],
      },
      {
        label: 'Take what is on the shelves',
        hint: 'Gain 20 Scrip.',
        outcome: 'Canned beans, ammunition and a jar of loose change. You leave an IOU out of habit.',
        effects: [{ kind: 'scrip', amount: 20 }],
      },
    ],
  },
  {
    id: 'outlawCamp',
    title: 'Outlaw Camp',
    text: "A ring of campfires in a canyon, a dozen rough-looking riders and a woman called Big Rosa who wants to know whose side you're on.",
    choices: [
      {
        label: 'Arm-wrestle Big Rosa',
        hint: 'A gamble: 50% gain Gear, 50% lose 8 HP.',
        outcome: 'The camp gathers round. Somebody starts taking bets.',
        effects: [
          {
            kind: 'gamble',
            chance: 0.5,
            win: [{ kind: 'gear' }],
            lose: [{ kind: 'hp', amount: -8 }],
            winText: 'Rosa slams down on the table, laughs, and gives you something from her own saddlebag.',
            loseText: 'Rosa wins in about a second and a half. Your arm stays numb for two days.',
          },
        ],
      },
      {
        label: 'Trade stories by the fire',
        hint: 'Heal 6 HP.',
        outcome: 'Outlaws tell the best stories. Some of them are even true.',
        effects: [{ kind: 'hp', amount: 6 }],
      },
    ],
  },
  {
    id: 'bountyBoard',
    title: 'The Bounty Board',
    text: 'The post office wall is covered in wanted posters. A couple of them are for people who owe you money. One of them is you.',
    choices: [
      {
        label: 'Take a bounty',
        hint: 'Fight. Win it for 40 extra Scrip.',
        outcome: 'The mark is holed up at the edge of town. You go knock.',
        effects: [{ kind: 'fight', bonusScrip: 40 }],
      },
      {
        label: 'Tear down your own poster',
        hint: 'Remove a curse, or a starter card if you have no curses.',
        outcome: 'The clerk watches you do it and says nothing. Maybe she likes you. Maybe she has a spare.',
        effects: [{ kind: 'removeStarter' }],
      },
    ],
  },
  {
    id: 'stampede',
    title: 'Stampede',
    text: "A herd of six-legged grazers is pouring across the only landing strip in fifty miles. The rancher's waving you down, desperate for help.",
    choices: [
      {
        label: 'Help drive the herd',
        hint: 'Lose 6 HP. Gain 35 Scrip.',
        outcome: 'Hot, dusty, dangerous work. The rancher pays in cash and a promise of steak next time.',
        effects: [{ kind: 'hp', amount: -6 }, { kind: 'scrip', amount: 35 }],
      },
      {
        label: 'Wait it out',
        hint: 'Heal 3 HP.',
        outcome: 'You put your boots up and watch the dust roll by for three hours.',
        effects: [{ kind: 'hp', amount: 3 }],
      },
    ],
  },
  {
    id: 'junkyard',
    title: 'The Junkyard Mechanic',
    text: "Pip runs the biggest junkyard on the Rim and talks to engines the way some folks talk to horses. She's itching to get her hands on yours.",
    choices: [
      {
        label: 'Pay for an overhaul',
        hint: 'Pay 40 Scrip. Remove a curse, or a starter card.',
        requires: { scrip: 40 },
        outcome: 'She strips out three things you were sure were important. The ship has never flown better.',
        effects: [{ kind: 'scrip', amount: -40 }, { kind: 'removeStarter' }],
      },
      {
        label: 'Let her tinker for free',
        hint: 'A gamble: 50% gain Gear, 50% lose 5 max HP.',
        outcome: 'Pip cracks her knuckles and disappears into the engine room.',
        effects: [
          {
            kind: 'gamble',
            chance: 0.5,
            win: [{ kind: 'gear' }],
            lose: [{ kind: 'maxHp', amount: -5 }],
            winText: 'She bolts on something you have never seen before and refuses to explain it.',
            loseText: 'She bolts on something you have never seen before. It falls off in orbit, taking a hull plate with it.',
          },
        ],
      },
    ],
  },
  {
    id: 'silentShip',
    title: 'The Silent Ship',
    text: 'A passenger liner drifting with every light on and nobody aboard. The coffee in the galley is still warm.',
    choices: [
      {
        label: "Search the captain's quarters",
        hint: 'A gamble: 50% gain a random rare card, 50% add a Bounty Mark.',
        outcome: "You go up to the bridge. The captain's log is open.",
        effects: [
          {
            kind: 'gamble',
            chance: 0.5,
            win: [{ kind: 'randomCard', rarity: 'rare' }],
            lose: [{ kind: 'addCard', card: 'bountyMark' }],
            winText: 'Locked in the safe: something worth the creeping feeling.',
            loseText: "The moment you touch the console, the ship's transponder broadcasts your registry to every Concord post in range.",
          },
        ],
      },
      {
        label: 'Drink the coffee and leave',
        hint: 'Heal 5 HP.',
        outcome: 'Best coffee you have had in a year. You do not look back.',
        effects: [{ kind: 'hp', amount: 5 }],
      },
    ],
  },
  {
    id: 'youngGun',
    title: 'A Challenge at Noon',
    text: "A kid with a brand-new gun and a borrowed hat calls you out in the street. He's heard of you. He wants to be heard of.",
    choices: [
      {
        label: 'Accept the duel',
        hint: 'A gamble: 60% gain 30 Scrip and Snap Shot, 40% lose 12 HP.',
        outcome: 'You step into the street. The town goes quiet.',
        effects: [
          {
            kind: 'gamble',
            chance: 0.6,
            win: [{ kind: 'scrip', amount: 30 }, { kind: 'addCard', card: 'snapShot' }],
            lose: [{ kind: 'hp', amount: -12 }],
            winText: 'You shoot the hat off his head. He runs, and leaves his purse. Lesson learned, all around.',
            loseText: 'He is faster than he looks. You live, and he brags about it for the rest of his life.',
          },
        ],
      },
      {
        label: 'Talk him down',
        hint: 'Add Call Out to your deck.',
        outcome: 'You buy him a sarsaparilla and explain how many people have tried. He listens. You learn something about yourself.',
        effects: [{ kind: 'addCard', card: 'callOut' }],
      },
    ],
  },
  {
    id: 'chapel',
    title: 'The Frontier Chapel',
    text: 'A tin chapel on a hill, bell rope frayed, door never locked. The sister inside asks nothing and offers a bench.',
    choices: [
      {
        label: 'Make a donation',
        hint: 'Pay 20 Scrip. Remove a curse, or a starter card.',
        requires: { scrip: 20 },
        outcome: 'You feel lighter walking out. Maybe it is the scrip.',
        effects: [{ kind: 'scrip', amount: -20 }, { kind: 'removeStarter' }],
      },
      {
        label: 'Rest in the pews',
        hint: 'Heal 8 HP.',
        outcome: 'You sleep for the first time in a week.',
        effects: [{ kind: 'hp', amount: 8 }],
      },
    ],
  },
];

export const ENCOUNTERS: Record<string, StoryEvent> = Object.fromEntries(defs.map((d) => [d.id, d]));
export const ENCOUNTER_IDS = defs.map((d) => d.id);

/** Any event by id: job story beats and random encounters. */
export function findEvent(id: string): StoryEvent {
  if (ENCOUNTERS[id]) return ENCOUNTERS[id];
  for (const job of Object.values(JOBS)) {
    const e = job.events.find((ev) => ev.id === id);
    if (e) return e;
  }
  throw new Error(`Unknown event ${id}`);
}
