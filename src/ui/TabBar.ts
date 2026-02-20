import * as Phaser from 'phaser';

export class TabBar extends Phaser.GameObjects.Container {
  private readonly tabs: Phaser.GameObjects.Text[] = [];
  private readonly underline: Phaser.GameObjects.Graphics;
  private activeIndex = 0;
  private changeCallback?: (index: number) => void;

  constructor(scene: Phaser.Scene, x: number, y: number, tabs: string[]) {
    super(scene, x, y);

    this.underline = scene.add.graphics();
    this.add(this.underline);
    this.createTabs(scene, tabs);

    if (scene?.add?.existing) {
      scene.add.existing(this);
    }
  }

  private createTabs(scene: Phaser.Scene, tabs: string[]): void {
    let cursorX = 0;
    const height = 26;
    tabs.forEach((label, index) => {
      const tab = scene.add.text(cursorX, 0, label, {
        fontFamily: '"Courier New", monospace',
        fontSize: '16px',
        color: '#7f8ca3',
      });
      tab.setInteractive(new Phaser.Geom.Rectangle(0, 0, tab.width + 12, height), Phaser.Geom.Rectangle.Contains);
      tab.setPadding(6, 4, 6, 4);
      tab.setPosition(cursorX, 0);
      tab.on('pointerdown', () => {
        this.setActiveTab(index);
      });
      cursorX += tab.width + 20;
      this.tabs.push(tab);
      this.add(tab);
    });

    this.setActiveTab(0);
  }

  private drawUnderline(): void {
    if (!this.tabs.length) {
      return;
    }
    const active = this.tabs[this.activeIndex];
    const x = active.x - 2;
    const y = active.height + 2;
    const width = active.width + 4;
    this.underline.clear();
    this.underline.lineStyle(3, 0x00ced1, 1);
    this.underline.lineBetween(x, y, x + width, y);
  }

  public setActiveTab(index: number): void {
    if (index < 0 || index >= this.tabs.length) {
      return;
    }

    this.activeIndex = index;
    this.tabs.forEach((tab, i) => {
      const active = i === index;
      tab.setColor(active ? '#00ced1' : '#8b96a8');
      tab.setFontStyle(active ? 'bold' : 'normal');
    });
    this.drawUnderline();
    if (this.changeCallback) {
      this.changeCallback(index);
    }
  }

  public onTabChange(callback: (index: number) => void): void {
    this.changeCallback = callback;
  }

  public destroy(fromScene?: boolean): void {
    this.removeAll(true);
    super.destroy(fromScene);
  }
}
