import { Soundtrack, SOUNDTRACK, type Cue, type Cues } from '@/core/soundtrack';
import { settings } from '@/systems/Settings';
import type { Ambience, MusicTrack } from '@/types';

export type SfxName =
  | 'jump'
  | 'airJump'
  | 'dash'
  | 'coin'
  | 'evidence'
  | 'hit'
  | 'block'
  | 'spring'
  | 'shatter'
  | 'checkpoint'
  | 'hurt'
  | 'death'
  | 'shoot'
  | 'complete'
  | 'select'
  | 'confirm'
  | 'talk'
  | 'quill'
  | 'grapple'
  | 'senseOn'
  | 'senseOff'
  | 'switch'
  | 'gate'
  | 'alarm'
  | 'transition'
  | 'thunder'
  | 'bell'
  | 'wrong'
  | 'title';

interface TrackSpec {
  bpm: number;
  /** Root note, Hz. */
  root: number;
  /** Chords as semitone sets; one chord per bar of 8 steps. */
  chords: number[][];
  /** Melody, semitones from the root two octaves up; null = rest. */
  lead: Array<number | null>;
  /** 8-step low pulse pattern, 0..1. */
  pulse: number[];
  /** 8-step percussion: k = low thud, h = brushed noise, . = rest. */
  drums: string;
  /** Low-pass cutoff for the pad, Hz. */
  tone: number;
}

const _ = null;

const DREAD: TrackSpec = {
  bpm: 66,
  root: 46.25,
  tone: 380,
  chords: [
    [0, 6, 11],
    [-1, 6, 12],
    [0, 5, 11],
    [1, 8, 11],
  ],
  lead: [18, _, _, _, _, _, 17, _, _, _, _, _, 11, _, _, _],
  pulse: [1, 0, 0, 0, 0.8, 0, 0, 0],
  drums: 'k...h...',
};

/** Original material written for this game. Everything is synthesised live. */
const TRACKS: Record<MusicTrack, TrackSpec> = {
  title: {
    bpm: 58,
    root: 55,
    tone: 520,
    chords: [
      [0, 7, 15],
      [-4, 8, 12],
      [-2, 5, 14],
      [0, 7, 14],
    ],
    lead: [_, _, 15, _, 14, _, _, _, _, _, 12, _, 7, _, _, _],
    pulse: [1, 0, 0, 0, 0.4, 0, 0, 0],
    drums: 'k.......',
  },
  street: {
    bpm: 84,
    root: 55,
    tone: 620,
    chords: [
      [0, 7, 10],
      [0, 7, 15],
      [-4, 3, 12],
      [-2, 5, 10],
    ],
    lead: [_, _, _, 12, _, 10, _, _, 7, _, _, _, _, 3, _, _],
    pulse: [1, 0, 0.5, 0, 0.7, 0, 0.5, 0.3],
    drums: 'k.h.k.h.',
  },
  stealth: {
    bpm: 72,
    root: 49,
    tone: 420,
    chords: [
      [0, 6, 13],
      [0, 7, 13],
      [1, 8, 13],
      [0, 6, 12],
    ],
    lead: [_, _, _, _, 13, _, _, _, _, _, _, 12, _, _, _, _],
    pulse: [1, 0, 0, 0.6, 0, 0, 0.4, 0],
    drums: '..h...h.',
  },
  dread: DREAD,
  climb: {
    bpm: 96,
    root: 58.27,
    tone: 760,
    chords: [
      [0, 7, 12],
      [3, 10, 15],
      [-2, 5, 14],
      [-4, 8, 12],
    ],
    lead: [0, _, 7, _, 12, _, 15, _, 14, _, 12, _, 7, _, _, _],
    pulse: [1, 0.4, 0.6, 0.4, 0.9, 0.4, 0.6, 0.4],
    drums: 'k.h.k.hh',
  },
  chase: {
    bpm: 132,
    root: 51.91,
    tone: 700,
    chords: [
      [0, 7, 12],
      [0, 7, 13],
      [-2, 5, 10],
      [-4, 3, 12],
    ],
    lead: [12, _, _, 13, _, _, 12, _, 10, _, _, 7, _, _, _, _],
    pulse: [1, 0.6, 0.8, 0.6, 1, 0.6, 0.8, 0.6],
    drums: 'khhhkhhh',
  },
  theatre: {
    bpm: 104,
    root: 55,
    tone: 700,
    chords: [
      [0, 4, 9],
      [1, 6, 10],
      [0, 3, 9],
      [-1, 5, 8],
    ],
    lead: [9, _, 8, 9, _, 4, _, _, 10, _, 9, 6, _, 1, _, _],
    pulse: [1, 0, 0, 0.7, 0, 0, 0.7, 0],
    drums: 'k..h..h.',
  },
  // Game over: the same music as the darker chapters, but its own scene.
  lost: DREAD,
  boss: {
    bpm: 138,
    root: 46.25,
    tone: 820,
    chords: [
      [0, 6, 12],
      [1, 7, 13],
      [0, 6, 15],
      [-1, 5, 11],
    ],
    lead: [0, _, 6, 7, _, 6, _, 12, 13, _, 12, 6, _, 1, _, _],
    pulse: [1, 0.7, 1, 0.5, 1, 0.7, 1, 0.8],
    drums: 'khkhkhkk',
  },
  dawn: {
    bpm: 60,
    root: 58.27,
    tone: 900,
    chords: [
      [0, 7, 16],
      [5, 12, 16],
      [-3, 9, 16],
      [-5, 7, 14],
    ],
    lead: [16, _, _, 14, 12, _, _, _, 9, _, 12, _, 14, _, _, _],
    pulse: [1, 0, 0, 0, 0.5, 0, 0, 0],
    drums: '........',
  },
};

