import * as Phaser from 'phaser';
import { ShipModule } from '../shared/types';
import { TooltipData } from '../shared/types';

export class ItemSlot extends Phaser.GameObjects.Container {
  private readonly slotSize: number;
  private readonly border: Phaser.GameObjects.Graphics;
  private readonly icon: Phaser.GameObjects.Text;
  private readonly titleText: Phaser.GameObjects.Text;
  private readonly nameText: Phaser.GameObjects.Text;
  private emptyLabel = 'Empty';
  private activeModule: ShipModule | null = null;
  private moduleLines: string[] = [];

  constructor(scene: Phaser.Scene, x: number, y: number, size: number) {
    super(scene, x, y);
    this.slotSize = size;

    this.border = scene.add.graphics();
    this.icon = scene.add.text(size / 2, size / 2 - 4, '[]', {
      fontFamily: '"Courier New", monospace',
      fontSize: '16px',
      color: '#00ced1',
      align: 'center',
    }).setOrigin(0.5);
    this.titleText = scene.add.text(size / 2, 8, this.emptyLabel, {
      fontFamily: '"Courier New", monospace',
      fontSize: '12px',
      color: '#93a3b5',
      align: 'center',
    }).setOrigin(0.5, 0.5);
    this.nameText = scene.add.text(size / 2, size + 12, '', {
      fontFamily: '"Courier New", monospace',
      fontSize: '11px',
      color: '#f3f3f3',
      align: 'center',
      wordWrap: { width: Math.max(20, size), useAdvancedWrap: true },
    }).setOrigin(0.5, 0.0);
    this.add([this.border, this.icon, this.titleText, this.nameText]);

    this.setSize(size, size + 28);
    this.setInteractive(new Phaser.Geom.Rectangle(0, 0, size, size + 28), Phaser.Geom.Rectangle.Contains);
    this.drawEmpty();
    this.setupEvents();
    this.setEmpty('Empty');

    if (scene?.add?.existing) {
      scene.add.existing(this);
    }
  }

  private buildTooltip(): TooltipData {
    if (!this.activeModule) {
      return {
        title: this.emptyLabel,
        lines: ['No module installed'],
        x: this.x + this.width / 2,
        y: this.y + this.height,
      };
    }

    const lines = [
      `${this.activeModule.slot.toUpperCase()} / Tier ${this.activeModule.tier}`,
      this.activeModule.description,
      ...this.moduleLines,
    ];
    if (this.activeModule.special) {
      lines.push(this.activeModule.special);
    }
    return {
      title: this.activeModule.name,
      lines,
      x: this.x + this.width / 2,
      y: this.y + this.height,
    };
  }

  private drawEmpty(): void {
    this.border.clear();
    this.border.lineStyle(2, 0x00ced1, 0.5);

    const step = 6;
    const end = this.slotSize - 2;
    const top = 1;
    const left = 1;
    for (let x = left; x < end; x += step * 2) {
      this.border.moveTo(x, top);
      this.border.lineTo(Math.min(x + step, end), top);
      this.border.moveTo(x, end);
      this.border.lineTo(Math.min(x + step, end), end);
    }
    for (let y = top; y < end; y += step * 2) {
      this.border.moveTo(left, y);
      this.border.lineTo(left, Math.min(y + step, end));
      this.border.moveTo(end, y);
      this.border.lineTo(end, Math.min(y + step, end));
    }

    this.icon.setText('[]');
    this.icon.setColor('#4b5563');
    this.titleText.setText(this.emptyLabel);
    this.nameText.setText('');
  }

  private drawFilled(): void {
    this.border.clear();
    this.border.lineStyle(2, 0x00ced1, 1);
    this.border.strokeRect(1, 1, this.slotSize - 2, this.slotSize - 2);
    this.icon.setText(this.activeModule ? this.activeModule.name.substring(0, 2).toUpperCase() : '??');
    this.icon.setColor('#00ffcc');
    if (this.activeModule) {
      this.titleText.setText(this.activeModule.slot);
      this.nameText.setText(this.activeModule.name);
    }
  }

  private setupEvents(): void {
    this.on('pointerover', () => {
      this.emit('slotHovered', this.buildTooltip());
    });

    this.on('pointerout', () => {
      this.emit('slotUnhovered');
    });

    this.on('pointerdown', () => {
      this.emit('slotClicked', this.activeModule);
    });
  }

  public setEmpty(slotType: string): void {
    this.emptyLabel = slotType;
    this.activeModule = null;
    this.moduleLines = [];
    this.drawEmpty();
  }

  public setItem(module: ShipModule | null): void {
    this.activeModule = module;
    if (!module) {
      this.setEmpty(this.emptyLabel);
      return;
    }

    this.moduleLines = [];
    const stats = module.stats || {};
    Object.entries(stats).forEach(([key, value]) => {
      if (value === undefined) {
        return;
      }
      this.moduleLines.push(`${key}: ${value}`);
    });

    this.drawFilled();
    if (this.scene?.tweens) {
      this.scene.tweens.add({
        targets: this,
        scale: 1.08,
        duration: 80,
        yoyo: true,
        repeat: 1,
      });
    }
  }

  public destroy(fromScene?: boolean): void {
    this.removeAll(true);
    super.destroy(fromScene);
  }
}
