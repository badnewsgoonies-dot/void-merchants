import Phaser from 'phaser';

import { Achievement, GameState } from '@shared/types';
import { TEX } from '../TextureKeys';

interface GameOverSceneData {
  state?: GameState;
  victory?: boolean;
  achievements?: Achievement[];
  reason?: string;
}

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameOverScene' });
  }

  create(data?: GameOverSceneData): void {
    const sceneData = data ?? (this.scene.settings.data as GameOverSceneData | undefined);
    const state = sceneData?.state;
    const victory = sceneData?.victory || !!state?.victory;
    const reason = sceneData?.reason ?? state?.gameOverReason ?? 'Mission incomplete';
    const achievements = sceneData?.achievements ?? [];

    const width = this.scale.width;
    const height = this.scale.height;

    this.cameras.main.setBackgroundColor(0x02030a);
    const overlay = this.add.rectangle(0, 0, width, height, 0x000000, 1).setOrigin(0);
    overlay.setDepth(0);
    overlay.alpha = 0;
    this.tweens.add({
      targets: overlay,
      alpha: 0.9,
      duration: 700,
      ease: 'Linear',
    });

    const title = victory ? 'VICTORY' : 'GAME OVER';
    const titleColor = victory ? '#ffd45a' : '#ff4b4b';
    const titleText = this.add
      .text(width / 2, 92, title, {
        fontFamily: 'monospace',
        fontSize: '64px',
        color: titleColor,
      })
      .setOrigin(0.5);
    this.tweens.add({
      targets: titleText,
      alpha: { from: 0, to: 1 },
      duration: 600,
      delay: 150,
    });

    const statsY = 180;
    const turns = state?.player?.turnsPlayed ?? state?.turnNumber ?? 0;
    const sectorsVisited = state?.player?.sectorsVisited ?? 0;
    const enemiesDefeated = state?.player?.enemiesDefeated ?? 0;
    const creditsEarned = state?.player?.creditsEarned ?? 0;
    const bestTrade = state?.player?.bestTradeProfit ?? 0;
    const lines = [
      `Turns: ${turns}`,
      `Sectors Visited: ${sectorsVisited}`,
      `Enemies Defeated: ${enemiesDefeated}`,
      `Credits Earned: ${creditsEarned}`,
      `Best Trade: ${bestTrade}`,
      `Reason: ${reason}`,
    ];
    lines.forEach((line, index) => {
      this.add
        .text(80, statsY + index * 32, line, {
          fontFamily: 'monospace',
          fontSize: '22px',
          color: '#cfd8ff',
        })
        .setOrigin(0);
    });

    this.add
      .text(80, 450, 'Achievements Unlocked', {
        fontFamily: 'monospace',
        fontSize: '22px',
        color: '#8bc8ff',
      })
      .setOrigin(0);

    const achievementsText = achievements.length ? achievements.map((achievement) => `• ${achievement.name}`).join('\n') : 'None this run';
    this.add
      .text(96, 482, achievementsText, {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#b7c8ff',
      });

    if (victory) {
      this.spawnCelebration(width / 2, 580);
    }

    this.createButtons();
  }

  private createButtons(): void {
    const newRun = this.add.image(this.scale.width / 2 - 155, this.scale.height - 72, TEX.BUTTON_NORMAL).setInteractive();
    const titleButton = this.add
      .image(this.scale.width / 2 + 155, this.scale.height - 72, TEX.BUTTON_NORMAL)
      .setInteractive();
    this.add
      .text(this.scale.width / 2 - 155, this.scale.height - 72, 'New Run', {
        fontFamily: 'monospace',
        fontSize: '24px',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    this.add
      .text(this.scale.width / 2 + 155, this.scale.height - 72, 'Title Screen', {
        fontFamily: 'monospace',
        fontSize: '24px',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    newRun.on('pointerover', () => newRun.setTexture(TEX.BUTTON_HOVER));
    newRun.on('pointerout', () => newRun.setTexture(TEX.BUTTON_NORMAL));
    titleButton.on('pointerover', () => titleButton.setTexture(TEX.BUTTON_HOVER));
    titleButton.on('pointerout', () => titleButton.setTexture(TEX.BUTTON_NORMAL));

    newRun.on('pointerdown', () => {
      this.events.emit('newRun');
      this.scene.start('TitleScene');
    });
    titleButton.on('pointerdown', () => {
      this.events.emit('title');
      this.scene.start('TitleScene');
    });
  }

  private spawnCelebration(x: number, y: number): void {
    const particles = this.add.particles(x, y, TEX.STAR_BG, {
      speed: { min: 40, max: 140 },
      scale: { start: 0.5, end: 0.05 },
      alpha: { start: 1, end: 0 },
      lifespan: 800,
      quantity: 16,
      tint: [0xffd700, 0xffffff, 0xffa000],
      angle: { min: 0, max: 360 },
      gravityY: -20,
    });
    this.time.delayedCall(900, () => particles.destroy());
    particles.explode(34);
  }
}
