# Rimrunners

A space-Western roguelike deck builder for iOS and Android, built with React Native + Expo.

You captain the battered freighter *Tumbleweed* across seven stops on the edge of settled space:
claim jumpers, rustler drones, bounty hunters, a Concord Enforcer, and finally Marshal Kade.

<p>
  <img src="docs/title.png" width="260" alt="Title screen" />
  <img src="docs/combat.png" width="260" alt="Combat screen" />
  <img src="docs/reward.png" width="260" alt="Card reward screen" />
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

## Balance

`npm run sim` plays thousands of runs with bots using the real engine:

| Bot | Win rate |
|---|---|
| Smart (vents before redlining, picks good cards) | ~47% |
| Reckless (ignores the redline) | ~25% |
| Never takes card rewards | ~11% |

## Project layout

- `src/game/` – pure, UI-free game rules (`engine.ts` reducer, `cards.ts`, `enemies.ts`, `gear.ts`)
- `src/ui/` – screens and card frame; `art.ts` maps cards, enemies and gear to their images
- `assets/art/` – painted illustrations generated with FLUX 3.1; prompts are in `scripts/art-prompts.json`
- `scripts/simulate.ts` – balance simulator
