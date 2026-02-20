import Phaser from 'phaser';

import { TEX } from '../TextureKeys';

interface PauseSceneData {
  master?: number;
  music?: number;
  sfx?: number;
}

export class PauseScene extends Phaser.Scene {
  private master = 1;
  private music = 1;
  private sfx = 1;
  private sliderGroup?: Phaser.GameObjects.Container;
  private settingsVisible = true;

  constructor() {
    super({ key: 'PauseScene' });
  }

  create(data?: PauseSceneData): void {
    const sceneData = data ?? (this.scene.settings.data as PauseSceneData | undefined);
    this.master = sceneData?.master ?? 1;
    this.music = sceneData?.music ?? 1;
    this.sfx = sceneData?.sfx ?? 1;

    this.cameras.main.setBackgroundColor(0x05080f);
    const dim = this.add
      .rectangle(0, 0, this.scale.width, this.scale.height, 0x000000, 0.66)
      .setOrigin(0);

    this.add
      .text(this.scale.width / 2, 42, 'PAUSED', {
        fontFamily: 'monospace',
        fontSize: '66px',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    this.createMainButtons(this.scale.width / 2, 130);
    this.sliderGroup = this.add.container(0, 220);
    this.createSliders();
    this.sliderGroup.setVisible(this.settingsVisible);

    const note = this.add
      .text(this.scale.width / 2, this.scale.height - 12, 'Press Esc to resume', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#8ea7d8',
      })
      .setOrigin(0.5, 1);
    note.setAlpha(0.65);

    this.input.keyboard?.on('keydown-ESC', () => {
      this.resumeGame();
    });
  }

  private createMainButtons(cx: number, y: number): void {
    const buttons: Array<{ label: string; cb: () => void }> = [
      { label: 'Resume', cb: () => this.resumeGame() },
      { label: 'Settings', cb: () => this.toggleSettings() },
      { label: 'Save & Quit', cb: () => this.events.emit('save') },
      { label: 'Quit to Title', cb: () => this.events.emit('quit') },
    ];
    const startY = y + 32;
    const spacing = 70;
    buttons.forEach((item, index) => {
      const btnY = startY + index * spacing;
      const btn = this.add.image(cx, btnY, TEX.BUTTON_NORMAL).setInteractive();
      const text = this.add
        .text(cx, btnY, item.label, {
          fontFamily: 'monospace',
          fontSize: '26px',
          color: '#ffffff',
        })
        .setOrigin(0.5);
      btn.on('pointerover', () => btn.setTexture(TEX.BUTTON_HOVER));
      btn.on('pointerout', () => btn.setTexture(TEX.BUTTON_NORMAL));
      btn.on('pointerdown', item.cb);
      if (item.label === 'Resume') {
        text.setTint(0x7ff5ff);
      }
    });
  }

  private createSliders(): void {
    const startY = 250;
    const labels = ['Master Volume', 'Music Volume', 'SFX Volume'];
    this.createSlider(labels[0], startY, this.master, (value) => {
      this.master = value;
      this.events.emit('audioSettingChanged', { key: 'master', value });
    });
    this.createSlider(labels[1], startY + 84, this.music, (value) => {
      this.music = value;
      this.events.emit('audioSettingChanged', { key: 'music', value });
    });
    this.createSlider(labels[2], startY + 168, this.sfx, (value) => {
      this.sfx = value;
      this.events.emit('audioSettingChanged', { key: 'sfx', value });
    });
  }

  private createSlider(
    label: string,
    y: number,
    initial: number,
    onChange: (value: number) => void
  ): void {
    const baseY = y;
    const trackX = this.scale.width / 2 - 170;
    const trackWidth = 320;
    const track = this.add.rectangle(trackX, baseY + 10, trackWidth, 12, 0x1b2246).setOrigin(0, 0.5);
    track.setStrokeStyle(2, 0x6a82c4, 0.9);
    const fill = this.add.rectangle(trackX, baseY + 10, trackWidth * initial, 12, 0x00ced1).setOrigin(0, 0.5);
    const knob = this.add.circle(trackX + trackWidth * initial, baseY + 10, 10, 0xffffff, 0.9).setInteractive();
    knob.setData('trackX', trackX);
    knob.setData('trackWidth', trackWidth);
    knob.setData('fill', fill);

    this.add
      .text(trackX - 170, baseY + 6, label, {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: '#afc8f5',
      })
      .setOrigin(1, 0.5);
    this.input.setDraggable(knob);
    this.input.on(
      'drag',
      (_pointer: Phaser.Input.Pointer, dragObj: Phaser.GameObjects.GameObject, dragX: number) => {
        if (dragObj !== knob) return;
        const clamped = Phaser.Math.Clamp(dragX, trackX, trackX + trackWidth);
        const value = (clamped - trackX) / trackWidth;
        knob.x = clamped;
        fill.width = trackWidth * value;
        onChange(Number(value.toFixed(2)));
      },
    );
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!Phaser.Geom.Rectangle.Contains(track.getBounds(), pointer.x, pointer.y)) return;
      const value = Phaser.Math.Clamp((pointer.x - trackX) / trackWidth, 0, 1);
      knob.x = trackX + trackWidth * value;
      fill.width = trackWidth * value;
      onChange(value);
    });
  }

  private toggleSettings(): void {
    this.settingsVisible = !this.settingsVisible;
    this.sliderGroup?.setVisible(this.settingsVisible);
  }

  private resumeGame(): void {
    this.events.emit('resume');
    this.scene.stop();
  }
}
