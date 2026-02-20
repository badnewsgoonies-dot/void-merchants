import Phaser from 'phaser';

import { CombatAction, CombatResult, CombatState, ParticleConfig, Position } from '@shared/types';
import {
  critConfig,
  explosionConfig,
  healConfig,
  hullHitConfig,
  shieldHitConfig,
} from '../particles/ParticleConfigs';
import { TEX } from '../TextureKeys';

interface CombatSceneData {
  state?: CombatState;
}

export class CombatScene extends Phaser.Scene {
  private state?: CombatState;
  private playerShip?: Phaser.GameObjects.Sprite;
  private enemyShip?: Phaser.GameObjects.Sprite;
  private playerPos: Position = { x: 0, y: 0 };
  private enemyPos: Position = { x: 0, y: 0 };

  private combatLog?: Phaser.GameObjects.Text;
  private logLines: string[] = [];
  private actionButtons: Phaser.GameObjects.Image[] = [];

  private tooltip?: Phaser.GameObjects.Text;
  private healthBars: {
    playerHull: Phaser.GameObjects.Graphics;
    playerShield: Phaser.GameObjects.Graphics;
    enemyHull: Phaser.GameObjects.Graphics;
    enemyShield: Phaser.GameObjects.Graphics;
  } = {} as {
    playerHull: Phaser.GameObjects.Graphics;
    playerShield: Phaser.GameObjects.Graphics;
    enemyHull: Phaser.GameObjects.Graphics;
    enemyShield: Phaser.GameObjects.Graphics;
  };

  constructor() {
    super({ key: 'CombatScene' });
  }

  create(data?: CombatSceneData): void {
    const sceneData = data ?? (this.scene.settings.data as CombatSceneData | undefined);
    this.state = sceneData?.state;

    this.cameras.main.setBackgroundColor(0x090d22);
    this.add
      .image(0, 0, TEX.STARFIELD_BG)
      .setOrigin(0)
      .setDisplaySize(this.scale.width, this.scale.height);

    this.createShips();
    this.createBars();
    this.createStatusIcons();
    this.createActionButtons();
    this.createLogPanel();
    this.createTooltip();
    this.createDepartPanel();
    this.displayLatestRound();
  }

  private createShips(): void {
    const width = this.scale.width;
    const height = this.scale.height;

    this.playerPos = { x: width * 0.28, y: height * 0.36 };
    this.enemyPos = { x: width * 0.72, y: height * 0.36 };

    this.playerShip = this.add
      .sprite(this.playerPos.x, this.playerPos.y, this.state?.player ? TEX.SHIP_CORSAIR : TEX.SHIP_SPARROW)
      .setScale(2.1);
    this.enemyShip = this.add
      .sprite(this.enemyPos.x, this.enemyPos.y, this.state?.enemy ? TEX.ENEMY_SCOUT : TEX.ENEMY_DRONE)
      .setScale(2);

    this.add
      .text(this.playerPos.x, this.playerPos.y - 84, 'PLAYER', {
        fontFamily: 'monospace',
        fontSize: '24px',
        color: '#7bf5ff',
      })
      .setOrigin(0.5);
    this.add
      .text(this.enemyPos.x, this.enemyPos.y - 84, 'ENEMY', {
        fontFamily: 'monospace',
        fontSize: '24px',
        color: '#ff6e6e',
      })
      .setOrigin(0.5);

    this.playerShip.setDepth(5);
    this.enemyShip.setDepth(5);
  }

  private createBars(): void {
    const width = 236;
    const top = 152;

    this.add
      .text(this.playerPos.x, top - 14, 'Hull', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#ff6666',
      })
      .setOrigin(0.5);
    const playerHullBg = this.add.graphics().lineStyle(2, 0x1d2641).fillStyle(0x101e43, 0.9);
    playerHullBg.fillRect(this.playerPos.x - width / 2, top + 2, width, 12);

