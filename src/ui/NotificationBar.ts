import * as Phaser from 'phaser';
import { NotificationData } from '../shared/types';

const COLORS: Record<NotificationData['type'], number> = {
  info: 0x00ced1,
  warning: 0xf2c94c,
  success: 0x2ed573,
  danger: 0xff4d4d,
};

export class NotificationBar extends Phaser.GameObjects.Container {
  private readonly background: Phaser.GameObjects.Graphics;
  private readonly messageText: Phaser.GameObjects.Text;
  private currentTween?: Phaser.Tweens.Tween;
  private dismissTimer?: Phaser.Time.TimerEvent;
  private readonly heightValue = 42;
  private readonly barWidth: number;
  private notificationQueue: NotificationData[] = [];
  private isShowing = false;
  private currentMessage?: NotificationData;

  constructor(scene: Phaser.Scene) {
    const width = scene.scale?.width ?? 1024;
    const x = 0;
    const y = 0;

    super(scene, x, y);
    this.barWidth = width;

    this.background = scene.add.graphics();
    this.messageText = scene.add.text(width / 2, this.heightValue / 2, '', {
      fontFamily: '"Courier New", monospace',
      fontSize: '16px',
      color: '#ffffff',
      align: 'center',
      fontStyle: 'bold',
    }).setOrigin(0.5, 0.5);

    this.add([this.background, this.messageText]);
    this.setSize(width, this.heightValue);
    this.setScrollFactor(0);
    this.render( 'info');
    this.setVisible(false);
    this.setY(-this.heightValue);

    if (scene?.add?.existing) {
      scene.add.existing(this);
    }
  }

  private render(type: NotificationData['type']): void {
    this.background.clear();
    const color = COLORS[type];
    this.background.fillStyle(color, 0.18);
    this.background.fillRect(0, 0, this.barWidth, this.heightValue);
    this.background.lineStyle(2, color, 0.9);
    this.background.strokeRect(0, 0, this.barWidth, this.heightValue);
  }

  private finishCurrent(): void {
    this.isShowing = false;
    this.currentMessage = undefined;
    this.setVisible(false);

    const next = this.notificationQueue.shift();
    if (next) {
      this.showNotification(next);
    }
  }

  public showNotification(data: NotificationData): void {
    if (this.isShowing) {
      this.notificationQueue.push(data);
      return;
    }

    this.currentMessage = data;
    this.isShowing = true;
    this.render(data.type);
    this.messageText.setText(data.message);
    this.setVisible(true);

    if (this.currentTween) {
      this.currentTween.remove();
    }
    this.setY(-this.heightValue);

    if (this.scene?.tweens) {
      this.currentTween = this.scene.tweens.add({
        targets: this,
        y: 0,
        duration: 160,
        ease: 'Cubic.easeOut',
      }) as Phaser.Tweens.Tween;
    } else {
      this.setY(0);
    }

    if (this.dismissTimer) {
      this.dismissTimer.remove(false);
    }
    const duration = data.duration ?? 2000;
    if (data.duration > 0 && this.scene?.time?.delayedCall) {
      this.dismissTimer = this.scene.time.delayedCall(duration, () => {
        this.dismiss();
      });
    }
  }

  private dismiss(): void {
    if (!this.isShowing || !this.currentMessage) {
      return;
    }

    if (this.currentTween) {
      this.currentTween.remove();
    }
    if (this.scene?.tweens) {
      this.currentTween = this.scene.tweens.add({
        targets: this,
        y: -this.heightValue,
        duration: 140,
        ease: 'Cubic.easeIn',
        onComplete: () => this.finishCurrent(),
      }) as Phaser.Tweens.Tween;
    } else {
      this.setY(-this.heightValue);
      this.finishCurrent();
    }
  }
}
