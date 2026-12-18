# Royal Flush

A play-money Texas Hold'em No-Limit game that runs entirely in the browser. You play against
fictional bots at cash tables (heads-up, 6-max or 9-max) and in Sit & Go tournaments. There is no
backend and no real money: chips are for fun only, and nothing is paid out.

## Quick start

Requires Node 20 or newer.

```bash
npm install
npm run dev        # start the dev server
```

| Script               | What it does                                       |
| -------------------- | -------------------------------------------------- |
| `npm run dev`        | Vite dev server with hot reload                    |
| `npm run build`      | Typecheck, then build to `dist/`                   |
| `npm run preview`    | Serve the built `dist/` locally                    |
| `npm test`           | Run the test suite once (Vitest + Testing Library) |
| `npm run test:watch` | Re-run tests on change                             |
| `npm run typecheck`  | TypeScript in strict mode, no emit                 |
| `npm run lint`       | ESLint (strict type-checked rules)                 |
| `npm run format`     | Prettier over the project                          |

Handy URL shortcuts for development: `/#table` opens a cash game straight away, and `/#tutorial`
opens the first tutorial lesson.

Sound effects are generated, not recorded. They live in `public/audio/`. To regenerate them, run
`node scripts/gen-audio.mjs`. The output is deterministic.

## What is in the game

- **Cash games**: heads-up, 6-max or 9-max. Stakes of 5/10, 10/20 or 25/50, with a buy-in you
  choose. Busted bots sit back down with a fresh buy-in. You can rebuy from the result panel.
- **Sit & Go**: 6-max or 9-max. Everyone starts with 1,000 chips, blinds rise every three minutes,
  and the top three are paid 50%, 30% and 20% of the prize pool. The match ends when you are out
  or one player is left.
- **Bots**: six personalities (Rock, Nit, Maniac, Calling Station, Shark, Regular) at three
  difficulties (Easy, Medium, Hard). Bots think for a moment before acting, and you can speed the
  table up from the game header.
- **Stats and history**: win rate, voluntary play, preflop raises, showdown results, Sit & Go
  finishes, eight achievements, and the last 200 hands. Any recent hand can be replayed step by step.
- **Tutorial**: five guided lessons on fixed deals, with advice based on the live table.
- **Hand rankings**: a cheat sheet with an example of every hand.
- **Settings**: sound and music, speed, vibration, reduced motion, a four-colour deck, card back
  and felt choices, and a progress reset.

## Architecture

```
src/
  engine/      Pure poker rules. No React, no DOM, no Math.random.
  bots/        Bot decisions, preflop charts, equity estimates (a Web Worker for live play).
  modes/       Table configuration, Sit & Go blind schedule and payouts, match progress.
  stats/       Hand summaries, running totals, achievements, replay records (all pure).
  tutorial/    Tutorial lessons and their advice.
  store/       Zustand stores: the live game, settings, profile, tutorial progress, and the
               recorder that turns finished hands into stats.
  persistence/ Guarded localStorage access for the persisted stores.
  hooks/       Glue between the store and the screen: bot driver, hero turn, audio,
               board reveal, live equity, auto-deal.
  audio/       Sound cues and the Howler-based audio engine.
  components/  UI: table, cards, controls, HUD, effects, rankings, tutorial, shared UI.
  screens/     Lobby, game, stats, settings.
  design/      Design tokens (the "Midnight Luxe Casino" look) and appearance themes.
  content/     Static content, such as the hand rankings.
```

The rule that holds the code together: **`src/engine` knows nothing about React, the browser, or
the clock.** Everything else builds on it.

### The engine

- **State and actions.** `gameReducer(state, action)` is a pure function. It handles `START_HAND`
  (with a seed) and `PLAYER_ACTION`. An illegal action returns the same state object, so the
  store can tell that nothing happened.
- **Deterministic deals.** A hand's deck comes from a seed, using an FNV hash and a mulberry32
  generator. The live game seeds each hand with `crypto.getRandomValues`. Tests and the tutorial
  can supply their own seeds.
- **Replay.** A finished hand is fully described by its seed, its starting stacks, and the list of
  player actions it recorded. `replayHand` re-runs that record and produces identical events. The
  replay screen and the tests both rely on this.
- **Betting.** `legalActions` gives the exact call amount, the minimum and maximum raise, and what
  is allowed. Raises follow the no-limit minimum-raise rule. Short all-ins do not reopen betting
  for players who have already acted.
- **Pots.** `buildPots` builds main and side pots from each player's total contribution, with
  eligibility per pot. `awardPots` splits ties evenly, and the odd chips go one at a time to the
  first winners clockwise from the button.
- **Evaluation.** `evaluateHand` picks the best five of seven cards and returns a category (0 to 8,
  high card to royal flush), a tie-break score, and a label such as "Full House, Kings over Sevens".

### Bots

- `decide(input, context, rand)` makes one decision. Personality sets style (looseness,
  aggression, bluffing). Difficulty sets how sharp the decision is. Easy bots sometimes make
  mistakes, but a mistake never turns a free check into a fold.
- Preflop decisions use the Chen formula and position-based opening charts.
- Postflop decisions use Monte Carlo equity. Live play runs this in a Web Worker (`equity.worker.ts`)
  with 1,200 iterations, and falls back to the main thread with 300 where workers are not available.
- Each bot's randomness is derived from the hand seed, the action count and the seat, so a hand
  plays out the same way when it is replayed.

### Stores and persistence

- The game store holds the live table. It publishes each batch of new events, which the sound,
  haptics, reveal and chip-flight code react to.
- The recorder subscribes to the game store and writes each finished hand, and each finished Sit &
  Go, into the profile. The game logic itself knows nothing about storage.
- Three keys are saved in localStorage: `royal-flush:profile`, `royal-flush:settings` and
  `royal-flush:tutorial`. Each is versioned. If a saved value is corrupt, from an unknown shape, or
  simply unavailable, the app starts that part fresh and carries on.

## Adding a bot personality

1. **Define the style.** In `src/bots/personalities.ts`, add an id to the `PersonalityId` union and
   an entry to `PERSONALITIES`. Give it `looseness`, `aggression` and `bluffRate` between 0 and 1,
   plus a short description. The style values are the only thing that changes how the bot plays
   before the flop and after it.
2. **Seat the bot.** Add a fictional name, its personality and a difficulty to `BOT_ROSTER`. A
   nine-player table takes the first eight entries, so keep at least eight.
3. **Check the names.** Use fictional names only. Avatars are drawn from initials and never depict a
   real person.
4. **Run the tests** with `npm test`. Then play a few hands at `/#table` to get a feel for the style.

## Testing

The suite covers the engine (rules, pots, evaluator, replay), bot decisions and equity, the stores
(including the recorder working through real hands), the stats and achievements, the Sit & Go
rules, and the main screens and table components. Run it with `npm test`.

## Known limitations

- **Play money only.** Sit & Go prizes are shown and recorded in the stats, but they are not
  credited to a bankroll.
- **No in-game aids yet.** The planned hand-strength label, equity meter and "what would a pro do?"
  hint are not built. The tutorial gives similar advice within its lessons.
- **Hard bots do not use your stats.** They do not adapt to your recorded play yet.
- **Bot strength is heuristic.** The Chen thresholds and opening charts are reasonable defaults but
  have not been benchmarked against a reference strategy.
- **Some checks were not done in a real browser.** The equity worker's postflop path and a full
  all-in runout were not played through in a browser. The phone-width layout was only checked in a
  headless browser that enforces a minimum window width of about 500 pixels.
