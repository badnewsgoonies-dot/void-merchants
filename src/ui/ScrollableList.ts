import * as Phaser from 'phaser';

export class ScrollableList extends Phaser.GameObjects.Container {
  private readonly listWidth: number;
  private readonly listHeight: number;
  private readonly content: Phaser.GameObjects.Container;
  private readonly maskShape: Phaser.GameObjects.Graphics;
  private readonly scrollTrack: Phaser.GameObjects.Rectangle;
  private readonly scrollThumb: Phaser.GameObjects.Rectangle;

  private itemGap = 4;
  private contentHeight = 0;
  private scrollOffset = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, width: number, height: number) {
    super(scene, x, y);
    this.listWidth = width;
    this.listHeight = height;

    this.maskShape = scene.add.graphics();
    this.maskShape.fillStyle(0xffffff, 1);
    this.maskShape.fillRect(0, 0, width, height);
    const mask = new Phaser.Display.Masks.GeometryMask(scene, this.maskShape);

    this.content = scene.add.container(0, 0);
    this.content.setMask(mask);

    this.scrollTrack = scene.add.rectangle(width - 6, height / 2, 4, height, 0x2c2c2c);
    this.scrollTrack.setOrigin(0.5, 0.5);

    this.scrollThumb = scene.add.rectangle(width - 6, 0, 3, 20, 0x888888);
    this.scrollThumb.setOrigin(0.5, 0);

    this.add([this.content, this.scrollTrack, this.scrollThumb]);
    this.setSize(width, height);
    this.setInteractive(new Phaser.Geom.Rectangle(0, 0, width, height), Phaser.Geom.Rectangle.Contains);
    this.on('wheel', this.handleWheel, this);

    if (scene?.add?.existing) {
      scene.add.existing(this);
    }
  }

  public addItem(content: Phaser.GameObjects.GameObject): void {
    const itemY = this.contentHeight + this.itemGap;
    const child: any = content;
    if (child) {
      if (typeof child.setPosition === 'function') {
        child.setPosition(0, itemY);
      }
      this.content.add(child);
      const childHeight = child.displayHeight || child.height || 20;
      this.contentHeight += childHeight + this.itemGap;
    }
    this.updateScrollbar();
  }

  public clear(): void {
    this.content.removeAll(true);
    this.contentHeight = 0;
    this.scrollOffset = 0;
    this.content.setY(0);
    this.updateScrollbar();
  }

  private maxScroll(): number {
    return Math.max(0, this.contentHeight - this.listHeight);
  }

  private clampOffset(offset: number): number {
    const max = this.maxScroll();
    return Math.max(-max, Math.min(0, offset));
  }

  private setScrollOffset(offset: number): void {
    this.scrollOffset = this.clampOffset(offset);
    this.content.setY(this.scrollOffset);
    this.updateScrollbar();
  }

  private handleWheel(_pointer: Phaser.Input.Pointer, _localX: number, _localY: number, _delta: number): void {
    const event: any = _pointer as any;
    const delta = event?.event?.deltaY || 0;
    if (delta === 0) {
      return;
    }
    this.setScrollOffset(this.scrollOffset - delta * 0.5);
  }

  public scrollToBottom(): void {
    this.setScrollOffset(-this.maxScroll());
  }

  private updateScrollbar(): void {
    const max = this.maxScroll();
    if (max <= 0) {
      this.scrollTrack.setVisible(false);
      this.scrollThumb.setVisible(false);
      this.scrollOffset = 0;
      this.content.setY(0);
      return;
    }

    this.scrollTrack.setVisible(true);
    this.scrollThumb.setVisible(true);

    const ratio = this.listHeight / (this.contentHeight || this.listHeight);
    const thumbHeight = Math.max(18, Math.floor(this.listHeight * ratio));
    this.scrollThumb.setSize(3, thumbHeight);

    const travel = this.listHeight - thumbHeight;
    const normalized = -this.scrollOffset / max;
    const y = Math.min(travel, Math.max(0, travel * normalized));
    this.scrollThumb.setY(2 + y);
  }

  public destroy(fromScene?: boolean): void {
    this.removeAll(true);
    super.destroy(fromScene);
  }
}