/** Which piece of the recorded score each scene uses; the rest explore. */
const SCENE_CUE: Partial<Record<MusicTrack, Cue>> = {
  title: 'title',
  dawn: 'title',
  boss: 'boss',
};

/** How loud the recorded score plays in each scene. */
const SCENE_LEVEL: Partial<Record<MusicTrack, number>> = { lost: 0.45 };

const semi = (n: number) => Math.pow(2, n / 12);

/**
 * Web Audio synthesiser and sequencer. The recorded score in
 * src/assets/soundtrack replaces the sequencer's music, which stays as the
 * fallback; effects and ambience are always synthesised.
 *
 * Music and sound each have their own bus, so their volumes are independent.
 * The context is created only after the first user gesture (autoplay policy)
 * and suspended while the tab is hidden.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicBus!: GainNode;
  private sfxBus!: GainNode;
  private reverb!: ConvolverNode;
  private noiseBuffer!: AudioBuffer;
  private track: MusicTrack | null = null;
  private ambience: Ambience | null = null;
  private ambientNodes: { stop(): void } | null = null;
  private step = 0;
  private nextStepAt = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  private cues: Cues = SOUNDTRACK;
  private soundtrack: Soundtrack | null = null;
  private held = false;
  private combo = 0;
  private lastCoinAt = 0;

  constructor() {
    if (typeof window === 'undefined') return;
    const unlock = () => this.unlock();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock);
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) {
        this.soundtrack?.hold();
        void this.ctx.suspend().catch(() => undefined);
      } else {
        void this.ctx.resume().catch(() => undefined);
        this.soundtrack?.nudge();
      }
    });
    settings.onChange(() => this.applyVolumes());
  }

  get isMuted(): boolean {
    return settings.musicVolume === 0 && settings.sfxVolume === 0;
  }

  /** Linear bus levels, for tests and debugging. */
  get levels(): { music: number; sfx: number; running: boolean } {
    return {
      music: this.ctx ? this.musicBus.gain.value : 0,
      sfx: this.ctx ? this.sfxBus.gain.value : 0,
      running: this.ctx?.state === 'running',
    };
  }

  /** What the soundtrack file is doing, for tests; null when the built-in music plays. */
  get soundtrackState(): {
    position: number;
    playing: boolean;
    loops: number;
    url: string;
    level: number;
  } | null {
    const s = this.soundtrack;
    return (
      s && { position: s.position, playing: s.playing, loops: s.loops, url: s.url, level: s.level }
    );
  }

  /** Swap the score for other files, or one file for every scene. For tests. */
  useSoundtrack(cues: Cues | string): void {
    this.cues = typeof cues === 'string' ? { title: cues } : cues;
    this.soundtrack?.close();
    this.soundtrack = null;
    if (this.ctx) this.openSoundtrack();
  }

  private openSoundtrack(): void {
    const url = this.cueUrl();
    if (!this.ctx || !url) return;
    this.soundtrack = new Soundtrack(this.ctx, this.musicBus, url, () => {
      // The file will not play here: go back to the built-in music.
      this.soundtrack = null;
      this.cues = {};
      this.nextStepAt = (this.ctx?.currentTime ?? 0) + 0.15;
    });
    this.soundtrack.start();
    this.setScene();
    if (this.held) this.soundtrack.setPaused(true);
  }

  /** This scene's piece, or any there is if that one is missing. */
  private cueUrl(): string | undefined {
    const cue = (this.track && SCENE_CUE[this.track]) ?? (this.track ? 'exploration' : 'title');
    return this.cues[cue] ?? Object.values(this.cues)[0];
  }

  private setScene(): void {
    if (!this.track || !this.soundtrack) return;
    this.soundtrack.change(this.cueUrl()!);
    this.soundtrack.setLevel(SCENE_LEVEL[this.track] ?? 1);
  }

  /** The pause menu holds the soundtrack's place; the built-in music plays on. */
  setPaused(paused: boolean): void {
    this.held = paused;
    this.soundtrack?.setPaused(paused);
  }

  /** M key: silence everything, or bring back the previous volumes. */
  toggleMute(): boolean {
    settings.toggleMute();
    return this.isMuted;
  }

  private unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended' && !document.hidden)
        void this.ctx.resume().catch(() => undefined);
      this.soundtrack?.nudge();
      return;
    }
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    try {
      const ctx = new Ctor();
      this.ctx = ctx;
      const limiter = ctx.createDynamicsCompressor();
      limiter.connect(ctx.destination);
      this.musicBus = ctx.createGain();
      this.sfxBus = ctx.createGain();
      this.musicBus.connect(limiter);
      this.sfxBus.connect(limiter);

      const length = ctx.sampleRate * 2;
      this.noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;

      const tail = Math.floor(ctx.sampleRate * 2.6);
      const impulse = ctx.createBuffer(2, tail, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const ch = impulse.getChannelData(c);
        for (let i = 0; i < tail; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / tail, 3);
      }
      this.reverb = ctx.createConvolver();
      this.reverb.buffer = impulse;
      const wet = ctx.createGain();
      wet.gain.value = 0.5;
      this.reverb.connect(wet).connect(this.musicBus);

      this.applyVolumes();
      this.nextStepAt = ctx.currentTime + 0.1;
      if (this.ambience) this.startAmbience(this.ambience);
      this.openSoundtrack();
    } catch {
      this.ctx = null;
    }
  }

  private applyVolumes(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.musicBus.gain.setTargetAtTime(settings.musicVolume * 0.9, t, 0.04);
    this.sfxBus.gain.setTargetAtTime(settings.sfxVolume, t, 0.04);
  }

  /* ------------------------------------------------------------- music */

  playMusic(track: MusicTrack): void {
    if (this.track === track) return;
    this.track = track;
    // Scenes that share a piece never restart it.
    this.setScene();
    this.step = 0;
    if (this.ctx) this.nextStepAt = this.ctx.currentTime + 0.15;
    if (this.timer === null && typeof window !== 'undefined') {
      this.timer = setInterval(() => this.schedule(), 90);
    }
  }

  get currentTrack(): MusicTrack | null {
    return this.track;
  }

  /** Look-ahead scheduler: notes are queued on the audio clock, not on timers. */
  private schedule(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.track) return;
    if (this.soundtrack) {
      this.soundtrack.tick();
      return;
    }
    const spec = TRACKS[this.track];
    const stepSec = 30 / spec.bpm;
    if (this.nextStepAt < ctx.currentTime - 0.3) this.nextStepAt = ctx.currentTime + 0.05;
    while (this.nextStepAt < ctx.currentTime + 0.25) {
      if (settings.musicVolume > 0) this.musicStep(spec, this.nextStepAt, stepSec);
      this.step += 1;
      this.nextStepAt += stepSec;
    }
  }

  private musicStep(spec: TrackSpec, at: number, stepSec: number): void {
    const inBar = this.step % 8;
    const chord = spec.chords[Math.floor(this.step / 8) % spec.chords.length];

    if (inBar === 0) {
      for (const [i, note] of chord.entries()) {
        const freq = spec.root * 2 * semi(note);
        for (const detune of [-6, 7]) {
          this.pad(freq, at, stepSec * 8.6, 0.032 - i * 0.004, spec.tone, detune);
        }
      }
    }
    const pulse = spec.pulse[inBar];
    if (pulse > 0)
      this.pluck(spec.root * semi(chord[0]), at, stepSec * 1.5, 0.17 * pulse, 'triangle', 240);
    const lead = spec.lead[this.step % spec.lead.length];
    // The melody rests every other time round so it never becomes wallpaper.
    if (lead !== null && Math.floor(this.step / 16) % 3 !== 2) {
      this.pluck(spec.root * 4 * semi(lead), at, stepSec * 3.2, 0.045, 'sine', 3000, true);
    }
    const drum = spec.drums[inBar];
    if (drum === 'k') this.thud(at, 0.24);
    if (drum === 'h') this.brush(at, 0.035);
  }

  private pad(
    freq: number,
    at: number,
    dur: number,
    vol: number,
    cutoff: number,
    detune: number,
  ): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = freq;
    osc.detune.value = detune;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(cutoff * 0.5, at);
    lp.frequency.linearRampToValueAtTime(cutoff, at + dur * 0.5);
    lp.frequency.linearRampToValueAtTime(cutoff * 0.4, at + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + dur * 0.3);
    g.gain.linearRampToValueAtTime(0, at + dur);
    osc.connect(lp).connect(g);
    g.connect(this.musicBus);
    g.connect(this.reverb);
    osc.start(at);
    osc.stop(at + dur + 0.05);
  }

  private pluck(
    freq: number,
    at: number,
    dur: number,
    vol: number,
    type: OscillatorType,
    cutoff: number,
    wet = false,
  ): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = cutoff;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(lp).connect(g);
    g.connect(this.musicBus);
    if (wet) g.connect(this.reverb);
    osc.start(at);
    osc.stop(at + dur + 0.05);
  }

  private thud(at: number, vol: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(95, at);
    osc.frequency.exponentialRampToValueAtTime(34, at + 0.16);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.26);
    osc.connect(g).connect(this.musicBus);
    osc.start(at);
    osc.stop(at + 0.3);
  }

  private brush(at: number, vol: number): void {
    this.noise(0.07, vol, 5200, 'highpass', at, this.musicBus);
  }

  /* ---------------------------------------------------------- ambience */

  playAmbience(name: Ambience | null): void {
    if (this.ambience === name) return;
    this.ambience = name;
    this.ambientNodes?.stop();
    this.ambientNodes = null;
    if (this.ctx && name) this.startAmbience(name);
  }

  private startAmbience(name: Ambience): void {
    const ctx = this.ctx!;
    const beds: Record<Ambience, Array<[BiquadFilterType, number, number, number, number]>> = {
      // filter, cutoff, volume, wobble rate Hz, wobble depth 0..1
      rain: [
        ['highpass', 1800, 0.035, 0.13, 0.2],
        ['lowpass', 380, 0.05, 0.07, 0.3],
      ],
      harbour: [
        ['lowpass', 320, 0.13, 0.16, 0.8],
        ['highpass', 2600, 0.01, 0.1, 0.4],
      ],
      hum: [
        ['bandpass', 118, 0.16, 0.4, 0.15],
        ['highpass', 6000, 0.005, 3.1, 0.7],
      ],
      drip: [
        ['lowpass', 210, 0.12, 0.09, 0.5],
        ['bandpass', 900, 0.014, 0.21, 0.9],
      ],
      train: [
        ['lowpass', 190, 0.3, 3.6, 0.7],
        ['bandpass', 1300, 0.024, 7.2, 0.8],
      ],
      hush: [['bandpass', 420, 0.035, 0.11, 0.6]],
      wind: [
        ['bandpass', 420, 0.1, 0.12, 0.85],
        ['highpass', 2400, 0.014, 0.3, 0.5],
      ],
    };
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, ctx.currentTime);
    out.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.4);
    // The setting reads "Music and ambience", so it obeys that volume.
    out.connect(this.musicBus);
    const sources: AudioScheduledSourceNode[] = [];
    for (const [type, freq, vol, rate, depth] of beds[name]) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = vol;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = rate;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = vol * depth;
      lfo.connect(lfoGain).connect(g.gain);
      src.connect(filter).connect(g).connect(out);
      src.start();
      lfo.start();
      sources.push(src, lfo);
    }
    this.ambientNodes = {
      stop: () => {
        const t = ctx.currentTime;
        out.gain.cancelScheduledValues(t);
        out.gain.setTargetAtTime(0, t, 0.2);
        for (const source of sources) source.stop(t + 1);
        setTimeout(() => out.disconnect(), 1500);
      },
    };
  }

  /* --------------------------------------------------------------- sfx */

  play(name: SfxName): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || settings.sfxVolume === 0) return;
    const now = ctx.currentTime;
    const notes = (freqs: number[], gap: number, dur: number, type: OscillatorType, vol: number) =>
      freqs.forEach((f, i) => this.tone(f, dur, type, vol, now + i * gap));

    switch (name) {
      case 'jump':
        this.noise(0.12, 0.05, 700, 'bandpass');
        this.sweep(150, 260, 0.1, 'sine', 0.1);
        break;
      case 'airJump':
        this.noise(0.2, 0.08, 1100, 'bandpass');
        this.sweep(220, 420, 0.14, 'sine', 0.08);
        break;
      case 'dash':
        this.noise(0.22, 0.16, 1700, 'bandpass');
        this.sweep(420, 90, 0.2, 'triangle', 0.1);
        break;
      case 'coin': {
        const ms = performance.now();
        this.combo = ms - this.lastCoinAt < 900 ? Math.min(this.combo + 1, 7) : 0;
        this.lastCoinAt = ms;
        this.tone(523 * semi([0, 2, 3, 7, 8, 12, 14, 15][this.combo]), 0.35, 'sine', 0.08, now);
        break;
      }
      case 'evidence':
        notes([392, 466.2, 587.3, 784], 0.11, 0.7, 'sine', 0.09);
        break;
      case 'hit':
        this.noise(0.09, 0.22, 900, 'lowpass');
        this.sweep(190, 55, 0.14, 'triangle', 0.24);
        break;
      case 'block':
        this.tone(1240, 0.12, 'square', 0.03, now);
        this.tone(1710, 0.2, 'triangle', 0.06, now);
        break;
      case 'spring':
        this.sweep(120, 520, 0.24, 'triangle', 0.16);
        this.noise(0.2, 0.05, 900, 'bandpass');
        break;
      case 'shatter':
        this.noise(0.3, 0.22, 1500, 'lowpass');
        this.noise(0.12, 0.08, 4000, 'highpass');
        break;
      case 'checkpoint':
        notes([293.7, 440, 587.3], 0.12, 0.6, 'sine', 0.09);
        break;
      case 'hurt':
        this.sweep(240, 70, 0.24, 'sawtooth', 0.12);
        this.noise(0.12, 0.12, 700, 'lowpass');
        break;
      case 'death':
        notes([220, 207, 165, 110], 0.14, 0.5, 'triangle', 0.13);
        break;
      case 'shoot':
        this.noise(0.1, 0.13, 1300, 'bandpass');
        this.sweep(520, 160, 0.09, 'square', 0.04);
        break;
      case 'complete':
        notes([220, 293.7, 349.2, 440, 587.3], 0.13, 1.1, 'triangle', 0.09);
        break;
      case 'select':
        this.tone(330, 0.06, 'triangle', 0.06, now);
        break;
      case 'confirm':
        this.tone(220, 0.14, 'triangle', 0.1, now);
        this.tone(440, 0.24, 'sine', 0.07, now + 0.05);
        break;
      case 'talk':
        this.tone(170 + Math.random() * 40, 0.035, 'triangle', 0.04, now);
        break;
      case 'quill':
        this.noise(0.09, 0.09, 3200, 'bandpass');
        this.sweep(1300, 620, 0.09, 'sine', 0.05);
        break;
      case 'grapple':
        this.sweep(300, 1100, 0.16, 'triangle', 0.08);
        this.noise(0.16, 0.06, 2400, 'bandpass');
        break;
      case 'senseOn':
        this.sweep(180, 720, 0.5, 'sine', 0.1);
        this.tone(1080, 0.9, 'sine', 0.03, now + 0.1);
        break;
      case 'senseOff':
        this.sweep(620, 160, 0.3, 'sine', 0.07);
        break;
      case 'switch':
        this.tone(180, 0.05, 'square', 0.07, now);
        this.tone(290, 0.12, 'square', 0.05, now + 0.07);
        break;
      case 'gate':
        this.noise(0.6, 0.16, 260, 'lowpass');
        this.sweep(70, 48, 0.6, 'sawtooth', 0.08);
        break;
      case 'alarm':
        notes([660, 495, 660, 495], 0.13, 0.13, 'square', 0.05);
        break;
      case 'transition':
        this.sweep(48, 92, 1.1, 'sawtooth', 0.09);
        this.noise(1.1, 0.09, 420, 'lowpass');
        break;
      case 'thunder':
        this.noise(2.2, 0.32, 150, 'lowpass');
        this.noise(0.5, 0.1, 500, 'lowpass');
        break;
      case 'bell':
        [1, 2.01, 2.98, 4.21].forEach((m, i) =>
          this.tone(98 * m, 2.6 - i * 0.4, 'sine', 0.16 / (i + 1), now),
        );
        break;
      case 'wrong':
        notes([147, 139], 0.13, 0.3, 'sawtooth', 0.06);
        break;
      case 'title':
        this.sweep(36, 72, 2.4, 'sawtooth', 0.12);
        this.noise(2.4, 0.12, 300, 'lowpass');
        break;
    }
  }

  /** One note of the resonance puzzle. */
  playTone(index: number): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const freq = 196 * semi([0, 3, 7, 12][index] ?? 0);
    this.tone(freq, 0.7, 'sine', 0.14);
    this.tone(freq * 2.01, 0.4, 'sine', 0.04);
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, at?: number): void {
    const ctx = this.ctx!;
    const t0 = at ?? ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.sfxBus);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private sweep(from: number, to: number, dur: number, type: OscillatorType, vol: number): void {
    const ctx = this.ctx!;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.02, dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.sfxBus);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private noise(
    dur: number,
    vol: number,
    freq: number,
    type: BiquadFilterType,
    at?: number,
    out: AudioNode = this.sfxBus,
  ): void {
    const ctx = this.ctx!;
    const t0 = at ?? ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(out);
    src.start(t0, Math.random());
    src.stop(t0 + dur + 0.02);
  }
}

export const sfx = new SoundEngine();
