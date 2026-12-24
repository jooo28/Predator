# How the game is put together

Phaser 3 draws the world. Everything you read or press (menus, dialogue, HUD,
puzzles) is ordinary HTML in `#ui`, on top of the canvas, so it stays sharp,
works with a keyboard and screen reader, and adapts to phones.

| Folder          | What is in it                                                                                                     |
| --------------- | ----------------------------------------------------------------------------------------------------------------- |
| `src/story/`    | All writing: cast, prologue, ten chapters, endings, evidence (`story.ts`) and the puzzles (`puzzles.ts`)          |
| `src/levels/`   | `builder.ts` (the level sketchpad), `chapters/act1.ts` and `act2.ts` (the maps), `worlds.ts` (the campaign order) |
| `src/scenes/`   | Boot and title, story, chapter map, game, HUD, puzzle, pause, result. `flow.ts` decides what follows what         |
| `src/entities/` | Player, quill, enemies, bosses, devices (lever, console, gate, beam, searchlight, anchor)                         |
| `src/core/`     | Drawn textures, parallax scenery, synthesised audio, event bus, entity registry                                   |
| `src/systems/`  | Input, run state, saving, settings, level loading                                                                 |
| `src/ui/`       | HTML helpers, settings and controls panels, portraits, touch controls                                             |
| `src/ai/`       | Optional model-written lines and the Night Patrol generator, both with offline versions                           |

## Chapter flow

`Title → prologue → [title card → dialogue → briefing → play → result → outro] × 10 → ending → credits`

## Mechanics

- **Echo sense** drains while it is on. It reveals evidence, false walls and
  hidden enemies, and holds up ledges that no longer exist.
- **Quill**: a thrown blade that aims itself at nearby enemies, levers and lamps.
- **Lunge**: passes through beams, breaks boards, hurts enemies.
- **Grapple**: take the line when an amber ring lights up.
- **Lamps** restore health and save the run.

## Add or change a level

Levels are sketches in tile coordinates. A figure at row 13 stands on a floor
at row 14.

```ts
new Sketch(60)
  .floor(0, 20)
  .floor(26, 59)
  .ledge(10, 14, 11)
  .echo(21, 25, 13)
  .add('lever', 18, 12, { id: 'open' })
  .shutter(30, 14, 4, 'open')
  .add('checkpoint', 28, 13)
  .add('goal', 56, 13)
  .build({ id: 'ch11', name: 'New Street', theme: 'rooftops', playerStart: { x: 2, y: 13 } });
```

Run `npm run validate` afterwards. It checks map shape, object names, signals,
puzzle names, evidence count and that the exit is reachable. Object types are
registered in `src/content/index.ts`.

To change wording, edit `src/story/`. No other file holds story text except the
short radio lines (`.say(...)`) in the level files.

## Saving

Progress is in `localStorage` under `predator.save.v1`, settings separately
under their own key. Every field is checked when it is read, so a damaged save
falls back to whatever is still good. Data stored under older key names is moved
to these on first load (`src/systems/legacyStorage.ts`).

## Tuning

Every number that decides how movement feels is in `src/config/physics.ts`. While
playing, the `` ` `` key opens a panel that changes them live and remembers them
in this browser.

## Your own images and sound

Pictures are drawn in `src/core/` and sound effects are synthesised in `src/core/audio.ts`. The recorded score is described in
`src/assets/soundtrack/README.md`. To add a file, put it in
`public/`, for example `public/art/name.png`, and load it in `BootScene` as
`art/name.png`. Only add work you made or are licensed to redistribute.
