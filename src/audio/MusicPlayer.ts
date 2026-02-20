// ============================================================
// VOID MERCHANTS — Procedural Music Player
// ============================================================

import { MusicTrack } from '@shared/types';
import { NoteData, SynthEngine } from './SynthEngine';

interface TrackLayer {
  volume: number;
  notes: NoteData[];
}

interface TrackDefinition {
  tempo: number;
  loopBeats: number;
  layers: TrackLayer[];
}

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

const C2 = 65.41;
const C3 = 130.81;
const D3 = 146.83;
const E3 = 164.81;
const E4 = 329.63;
const F3 = 174.61;
const F4 = 349.23;
const B2 = 123.47;
const G2 = 98.0;
const G3 = 196.0;
const G4 = 392.0;
const A2 = 110.0;
const A3 = 220.0;
const A4 = 440.0;
const B3 = 246.94;
const B4 = 493.88;
const C4 = 261.63;
const D4 = 293.66;
const E5 = 659.25;
const G5 = 783.99;

export class MusicPlayer {
  private activeTrack: MusicTrack | null = null;
  private looping: ReturnType<typeof setInterval> | null = null;
  private isFadingOut = false;
  private fadeId = 0;
  private volume = 0.7;
  private fadeScale = 1;

  private readonly tracks: Record<MusicTrack, TrackDefinition> = {
    [MusicTrack.TitleTheme]: {
      tempo: 60,
      loopBeats: 16,
      layers: [
        {
          volume: 0.45,
          notes: [
            { frequency: A3, duration: 4, type: 'sine', volume: 0.9 },
            { frequency: G3, duration: 4, type: 'sine', volume: 0.85 },
            { frequency: F3, duration: 4, type: 'sine', volume: 0.85 },
            { frequency: E3, duration: 4, type: 'sine', volume: 0.9 },
          ],
        },
        {
          volume: 0.35,
          notes: [
            { frequency: E4, duration: 1, type: 'triangle', volume: 0.25 },
            { frequency: G4, duration: 1, type: 'triangle', volume: 0.22 },
            { frequency: B3, duration: 1, type: 'triangle', volume: 0.24 },
            { frequency: A3, duration: 1, type: 'triangle', volume: 0.24 },
            { frequency: F4, duration: 1, type: 'triangle', volume: 0.22 },
            { frequency: G4, duration: 1, type: 'triangle', volume: 0.2 },
            { frequency: A4, duration: 1, type: 'triangle', volume: 0.2 },
            { frequency: E4, duration: 1, type: 'triangle', volume: 0.18 },
            { frequency: D4, duration: 1, type: 'triangle', volume: 0.16 },
            { frequency: E4, duration: 1, type: 'triangle', volume: 0.16 },
            { frequency: F4, duration: 1, type: 'triangle', volume: 0.16 },
            { frequency: G4, duration: 1, type: 'triangle', volume: 0.16 },
            { frequency: A4, duration: 1, type: 'triangle', volume: 0.15 },
            { frequency: B4, duration: 1, type: 'triangle', volume: 0.15 },
            { frequency: A4, duration: 1, type: 'triangle', volume: 0.15 },
            { frequency: G4, duration: 1, type: 'triangle', volume: 0.15 },
          ],
        },
      ],
    },
    [MusicTrack.Exploration]: {
      tempo: 80,
      loopBeats: 16,
      layers: [
        {
          volume: 0.55,
          notes: [
            { frequency: C3, duration: 4, type: 'sine', volume: 0.8 },
            { frequency: A2, duration: 4, type: 'sine', volume: 0.78 },
            { frequency: F3, duration: 4, type: 'sine', volume: 0.78 },
            { frequency: G3, duration: 4, type: 'sine', volume: 0.78 },
          ],
        },
        {
          volume: 0.35,
          notes: [
            { frequency: C4, duration: 1, type: 'triangle', volume: 0.4 },
            { frequency: E4, duration: 1, type: 'triangle', volume: 0.4 },
            { frequency: G4, duration: 1, type: 'triangle', volume: 0.4 },
            { frequency: E4, duration: 1, type: 'triangle', volume: 0.4 },
            { frequency: A3, duration: 1, type: 'triangle', volume: 0.35 },
            { frequency: C4, duration: 1, type: 'triangle', volume: 0.35 },
            { frequency: E4, duration: 1, type: 'triangle', volume: 0.35 },
            { frequency: C4, duration: 1, type: 'triangle', volume: 0.35 },
            { frequency: F3, duration: 1, type: 'triangle', volume: 0.33 },
            { frequency: A3, duration: 1, type: 'triangle', volume: 0.33 },
            { frequency: C4, duration: 1, type: 'triangle', volume: 0.33 },
            { frequency: A3, duration: 1, type: 'triangle', volume: 0.33 },
            { frequency: G3, duration: 1, type: 'triangle', volume: 0.31 },
            { frequency: B3, duration: 1, type: 'triangle', volume: 0.31 },
            { frequency: D4, duration: 1, type: 'triangle', volume: 0.31 },
            { frequency: G3, duration: 1, type: 'triangle', volume: 0.31 },
          ],
        },
      ],
    },
    [MusicTrack.Combat]: {
      tempo: 120,
      loopBeats: 16,
      layers: [
        {
          volume: 0.6,
          notes: [
            { frequency: E3, duration: 1, type: 'square', volume: 0.75 },
            { frequency: E3, duration: 1, type: 'square', volume: 0.65 },
            { frequency: C3, duration: 1, type: 'square', volume: 0.75 },
            { frequency: C3, duration: 1, type: 'square', volume: 0.65 },
            { frequency: E3, duration: 1, type: 'square', volume: 0.75 },
            { frequency: G2, duration: 1, type: 'square', volume: 0.65 },
            { frequency: C3, duration: 1, type: 'square', volume: 0.75 },
            { frequency: D3, duration: 1, type: 'square', volume: 0.6 },
            { frequency: E3, duration: 1, type: 'square', volume: 0.75 },
            { frequency: E3, duration: 1, type: 'square', volume: 0.65 },
            { frequency: C3, duration: 1, type: 'square', volume: 0.75 },
            { frequency: C3, duration: 1, type: 'square', volume: 0.65 },
            { frequency: E3, duration: 1, type: 'square', volume: 0.75 },
            { frequency: G2, duration: 1, type: 'square', volume: 0.65 },
            { frequency: B2, duration: 1, type: 'square', volume: 0.75 },
            { frequency: C3, duration: 1, type: 'square', volume: 0.65 },
          ],
        },
        {
          volume: 0.45,
          notes: [
            { frequency: G5, duration: 0.5, type: 'sine', volume: 0.35 },
            { frequency: C4, duration: 0.5, type: 'sine', volume: 0.25 },
            { frequency: D4, duration: 0.5, type: 'sine', volume: 0.25 },
            { frequency: E4, duration: 0.5, type: 'sine', volume: 0.25 },
            { frequency: G5, duration: 0.5, type: 'sine', volume: 0.35 },
            { frequency: D4, duration: 0.5, type: 'sine', volume: 0.25 },
            { frequency: C4, duration: 0.5, type: 'sine', volume: 0.25 },
            { frequency: B4, duration: 0.5, type: 'sine', volume: 0.25 },
            { frequency: F4, duration: 0.5, type: 'sine', volume: 0.25 },
            { frequency: D4, duration: 0.5, type: 'sine', volume: 0.25 },
            { frequency: C4, duration: 0.5, type: 'sine', volume: 0.25 },
            { frequency: G4, duration: 0.5, type: 'sine', volume: 0.25 },
            { frequency: E4, duration: 0.5, type: 'sine', volume: 0.25 },
            { frequency: G5, duration: 0.5, type: 'sine', volume: 0.35 },
            { frequency: C5, duration: 0.5, type: 'sine', volume: 0.25 },
            { frequency: D5, duration: 0.5, type: 'sine', volume: 0.25 },
          ],
        },
      ],
    },
    [MusicTrack.Station]: {
      tempo: 70,
      loopBeats: 16,
      layers: [
        {
          volume: 0.5,
          notes: [
            { frequency: D3, duration: 2, type: 'sine', volume: 0.75 },
            { frequency: F3, duration: 2, type: 'sine', volume: 0.7 },
            { frequency: A3, duration: 2, type: 'sine', volume: 0.75 },
            { frequency: G3, duration: 2, type: 'sine', volume: 0.7 },
            { frequency: F3, duration: 2, type: 'sine', volume: 0.72 },
            { frequency: G3, duration: 2, type: 'sine', volume: 0.72 },
            { frequency: A3, duration: 2, type: 'sine', volume: 0.72 },
            { frequency: D3, duration: 2, type: 'sine', volume: 0.72 },
          ],
        },
        {
          volume: 0.35,
          notes: [
            { frequency: C4, duration: 1, type: 'triangle', volume: 0.22 },
            { frequency: F4, duration: 1, type: 'triangle', volume: 0.22 },
            { frequency: A4, duration: 1, type: 'triangle', volume: 0.24 },
            { frequency: G4, duration: 1, type: 'triangle', volume: 0.24 },
            { frequency: F4, duration: 1, type: 'triangle', volume: 0.22 },
            { frequency: E4, duration: 1, type: 'triangle', volume: 0.22 },
            { frequency: D4, duration: 1, type: 'triangle', volume: 0.22 },
            { frequency: C4, duration: 1, type: 'triangle', volume: 0.22 },
            { frequency: A3, duration: 1, type: 'triangle', volume: 0.2 },
            { frequency: C4, duration: 1, type: 'triangle', volume: 0.2 },
            { frequency: D4, duration: 1, type: 'triangle', volume: 0.2 },
            { frequency: F4, duration: 1, type: 'triangle', volume: 0.2 },
            { frequency: E4, duration: 1, type: 'triangle', volume: 0.2 },
            { frequency: G4, duration: 1, type: 'triangle', volume: 0.2 },
            { frequency: A4, duration: 1, type: 'triangle', volume: 0.2 },
            { frequency: G4, duration: 1, type: 'triangle', volume: 0.2 },
          ],
        },
      ],
    },
    [MusicTrack.Boss]: {
      tempo: 140,
      loopBeats: 16,
      layers: [
        {
          volume: 0.65,
          notes: [
            { frequency: A2, duration: 1, type: 'sine', volume: 0.8 },
            { frequency: C3, duration: 1, type: 'sine', volume: 0.8 },
            { frequency: E3, duration: 1, type: 'sine', volume: 0.8 },
            { frequency: G3, duration: 1, type: 'sine', volume: 0.8 },
            { frequency: A2, duration: 1, type: 'sine', volume: 0.78 },
            { frequency: D3, duration: 1, type: 'sine', volume: 0.78 },
            { frequency: F3, duration: 1, type: 'sine', volume: 0.78 },
            { frequency: G2, duration: 1, type: 'sine', volume: 0.78 },
            { frequency: Ab2, duration: 1, type: 'sine', volume: 0.8 },
            { frequency: A2, duration: 1, type: 'sine', volume: 0.8 },
            { frequency: C3, duration: 1, type: 'sine', volume: 0.8 },
            { frequency: F3, duration: 1, type: 'sine', volume: 0.8 },
            { frequency: G2, duration: 1, type: 'sine', volume: 0.78 },
            { frequency: E3, duration: 1, type: 'sine', volume: 0.78 },
            { frequency: C3, duration: 1, type: 'sine', volume: 0.76 },
            { frequency: A2, duration: 1, type: 'sine', volume: 0.76 },
          ],
        },
        {
          volume: 0.45,
          notes: [
            { frequency: 466.16, duration: 0.5, type: 'triangle', volume: 0.36 },
            { frequency: 493.88, duration: 0.5, type: 'triangle', volume: 0.36 },
            { frequency: 523.25, duration: 0.5, type: 'triangle', volume: 0.36 },
            { frequency: 554.37, duration: 0.5, type: 'triangle', volume: 0.36 },
            { frequency: 587.33, duration: 0.5, type: 'triangle', volume: 0.36 },
            { frequency: 622.25, duration: 0.5, type: 'triangle', volume: 0.36 },
            { frequency: 659.25, duration: 0.5, type: 'triangle', volume: 0.35 },
            { frequency: 698.46, duration: 0.5, type: 'triangle', volume: 0.35 },
            { frequency: 739.99, duration: 0.5, type: 'triangle', volume: 0.35 },
            { frequency: 783.99, duration: 0.5, type: 'triangle', volume: 0.35 },
            { frequency: 830.61, duration: 0.5, type: 'triangle', volume: 0.35 },
            { frequency: 880.0, duration: 0.5, type: 'triangle', volume: 0.35 },
            { frequency: 932.33, duration: 0.5, type: 'triangle', volume: 0.34 },
            { frequency: 987.77, duration: 0.5, type: 'triangle', volume: 0.34 },
            { frequency: 1046.5, duration: 0.5, type: 'triangle', volume: 0.34 },
            { frequency: 1108.73, duration: 0.5, type: 'triangle', volume: 0.34 },
          ],
        },
      ],
    },
    [MusicTrack.Victory]: {
      tempo: 100,
      loopBeats: 16,
      layers: [
        {
          volume: 0.55,
          notes: [
            { frequency: C4, duration: 1, type: 'triangle', volume: 0.6 },
            { frequency: E4, duration: 1, type: 'triangle', volume: 0.6 },
            { frequency: G4, duration: 1, type: 'triangle', volume: 0.6 },
            { frequency: C5, duration: 1, type: 'triangle', volume: 0.65 },
            { frequency: C4, duration: 1, type: 'triangle', volume: 0.55 },
            { frequency: D4, duration: 1, type: 'triangle', volume: 0.55 },
            { frequency: F4, duration: 1, type: 'triangle', volume: 0.55 },
            { frequency: G4, duration: 1, type: 'triangle', volume: 0.55 },
            { frequency: A4, duration: 1, type: 'triangle', volume: 0.58 },
            { frequency: B4, duration: 1, type: 'triangle', volume: 0.58 },
            { frequency: C5, duration: 1, type: 'triangle', volume: 0.58 },
            { frequency: D5, duration: 1, type: 'triangle', volume: 0.58 },
            { frequency: E5, duration: 1, type: 'triangle', volume: 0.6 },
            { frequency: F5, duration: 1, type: 'triangle', volume: 0.6 },
            { frequency: G5, duration: 1, type: 'triangle', volume: 0.62 },
            { frequency: A5, duration: 1, type: 'triangle', volume: 0.65 },
          ],
        },
      ],
    },
    [MusicTrack.GameOver]: {
      tempo: 50,
      loopBeats: 16,
      layers: [
        {
          volume: 0.45,
          notes: [
            { frequency: A3, duration: 2, type: 'sine', volume: 0.8 },
            { frequency: G3, duration: 2, type: 'sine', volume: 0.78 },
            { frequency: F3, duration: 2, type: 'sine', volume: 0.76 },
            { frequency: E3, duration: 2, type: 'sine', volume: 0.74 },
            { frequency: D3, duration: 2, type: 'sine', volume: 0.72 },
            { frequency: E3, duration: 2, type: 'sine', volume: 0.72 },
            { frequency: F3, duration: 2, type: 'sine', volume: 0.72 },
            { frequency: E3, duration: 2, type: 'sine', volume: 0.72 },
          ],
        },
        {
          volume: 0.35,
          notes: [
            { frequency: 349.23, duration: 1, type: 'triangle', volume: 0.22 },
            { frequency: 329.63, duration: 1, type: 'triangle', volume: 0.22 },
            { frequency: 293.66, duration: 1, type: 'triangle', volume: 0.22 },
            { frequency: 261.63, duration: 1, type: 'triangle', volume: 0.22 },
            { frequency: 246.94, duration: 1, type: 'triangle', volume: 0.22 },
            { frequency: 220.0, duration: 1, type: 'triangle', volume: 0.2 },
            { frequency: 196.0, duration: 1, type: 'triangle', volume: 0.2 },
            { frequency: 174.61, duration: 1, type: 'triangle', volume: 0.2 },
            { frequency: 196.0, duration: 1, type: 'triangle', volume: 0.2 },
            { frequency: 220.0, duration: 1, type: 'triangle', volume: 0.2 },
            { frequency: 246.94, duration: 1, type: 'triangle', volume: 0.2 },
            { frequency: 261.63, duration: 1, type: 'triangle', volume: 0.2 },
            { frequency: 293.66, duration: 1, type: 'triangle', volume: 0.2 },
            { frequency: 329.63, duration: 1, type: 'triangle', volume: 0.2 },
            { frequency: 349.23, duration: 1, type: 'triangle', volume: 0.2 },
            { frequency: 392.0, duration: 1, type: 'triangle', volume: 0.2 },
          ],
        },
      ],
    },
  };

