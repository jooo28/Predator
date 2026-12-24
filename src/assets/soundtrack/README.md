# Soundtrack

The game's original score, written in `docs/music/compose_theme.py`:

| File              | Piece                | Plays during                                   |
| ----------------- | -------------------- | ---------------------------------------------- |
| `title.mp3`       | The Night Remembers  | Title, chapter map, prologue, results, endings |
| `exploration.mp3` | What the Walls Heard | Chapters, their story scenes, game over        |
| `boss.mp3`        | Full Volume          | The three boss fights                          |

Each piece streams when it is first needed, crossfades from its end into its
beginning, and carries on where it was left. If a file is missing, another one
plays; if none can play, the game uses its built-in synthesised music.

To replace a piece, keep the file name (`.mp3`, `.m4a`, `.ogg` or `.wav`) and
rebuild. Use only music you wrote or are licensed to publish: this folder goes to
GitHub and to every visitor.
