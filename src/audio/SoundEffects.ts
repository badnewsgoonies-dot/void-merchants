// ============================================================
// VOID MERCHANTS — Sound Effects
// Programmatic SFX via SynthEngine.
// ============================================================

import { SoundEffect } from '@shared/types';
import { SynthEngine, NoteData } from './SynthEngine';

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

export class SoundEffects {
  private volumeScale = 1;

  constructor(private readonly engine: SynthEngine) {}

  setVolume(volume: number): void {
    this.volumeScale = clamp01(volume);
  }

  private scale(volume: number = 1): number {
    return clamp01(volume * this.volumeScale);
  }

  private scheduleTimedNotes(notes: NoteData[]): void {
    let offset = 0;
    for (const note of notes) {
      const frequency = Math.max(20, note.frequency);
      const type = note.type;
      const duration = Math.max(0.001, note.duration);
      const volume = this.scale(note.volume ?? 1);
      setTimeout(() => {
        this.engine.playTone(frequency, duration, type, volume);
      }, offset * 1000);
      offset += duration;
    }
  }

  private playSweep(
    startFrequency: number,
    endFrequency: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    steps = 10,
  ): void {
    const safeSteps = Math.max(2, steps);
    const totalDuration = Math.max(0.01, duration);
    const beat = totalDuration / safeSteps;
    const tempo = (safeSteps * 60) / totalDuration;
    const notes: NoteData[] = [];
    for (let i = 0; i < safeSteps; i += 1) {
      const t = i / (safeSteps - 1);
      const frequency = startFrequency + (endFrequency - startFrequency) * t;
      notes.push({
        frequency,
        duration: beat,
        type,
        volume,
      });
    }
    this.engine.playSequence(notes.map(note => ({ ...note, duration: 1 })), tempo);
  }

  private playNoiseSweep(
    duration: number,
    volume: number,
    fromFilter: number,
    toFilter: number,
    steps = 7,
  ): void {
    const segmentCount = Math.max(2, steps);
    const segmentDuration = Math.max(0.02, duration / segmentCount);
    for (let i = 0; i < segmentCount; i += 1) {
      const progress = i / (segmentCount - 1);
      const filter = fromFilter + (toFilter - fromFilter) * progress;
      setTimeout(
        () => this.engine.playNoise(segmentDuration, this.scale(volume * (1 - progress * 0.15)), filter),
        segmentDuration * i * 1000,
      );
    }
  }

  buttonClick(): void {
    this.engine.playTone(800, 0.05, 'sine', this.scale(1));
  }

  buttonHover(): void {
    this.engine.playTone(600, 0.03, 'sine', this.scale(0.3));
  }

  laserFire(): void {
    this.playSweep(440, 220, 0.15, 'sawtooth', this.scale(0.5));
  }

  shieldHit(): void {
    this.playSweep(780, 300, 0.2, 'sine', this.scale(0.4), 8);
    this.engine.playTone(600, 0.12, 'sine', this.scale(0.45));
  }

  hullHit(): void {
    this.engine.playTone(100, 0.15, 'square', this.scale(0.45));
    this.engine.playNoise(0.15, this.scale(0.22), 900);
  }

  explosion(): void {
    this.engine.playNoise(0.5, this.scale(0.5), 1200);
    this.playSweep(140, 60, 0.5, 'sawtooth', this.scale(0.35));
  }

  shieldUp(): void {
    this.scheduleTimedNotes([
      { frequency: 300, duration: 0.1, type: 'sine', volume: this.scale(0.35) },
      { frequency: 400, duration: 0.1, type: 'sine', volume: this.scale(0.45) },
      { frequency: 500, duration: 0.1, type: 'sine', volume: this.scale(0.5) },
    ]);
  }

  repair(): void {
    this.playSweep(400, 600, 0.3, 'sine', this.scale(0.4), 10);
  }

  purchase(): void {
    const volume = this.scale(0.45);
    this.engine.playTone(1200, 0.05, 'sine', volume);
    setTimeout(() => this.engine.playTone(1200, 0.05, 'sine', volume), 50);
  }

  sell(): void {
    const volume = this.scale(0.45);
    this.engine.playTone(800, 0.075, 'sine', volume);
    setTimeout(() => this.engine.playTone(1000, 0.075, 'sine', volume), 75);
  }

  jump(): void {
    this.playNoiseSweep(0.4, 0.35, 160, 2200, 9);
  }

