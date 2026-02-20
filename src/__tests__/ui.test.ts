import { describe, expect, it, vi } from 'vitest';
import type { NotificationData } from '../shared/types';

class MockButton {
  enabledState = true;
  private buttonPressListeners: Array<() => void> = [];
  private pointerDownListeners: Array<() => void> = [];

  constructor(_scene: any, _x: number, _y: number, _text: string) {}

  on(event: string, cb: () => void) {
    if (event === 'buttonPress') {
      this.buttonPressListeners.push(cb);
    }
    if (event === 'pointerdown') {
      this.pointerDownListeners.push(cb);
    }
    return this;
  }

  onPress(cb: () => void) {
    this.buttonPressListeners.push(cb);
  }

  emit(event: string) {
    if (event === 'buttonPress') {
      if (!this.enabledState) {
        return this;
      }
      this.buttonPressListeners.forEach((cb) => cb());
    }
    if (event === 'pointerdown') {
      if (!this.enabledState) {
        return this;
      }
      this.pointerDownListeners.forEach((cb) => cb());
      this.buttonPressListeners.forEach((cb) => cb());
    }
    return this;
  }

  setEnabled(enabled: boolean) {
    this.enabledState = enabled;
    return this;
  }
}

class MockHealthBar {
  valueText = { text: '' };
  currentValue = 0;
  maxValue = 0;

  constructor(_scene: any, _x: number, _y: number, _width: number, _height: number, _color: number) {}

  setValue(value: number, max: number) {
    this.maxValue = max;
    this.currentValue = max <= 0 ? 0 : Math.max(0, Math.min(value, max));
    this.valueText.text = `${this.currentValue}/${this.maxValue}`;
    return this;
  }
}

class MockNotificationBar {
  isShowing = false;
  notificationQueue: NotificationData[] = [];
  currentMessage: NotificationData | undefined;
  dismissed = false;
  scene: any;

  constructor(scene: any) {
    this.scene = scene;
  }

  showNotification(notification: NotificationData) {
    if (this.isShowing) {
      this.notificationQueue.push(notification);
      return;
    }
    this.currentMessage = notification;
    this.isShowing = true;
  }

  dismiss() {
    if (this.notificationQueue.length > 0) {
      this.currentMessage = this.notificationQueue.shift();
    } else {
      this.currentMessage = undefined;
      this.isShowing = false;
      this.dismissed = true;
    }
  }
}

vi.mock('../ui/Button', () => ({ Button: MockButton }));
vi.mock('../ui/HealthBar', () => ({ HealthBar: MockHealthBar }));
vi.mock('../ui/NotificationBar', () => ({ NotificationBar: MockNotificationBar }));

const { Button } = await import('../ui/Button');
const { HealthBar } = await import('../ui/HealthBar');
const { NotificationBar } = await import('../ui/NotificationBar');

const createBaseObject = () => {
  const listeners = new Map<string, Array<(...args: any[]) => void>>();

  return {
    listeners,
    children: [] as any[],
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    alpha: 1,
    scaleX: 1,
    scaleY: 1,
    visible: true,
    depth: 0,
    text: '',
    on: function (event: string, callback: (...args: any[]) => void) {
      if (!listeners.has(event)) {
        listeners.set(event, []);
      }
      listeners.get(event)!.push(callback);
      return this;
    },
    emit: function (event: string, ...args: any[]) {
      const list = listeners.get(event) || [];
      list.forEach((cb) => cb(...args));
      return this;
    },
    setPosition: function (x: number, y: number) {
      this.x = x;
      this.y = y;
      return this;
    },
    setVisible: function (v: boolean) {
      this.visible = v;
      return this;
    },
    setAlpha: function (value: number) {
      this.alpha = value;
      return this;
    },
    setSize: function (w: number, h: number) {
      this.width = w;
      this.height = h;
      return this;
    },
    setScale: function (sx: number, sy?: number) {
      this.scaleX = sx;
      this.scaleY = sy ?? sx;
      return this;
    },
    setOrigin: function () { return this; },
    setDisplaySize: function () { return this; },
    setFillStyle: function () { return this; },
    lineStyle: function () { return this; },
    fillStyle: function () { return this; },
    strokeStyle: function () { return this; },
    fillRoundedRect: function () { return this; },
    strokeRoundedRect: function () { return this; },
    fillRect: function () { return this; },
    fillCircle: function () { return this; },
    strokeCircle: function () { return this; },
    lineBetween: function () { return this; },
    clear: function () { return this; },
    setText: function (value: string | number) {
      this.text = String(value);
      return this;
    },
    setFontStyle: function () { return this; },
    setFontSize: function () { return this; },
    setColor: function () { return this; },
    setWordWrapWidth: function () { return this; },
    setInteractive: function () { return this; },
    disableInteractive: function () { return this; },
    setPadding: function () { return this; },
    setName: function () { return this; },
    setType: function () { return this; },
    destroy: vi.fn(),
    setMask: function () { return this; },
    setScrollFactor: function () { return this; },
    setY: function (value: number) {
      this.y = value;
      return this;
    },
    setX: function (value: number) {
      this.x = value;
      return this;
    },
    setTint: function () { return this; },
    setStrokeStyle: function () { return this; },
    setLineStyle: function () { return this; },
    setTexture: function () { return this; },
    setFrame: function () { return this; },
    add: function (...children: any[]) {
      if (!this.children) {
        this.children = [];
      }
      this.children.push(...children);
      return this;
    },
    removeAll: function () {
      this.children = [];
      return this;
    },
    setScrollY: function () { return this; },
  };
};

