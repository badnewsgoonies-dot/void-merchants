import { describe, expect, it } from 'vitest';

import { AudioManager } from '@audio/AudioManager';
import { MusicTrack, SoundEffect } from '@shared/types';

const mockLocalStorage = () => {
  const storage = new Map<string, string>();
  return {
    clear: () => storage.clear(),
    getItem: (key: string) => (storage.has(key) ? storage.get(key) : null),
    setItem: (key: string, value: string) => {
      storage.set(key, value);
    },
    removeItem: (key: string) => {
      storage.delete(key);
    },
  };
};

describe('AudioManager', () => {
  it('loadSettings returns defaults when no settings are saved', () => {
    const storage = mockLocalStorage();
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage: storage },
      configurable: true,
    });

    const manager = new AudioManager();
    const settings = manager.loadSettings();

    expect(settings.masterVolume).toBe(0.8);
    expect(settings.musicVolume).toBe(0.7);
    expect(settings.sfxVolume).toBe(0.8);
    expect(settings.muted).toBe(false);
  });

  it('updateSettings merges partial settings', () => {
    const storage = mockLocalStorage();
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage: storage },
      configurable: true,
    });

    const manager = new AudioManager();
    manager.updateSettings({ musicVolume: 0.25 });

    const settings = manager.getSettings();
    expect(settings.musicVolume).toBe(0.25);
    expect(settings.masterVolume).toBe(0.8);
    expect(settings.sfxVolume).toBe(0.8);
    expect(settings.muted).toBe(false);
  });

  it('SoundEffect enum has all expected values', () => {
    const expected: SoundEffect[] = [
      SoundEffect.ButtonClick,
      SoundEffect.ButtonHover,
      SoundEffect.LaserFire,
      SoundEffect.ShieldHit,
      SoundEffect.HullHit,
      SoundEffect.Explosion,
      SoundEffect.ShieldUp,
      SoundEffect.Repair,
      SoundEffect.Purchase,
      SoundEffect.Sell,
      SoundEffect.Jump,
      SoundEffect.Alert,
      SoundEffect.Victory,
      SoundEffect.Defeat,
      SoundEffect.CritHit,
      SoundEffect.Evade,
      SoundEffect.PickupItem,
      SoundEffect.QuestComplete,
      SoundEffect.LevelUp,
      SoundEffect.MenuOpen,
      SoundEffect.MenuClose,
    ];

    expect(Object.values(SoundEffect)).toHaveLength(21);
    expect(Object.values(SoundEffect)).toEqual(expect.arrayContaining(expected));
  });

  it('MusicTrack enum has all expected values', () => {
    const expected: MusicTrack[] = [
      MusicTrack.TitleTheme,
      MusicTrack.Exploration,
      MusicTrack.Combat,
      MusicTrack.Station,
      MusicTrack.Boss,
      MusicTrack.Victory,
      MusicTrack.GameOver,
    ];

    expect(Object.values(MusicTrack)).toEqual(expect.arrayContaining(expected));
    expect(Object.values(MusicTrack)).toHaveLength(7);
    expect(Object.values(MusicTrack)).toEqual(expect.arrayContaining(expected));
  });

  it('default audio settings are in valid 0-1 volume range', () => {
    const storage = mockLocalStorage();
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage: storage },
      configurable: true,
    });

    const settings = new AudioManager().getSettings();
    expect(settings.masterVolume).toBeGreaterThanOrEqual(0);
    expect(settings.masterVolume).toBeLessThanOrEqual(1);
    expect(settings.musicVolume).toBeGreaterThanOrEqual(0);
    expect(settings.musicVolume).toBeLessThanOrEqual(1);
    expect(settings.sfxVolume).toBeGreaterThanOrEqual(0);
    expect(settings.sfxVolume).toBeLessThanOrEqual(1);
  });

  it('mute/unmute toggles muted flag', () => {
    const storage = mockLocalStorage();
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage: storage },
      configurable: true,
    });

    const manager = new AudioManager();
    manager.mute();
    expect(manager.getSettings().muted).toBe(true);
    manager.unmute();
    expect(manager.getSettings().muted).toBe(false);
  });
});
