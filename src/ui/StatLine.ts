import * as Phaser from 'phaser';

export class StatLine extends Phaser.GameObjects.Container {
  private readonly icon: Phaser.GameObjects.GameObject;
  private readonly labelText: Phaser.GameObjects.Text;
  private readonly valueText: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, x: number, y: number, icon: string, label: string, value: string) {
    super(scene, x, y);

    const iconObj = scene.textures?.exists(icon)
      ? scene.add.image(0, 0, icon)
      : scene.add.text(0, 0, icon, {
          fontFamily: '"Courier New", monospace',
          fontSize: '14px',
          color: '#00ced1',
        });

    iconObj.setOrigin(0, 0.5);
    iconObj.setScale(0.55);

    this.labelText = scene.add.text(20, 0, label, {
      fontFamily: '"Courier New", monospace',
      fontSize: '14px',
      color: '#ffffff',
    }).setOrigin(0, 0.5);

    this.valueText = scene.add.text(160, 0, value, {
      fontFamily: '"Courier New", monospace',
      fontSize: '14px',
      color: '#98ff98',
    }).setOrigin(1, 0.5);

    this.icon = iconObj;
    this.add([this.icon, this.labelText, this.valueText]);
    this.setSize(180, 20);

    if (scene?.add?.existing) {
      scene.add.existing(this);
    }
  }

  public setValue(value: string): void {
    this.valueText.setText(value);
  }

  public setColor(color: string): void {
    this.valueText.setColor(color);
  }

  public destroy(fromScene?: boolean): void {
    this.removeAll(true);
    super.destroy(fromScene);
  }
}