    this.add
      .text(this.playerPos.x, top + 50, 'Shield', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#66a9ff',
      })
      .setOrigin(0.5);
    const playerShieldBg = this.add.graphics().lineStyle(2, 0x1d2641).fillStyle(0x101e43, 0.9);
    playerShieldBg.fillRect(this.playerPos.x - width / 2, top + 66, width, 12);

    this.add
      .text(this.enemyPos.x, top - 14, 'Hull', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#ff6666',
      })
      .setOrigin(0.5);
    const enemyHullBg = this.add.graphics().lineStyle(2, 0x1d2641).fillStyle(0x101e43, 0.9);
    enemyHullBg.fillRect(this.enemyPos.x - width / 2, top + 2, width, 12);

    this.add
      .text(this.enemyPos.x, top + 50, 'Shield', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#66a9ff',
      })
      .setOrigin(0.5);
    const enemyShieldBg = this.add.graphics().lineStyle(2, 0x1d2641).fillStyle(0x101e43, 0.9);
    enemyShieldBg.fillRect(this.enemyPos.x - width / 2, top + 66, width, 12);

    this.healthBars = {
      playerHull: this.add.graphics(),
      playerShield: this.add.graphics(),
      enemyHull: this.add.graphics(),
      enemyShield: this.add.graphics(),
    };
    this.refreshBars();
  }

  private createStatusIcons(): void {
    const playerEffects = this.state?.player.statusEffects ?? [];
    const enemyEffects = this.state?.enemy.statusEffects ?? [];

    const labelY = 230;
    playerEffects.forEach((effect, index) => {
      this.add
        .text(this.playerPos.x - 150 + index * 74, labelY, effect.name.substring(0, 9), {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#72f0ff',
        })
        .setDepth(8);
    });
    enemyEffects.forEach((effect, index) => {
      this.add
        .text(this.enemyPos.x - 150 + index * 74, labelY, effect.name.substring(0, 9), {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#ffa18f',
        })
        .setDepth(8);
    });
  }

  private createActionButtons(): void {
    const y = this.scale.height * 0.74;
    const actions: Array<{ label: string; action: CombatAction; desc: string }> = [
      { label: 'Fire', action: CombatAction.Fire, desc: 'Fire on enemy and attempt to damage its hull and shield.' },
      { label: 'Shield', action: CombatAction.Shield, desc: 'Raise shield; helps absorb the next hit.' },
      { label: 'Evade', action: CombatAction.Evade, desc: 'Attempt to dodge incoming attacks.' },
      { label: 'Repair', action: CombatAction.Repair, desc: 'Patch systems and recover hull.' },
      { label: 'Flee', action: CombatAction.Flee, desc: 'Try to disengage from combat.' },
      { label: 'Board', action: CombatAction.Board, desc: 'Close distance for a high-risk boarding attack.' },
    ];

    this.actionButtons = [];
    const spacing = 116;
    const startX = this.scale.width / 2 - ((actions.length - 1) * spacing) / 2;

    this.add
      .text(startX - 22, y - 46, 'ACTIONS', {
        fontFamily: 'monospace',
        fontSize: '20px',
        color: '#bee0ff',
      })
      .setOrigin(0, 0.5);

    actions.forEach((entry, index) => {
      const x = startX + index * spacing;
      const button = this.add.image(x, y, TEX.BUTTON_NORMAL).setInteractive();
      const label = this.add
        .text(x, y, entry.label, {
          fontFamily: 'monospace',
          fontSize: '20px',
          color: '#ffffff',
        })
        .setOrigin(0.5);

      label.setDepth(2);
      button.setData('action', entry.action);
      button.on('pointerdown', () => this.handleAction(entry.action));
      button.on('pointerover', () => {
        button.setTexture(TEX.BUTTON_HOVER);
        this.tooltip?.setText(entry.desc);
        if (this.tooltip) {
          this.tooltip.setPosition(x, y - 48);
          this.tooltip.setVisible(true);
        }
      });
      button.on('pointerout', () => {
        button.setTexture(TEX.BUTTON_NORMAL);
        if (this.tooltip) {
          this.tooltip.setVisible(false);
        }
      });
      this.actionButtons.push(button);
    });
  }

  private createLogPanel(): void {
    const panelY = this.scale.height - 92;
    this.add
      .rectangle(this.scale.width / 2, panelY, this.scale.width - 72, 84, 0x101d3b, 0.9)
      .setOrigin(0.5);

    this.combatLog = this.add
      .text(36, panelY - 42, '', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#d8e6ff',
        align: 'left',
        wordWrap: { width: this.scale.width - 102 },
      })
      .setOrigin(0, 0);

    const lines =
      this.state?.log.map((round) => `${round.playerResult.message} / ${round.enemyResult.message}`) ??
      ['Combat started. Awaiting action.'];
    this.logLines = lines;
    this.refreshLog();
  }

  private createDepartPanel(): void {
    const btn = this.add
      .image(this.scale.width - 118, this.scale.height - 42, TEX.BUTTON_NORMAL)
      .setScale(0.78)
      .setInteractive();
    this.add
      .text(this.scale.width - 118, this.scale.height - 42, 'DEPART', {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(2);
    btn.on('pointerdown', () => {
      this.events.emit('combatEnd');
      this.scene.start('SectorMapScene');
    });
  }

  private createTooltip(): void {
    this.tooltip = this.add
      .text(this.scale.width / 2, this.scale.height - 62, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#78dfff',
      })
      .setOrigin(0.5)
      .setDepth(12)
      .setVisible(false);
  }

  private handleAction(action: CombatAction): void {
    this.events.emit('combatAction', { action: { action } });
    if (!this.state) return;

    switch (action) {
      case CombatAction.Fire:
        this.launchProjectile('player', 'enemy');
        this.shakeShip(this.playerShip);
        break;
      case CombatAction.Shield:
        this.pulseShip(this.playerShip, shieldHitConfig);
        break;
      case CombatAction.Evade:
        this.evadeShip(this.playerShip);
        this.showCombatText(this.playerPos, 'MISS', 0xffcc55);
        break;
      case CombatAction.Repair:
        this.pulseShip(this.playerShip, healConfig);
        this.showCombatText(this.playerPos, 'REPAIR', 0x7cff89);
        break;
      case CombatAction.Flee:
        this.fleeAnimation();
        break;
      case CombatAction.Board:
        this.launchProjectile('player', 'enemy', 1.2);
        this.shakeShip(this.playerShip);
        break;
      default:
        break;
    }
  }

  private launchProjectile(
    source: 'player' | 'enemy',
    target: 'player' | 'enemy',
    scale = 1
  ): void {
    if (!this.playerShip || !this.enemyShip) return;

    const start = source === 'player' ? this.playerShip : this.enemyShip;
    const end = target === 'player' ? this.playerShip : this.enemyShip;
    const projectile = this.add.rectangle(start.x, start.y, 18 * scale, 4 * scale, 0xffff66).setDepth(12);

    this.tweens.add({
      targets: projectile,
      x: end.x,
      y: end.y,
      duration: 310,
      ease: 'Linear',
      onComplete: () => {
        projectile.destroy();
        const hitShip = target === 'player' ? this.playerShip : this.enemyShip;
        this.flashTarget(hitShip);
        this.burst(hitShip?.x ?? 0, hitShip?.y ?? 0, target === 'player' ? hullHitConfig : shieldHitConfig, 0xffcc66);
      },
    });
  }

  private flashTarget(target?: Phaser.GameObjects.Sprite): void {
    if (!target) return;
    const fx = this.add.circle(target.x, target.y, 96, 0xffffff, 0.42).setDepth(9);
    this.tweens.add({
      targets: fx,
      alpha: { from: 0.6, to: 0 },
      scale: { from: 1, to: 1.3 },
      duration: 240,
      onComplete: () => fx.destroy(),
    });
  }

  private displayLatestRound(): void {
    if (!this.state?.log?.length) {
      return;
    }
    const latest = this.state.log[this.state.log.length - 1];
    if (!latest) return;
    this.animateResult(latest.playerResult, this.enemyShip, false);
    this.animateResult(latest.enemyResult, this.playerShip, true);
    this.refreshBars();

    const enemyDefeated = this.state.enemy.hull <= 0;
    const playerDefeated = this.state.player.hull <= 0;
    if (enemyDefeated) {
      this.finishCombat(true);
    } else if (playerDefeated) {
      this.finishCombat(false);
    }
  }

  private animateResult(result: CombatResult, ship: Phaser.GameObjects.Sprite | undefined, _targetIsPlayer: boolean): void {
    if (!ship) return;
    if (result.wasEvaded) {
      const miss = this.showCombatText({ x: ship.x, y: ship.y }, 'MISS', 0xffc76f);
      this.tweens.add({ targets: miss, y: miss.y - 40, alpha: 0, duration: 650, onComplete: () => miss.destroy() });
      return;
    }

    if (result.wasCrit) {
      const crit = this.showCombatText({ x: ship.x, y: ship.y }, 'CRITICAL!', 0xff4444);
      this.tweens.add({ targets: crit, y: crit.y - 58, alpha: 0, duration: 850, onComplete: () => crit.destroy() });
      this.burst(ship.x, ship.y, critConfig, 0xff0000);
    }

    const amount = result.hullDamage + result.shieldDamage;
    if (amount > 0) {
      this.showDamageNumber(ship, amount);
      if (result.hullDamage > 0) {
        this.burst(ship.x, ship.y, hullHitConfig, 0xffbb33);
        this.screenShake();
      } else {
        this.burst(ship.x, ship.y, shieldHitConfig, 0x77b8ff);
      }
      this.flashTarget(ship);
    }
  }

  private showDamageNumber(ship: Phaser.GameObjects.Sprite, amount: number): void {
    const text = this.add
      .text(ship.x, ship.y - 32, `-${amount}`, {
        fontFamily: 'monospace',
        fontSize: '20px',
        color: '#ff7070',
      })
      .setOrigin(0.5);
    this.tweens.add({
      targets: text,
      alpha: { from: 1, to: 0 },
      y: ship.y - 68,
      scale: { from: 1, to: 1.25 },
      duration: 700,
      onComplete: () => text.destroy(),
    });
  }

  private burst(x: number, y: number, config: ParticleConfig, tint?: number): void {
    const emitter = this.add.particles(x, y, TEX.STAR_BG, {
      x,
      y,
      speed: { min: config.speed.min, max: config.speed.max },
      angle: { min: config.angle?.min ?? 0, max: config.angle?.max ?? 360 },
      lifespan: config.lifespan,
      quantity: config.count,
      scale: { start: config.scale.start, end: config.scale.end },
      alpha: { start: config.alpha.start, end: config.alpha.end },
      tint: tint ? [tint] : [config.tint],
      gravityY: config.gravityY ?? 0,
      frequency: -1,
    });
    emitter.explode(config.count);
    this.time.delayedCall(config.lifespan + 80, () => emitter.destroy());
  }

  private shakeShip(ship: Phaser.GameObjects.Sprite | undefined): void {
    if (!ship) return;
    this.tweens.add({
      targets: ship,
      y: ship.y + 4,
      yoyo: true,
      repeat: 2,
      duration: 45,
    });
  }

  private evadeShip(ship: Phaser.GameObjects.Sprite | undefined): void {
    if (!ship) return;
    this.tweens.add({
      targets: ship,
      x: ship.x + 24,
      duration: 70,
      yoyo: true,
      repeat: 1,
      ease: 'Sine.easeInOut',
    });
  }

  private fleeAnimation(): void {
    if (!this.playerShip) return;
    this.tweens.add({
      targets: this.playerShip,
      x: -140,
      duration: 860,
      angle: { from: 0, to: -24 },
      onComplete: () => {
        this.events.emit('combatFleeAttempt');
        this.time.delayedCall(300, () => this.scene.start('SectorMapScene'));
      },
    });
  }

  private pulseShip(ship: Phaser.GameObjects.Sprite | undefined, config: ParticleConfig): void {
    if (!ship) return;
    const ring = this.add.circle(ship.x, ship.y, 26, 0xffffff, 0.16).setDepth(4);
    this.burst(ship.x, ship.y, config, 0xaaddee);
    this.tweens.add({
      targets: ring,
      radius: 74,
      alpha: 0,
      duration: 260,
      onComplete: () => ring.destroy(),
    });
  }

  private refreshBars(): void {
    if (!this.state) return;

    const width = 236;
    const player = this.state.player;
    const enemy = this.state.enemy;
    const playerHullRatio = player.hull / Math.max(player.maxHull, 1);
    const playerShieldRatio = player.shield / Math.max(player.maxShield, 1);
    const enemyHullRatio = enemy.hull / Math.max(enemy.maxHull, 1);
    const enemyShieldRatio = enemy.shield / Math.max(enemy.maxShield, 1);

    this.healthBars.playerHull.clear();
    this.healthBars.playerHull.fillStyle(0xff4444, 1);
    this.healthBars.playerHull.fillRect(this.playerPos.x - width / 2, 140, width * playerHullRatio, 12);

    this.healthBars.playerShield.clear();
    this.healthBars.playerShield.fillStyle(0x4488ff, 1);
    this.healthBars.playerShield.fillRect(this.playerPos.x - width / 2, 198, width * playerShieldRatio, 12);

    this.healthBars.enemyHull.clear();
    this.healthBars.enemyHull.fillStyle(0xff4444, 1);
    this.healthBars.enemyHull.fillRect(this.enemyPos.x - width / 2, 140, width * enemyHullRatio, 12);

    this.healthBars.enemyShield.clear();
    this.healthBars.enemyShield.fillStyle(0x4488ff, 1);
    this.healthBars.enemyShield.fillRect(this.enemyPos.x - width / 2, 198, width * enemyShieldRatio, 12);
  }

  private showCombatText(pos: Position, msg: string, color: number): Phaser.GameObjects.Text {
    const hex = `#${color.toString(16).padStart(6, '0')}`;
    return this.add
      .text(pos.x, pos.y - 44, msg, {
        fontFamily: 'monospace',
        fontSize: '28px',
        color: hex,
      })
      .setOrigin(0.5);
  }

  private refreshLog(): void {
    if (!this.combatLog) return;
    this.combatLog.setText(this.logLines.slice(-7).join('\n'));
    this.combatLog.scrollFactorX = 1;
  }

  private screenShake(): void {
    this.cameras.main.shake(120, 0.01);
  }

  private finishCombat(victory: boolean): void {
    const status = victory ? 'VICTORY' : 'DEFEAT';
    const color = victory ? 0xffd65c : 0xff4444;
    const overlay = this.add
      .text(this.scale.width / 2, this.scale.height / 2, status, {
        fontFamily: 'monospace',
        fontSize: '54px',
        color: `#${color.toString(16)}`,
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.tweens.add({
      targets: overlay,
      alpha: { from: 0, to: 1 },
      duration: 200,
      yoyo: false,
      repeat: 0,
    });

    if (victory) {
      this.burst(this.enemyPos.x, this.enemyPos.y, explosionConfig, 0xffdd33);
      if (this.state?.reward) {
        this.showLootPopup(this.state.reward.credits);
      }
      this.events.emit('combatVictory', { reward: this.state?.reward ?? null });
      this.time.delayedCall(1300, () => this.scene.start('GameOverScene', { victory: true, reason: 'Hostile ship destroyed' }));
    } else {
      this.burst(this.playerPos.x, this.playerPos.y, critConfig, 0xff2b2b);
      this.screenShake();
      this.events.emit('combatDefeat');
      const fog = this.add.rectangle(0, 0, this.scale.width, this.scale.height, 0x000000, 0.45).setOrigin(0);
      this.tweens.add({ targets: fog, alpha: { from: 0.2, to: 0.9 }, duration: 450 });
      this.time.delayedCall(1300, () => this.scene.start('GameOverScene', { victory: false, reason: 'Ship Destroyed' }));
    }
  }

  private showLootPopup(credits: number): void {
    const panel = this.add
      .rectangle(this.scale.width / 2, this.scale.height * 0.68, 320, 92, 0x0f2342, 0.94)
      .setOrigin(0.5);
    panel.setStrokeStyle(2, 0xc8a95a, 1);
    this.add
      .text(panel.x - 150, panel.y - 20, `Loot: +${credits} credits`, {
        fontFamily: 'monospace',
        fontSize: '20px',
        color: '#ffd966',
      })
      .setOrigin(0, 0.5);
    this.tweens.add({ targets: panel, alpha: 0, delay: 900, duration: 420, onComplete: () => panel.destroy() });
  }
}
