# Rimrunners

A space-Western roguelike deck builder for iOS and Android, built with React Native + Expo.

You captain the battered freighter *Tumbleweed* on the edge of settled space, taking jobs nobody
else will: hauling frozen cattle embryos for a rancher about to lose her land, robbing a Concord
payroll convoy, smuggling a mine-disaster witness past the border buoys. Every job ends with
Marshal Kade.

<p>
  <img src="docs/title.png" width="200" alt="Title screen with job and crew pickers" />
  <img src="docs/briefing.png" width="200" alt="Job briefing" />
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
- Win a fight → pick 1 of 3 cards. Beat the elite → find **Gear** (run-long passives).
- Rest stop before the boss: heal, or remove a card from your deck.

### Jobs (stories)

Each run is a job with its own briefing, two story events with hard choices, and an epilogue win or lose.

| Job | Employer | Unlocks at |
|---|---|---|
| The Long Haul | Old Mother Haskett, rancher | start |
| The Payroll Convoy | Lucky Marchetti, fence | Smuggler |
| Sanctuary | Tobias Crane, retired miner | Outlaw |

Story choices trade HP, max HP, cards and Gear. Some are gambles.

### Crew

Pick one crew member per run. Each has a passive and swaps two signature cards into your starter deck.

| Crew | Role | Passive |
|---|---|---|
| Nadia Volkova | Pilot | Start each turn with 1 Block |
| Zeke Mbatha | Gunner | First hit of your first attack each turn deals +2 |
| Gus Ferreira | Mechanic | Start fights with 2 Heat; Overheat at 8+ for half damage |
| Dr. Ines Albescu | Medic | Heal 3 HP after each fight |

### Progression

Saved on the device between runs:

- **Reputation and ranks**: Drifter → Smuggler → Outlaw → Desperado → Legend of the Rim. Ranks unlock crew, jobs, rare cards and a golden title frame.
- **13 achievements**, each worth Reputation.
- **Wanted Levels 0–5**: win at your highest level to unlock the next, harder one. Each level stacks a new handicap and raises the Reputation bonus.

## Balance

`npm run sim -- 400 crew` plays runs with bots using the real engine (set `JOB=payroll` etc. to pick the job):

| Job | Nadia | Zeke | Gus | Ines | Reckless bot | Never takes cards |
|---|---|---|---|---|---|---|
| The Long Haul | 45% | 45% | 50% | 51% | 21% | 16% |
| The Payroll Convoy | 56% | 44% | 50% | 59% | 20% | 38% |
| Sanctuary | 60% | 55% | 57% | 62% | 24% | 21% |

Later jobs are slightly kinder because you arrive at them with a higher rank. Wanted Levels bring a
smart bot from about 47% (level 0) down to about 5% (level 5).

## Project layout

- `src/game/`: pure, UI-free game rules (`engine.ts` reducer, `cards.ts`, `enemies.ts`, `gear.ts`, `crew.ts`, `jobs.ts`, `progress.ts`)
- `src/ui/`: screens and card frame; `art.ts` maps everything to its image
- `assets/art/`: painted illustrations generated with FLUX 3.1; prompts are in `scripts/art-prompts.json`
- `scripts/simulate.ts`: balance simulator
