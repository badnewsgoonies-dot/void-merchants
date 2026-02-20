import * as Phaser from 'phaser';

export class Panel extends Phaser.GameObjects.Container {
  private readonly frame: Phaser.GameObjects.Graphics;
  private readonly titleText: Phaser.GameObjects.Text;
  private readonly contentArea: Phaser.GameObjects.Container;
  private closeButton?: Phaser.GameObjects.Text;
  private readonly titleBarHeight: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    height: number,
    title?: string
  ) {
    super(scene, x, y);
    this.titleBarHeight = title ? 28 : 0;

    this.frame = scene.add.graphics();
    this.titleText = scene.add.text(12, 2, title ?? '', {
      fontFamily: '"Courier New", monospace',
      fontSize: '16px',
      color: '#00ced1',
      fontStyle: 'bold',
    });
    this.titleText.setOrigin(0, 0.5);
    this.titleText.setVisible(Boolean(title));

    this.contentArea = scene.add.container(10, 12 + this.titleBarHeight);
    this.contentArea.setName('panel-content');

    this.add([this.frame, this.titleText, this.contentArea]);
    this.setSize(width, height);
    this.setInteractive(new Phaser.Geom.Rectangle(0, 0, width, height), Phaser.Geom.Rectangle.Contains);
    this.redraw(title ?? undefined);

    if (scene?.add?.existing) {
      scene.add.existing(this);
    }
  }

  private redraw(titleText?: string | null): void {
    const width = this.width;
    const height = this.height;
    const titleHeight = titleText ? 28 : 0;

    this.frame.clear();
    this.frame.fillStyle(0x0d0d2b, 1);
    this.frame.fillRoundedRect(0, 0, width, height, 10);
    this.frame.lineStyle(1, 0x00ced1, 0.3);
    this.frame.strokeRoundedRect(0, 0, width, height, 10);

    if (titleHeight > 0) {
      this.frame.fillStyle(0x12123b, 0.8);
      this.frame.fillRect(0, 0, width, titleHeight);
      this.frame.lineStyle(1, 0x00ced1, 0.25);
      this.frame.lineBetween(0, titleHeight, width, titleHeight);
    }
  }

  public setTitle(title: string): void {
    this.titleText.setText(title);
    this.titleText.setVisible(true);
  }

  public setClosable(enabled = true): this {
    if (enabled && !this.closeButton) {
      this.closeButton = this.scene.add.text(this.width - 14, this.titleBarHeight ? 14 : 12, 'X', {
        fontFamily: '"Courier New", monospace',
        fontSize: '16px',
        color: '#ffffff',
      });
      this.closeButton.setOrigin(0.5, 0.5);
      this.closeButton.setInteractive(new Phaser.Geom.Rectangle(0, 0, 18, 18), Phaser.Geom.Rectangle.Contains);
      this.closeButton.on('pointerdown', () => {
        this.emit('close');
      });
      this.add(this.closeButton);
    } else if (!enabled && this.closeButton) {
      this.closeButton.destroy();
      this.closeButton = undefined;
    }
    return this;
  }

  public addToContent(child: Phaser.GameObjects.GameObject): this {
    this.contentArea.add(child);
    return this;
  }

  public destroy(fromScene?: boolean): void {
    this.removeAll(true);
    super.destroy(fromScene);
  }
}
