# Lava Beans

A mobile-first, push-your-luck card game starring a cast of deadpan cartoon beans. Every card has its own gag and punchline. Beans take turns drawing from a pile that hides volcanic **Eruptions**. Draw one without a **Bucket** and your bean is toast. Last bean standing wins.

Play against 1–4 computer beans (Pinto, Lima, Navy, Adzuki). Everything is in one file (`index.html`) with no build step. Open it in a phone browser, or host it (e.g. GitHub Pages) and use "Add to Home Screen".

## Setup
Each player gets 7 cards plus 1 Bucket. One fewer Eruption than players goes into the pile, along with up to 2 spare Buckets, then it's shuffled.

## Turn
Play as many cards as you like (or none), then draw one card to end your turn.

## Cards
| Card | Effect |
|---|---|
| Eruption | Draw it with no Bucket and you're out |
| Bucket | Douses an Eruption; you secretly hide it back in the pile anywhere |
| Duck | End your turn without drawing |
| Hot Spud | End your turn without drawing; next player takes 2 turns (stacks) |
| Quake | Shuffle the draw pile |
| Spyglass | Peek at the top 3 cards |
| Bribe | A player must hand you a card of their choice |
| Nah | Cancel any action or combo — even another Nah |
| Human Bean, Has-Bean, Gassy Bean, Jitter Bean, Refried | Bean cards: no power alone, used for combos |

## Combos
- **2 matching cards** (any two with the same name): steal a random card from a player
- **3 matching cards**: name a card; if that player has one, they hand it over
- **5 different cards**: take any card from the played pile

## Nah timing
If a move hits you (it targets you, or a Hot Spud lands on you), you get a full Nah dialog. Everything else shows a quick **Nah!** button on the spotlight card: tap it to block, or ignore it.

## Reading the pile
If someone just hid an Eruption, or peeked at the pile and then got out of drawing, and nothing has moved since, the game tells you. The bots read the same clues, including from you.

## Game log
**Copy game log** (in the Menu, and at the end of every game) copies the full game record, including everyone's hidden cards, each bot's reasoning, and where Eruptions were hidden. Paste it to Claude to tune the bots. Long games copy in parts; paste them in order.

## Game length
Choose **Short** on the start screen for a thinner draw pile (40% fewer ordinary cards, same number of danger cards).

## Pace
Opponents' plays pop up in a spotlight so you can follow them (tap to skip). Choose Relaxed, Normal or Quick on the start screen or in the Menu.

## Aftershock expansion (optional)
Switch it on from the start screen. Adds 20 cards; the Rumble replaces one Eruption, so there's still one fewer danger card than players.

| Card | Effect |
|---|---|
| Rumble (1) | First draw: goes back face-up wherever you choose, visible to all. Second draw: you're out, no Bucket can save you |
| U-Turn (4) | Reverse turn order and end your turn without drawing |
| Back Door (4) | End your turn by drawing from the bottom of the pile |
| Time Warp (4) | Look at the top 3 cards and rearrange them |
| Sniper Spud (3) | End your turn without drawing; pick any player to take 2 turns |
| Mystery (4) | Wild bean: counts as any bean card in a pair or three of a kind |

## Royal Beans expansion (optional)
Switch it on from the start screen (on its own or with Aftershock). Adds 20 cards.

| Card | Effect |
|---|---|
| Showdown (2) | Pick a player: they must draw the top card right now. Best when you know an Eruption is on top |
| Dibs (4) | Put it on another player: the next card they draw goes to you, even an Eruption |
| Overtime (4) | Pick a player: their next turn becomes a double (2 turns in a row). Your turn carries on |
| Hold Up! (2) | Rearrange the top 3 cards. Also works on someone else's turn: if you know something about the top 3 when they go to draw, you're asked whether to jump in. Bots do this to you too |
| Tuck In (2) | End your turn: take the top card, look at it, and secretly tuck it back anywhere (no Bucket needed for an Eruption) |
| Group Chat (2) | Rearrange the top 3 cards, then show everyone the new order. Put an Eruption on top and dodge to trap the next player |
| Bean Dip (2) | Everyone puts a card from their hand on top of the pile; those cards are known to be safe |
| Mega Duck (1) | End your turn without drawing, including every stacked extra turn |
| Bean Crown (1) | Stash up to 6 cards in the crown. They're out of play, but anyone stealing or bribing from you must take from the stash first |

## Second Sprout expansion (optional)
Getting knocked out isn't always the end. When a bean is knocked out, their cards go to the **compost** instead of the played pile.

| Card | Effect |
|---|---|
| Seedling (3, always in the pile) | Resolves as soon as it's drawn and ends your turn. The last bean knocked out sprouts back with 3 random compost cards and a Sniper Spud for revenge, and an Eruption goes back into the bottom half of the pile (so the revived bean gets a breather) and there's still one fewer danger card than beans. If nobody is out, it's buried back at random |
| Compost Dig (4) | Take 2 random cards from the compost |
| Last Words (4) | Keep it. If you're knocked out holding it, pick a player: their next turn is a double |
| Uproot (2) | Throw one Seedling out of the pile (if any), then shuffle it |

The screen shows how many Seedlings could still revive someone. Bots treat a freshly revived bean as Bucket-less and go after them, dig the compost (mostly when hunting a Bucket), uproot Seedlings (especially when only two beans are left), and hold back their dodges and Nahs a little while revivals are still possible.

## Mixing expansions
Expansions add variety, not length. With any expansion on, the draw pile is trimmed to about 1.5x the base game's size (Short: about 0.9x), so the danger odds stay close to the base game and hoarding isn't free.

Every card comes in up to three versions with different jokes. The starting player is random.
