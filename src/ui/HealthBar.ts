import * as Phaser from 'phaser';

export class HealthBar extends Phaser.GameObjects.Container {
  private readonly background: Phaser.GameObjects.Graphics;
  private readonly fill: Phaser.GameObjects.Graphics;
  private readonly labelText?: Phaser.GameObjects.Text;
  private readonly valueText: Phaser.GameObjects.Text;
  private fillColor: number;
  private fillTween?: Phaser.Tweens.Tween;
  private fillWidthProxy = 0;
  private fillWidth = 0;

  private readonly widthValue: number;
  private readonly heightValue: number;
  private readonly barX: number;
  private readonly barY: number;
  private readonly barHeight: number;
  private readonly barWidth: number;

  public currentValue = 100;
  public maxValue = 100;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    height: number,
    color: number,
    label?: string
  ) {
    super(scene, x, y);

    this.widthValue = width;
    this.heightValue = height;
    this.fillColor = color;

    const labelWidth = label ? Math.min(82, Math.max(44, label.length * 8)) : 0;
    const valueWidth = 58;

    this.barX = labelWidth ? labelWidth + 8 : 6;
    this.barY = Math.max(6, Math.floor(height * 0.25));
    this.barHeight = Math.max(10, height - this.barY * 2);
    this.barWidth = Math.max(24, width - this.barX - valueWidth - 6);

    this.background = scene.add.graphics();
    this.fill = scene.add.graphics();

    this.labelText = label
      ? scene.add.text(6, height / 2, label, {
          fontFamily: '"Courier New", monospace',
          fontSize: '14px',
          color: '#88a2ff',
        }).setOrigin(0, 0.5)
      : undefined;

    this.valueText = scene.add.text(width - 4, height / 2, '0/0', {
      fontFamily: '"Courier New", monospace',
      fontSize: '12px',
      color: '#ffffff',
    });
    this.valueText.setOrigin(1, 0.5);

    this.add([this.background, this.fill, this.valueText]);
    if (this.labelText) {
      this.add(this.labelText);
    }
    this.setSize(width, height);
    this.renderBackground();
    this.setValue(this.currentValue, this.maxValue);

    if (scene?.add?.existing) {
      scene.add.existing(this);
    }
  }

  private renderBackground(): void {
    this.background.clear();
    this.background.fillStyle(0x222222, 1);
    this.background.fillRoundedRect(0, 0, this.widthValue, this.heightValue, 6);
    this.background.lineStyle(1, 0x444444, 0.8);
    this.background.strokeRoundedRect(0, 0, this.widthValue, this.heightValue, 6);
  }

  private renderFill(width: number): void {
    const clamped = Math.max(0, Math.min(width, this.barWidth));
    this.fillWidth = clamped;
    this.fill.clear();
    this.fill.fillStyle(this.fillColor, 1);
    if (clamped > 0.5) {
      this.fill.fillRoundedRect(this.barX, this.barY, clamped, this.barHeight, 4);
    }
  }

  public setValue(current: number, max: number): void {
    const safeMax = Math.max(0, max);
    const safeCurrent = safeMax === 0 ? 0 : Math.max(0, Math.min(current, safeMax));

    this.maxValue = safeMax;
    this.currentValue = safeCurrent;
    this.valueText.setText(`${Math.round(this.currentValue)}/${Math.round(this.maxValue)}`);

    const targetWidth = safeMax > 0 ? (this.barWidth * (safeCurrent / safeMax)) : 0;

    if (this.fillTween) {
      this.fillTween.remove();
    }

    const proxy = { width: this.fillWidth };
    if (!this.scene?.tweens) {
      this.renderFill(targetWidth);
      return;
    }

    this.fillTween = this.scene.tweens.add({
      targets: proxy,
      width: targetWidth,
      duration: 200,
      ease: 'Linear',
      onUpdate: () => {
        this.renderFill(proxy.width);
      },
      onComplete: () => {
        this.renderFill(targetWidth);
      },
    }) as Phaser.Tweens.Tween;
  }

  public setColor(color: number): void {
    this.fillColor = color;
    this.renderFill(this.fillWidth);
  }

  public destroy(fromScene?: boolean): void {
    if (this.fillTween) {
      this.fillTween.remove();
    }
    this.removeAll(true);
    super.destroy(fromScene);
  }
}
