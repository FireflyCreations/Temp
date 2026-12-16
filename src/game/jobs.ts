/**
 * Jobs: each run is a contract with its own story. A briefing before the first
 * fight, two story events between fights, and an epilogue win or lose.
 * All characters, places and plots are original to Rimrunners.
 */

export type EventEffect =
  | { kind: 'hp'; amount: number }
  | { kind: 'maxHp'; amount: number }
  | { kind: 'addCard'; card: string }
  | { kind: 'removeStarter' }
  | { kind: 'gear' }
  /** A coin flip: one of two effect lists happens, decided by the run's seeded RNG. */
  | { kind: 'gamble'; chance: number; win: EventEffect[]; lose: EventEffect[]; winText: string; loseText: string };

export interface EventChoice {
  label: string;
  /** Plain summary of the trade-off, shown under the label. */
  hint: string;
  outcome: string;
  effects: EventEffect[];
}

export interface StoryEvent {
  id: string;
  title: string;
  text: string;
  choices: EventChoice[];
}

export interface JobDef {
  id: string;
  title: string;
  employer: string;
  /** Rank index needed to take this job. */
  rank: number;
  pitch: string;
  briefing: string;
  /** Story beats that play after fights 2 and 5. */
  events: [StoryEvent, StoryEvent];
  victory: string;
  defeat: string;
}

/** Story events play after the fights on these floors (0-based). */
export const EVENT_FLOORS = [1, 4];

