// ============================================================
// VOID MERCHANTS — Top-level audio controller
// ============================================================

import { AudioSettings, MusicTrack, SoundEffect } from '@shared/types';
import { MusicPlayer } from './MusicPlayer';
import { SoundEffects } from './SoundEffects';
import { SynthEngine } from './SynthEngine';

const STORAGE_KEY = 'void_merchants_audio';
const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

export class AudioManager {
  private readonly engine: SynthEngine;
  private readonly soundEffects: SoundEffects;
  private readonly musicPlayer: MusicPlayer;
  private settings: AudioSettings;

  constructor() {
    this.engine = new SynthEngine();
    this.soundEffects = new SoundEffects(this.engine);
    this.musicPlayer = new MusicPlayer(this.engine);
    this.settings = this.loadSettings();
    this.applySettingsToNodes();
  }

  playSFX(effect: SoundEffect): void {
    if (!this.settings.muted) {
      this.soundEffects.setVolume(this.settings.sfxVolume);
      this.soundEffects.play(effect);
    }
  }

  playMusic(track: MusicTrack): void {
    if (this.settings.muted) {
      return;
    }
    this.musicPlayer.setVolume(this.settings.musicVolume);
    this.musicPlayer.playTrack(track);
  }

  stopMusic(): void {
    this.musicPlayer.stopTrack();
  }

  getSettings(): AudioSettings {
    return { ...this.settings };
  }

  loadSettings(): AudioSettings {
    const defaults = this.defaultSettings();
    if (!this.hasStorage()) {
      return defaults;
    }

    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return defaults;
    }

    try {
      const parsed = JSON.parse(stored) as Partial<AudioSettings>;
      return {
        masterVolume: clamp01(parsed.masterVolume ?? defaults.masterVolume),
        musicVolume: clamp01(parsed.musicVolume ?? defaults.musicVolume),
        sfxVolume: clamp01(parsed.sfxVolume ?? defaults.sfxVolume),
        muted: parsed.muted ?? defaults.muted,
      };
    } catch {
      return defaults;
    }
  }

  updateSettings(settings: Partial<AudioSettings>): void {
    const next: AudioSettings = {
      masterVolume: clamp01(settings.masterVolume ?? this.settings.masterVolume),
      musicVolume: clamp01(settings.musicVolume ?? this.settings.musicVolume),
      sfxVolume: clamp01(settings.sfxVolume ?? this.settings.sfxVolume),
      muted: settings.muted ?? this.settings.muted,
    };

    this.settings = next;
    this.saveSettings();
    this.applySettingsToNodes();
  }

  mute(): void {
    if (!this.settings.muted) {
      this.updateSettings({ muted: true });
    }
  }

  unmute(): void {
    if (this.settings.muted) {
      this.updateSettings({ muted: false });
    }
  }

  init(): void {
    this.engine.ensureContext();
  }

  private applySettingsToNodes(): void {
    const masterVolume = this.settings.muted ? 0 : this.settings.masterVolume;
    const musicVolume = this.settings.muted ? 0 : this.settings.musicVolume;
    const sfxVolume = this.settings.muted ? 0 : this.settings.sfxVolume;

    this.engine.setMasterVolume(masterVolume);
    this.musicPlayer.setVolume(musicVolume);
    this.soundEffects.setVolume(sfxVolume);
  }

  private saveSettings(): void {
    if (!this.hasStorage()) {
      return;
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
  }

  private hasStorage(): boolean {
    return typeof window !== 'undefined' && Boolean(window.localStorage);
  }

  private defaultSettings(): AudioSettings {
    return {
      masterVolume: 0.8,
      musicVolume: 0.7,
      sfxVolume: 0.8,
      muted: false,
    };
  }
}
