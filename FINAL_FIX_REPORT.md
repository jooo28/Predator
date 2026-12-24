# Final fix report

24 December 2026. All three failures were faults in the tests, not in the game.
No file in `src/` changed, and the production build is byte for byte the same as
in the previous delivery.

## Failures 1 and 2: chapter 3 (`campaign.spec.ts`, `chapters.spec.ts`)

**Cause.** After the grapple at the end of the pier, the bot overshoots its
landing at column 112.6, steps back, and so ends up facing away from the next
guard. It then waits 2.5 seconds in the open. Its automatic throw only aims at
what is in front of it, so it never fired. If the guard's beat brought him that
way, his lantern filled the exposure meter in about half a second and the run
ended: "You were seen". The health of 4 in the message is the life that costs.

Whether he was walking that way depended on how long the chapter had been running
before the bot took over, which is longer on a slower or busier computer.

**Evidence.** Slowing the CPU six times gave the reported error exactly:
`died at x=112.7 y=13.0 after 26.7s, health 4`. Starting the guards at 17 points
of their beat, 8 runs died at this spot.

**Fix.** `tests/play/chapters.ts`: the bot turns to face the guard as soon as it
lands (`b.face(1)`). Nothing in the level, the guard, health or evidence changed.

**After the fix.** 18 of 18 guard positions finish with full health and all
evidence. All ten chapters were also run with the CPU slowed at the start, with
five start delays each: 50 of 50 finished.

## Failure 3: sound (`sound.spec.ts`)

**Cause.** An unreliable measurement, not silent audio. The test read the sound
level from the page's main thread every 20 ms. Opening a dialog keeps that thread
busy for 0.3 to 0.6 seconds, and the menu click it listens for fades in about
0.1 seconds, so on a slower machine every reading missed it.

**Evidence.** With the CPU slowed 6 and 20 times, the old meter read `0` while a
recorder on the audio thread measured the same click at 0.12 to 0.16 each time.

**Fix.** `tests/e2e/helpers.ts`: the meter now runs on the audio thread and hears
every sample. It raises an error if sound is running but it hears nothing. All
assertions and limits are unchanged. With the click deliberately silenced it
reads 0, so the test still catches a real fault.

`tests/e2e/sound.spec.ts`: this test now runs with reduced motion, which turns off
the title screen's lightning. Its random thunder could break the "silent" check or
be mistaken for the click.

## Files changed

- `tests/play/chapters.ts`
- `tests/e2e/helpers.ts`
- `tests/e2e/sound.spec.ts`
- `TESTING.md` (results, and a wrong "56 of 61" corrected to 61 of 61)
- `FINAL_FIX_REPORT.md` (new)

## Results

Run on a clean copy, on Linux with Node.js 22.24 and headless Chromium, with
`NODE_OPTIONS=--max-old-space-size=4096`.

| Check                                     | Result                                                                                                                                                |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm ci`                                  | Passed, 0 known vulnerabilities                                                                                                                       |
| `npm run check`                           | Passed: identity, secret scan, lint, 10 of 10 levels, type-check, unit tests, build                                                                   |
| Unit tests                                | 61 of 61 passed                                                                                                                                       |
| `npm exec -- playwright test --workers=1` | 34 of 34 passed in 9.9 minutes, one worker                                                                                                            |
| Production build                          | Passed, output in `dist`, identical to the previous delivery                                                                                          |
| Secrets                                   | None found in source, tests, docs or configuration                                                                                                    |
| Old branding                              | Not visible anywhere. The only matches are three old storage key names in `src/systems/legacyStorage.ts` and its tests, needed to keep players' saves |
| Vercel                                    | `vercel.json` unchanged: Vite, `npm ci`, `npm run build`, `dist`                                                                                      |

Use `npm exec -- playwright test --workers=1`. With a second `--` before
`--workers`, Playwright ignores the option and runs several tests at once.

## Remaining limitations

- Not run on Windows. The slow start of a busy computer was imitated by slowing
  the CPU.
- The sound failure report did not say which line failed. The click check is the
  one that reproduces the same `0`.
- No Vercel deployment was made. The same build was served and tested locally.