const defs: JobDef[] = [
  {
    id: 'longHaul',
    title: 'The Long Haul',
    employer: 'Old Mother Haskett, rancher',
    rank: 0,
    pitch: 'Haul a cold-hold of cattle embryos to the drought colonies before the Concord seizes her land.',
    briefing:
      "Mother Haskett has run cattle on Dry Gulch for fifty years, and the Concord Land Office says her water rights expire at the end of the month. " +
      "Her only hope is the colonies out past the Rattlesnake Belt: they're dying of drought and will pay anything for a herd. " +
      "She can't send cows across the black, but she can send four hundred frozen embryos in a cold-hold that's older than you are. " +
      '"Get them there warm," she says, "and they\'re worthless. Get them there late, and so am I."',
    events: [
      {
        id: 'stowaway',
        title: 'Stowaway',
        text:
          "Two days out, Gus finds a girl of maybe fourteen wedged behind the coolant tanks, clutching a satchel of homemade blasting caps. " +
          'She ran from the ore mines on Hollow Moon, where kids work the narrow shafts. The mine company posts a reward for runaways, and the next port is a company town.',
        choices: [
          {
            label: 'Keep her hidden',
            hint: 'Lose 5 HP. Add Flashbang to your deck.',
            outcome:
              'You stash her in the smuggling compartment while company men search the hold. It gets tense, and somebody throws a punch. ' +
              'Afterward she shows you what her blasting caps can do in a tight room.',
            effects: [{ kind: 'hp', amount: -5 }, { kind: 'addCard', card: 'flashbang' }],
          },
          {
            label: 'Drop her at a mission',
            hint: 'Heal 4 HP.',
            outcome:
              "You leave her with the Sisters of the Long Road, who don't ask questions and don't answer any either. She doesn't look back. " +
              'The detour gives the crew a night of real sleep.',
            effects: [{ kind: 'hp', amount: 4 }],
          },
        ],
      },
      {
        id: 'spoilage',
        title: 'Warm Spell',
        text:
          "The cold-hold's compressor dies in the Rattlesnake Belt with three days to go. The embryos will cook in twelve hours. " +
          'Gus says he can wire the freezers straight into the reactor, if nobody minds the ship running hot. Or you could lighten the load.',
        choices: [
          {
            label: 'Wire it to the reactor',
            hint: 'Lose 8 HP. Add Tuned Engine to your deck.',
            outcome:
              "It works. The whole ship smells like scorched copper, everybody gets a little singed, and the engine has never purred like this.",
            effects: [{ kind: 'hp', amount: -8 }, { kind: 'addCard', card: 'tunedEngine' }],
          },
          {
            label: 'Space the spare cargo',
            hint: 'Lose 4 max HP. Remove a starter card from your deck.',
            outcome:
              "Crates of spare parts, a pallet of tinned peaches and Zeke's weight bench go out the airlock. The ship flies leaner. Everyone misses the peaches.",
            effects: [{ kind: 'maxHp', amount: -4 }, { kind: 'removeStarter' }],
          },
        ],
      },
    ],
    victory:
      'The herd takes. A year later, the drought colonies send Mother Haskett a holo of four hundred calves standing in green grass that didn\'t exist when you landed. ' +
      'The Land Office clerk tears up her seizure order himself. Turns out nobody wants to tell Marshal Kade why his fleet got scattered by a cattle hauler.',
    defeat:
      'The cold-hold goes dark somewhere in the black. Back on Dry Gulch, the Concord surveyors are already staking out Mother Haskett\'s land.',
  },
  {
    id: 'payroll',
    title: 'The Payroll Convoy',
    employer: 'Lucinda "Lucky" Marchetti, fence',
    rank: 1,
    pitch: 'Rob a Concord armored payroll hauler as it crawls across the salt flats of a dead moon.',
    briefing:
      'Once a month, the Concord pays its mining garrisons in hard scrip: three armored haulers crawling across the salt flats of Bastion\'s dead moon, eight hours with no cover. ' +
      'Lucky Marchetti fences anything that isn\'t nailed down and most things that are. She has the route, the timing and a buyer. ' +
      'All she needs is a crew dumb enough to drop out of the sky onto an armored convoy. "Brave," she corrects you. "I said brave."',
    events: [
      {
        id: 'insideMan',
        title: 'The Inside Man',
        text:
          "A convoy driver named Pell meets you in a bar on the Rattlesnake Belt. He'll give you the vault override for a cut. " +
          "He's sweating, he keeps looking at the door, and he swears on his mother it isn't a setup.",
        choices: [
          {
            label: 'Trust Pell',
            hint: 'A gamble: 50% you find Gear, 50% you take 14 damage.',
            outcome: 'You shake on it.',
            effects: [
              {
                kind: 'gamble',
                chance: 0.5,
                win: [{ kind: 'gear' }],
                lose: [{ kind: 'hp', amount: -14 }],
                winText: "Pell's code works. While the guards argue with the vault, you lift a crate of their gear on the way out.",
                loseText: 'It was a setup. Pell bolts and a Concord squad kicks in the door. You shoot your way out, but not cleanly.',
              },
            ],
          },
          {
            label: 'Do it the hard way',
            hint: 'Lose 7 HP. Add Blow the Vents to your deck.',
            outcome:
              'You send Pell home and plan it like the old days: come in low, blow the engine exhaust over the convoy and let the heat cook the locks. Nadia is delighted.',
            effects: [{ kind: 'hp', amount: -7 }, { kind: 'addCard', card: 'blowTheVents' }],
          },
        ],
      },
      {
        id: 'doubleCross',
        title: 'Double-Cross',
        text:
          "The scrip is in the hold when Lucky's people come aboard to collect. There are six of them, and they came to collect all of it. " +
          'Their leader smiles and keeps his hand near his holster.',
        choices: [
          {
            label: 'Draw first',
            hint: 'Lose 11 HP. Add Fan the Hammer to your deck.',
            outcome: "It's over in about four seconds. Lucky calls later to apologize. She says they were freelancing. You say sure.",
            effects: [{ kind: 'hp', amount: -11 }, { kind: 'addCard', card: 'fanTheHammer' }],
          },
          {
            label: 'Let them take it',
            hint: 'Heal 8 HP.',
            outcome:
              "You hand over the scrip with a smile, minus the bag Zeke sat on. Nobody gets shot, the crew splits what's left, and the medbay finally gets restocked.",
            effects: [{ kind: 'hp', amount: 8 }],
          },
        ],
      },
    ],
    victory:
      "Lucky moves the scrip through four fronts and a church. Your cut keeps the Tumbleweed flying for a year. " +
      "Marshal Kade files a report blaming 'a well-organized insurgent cell.' It's the nicest thing anyone has ever said about your crew.",
    defeat:
      "The Concord recovers the payroll and pins the robbery on you by name. The wanted posters use a terrible photo.",
  },
  {
    id: 'sanctuary',
    title: 'Sanctuary',
    employer: 'Tobias Crane, retired miner',
    rank: 2,
    pitch: 'Smuggle a witness to a buried mine disaster past the border buoys to a hidden colony.',
    briefing:
      'Three years ago a mine collapsed on Hollow Moon and killed two hundred workers. The Concord called it an accident and sealed the shafts. ' +
      'Tobias Crane was down there. He walked out, and he has the shift logs that show the company knew the supports were rotten. ' +
      'Marshal Kade wants those logs, and Crane, at the bottom of a shaft. ' +
      'There\'s a colony past the border buoys that runs its own radio station and answers to no one. Get Crane there, and every settlement on the Rim will hear the truth.',
    events: [
      {
        id: 'checkpoint',
        title: 'Checkpoint',
        text:
          'A Concord customs cutter hails you at the Quiet Orbit relay. The officer is bored, underpaid and obviously open to an arrangement. ' +
          'Crane is in the smuggling compartment, trying very hard not to cough.',
        choices: [
          {
            label: 'Pay the toll',
            hint: 'Lose 8 max HP. Remove a starter card.',
            outcome:
              'The bribe takes half your spare parts and the good coffee. The officer waves you through without looking up. You fly lighter, and crankier.',
            effects: [{ kind: 'maxHp', amount: -8 }, { kind: 'removeStarter' }],
          },
          {
            label: 'Bluff it out',
            hint: 'A gamble: 50% add Call Out, 50% take 12 damage.',
            outcome: 'You lean into the camera and tell the officer exactly who your cousin is.',
            effects: [
              {
                kind: 'gamble',
                chance: 0.5,
                win: [{ kind: 'addCard', card: 'callOut' }],
                loseText: 'Your cousin is apparently wanted in three systems. The cutter opens fire and you burn hard for the dark side of the moon.',
                lose: [{ kind: 'hp', amount: -12 }],
                winText: "He's never heard of your cousin, which makes him nervous enough to wave you through. You'll remember that trick.",
              },
            ],
          },
        ],
      },
      {
        id: 'fever',
        title: 'Black-Lung Fever',
        text:
          'Three years of mine dust catch up with Crane in the deep black. His breathing turns to a rattle. ' +
          "The medbay has enough for him or for the crew's next fight, not both. Crane tells you to save it.",
        choices: [
          {
            label: 'Treat him anyway',
            hint: 'Lose 12 HP. Gain 4 max HP.',
            outcome:
              'You split the last of the stims and sit up with him through the worst of it. By morning he\'s telling mine stories and the whole crew is listening. Somehow everyone feels sturdier.',
            effects: [{ kind: 'hp', amount: -12 }, { kind: 'maxHp', amount: 4 }],
          },
          {
            label: 'Save the supplies',
            hint: 'Heal 4 HP. Add Duct Tape to your deck.',
            outcome:
              "Crane pulls through on stubbornness alone. He never mentions it. You think about it a lot.",
            effects: [{ kind: 'hp', amount: 4 }, { kind: 'addCard', card: 'ductTape' }],
          },
        ],
      },
    ],
    victory:
      'The colony\'s radio tower is a rusted mast on a hill, and it reaches every settlement on the Rim. Crane reads the shift logs on air for three hours straight. ' +
      'By the end of the week, miners on six moons have walked off the job. Somewhere, Marshal Kade is having a very bad day.',
    defeat:
      "The logs burn with the Tumbleweed. On Hollow Moon, the sealed shafts stay sealed, and the company posts record profits.",
  },
];

export const JOBS: Record<string, JobDef> = Object.fromEntries(defs.map((d) => [d.id, d]));
export const JOB_IDS = defs.map((d) => d.id);
