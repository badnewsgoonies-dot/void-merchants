// ============================================================
// VOID MERCHANTS — Synth Engine
// Procedural Web Audio synthesis helpers, no external assets.
// ============================================================

export interface NoteData {
  frequency: number;
  duration: number; // in beats
  type: OscillatorType;
  volume?: number;
}

type AudioContextCtor = typeof AudioContext;

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

export class SynthEngine {
  private audioContext: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private masterVolume = 1;

  constructor() {
    // Lazy context init keeps us compliant with user-gesture requirements.
  }

  ensureContext(): AudioContext {
    if (!this.audioContext) {
      const Ctx = this.getAudioContextCtor();
      if (!Ctx) {
        throw new Error('Web Audio API unavailable in this environment.');
      }

      const context = new Ctx();
      const master = context.createGain();
      master.gain.value = this.masterVolume;
      master.connect(context.destination);

      this.audioContext = context;
      this.masterGain = master;
    }

    if (this.audioContext.state === 'suspended') {
      void this.audioContext.resume();
    }

    return this.audioContext;
  }

  setMasterVolume(volume: number): void {
    const normalized = clamp01(volume);
    this.masterVolume = normalized;

    if (!this.masterGain || !this.audioContext) {
      return;
    }

    const now = this.audioContext.currentTime;
    this.masterGain.gain.setValueAtTime(this.masterVolume, now);
  }

  playTone(
    frequency: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    attack = 0.01,
    decay = 0.08,
    frequencyEnd?: number,
  ): void {
    if (duration <= 0 || volume <= 0 || frequency <= 0) {
      return;
    }

    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    this.playToneAt(
      ctx,
      now,
      frequency,
      duration,
      type,
      volume,
      attack,
      decay,
      frequencyEnd,
    );
  }

  playNoise(duration: number, volume: number, filterFreq?: number): void {
    if (duration <= 0 || volume <= 0) {
      return;
    }

    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    const frameCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const noiseBuffer = ctx.createBuffer(1, frameCount, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);

    for (let i = 0; i < data.length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = ctx.createBufferSource();
    const gainNode = ctx.createGain();
    const inputNode = filterFreq ? ctx.createBiquadFilter() : gainNode;

    source.buffer = noiseBuffer;

    if (filterFreq && filterFreq > 0) {
      const filter = inputNode as BiquadFilterNode;
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.max(20, filterFreq), now);
      filter.Q.value = 0.7;
      source.connect(filter);
      filter.connect(gainNode);
    } else {
      source.connect(gainNode);
    }

    const safeVolume = clamp01(volume) * this.masterVolume;
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(safeVolume, now + Math.min(0.02, duration * 0.4));
    gainNode.gain.linearRampToValueAtTime(0.0001, now + duration);

    gainNode.connect(this.masterGain as GainNode);
    source.start(now);
    source.stop(now + duration);

    source.onended = () => {
      source.disconnect();
      gainNode.disconnect();
      if (filterFreq) {
        inputNode.disconnect();
      }
    };
  }

  playSequence(notes: NoteData[], tempo: number): void {
    if (!notes?.length || tempo <= 0) {
      return;
    }

    const ctx = this.ensureContext();
    const beat = 60 / tempo;
    let cursor = 0;

    for (const note of notes) {
      if (note.duration <= 0 || note.frequency <= 0) {
        cursor += note.duration > 0 ? beat * note.duration : 0;
        continue;
      }

      const durationSec = note.duration * beat;
      const noteVolume = clamp01(note.volume ?? 1);
      const safeFrequencyEnd = note.frequency;

      this.playToneAt(
        ctx,
        ctx.currentTime + cursor,
        note.frequency,
        durationSec,
        note.type,
        noteVolume,
        0.006,
        0.06,
        safeFrequencyEnd,
      );

      cursor += durationSec;
    }
  }

  private playToneAt(
    ctx: AudioContext,
    startTime: number,
    frequency: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    attack: number,
    decay: number,
    frequencyEnd?: number,
  ): void {
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    const safeVolume = clamp01(volume) * this.masterVolume;
    const safeFrequency = Math.max(20, frequency);
    const endFrequency = frequencyEnd != null ? Math.max(20, frequencyEnd) : safeFrequency;

    osc.type = type;
    osc.frequency.setValueAtTime(safeFrequency, startTime);
    if (frequencyEnd != null && frequencyEnd > 0) {
      osc.frequency.linearRampToValueAtTime(endFrequency, startTime + duration);
    }

    const decayTime = Math.max(0.005, Math.min(decay, duration));
    const attackTime = Math.max(0.002, Math.min(attack, duration * 0.4));

    gainNode.gain.setValueAtTime(0.0001, startTime);
    gainNode.gain.linearRampToValueAtTime(safeVolume, startTime + attackTime);
    gainNode.gain.linearRampToValueAtTime(0.0001, startTime + Math.max(duration - decayTime, 0.005));

    osc.connect(gainNode);
    gainNode.connect(this.masterGain as GainNode);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);

    const cleanup = () => {
      osc.disconnect();
      gainNode.disconnect();
      osc.removeEventListener('ended', cleanup);
    };
    osc.addEventListener('ended', cleanup);
  }

  private getAudioContextCtor(): AudioContextCtor | null {
    if (typeof window === 'undefined') {
      return null;
    }

    const casted = window as Window & {
      AudioContext?: AudioContextCtor;
      webkitAudioContext?: AudioContextCtor;
    };
    return (casted as { AudioContext?: AudioContextCtor; webkitAudioContext?: AudioContextCtor }).AudioContext
      || casted.webkitAudioContext
      || null;
  }
}