  constructor(private readonly engine: SynthEngine) {}

  playTrack(track: MusicTrack): void {
    this.stopTrack();
    const definition = this.tracks[track];
    if (!definition) {
      return;
    }

    this.fadeId += 1;
    const token = this.fadeId;
    const loopDurationMs = (definition.loopBeats * 60) / definition.tempo * 1000;

    const scheduleLoop = () => {
      if (this.fadeId !== token || !this.isTrackRunning) {
        return;
      }
      this.playDefinition(definition);
    };

    this.isFadingOut = false;
    this.fadeScale = 1;
    this.activeTrack = track;
    this.isTrackRunning = true;
    this.looping = setInterval(scheduleLoop, Math.max(50, loopDurationMs));
    scheduleLoop();
  }

  stopTrack(): void {
    if (!this.isTrackRunning && !this.isFadingOut) {
      this.activeTrack = null;
      return;
    }

    const token = this.fadeId;
    const start = Date.now();
    const fadeMs = 220;

    this.isFadingOut = true;
    if (this.looping) {
      clearInterval(this.looping);
      this.looping = null;
    }

    if (this.fadeTimer) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }

    this.fadeTimer = setInterval(() => {
      if (this.fadeId !== token) {
        clearInterval(this.fadeTimer as ReturnType<typeof setInterval>);
        this.fadeTimer = null;
        this.isFadingOut = false;
        this.fadeScale = 1;
        return;
      }
      const elapsed = Date.now() - start;
      const progress = Math.min(1, elapsed / fadeMs);
      this.fadeScale = 1 - progress;
      if (progress >= 1) {
        this.stopLoopingState();
      }
    }, 20);
  }

  setVolume(volume: number): void {
    this.volume = clamp01(volume);
  }

  isPlaying(): boolean {
    return this.activeTrack !== null;
  }

  currentTrack(): MusicTrack | null {
    return this.activeTrack;
  }

  private isTrackRunning = false;
  private fadeTimer: ReturnType<typeof setInterval> | null = null;

  private stopLoopingState(): void {
    this.isTrackRunning = false;
    this.activeTrack = null;
    this.isFadingOut = false;
    this.fadeScale = 1;
    this.fadeId += 1;
    if (this.looping) {
      clearInterval(this.looping);
      this.looping = null;
    }
    if (this.fadeTimer) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  private playDefinition(definition: TrackDefinition): void {
    for (const layer of definition.layers) {
      const layerVolume = layer.volume * this.volume * this.fadeScale;
      const notes = layer.notes.map(note => ({
        ...note,
        volume: clamp01((note.volume ?? 1) * layerVolume),
      }));
      this.engine.playSequence(notes, definition.tempo);
    }
  }
}

const Ab2 = 103.83;
const C5 = 523.25;
const D5 = 587.33;
const F5 = 698.46;
const A5 = 880.0;
