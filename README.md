# Rimrunners

A space-Western roguelike deck builder for iOS and Android, built with React Native + Expo.

You captain the battered freighter *Tumbleweed* on the edge of settled space, taking jobs nobody
else will: hauling frozen cattle embryos for a rancher about to lose her land, robbing a Concord
payroll convoy, smuggling a mine-disaster witness past the border buoys. You pick your own road
across a branching map, and every job ends with its own boss.

<p>
  <img src="docs/title.png" width="200" alt="Title screen with the daily run and job and crew pickers" />
  <img src="docs/map.png" width="200" alt="Branching map" />
  <img src="docs/shop.png" width="200" alt="Trading post" />
  <img src="docs/event.png" width="200" alt="Story event with two choices" />
  <img src="docs/combat.png" width="200" alt="Combat screen" />
</p>

## Play it on your phone

```bash
npm install
npx expo start
```

Install **Expo Go** from the App Store / Play Store and scan the QR code. Press `w` in the terminal to play in a browser instead.

## How it plays

- Each turn: 3 Energy, draw 5 cards, tap cards to play them. The enemy shows its next move.
- **Heat** is the core mechanic: a push-your-luck engine gauge.
  - Cards **Heat up** your ship. At **4+ Heat** you're **Hot**: every attack hit deals **+2**.
  - End your turn at **7+ Heat** and you **Overheat**: take damage equal to your Heat, ignoring Block, and Heat resets.
  - **Vent** cards cash Heat in for damage or Block before you redline.
- **The map**: 10 legs across 3 lanes. Choose your path through fights, elites, random
  encounters, traders and rest stops. Story events from your job play after legs 3 and 7.
- Win a fight → pick 1 of 3 cards and earn **Scrip**. Elites have a random trait (Armored,
  Vicious, Tough or Spiked), pay more, and drop **Gear** (run-long passives, 18 in all).
- **Traders** sell cards and Gear, remove a card, or patch you up, for Scrip.
- **Rest stops**: heal, or remove a card from your deck.

### Cards and archetypes

59 cards. Beyond the starters they lean into four playstyles:

- **Gunslinger**: cheap attacks that reward chaining many attacks in one turn.
- **Redline**: live near Overheat and get paid for it.
- **Cool Hand**: build Heat, then vent it for big Block and damage.
- **Scrapper**: Block, Scrip and grinding enemies down.

New cards join the reward pool as you rank up, so later runs see cards earlier runs never did.

### Encounters and enemies

- 14 random encounters (derelicts, card games, a traveling doc, stampedes...) plus 4 story events
  per job, of which each run sees 2.
- 10 regular enemies that grow tougher deeper into the map, 2 elites, and a boss per job:
  Silas Pryce the Repo Man, the Iron Wagon and Marshal Kade.

### Daily Run and contracts

- **Daily Run**: the same seed, job, crew and two modifiers for everyone, once per day, with all
  cards unlocked. Keep a streak going for bonus Reputation.
- **Bounty contracts**: every run gets a side goal (win without Overheating, defeat 2 elites,
  spend 200 Scrip...) worth bonus Reputation.

### Jobs (stories)

Each run is a job with its own briefing, two story events with hard choices, and an epilogue win or lose.

| Job | Employer | Unlocks at |
|---|---|---|
| The Long Haul | Old Mother Haskett, rancher | start |
| The Payroll Convoy | Lucky Marchetti, fence | Smuggler |
| Sanctuary | Tobias Crane, retired miner | Outlaw |

Story choices trade HP, max HP, Scrip, cards and Gear. Some are gambles, some cost Scrip, and some start a fight.

### Crew

Pick one crew member per run. Each has a passive and swaps two signature cards into your starter deck.

| Crew | Role | Passive |
|---|---|---|
| Nadia Volkova | Pilot | Start each turn with 1 Block |
| Zeke Mbatha | Gunner | First hit of your first attack each turn deals +3 |
| Gus Ferreira | Mechanic | Start fights with 2 Heat; Overheat at 8+ for half damage |
| Dr. Ines Albescu | Medic | Heal 2 HP after each fight |

### Progression

Saved on the device between runs:

- **Reputation and ranks**: Drifter → Smuggler → Outlaw → Desperado → Gunrunner → Rim Baron → Legend of the Rim. Ranks unlock crew, jobs, new cards and a golden title frame.
- **16 achievements**, each worth Reputation.
- **Wanted Levels 0–5**: win at your highest level to unlock the next, harder one. Each level stacks a new handicap and raises the Reputation bonus.

## Balance

`npm run sim -- 300 crew` plays runs with bots using the real engine (set `JOB=payroll` etc. to pick the job):

| Job | Nadia | Zeke | Gus | Ines | Reckless bot | Never takes cards |
|---|---|---|---|---|---|---|
| The Long Haul | 43% | 55% | 54% | 58% | 32% | 14% |
| The Payroll Convoy | 46% | 47% | 45% | 46% | 32% | 20% |
| Sanctuary | 47% | 55% | 52% | 53% | 35% | 29% |

- **Archetypes** (bot favoring one style, rank 6): Gunslinger 39%, Redline 36%, Cool Hand 55%, Scrapper 42%.
  The bot plays greedily and can't plan combos, so it undersells Gunslinger and Redline.
- **Wanted Levels 0–5**: 47%, 39%, 34%, 27%, 19%, 11%.
- **Daily modifiers**: every one lands between 38% and 53%.

## Project layout

- `src/game/`: pure, UI-free game rules (`engine.ts` reducer, `cards.ts`, `enemies.ts`, `gear.ts`, `crew.ts`, `jobs.ts`, `encounters.ts`, `map.ts`, `daily.ts`, `progress.ts`)
- `src/ui/`: screens and card frame; `art.ts` maps everything to its image
- `assets/art/`: painted illustrations generated with FLUX 3.1; prompts are in `scripts/art-prompts.json`
- `scripts/simulate.ts`: balance simulator