  alert(): void {
    const volume = this.scale(0.4);
    const notes: NoteData[] = [];
    for (let i = 0; i < 8; i += 1) {
      notes.push({
        frequency: i % 2 === 0 ? 800 : 600,
        duration: 0.06,
        type: 'triangle',
        volume,
      });
    }
    this.scheduleTimedNotes(notes);
  }

  victory(): void {
    this.scheduleTimedNotes([
      { frequency: 523.25, duration: 0.2, type: 'triangle', volume: this.scale(0.4) },
      { frequency: 659.25, duration: 0.2, type: 'triangle', volume: this.scale(0.45) },
      { frequency: 783.99, duration: 0.2, type: 'triangle', volume: this.scale(0.5) },
      { frequency: 1046.5, duration: 0.2, type: 'triangle', volume: this.scale(0.55) },
    ]);
  }

  defeat(): void {
    this.scheduleTimedNotes([
      { frequency: 261.63, duration: 0.25, type: 'sawtooth', volume: this.scale(0.45) },
      { frequency: 207.65, duration: 0.25, type: 'sawtooth', volume: this.scale(0.42) },
      { frequency: 174.61, duration: 0.25, type: 'sawtooth', volume: this.scale(0.39) },
      { frequency: 130.81, duration: 0.25, type: 'sawtooth', volume: this.scale(0.36) },
    ]);
  }

  critHit(): void {
    this.engine.playTone(1000, 0.05, 'sawtooth', this.scale(0.65));
    this.engine.playNoise(0.05, this.scale(0.2));
  }

  evade(): void {
    this.playNoiseSweep(0.1, 0.25, 500, 2800, 6);
  }

  pickupItem(): void {
    this.playSweep(1000, 1200, 0.1, 'triangle', this.scale(0.45), 8);
  }

  questComplete(): void {
    this.scheduleTimedNotes([
      { frequency: 659.25, duration: 0.15, type: 'triangle', volume: this.scale(0.45) },
      { frequency: 783.99, duration: 0.15, type: 'triangle', volume: this.scale(0.5) },
      { frequency: 1046.5, duration: 0.2, type: 'triangle', volume: this.scale(0.55) },
    ]);
  }

  levelUp(): void {
    this.scheduleTimedNotes([
      { frequency: 261.63, duration: 0.12, type: 'sine', volume: this.scale(0.3) },
      { frequency: 329.63, duration: 0.12, type: 'sine', volume: this.scale(0.36) },
      { frequency: 392.0, duration: 0.12, type: 'sine', volume: this.scale(0.42) },
      { frequency: 523.25, duration: 0.12, type: 'sine', volume: this.scale(0.48) },
      { frequency: 659.25, duration: 0.12, type: 'sine', volume: this.scale(0.54) },
    ]);
  }

  menuOpen(): void {
    this.playSweep(200, 400, 0.15, 'triangle', this.scale(0.35), 12);
  }

  menuClose(): void {
    this.playSweep(400, 200, 0.15, 'triangle', this.scale(0.35), 12);
  }

  play(effect: SoundEffect): void {
    switch (effect) {
      case SoundEffect.ButtonClick:
        this.buttonClick();
        break;
      case SoundEffect.ButtonHover:
        this.buttonHover();
        break;
      case SoundEffect.LaserFire:
        this.laserFire();
        break;
      case SoundEffect.ShieldHit:
        this.shieldHit();
        break;
      case SoundEffect.HullHit:
        this.hullHit();
        break;
      case SoundEffect.Explosion:
        this.explosion();
        break;
      case SoundEffect.ShieldUp:
        this.shieldUp();
        break;
      case SoundEffect.Repair:
        this.repair();
        break;
      case SoundEffect.Purchase:
        this.purchase();
        break;
      case SoundEffect.Sell:
        this.sell();
        break;
      case SoundEffect.Jump:
        this.jump();
        break;
      case SoundEffect.Alert:
        this.alert();
        break;
      case SoundEffect.Victory:
        this.victory();
        break;
      case SoundEffect.Defeat:
        this.defeat();
        break;
      case SoundEffect.CritHit:
        this.critHit();
        break;
      case SoundEffect.Evade:
        this.evade();
        break;
      case SoundEffect.PickupItem:
        this.pickupItem();
        break;
      case SoundEffect.QuestComplete:
        this.questComplete();
        break;
      case SoundEffect.LevelUp:
        this.levelUp();
        break;
      case SoundEffect.MenuOpen:
        this.menuOpen();
        break;
      case SoundEffect.MenuClose:
        this.menuClose();
        break;
      default:
        return;
    }
  }
}
