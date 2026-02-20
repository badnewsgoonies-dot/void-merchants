import * as Phaser from 'phaser';
import { TooltipData } from '../shared/types';

export class Tooltip extends Phaser.GameObjects.Container {
  private readonly background: Phaser.GameObjects.Graphics;
  private readonly titleText: Phaser.GameObjects.Text;
  private readonly bodyText: Phaser.GameObjects.Text;
  private fadeTween?: Phaser.Tweens.Tween;

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0);

    this.background = scene.add.graphics();
    this.titleText = scene.add.text(0, 0, '', {
      fontFamily: '"Courier New", monospace',
      fontSize: '16px',
      color: '#00ced1',
      fontStyle: 'bold',
      align: 'left',
      wordWrap: { width: 260, useAdvancedWrap: true },
    });
    this.bodyText = scene.add.text(0, 0, '', {
      fontFamily: '"Courier New", monospace',
      fontSize: '12px',
      color: '#ffffff',
      align: 'left',
      wordWrap: { width: 260, useAdvancedWrap: true },
    });

    this.titleText.setOrigin(0, 0);
    this.bodyText.setOrigin(0, 0);

    this.add([this.background, this.titleText, this.bodyText]);
    this.setVisible(false);
    this.setAlpha(0);
    this.setDepth(9000);
  }

  private layout(width: number, height: number, x: number, y: number): void {
    const screenWidth = this.scene.scale?.width ?? 1024;
    const screenHeight = this.scene.scale?.height ?? 768;

    let px = x + 12;
    let py = y + 12;
    if (px + width > screenWidth - 8) {
      px = x - width - 12;
    }
    if (px < 8) {
      px = 8;
    }
    if (py + height > screenHeight - 8) {
      py = Math.max(8, y - height - 12);
    }
    if (py < 8) {
      py = 8;
    }

    this.setPosition(px, py);
    this.setSize(width, height);
  }

  public show(data: TooltipData): void {
    const padding = 8;
    const lines = data.lines || [];
    const width = Math.min(280, Math.max(140, Math.max(this.titleText.width, this.bodyText.width) + padding * 2));
    const title = data.title || '';

    this.titleText.setText(title);
    this.bodyText.setText(lines.join('\n'));

    const wrappedWidth = Math.min(260, width - padding * 2);
    this.titleText.setWordWrapWidth(wrappedWidth);
    this.bodyText.setWordWrapWidth(wrappedWidth);

    this.titleText.setPosition(padding, padding);
    this.bodyText.setPosition(padding, padding + this.titleText.height + 6);

    const height = Math.ceil(this.titleText.height + this.bodyText.height + padding * 2 + 2);

    this.background.clear();
    this.background.fillStyle(0x000000, 0.72);
    this.background.fillRoundedRect(0, 0, width, Math.max(36, height), 6);
    this.background.lineStyle(2, 0x00ced1, 0.9);
    this.background.strokeRoundedRect(0, 0, width, Math.max(36, height), 6);

    this.layout(width, Math.max(36, height), data.x, data.y);

    if (this.fadeTween) {
      this.fadeTween.remove();
    }

    this.setVisible(true);
    this.setAlpha(0);
    if (this.scene?.tweens) {
      this.fadeTween = this.scene.tweens.add({
        targets: this,
        alpha: 1,
        duration: 100,
        ease: 'Linear',
      }) as Phaser.Tweens.Tween;
    } else {
      this.setAlpha(1);
    }
  }

  public hide(): void {
    if (this.fadeTween) {
      this.fadeTween.remove();
    }
    if (this.scene?.tweens) {
      this.fadeTween = this.scene.tweens.add({
        targets: this,
        alpha: 0,
        duration: 60,
        onComplete: () => {
          this.setVisible(false);
        },
      }) as Phaser.Tweens.Tween;
    } else {
      this.setVisible(false);
      this.setAlpha(0);
    }
  }

  public destroy(fromScene?: boolean): void {
    if (this.fadeTween) {
      this.fadeTween.remove();
    }
    this.removeAll(true);
    super.destroy(fromScene);
  }
}
