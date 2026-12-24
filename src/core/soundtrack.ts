/** The score's three pieces, one music file each. */
export type Cue = 'title' | 'exploration' | 'boss';
export type Cues = Partial<Record<Cue, string>>;

/** The files in src/assets/soundtrack. Known at build time, so a missing one costs no request. */
const FILES = import.meta.glob<string>('/src/assets/soundtrack/*.{mp3,m4a,ogg,wav}', {
  eager: true,
  query: '?url',
  import: 'default',
});
export const SOUNDTRACK: Cues = Object.fromEntries(
  Object.entries(FILES).map(([path, url]) => [path.replace(/^.*\/|\.\w+$/g, ''), url]),
);

/** Mastered recordings are far louder than the synthesised effects. */
const LEVEL = 0.42;
const FADE = 0.6;
/** Seconds to cross from one piece to another. */
const CHANGE = 1.8;

/** Seconds of overlap between the end of the track and its beginning. */
export const overlap = (duration: number): number =>
  Number.isFinite(duration) ? Math.min(4, duration / 4) : 0;

interface Deck {
  url: string;
  el: HTMLAudioElement;
  gain: GainNode;
}

/**
 * Streams the score through two players. Near the end of a piece, the second
 * player starts it from the top and they crossfade; a change of piece works the
 * same way, and each piece carries on from where it was last left.
 */
export class Soundtrack {
  private decks: Deck[] = [];
  private live = 0;
  /** The scene's loudness, 0 to 1. */
  level = 1;
  private places = new Map<string, number>();
  private out: GainNode;
  private paused = false;
  private closed = false;
  private pauseTimer: ReturnType<typeof setTimeout> | undefined;
  private restTimer: ReturnType<typeof setTimeout> | undefined;
  loops = 0;

  constructor(
    private ctx: AudioContext,
    bus: AudioNode,
    url: string,
    private onFail: () => void,
  ) {
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.out.connect(bus);
    for (let i = 0; i < 2; i++) {
      const el = new Audio();
      // The second player waits for the first tap, then reuses the cached file.
      el.preload = i === 0 ? 'auto' : 'none';
      el.src = url;
      el.addEventListener('error', () => this.fail());
      const gain = ctx.createGain();
      gain.gain.value = i === 0 ? 1 : 0;
      ctx.createMediaElementSource(el).connect(gain).connect(this.out);
      this.decks.push({ el, gain, url });
    }
  }

  get position(): number {
    return this.decks[this.live].el.currentTime;
  }

  get url(): string {
    return this.decks[this.live].url;
  }

  get playing(): boolean {
    return !this.closed && !this.decks[this.live].el.paused;
  }

  /** Move to another piece, picking it up where it was left. */
  change(url: string): void {
    const now = this.decks[this.live];
    if (this.closed || url === now.url) return;
    this.places.set(now.url, now.el.currentTime);
    this.cross(url, this.places.get(url) ?? 0, CHANGE);
  }

  /** Point a player at a piece. The browser's cache serves a file it has had before. */
  private load(deck: Deck, url: string): void {
    if (deck.url === url) return;
    deck.url = url;
    deck.el.src = url;
  }

  /** Call from a tap or key press: phones let a player start later only if it was started by hand once. */
  start(): void {
    const spare = this.decks[1].el;
    void spare
      .play()
      .then(() => {
        if (this.live === 1) return;
        spare.pause();
        spare.currentTime = 0;
      })
      .catch(() => undefined);
    this.play();
  }

  private play(): void {
    if (this.closed || this.paused) return;
    this.decks[this.live].el.play().catch((error: unknown) => {
      // A blocked start is retried on the next tap; an unusable file is not.
      if (error instanceof DOMException && error.name === 'NotSupportedError') this.fail();
    });
  }

  /** Restart playback if the browser stopped it, for example after a phone call. */
  nudge(): void {
    if (!this.playing) this.play();
  }

  /** Fade to a scene's loudness, 0 to 1. */
  setLevel(level: number): void {
    this.level = level;
    if (!this.paused) this.fadeTo(level * LEVEL);
  }

  private fadeTo(value: number): void {
    this.out.gain.setTargetAtTime(value, this.ctx.currentTime, FADE / 3);
  }

  /** Fade out and hold the place, or carry on from it. */
  setPaused(paused: boolean): void {
    if (this.closed || paused === this.paused) return;
    this.paused = paused;
    clearTimeout(this.pauseTimer);
    if (paused) {
      this.fadeTo(0);
      this.pauseTimer = setTimeout(() => this.hold(), FADE * 1000);
    } else {
      this.play();
      this.fadeTo(this.level * LEVEL);
    }
  }

  /** Stop the players at once, keeping their places. */
  hold(): void {
    for (const { el } of this.decks) el.pause();
  }

  /** Called several times a second. */
  tick(): void {
    if (this.closed || this.paused) return;
    const now = this.decks[this.live];
    const { duration, currentTime, ended } = now.el;
    const fade = overlap(duration);
    if (!ended && (fade === 0 || currentTime < duration - fade)) return;
    this.loops += 1;
    this.cross(now.url, 0, fade * 0.95);
  }

  /** Start the idle player at `from` and hand over to it. */
  private cross(url: string, from: number, seconds: number): void {
    const now = this.decks[this.live];
    this.live = 1 - this.live;
    const next = this.decks[this.live];
    this.load(next, url);
    next.el.currentTime = from;
    const t = this.ctx.currentTime;
    clearTimeout(this.restTimer);
    this.restTimer = setTimeout(() => now.el.pause(), seconds * 1000 + 200);
    for (const [deck, to] of [
      [now, 0],
      [next, 1],
    ] as const) {
      // Equal-power curves keep the loudness level through the join.
      const curve = Float32Array.from({ length: 33 }, (_, i) =>
        to ? Math.sin((i / 32) * (Math.PI / 2)) : Math.cos((i / 32) * (Math.PI / 2)),
      );
      deck.gain.gain.cancelScheduledValues(t);
      deck.gain.gain.setValueCurveAtTime(curve, t, Math.max(0.05, seconds));
    }
    this.play();
  }

  private fail(): void {
    if (this.closed) return;
    this.close();
    this.onFail();
  }

  close(): void {
    this.closed = true;
    clearTimeout(this.pauseTimer);
    clearTimeout(this.restTimer);
    this.hold();
    this.out.disconnect();
  }
}
