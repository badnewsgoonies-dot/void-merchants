import * as Phaser from 'phaser';

const COLOR_BG = 0x1a1a3e;
const COLOR_HOVER = 0x2a2a5e;
const COLOR_DISABLED = 0x444444;
const COLOR_BORDER = 0x00ced1;
const COLOR_BORDER_HOVER = 0x4de6e1;
const TEXT_DISABLED = '#9aa3b2';

export class Button extends Phaser.GameObjects.Container {
  private readonly background: Phaser.GameObjects.Graphics;
  private readonly label: Phaser.GameObjects.Text;
  private readonly buttonWidth: number;
  private readonly buttonHeight: number;
  private enabledState = true;
  private hoverState = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    text: string,
    width = 160,
    height = 44
  ) {
    super(scene, x, y);

    this.buttonWidth = width;
    this.buttonHeight = height;

    this.background = scene.add.graphics();
    this.label = scene.add.text(this.buttonWidth / 2, this.buttonHeight / 2, text, this.getLabelStyle(height));
    this.label.setOrigin(0.5);

    this.add([this.background, this.label]);
    this.setSize(this.buttonWidth, this.buttonHeight);
    this.setInteractive(new Phaser.Geom.Rectangle(0, 0, this.buttonWidth, this.buttonHeight), Phaser.Geom.Rectangle.Contains);

    this.renderButton();
    this.setupInput();

    if (scene?.add?.existing) {
      scene.add.existing(this);
    }
  }

  private getLabelStyle(height: number): Phaser.Types.GameObjects.Text.TextStyle {
    const fontSize = `${Math.max(14, Math.floor(height * 0.4))}px`;
    return {
      fontFamily: '"Courier New", monospace',
      fontSize,
      color: '#ffffff',
      align: 'center',
    };
  }

  private renderButton(): void {
    const bg = this.enabledState ? (this.hoverState ? COLOR_HOVER : COLOR_BG) : COLOR_DISABLED;
    const border = this.enabledState ? (this.hoverState ? COLOR_BORDER_HOVER : COLOR_BORDER) : 0x666666;
    const textColor = this.enabledState ? '#ffffff' : TEXT_DISABLED;

    this.background.clear();
    this.background.fillStyle(bg, 1);
    this.background.fillRoundedRect(0, 0, this.buttonWidth, this.buttonHeight, 8);
    this.background.lineStyle(2, border, 1);
    this.background.strokeRoundedRect(0, 0, this.buttonWidth, this.buttonHeight, 8);
    this.label.setColor(textColor);
  }

  private setupInput(): void {
    this.on('pointerover', () => {
      if (!this.enabledState) return;
      this.hoverState = true;
      this.renderButton();
      this.emit('buttonHover');
    });

    this.on('pointerout', () => {
      if (!this.enabledState) return;
      this.hoverState = false;
      this.renderButton();
    });

    this.on('pointerdown', () => {
      if (!this.enabledState) return;
      this.setScale(0.95);
      this.emit('buttonClick');
      this.emit('buttonPress');
    });

    this.on('pointerup', () => {
      if (!this.enabledState) return;
      this.setScale(1);
    });
  }

  public setEnabled(enabled: boolean): this {
    if (this.enabledState === enabled) {
      return this;
    }

    this.enabledState = enabled;
    this.hoverState = false;
    this.setScale(1);

    if (enabled) {
      this.setInteractive(new Phaser.Geom.Rectangle(0, 0, this.buttonWidth, this.buttonHeight), Phaser.Geom.Rectangle.Contains);
      this.setAlpha(1);
    } else {
      this.disableInteractive();
      this.setAlpha(0.45);
    }

    this.renderButton();
    return this;
  }

  public setText(text: string): this {
    this.label.setText(text);
    return this;
  }

  public onPress(callback: () => void): this {
    this.on('buttonPress', callback);
    return this;
  }

  public destroy(fromScene?: boolean): void {
    this.removeAll(true);
    super.destroy(fromScene);
  }
}
