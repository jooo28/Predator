# Testing

## Run the tests

Everything except the browser tests:

```bash
npm run check
```

The browser tests need a browser once:

```bash
npx playwright install chromium
```

```bash
npm run test:e2e
```

They build the game and test the production build. To test another address,
such as a Vercel preview, set `BASE_URL`. To use a Chrome you already have, set
`CHROMIUM_PATH`. Without a graphics card the suite takes several minutes.

## What is covered

**`npm run check`**: the game's name, a scan for keys in `src/`, lint, level
validation (map shape, object names, signals, puzzles, evidence count,
reachable exits, complete script), type-check, 61 unit tests and the build.

**A bot plays every chapter** (`tests/e2e/chapters.spec.ts`). It presses real
keys, steps the real game and reads positions. It has no invulnerability: any
fall or loss of all health fails the run. In each chapter it must collect all
three pieces of evidence, solve any puzzle through the page, beat any boss and
leave by the exit. Its routes are in `tests/play/chapters.ts`.

**The whole game in order** (`tests/e2e/campaign.spec.ts`). One new save goes from
the title to the credits through the real menus. It checks that each chapter
unlocks only the next, and that progress survives a refresh.

**Menus and saving** (`tests/e2e/game.spec.ts`): new game from title to play;
no request leaves the site; a lamp saves and Continue returns to it after a
refresh; New Game asks first; broken, wrong-shaped and future saves; locking and
unlocking; `U` and `G`; result, outro and next chapter; pause, resume and
restart; game over and retry; data moved from older storage keys; separate volumes kept after refresh; both endings.
Any console error, failed request or uncaught exception fails the test.

**Screens and touch**: an upright phone (360×740), a sideways phone (780×360)
and a tablet (820×1180) are checked for overflow and cut-off buttons on the
title, map, title card, dialogue, briefing and play screens, then the hero is
walked with the on-screen arrow.

**Sound** (`tests/e2e/sound.spec.ts`): measures the signal reaching the
speakers. Silent before the first gesture, and each volume works alone. The
meter runs on the audio thread (`listen` in `tests/e2e/helpers.ts`), so a busy
machine cannot make it miss a short click.

**Soundtrack** (`tests/e2e/soundtrack.spec.ts`). With the shipped score: nothing is
fetched before the first tap, only the piece in use is fetched, menus, chapters
and bosses each get their own piece, and each piece carries on where it was left.
With a tone the test makes itself: On a computer and a phone
screen, one track plays through menus, story and play without restarting, the
pause menu holds its place, and it plays again after a refresh. The end
crossfades into the beginning with no gap, mute and the volume work, and a
broken file falls back to the built-in music.

## Results for this version

Run in headless Chromium on Linux, 24 December 2026.

| Check                                                                       | Result                                                                                               |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `npm run check`                                                             | Passed: project identity, secret scan, lint, 10 of 10 levels, type-check, 61 of 61 unit tests, build |
| Browser tests on the production build                                       | 34 of 34 passed                                                                                      |
| Whole game in order from one new save                                       | Passed, including a page refresh after chapter 5                                                     |
| Chapter 9 with four different start delays                                  | 4 of 4 finished                                                                                      |
| Every chapter with a slowed start (CPU slowed 6 times, 5 start delays each) | 50 of 50 finished                                                                                    |
| Chapter 3 with the guards starting at 18 points of their beat               | 18 of 18 finished at full health                                                                     |
| `npm audit`                                                                 | 0 known vulnerabilities                                                                              |
| JavaScript                                                                  | 390 kB gzipped, 318 kB of it the Phaser engine in its own cached file                                |

Bot results, all with 3 of 3 evidence:

| Chapter | Game time | Lowest health of 5 |
| ------- | --------- | ------------------ |
| 1       | 21 s      | 5                  |
| 2       | 20 s      | 5                  |
| 3       | 35 s      | 5                  |
| 4       | 32 s      | 5                  |
| 5       | 28 s      | 5                  |
| 6       | 46 s      | 4                  |
| 7       | 32 s      | 4                  |
| 8       | 26 s      | 5                  |
| 9       | 30 s      | 5                  |
| 10      | 97 s      | 3                  |

The score was measured, not heard: no clipping, in key, melody above its
accompaniment in every section on a small-speaker measure, and the joins checked
in the files themselves.

## Not tested

- Real phones and tablets, and Safari or Firefox. Sizes and touch were emulated
  in Chromium.
- Frame rate on a real graphics card. The test machine has none. Game logic took
  under 3 ms a frame there.
- An actual Vercel deployment. The build command and output folder it uses were
  run and served locally.
- The optional AI lines against a live model.
- How hard the game feels to a person. The bot knows every route.

- How the music sounds to a person. It was written and mixed by measurement.