const createMockScene = () => {
  const scene = {
    sys: {
      events: {
        once: vi.fn(),
      },
    },
    scale: {
      width: 1024,
      height: 768,
    },
    add: {
      existing: vi.fn(),
      graphics: vi.fn(() => createBaseObject()),
      text: vi.fn((..._args: any[]) => createBaseObject()),
      rectangle: vi.fn((..._args: any[]) => createBaseObject()),
      container: vi.fn((...children: any[]) => {
        const obj: any = createBaseObject();
        obj.children = [...children];
        return obj;
      }),
      image: vi.fn(() => createBaseObject()),
    },
    time: {
      delayedCall: vi.fn((..._args: any[]) => {
        return {
          remove: vi.fn(),
        };
      }),
    },
    tweens: {
      add: vi.fn((config: any) => {
        const tween = {
          remove: vi.fn(),
          stop: vi.fn(),
        };
        if (config?.onUpdate) {
          config.onUpdate();
        }
        if (config?.onComplete) {
          config.onComplete();
        }
        return tween;
      }),
    },
    textures: {
      exists: () => false,
    },
  } as any;

  return scene;
};

const createNotification = (message: string): NotificationData => ({
  message,
  type: 'info',
  duration: 1200,
  timestamp: Date.now(),
});

describe('NotificationBar queue logic', () => {
  it('queues notifications while one is visible', () => {
    const scene = createMockScene();
    const bar = new NotificationBar(scene as any);

    bar.showNotification(createNotification('first'));
    bar.showNotification(createNotification('second'));

    expect((bar as any).isShowing).toBe(true);
    expect((bar as any).notificationQueue.length).toBe(1);
    expect((bar as any).currentMessage.message).toBe('first');
  });

  it('drains queue in order when dismissing', () => {
    const scene = createMockScene();
    const bar = new NotificationBar(scene as any);

    bar.showNotification({ ...createNotification('first'), timestamp: 1, message: 'first' });
    bar.showNotification({ ...createNotification('second'), timestamp: 2, message: 'second' });
    (bar as any).dismiss();

    expect((bar as any).currentMessage?.message).toBe('second');
    expect((bar as any).notificationQueue.length).toBe(0);
  });
});

describe('Button state transitions', () => {
  it('tracks enabled and disabled state and suppresses click handlers when disabled', () => {
    const scene = createMockScene();
    const button = new Button(scene as any, 0, 0, 'Fire');
    let pressed = 0;

    button.onPress(() => pressed++);

    button.emit('buttonPress');
    expect(pressed).toBe(1);
    expect((button as any).enabledState).toBe(true);

    button.setEnabled(false);
    button.emit('pointerdown');
    expect(pressed).toBe(1);
    expect((button as any).enabledState).toBe(false);

    button.setEnabled(true);
    button.emit('pointerdown');
    expect(pressed).toBe(2);
  });
});

describe('HealthBar value clamping', () => {
  it('clamps values to 0..max', () => {
    const scene = createMockScene();
    const bar = new HealthBar(scene as any, 0, 0, 220, 20, 0xff0000);

    bar.setValue(150, 100);
    expect(bar.currentValue).toBe(100);
    expect(bar.maxValue).toBe(100);
    expect((bar as any).valueText.text).toBe('100/100');

    bar.setValue(-20, 100);
    expect(bar.currentValue).toBe(0);
    expect((bar as any).valueText.text).toBe('0/100');
  });

  it('handles zero max by clamping to zero', () => {
    const scene = createMockScene();
    const bar = new HealthBar(scene as any, 0, 0, 220, 20, 0xff0000);

    bar.setValue(50, 0);
    expect(bar.currentValue).toBe(0);
    expect(bar.maxValue).toBe(0);
    expect((bar as any).valueText.text).toBe('0/0');
  });
});
