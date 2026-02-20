import Phaser from 'phaser';

import { TEX } from '../TextureKeys';
import { TextureGenerator } from '../textures/TextureGenerator';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create(): void {
    TextureGenerator.generateAll(this);
    this.createStarfield();

    const width = this.scale.width;
    const height = this.scale.height;

    this.add
      .image(0, 0, TEX.STARFIELD_BG)
      .setOrigin(0)
      .setDisplaySize(width, height);

    const textStyle = {
      fontFamily: 'monospace',
      fontSize: '24px',
      color: '#ffffff',
    };

    this.add
      .text(width / 2, height * 0.45, 'Loading Void Merchants...', textStyle)
      .setOrigin(0.5);

    const barBg = this.add.graphics();
    barBg.fillStyle(0x1a1a3e, 1);
    barBg.fillRoundedRect(width / 2 - 205, height * 0.52, 410, 20, 6);
    const barFill = this.add.graphics();
    barFill.fillStyle(0x00ced1, 1);
    barFill.fillRoundedRect(width / 2 - 198, height * 0.52 + 3, 396, 14, 4);
    barFill.setScale(0, 1);

    const progressText = this.add
      .text(width / 2, height * 0.58, '0%', textStyle)
      .setOrigin(0.5);

    this.tweens.add({
      targets: barFill,
      scaleX: 1,
      duration: 1000,
      ease: 'Power1',
      delay: 0,
      yoyo: false,
      onUpdate: (_tween, target) => {
        const targetPercent = Math.round(((target?.scaleX ?? 0) / 1) * 100);
        progressText.setText(`${targetPercent}%`);
      },
      onComplete: () => {
        progressText.setText('100%');
      },
    });

    this.time.delayedCall(1000, () => {
      this.scene.start('TitleScene');
    });
  }

  private createStarfield(): void {
    if (this.textures.exists(TEX.STARFIELD_BG)) {
      this.textures.remove(TEX.STARFIELD_BG);
    }

    const width = 1920;
    const height = 1080;
    const g = this.add.graphics();
    g.fillStyle(0x0a0a1a, 1);
    g.fillRect(0, 0, width, height);

    for (let i = 0; i < 260; i++) {
      const x = Math.floor(Math.random() * width);
      const y = Math.floor(Math.random() * height);
      const size = 0.8 + Math.random() * 2.2;
      const alpha = 0.25 + Math.random() * 0.75;
      g.fillStyle(0xffffff, alpha);
      g.fillCircle(x, y, size);
    }

    g.generateTexture(TEX.STARFIELD_BG, width, height);
    g.destroy();
  }
}
