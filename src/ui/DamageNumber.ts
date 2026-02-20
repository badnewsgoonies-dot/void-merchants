import * as Phaser from 'phaser';

export class DamageNumber extends Phaser.GameObjects.Container {
  private readonly numberText: Phaser.GameObjects.Text;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    amount: number,
    isCrit: boolean,
    isHeal: boolean
  ) {
    super(scene, x, y);

    const value = isHeal ? `+${amount}` : `${amount}${isCrit ? '!' : ''}`;
    const color = isHeal ? '#4caf50' : '#ff4d4d';
    const size = isCrit ? 34 : isHeal ? 28 : 26;

    this.numberText = scene.add.text(0, 0, value, {
      fontFamily: '"Courier New", monospace',
      fontSize: `${size}px`,
      fontStyle: 'bold',
      color,
      align: 'center',
    }).setOrigin(0.5);

    this.add(this.numberText);
    this.setDepth(3000);
    if (isCrit && typeof this.scene.tweens.add === 'function') {
      this.setScale(1.1);
      this.scene.tweens.add({
        targets: this,
        x: x + 3,
        duration: 60,
        yoyo: true,
        repeat: 2,
        ease: 'Sine.easeInOut',
      });
      this.scene.tweens.add({
        targets: this,
        scale: 1.3,
        duration: 120,
        yoyo: true,
        repeat: 1,
        ease: 'Linear',
      });
    }

    scene.add.existing(this);

    this.playFloat();
  }

  private playFloat(): void {
    if (!this.scene?.tweens) {
      this.destroy();
      return;
    }

    const endY = this.y - 60;
    this.scene.tweens.add({
      targets: this,
      y: endY,
      alpha: 0,
      duration: 1000,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        this.destroy();
      },
    });
  }

  public destroy(fromScene?: boolean): void {
    super.destroy(fromScene);
  }
}
