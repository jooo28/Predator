# PREDATOR: ECHOES OF GOTHAM (built on Decodify)

_The night remembers. The darkness reveals._

A ten-chapter noir adventure that runs in the browser. Wren Calloway, once
the police's sound expert, wears a heron mask and listens for what a city
tried to forget. Built by **Team JnU_Noobs** on the **Decodify** starter for the
Decode December 2026 online preliminary hackathon (Team ID `DD-2026-FB41B345`).

The hero, the villains, the city of Graven, the story, artwork, music and sound
are original. The game contains no DC Comics characters, places, logos, artwork
or audio, and is not affiliated with or endorsed by DC. Only the title uses the
word "Gotham".

**About the two names.** The hackathon rules (R1 in
`docs/Decodify_Problem_Statement.pdf`) require "Decodify" to stay on the title
screen, in the browser tab, in this heading and in `package.json`, and forbid
renaming the game away from it. PREDATOR: ECHOES OF GOTHAM is therefore the
story's title and Decodify stays the project's name in all four places.
`npm run check` fails if either is missing.

## Play it locally

You need Node.js 22.12 or newer.

```bash
npm ci
```

```bash
npm run dev
```

Then open the address it prints, normally http://localhost:5173.

## Controls

| Action                                  | Keyboard                 | Touch             |
| --------------------------------------- | ------------------------ | ----------------- |
| Move                                    | `A` `D` or `←` `→`       | Arrows            |
| Jump, and again in the air              | `Space`, `W`, `Z` or `↑` | Jump              |
| Lunge through enemies, boards and beams | `Shift`, `X` or `K`      | Lunge             |
| Throw a quill                           | `J`, `F` or `C`          | Quill             |
| Grapple, use, solve                     | `E` or `L`               | Use               |
| Echo sense (detective mode)             | `Q` or `I`               | Sense             |
| Drop through a ledge                    | `S` or `↓`               | Drop              |
| Pause                                   | `Esc` or `P`             | Pause button      |
| Restart the chapter                     | `R`                      | In the pause menu |
| Mute                                    | `M`                      | Sound button      |

On the chapter map, **`U` unlocks every chapter** (for judges and testers) and
`G` starts a Night Patrol, a street generated on the spot. The `` ` `` key opens
the live physics panel during play.

## The ten chapters

|     | Chapter             | Place                   | What is new                                               |
| --- | ------------------- | ----------------------- | --------------------------------------------------------- |
| 1   | The Signal          | Radio Hill              | Movement, grapple, quills; tune a transmitter             |
| 2   | Tanner's Row        | The Old Leather Quarter | Echo sense, collecting testimony; a locked-room deduction |
| 3   | The Salt Docks      | Graven Harbour          | Stealth under searchlights and lanterns                   |
| 4   | The Orrin Files     | St. Orrin's Sanatorium  | Beams, the dark ward; a tone lock                         |
| 5   | The Undercroft      | Beneath the City        | A climb ahead of rising water                             |
| 6   | The Meridian Secret | Meridian Tower          | Lifts and high grapples; name the architect               |
| 7   | Coldwater           | Coldwater Prison        | Squads, then the Warden                                   |
| 8   | The Last Train      | The Abandoned Line      | A chase along collapsing carriages; splice the reel       |
| 9   | The Encore          | The Orpheum Theatre     | False walls and floors, then Mister Encore                |
| 10  | Echoes of Graven    | The Belfry              | Everything at once, the Conductor, and a choice of ending |

Chapters unlock in order. Progress saves in the browser at every lamp and at
the end of every chapter.

## Deploy to Vercel

The game is a static site: no server, database, account or environment variable
is needed. `vercel.json` already holds the settings below.

| Setting               | Value           |
| --------------------- | --------------- |
| Framework preset      | Vite            |
| Install command       | `npm ci`        |
| Build command         | `npm run build` |
| Output directory      | `dist`          |
| Node.js version       | 22.x or newer   |
| Environment variables | none required   |

**From GitHub**

1. Push this folder to a GitHub repository, with `package.json` at the top level.
2. On https://vercel.com/new, import the repository. If `package.json` is in a
   subfolder, set that as the root directory.
3. Leave the detected settings alone and press **Deploy**.

**From your computer**

```bash
npx vercel
```

```bash
npx vercel --prod
```

The first command makes a preview, the second publishes it. There is one page
and no client-side routing, so no rewrite rule is needed. Asset paths are
relative, so the same `dist/` also works on GitHub Pages or any static host.

`.github/workflows/deploy.yml` checks every push to `main` and publishes to
GitHub Pages. If you only use Vercel, delete that file; otherwise its deploy
step fails until Pages is switched on in the repository settings.

## Scripts

| Command            | What it does                                                            |
| ------------------ | ----------------------------------------------------------------------- |
| `npm run dev`      | Development server                                                      |
| `npm run build`    | Type-check and build to `dist/`                                         |
| `npm run preview`  | Serve the build                                                         |
| `npm run validate` | Check all ten levels, their signals, puzzles and script                 |
| `npm run lint`     | ESLint, then a formatting check                                         |
| `npm test`         | Unit tests                                                              |
| `npm run test:e2e` | Browser tests, including a bot that plays every chapter                 |
| `npm run check`    | Naming rule, secret scan, lint, validate, type-check, unit tests, build |

What was tested, and how, is in [`TESTING.md`](TESTING.md). How the code is laid
out, and how to add a level, is in [`docs/GAME.md`](docs/GAME.md).

## Optional AI lines

Off by default, and the game is complete without it. With an OpenAI-compatible
gateway, Odile's hints and Night Patrol streets can be written by a model. Copy
`.env.example` to `.env.local`, set `VITE_AI_BASE_URL=/llm/v1`, and run
`npm run dev`. If the gateway is missing or slow, the built-in lines are used.

**Do not put a real key in a `VITE_` variable on a deployed site.** Vite copies
those values into the public JavaScript.

## Credits

- **Team JnU_Noobs:** Sarkar Sadman Ragib Mugdho, Md. Anisur Rahman Zihad,
  Joyanonda Gosh, Md. Arifur Rahman
- **Art:** drawn in code (`src/core/`, `src/ui/portraits.ts`)
- **Music:** an original score in three pieces, _The Night Remembers_ (menus and
  story), _What the Walls Heard_ (chapters) and _Full Volume_ (bosses). It was
  made for this game with Claude, an AI assistant, working for Team JnU_Noobs.
  The notes and every instrument are code, in
  [`docs/music/compose_theme.py`](docs/music/compose_theme.py). It uses no
  samples, no existing recordings and no one else's composition, so no
  third-party licence or attribution applies. It is self-made material under the
  hackathon rules. The team has not chosen an open licence for it; add a
  `LICENSE` file if you want others to reuse it.
- **Sound effects and ambience:** synthesised in code (`src/core/audio.ts`)
- **Typefaces:** League Gothic and Spectral, bundled under the SIL Open Font
  License; licence texts are in `src/assets/fonts/`
- **Engine:** Phaser 3 (MIT). **Starter:** Decodify
