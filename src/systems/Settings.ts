import { SETTINGS_KEY } from '@/config/game';
import { adoptLegacy } from '@/systems/legacyStorage';
import { clamp } from '@/utils/math';

/** Player preferences. Stored apart from progress so New Game never touches them. */
class Settings {
  musicVolume = 0.7;
  sfxVolume = 0.8;
  screenShake = true;
  reducedMotion = false;
  private beforeMute: { music: number; sfx: number } | null = null;
  private listeners = new Set<() => void>();

  constructor() {
    try {
      if (typeof localStorage === 'undefined') return;
      adoptLegacy(localStorage, SETTINGS_KEY);
      const raw: unknown = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? 'null');
      if (typeof raw !== 'object' || raw === null) return;
      const s = raw as Record<string, unknown>;
      if (typeof s.music === 'number' && Number.isFinite(s.music))
        this.musicVolume = clamp(s.music, 0, 1);
      if (typeof s.sfx === 'number' && Number.isFinite(s.sfx)) this.sfxVolume = clamp(s.sfx, 0, 1);
      if (typeof s.shake === 'boolean') this.screenShake = s.shake;
      if (typeof s.calm === 'boolean') this.reducedMotion = s.calm;
    } catch {
      // Unreadable settings fall back to the defaults.
    }
  }

  onChange(fn: () => void): void {
    this.listeners.add(fn);
  }

  set(
    patch: Partial<Pick<Settings, 'musicVolume' | 'sfxVolume' | 'screenShake' | 'reducedMotion'>>,
  ): void {
    Object.assign(this, patch);
    if (patch.musicVolume || patch.sfxVolume) this.beforeMute = null;
    this.persist();
  }

  toggleMute(): void {
    if (this.musicVolume === 0 && this.sfxVolume === 0) {
      const back = this.beforeMute ?? { music: 0.7, sfx: 0.8 };
      this.beforeMute = null;
      this.set({ musicVolume: back.music, sfxVolume: back.sfx });
    } else {
      this.beforeMute = { music: this.musicVolume, sfx: this.sfxVolume };
      this.set({ musicVolume: 0, sfxVolume: 0 });
    }
  }

  /** The in-game switch or the operating system's own preference. */
  get calm(): boolean {
    return (
      this.reducedMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    );
  }

  private persist(): void {
    try {
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({
          music: this.musicVolume,
          sfx: this.sfxVolume,
          shake: this.screenShake,
          calm: this.reducedMotion,
        }),
      );
    } catch {
      // Private mode: settings last for this visit only.
    }
    this.listeners.forEach((fn) => fn());
  }
}

export const settings = new Settings();

export function usesTouch(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
}
