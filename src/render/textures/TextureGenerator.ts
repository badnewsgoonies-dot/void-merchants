import Phaser from 'phaser';

import { TEX } from '../TextureKeys';

type DrawCallback = (g: Phaser.GameObjects.Graphics) => void;

export class TextureGenerator {
  static generateAll(scene: Phaser.Scene): void {
    this.createTexture(scene, TEX.SHIP_SPARROW, 64, 64, this.drawShipSparrow);
    this.createTexture(scene, TEX.SHIP_HAULER, 64, 64, this.drawShipHauler);
    this.createTexture(scene, TEX.SHIP_CORSAIR, 64, 64, this.drawShipCorsair);
    this.createTexture(scene, TEX.SHIP_TITAN, 64, 64, this.drawShipTitan);

    this.createTexture(scene, TEX.ENEMY_DRONE, 48, 48, this.drawEnemyDrone);
    this.createTexture(scene, TEX.ENEMY_SCOUT, 48, 48, this.drawEnemyScout);
    this.createTexture(scene, TEX.ENEMY_RAIDER, 48, 48, this.drawEnemyRaider);
    this.createTexture(scene, TEX.ENEMY_CAPTAIN, 48, 48, this.drawEnemyCaptain);
    this.createTexture(scene, TEX.ENEMY_BOSS, 48, 48, this.drawEnemyBoss);

    this.createTexture(scene, TEX.SECTOR_TRADING, 32, 32, this.drawSectorTrading);
    this.createTexture(scene, TEX.SECTOR_PIRATE, 32, 32, this.drawSectorPirate);
    this.createTexture(scene, TEX.SECTOR_NEBULA, 32, 32, this.drawSectorNebula);
    this.createTexture(scene, TEX.SECTOR_STATION, 32, 32, this.drawSectorStation);
    this.createTexture(scene, TEX.SECTOR_DERELICT, 32, 32, this.drawSectorDerelict);
    this.createTexture(scene, TEX.SECTOR_ASTEROID, 32, 32, this.drawSectorAsteroid);
    this.createTexture(scene, TEX.SECTOR_VOID, 32, 32, this.drawSectorVoid);
    this.createTexture(scene, TEX.SECTOR_BOSS, 32, 32, this.drawSectorBoss);

    this.createTexture(scene, TEX.BUTTON_NORMAL, 200, 50, this.drawButtonNormal);
    this.createTexture(scene, TEX.BUTTON_HOVER, 200, 50, this.drawButtonHover);
    this.createTexture(scene, TEX.BUTTON_DISABLED, 200, 50, this.drawButtonDisabled);
    this.createTexture(scene, TEX.BAR_HEALTH, 200, 20, (g) => this.drawBar(g, 200, 20, 0xff4444, 0xffaaaa));
    this.createTexture(scene, TEX.BAR_SHIELD, 200, 20, (g) => this.drawBar(g, 200, 20, 0x4488ff, 0xaaddff));
    this.createTexture(scene, TEX.BAR_FUEL, 200, 20, (g) => this.drawBar(g, 200, 20, 0xffaa00, 0xffe070));
    this.createTexture(scene, TEX.ICON_CREDITS, 24, 24, this.drawIconCredits);
    this.createTexture(scene, TEX.ICON_CARGO, 24, 24, this.drawIconCargo);
    this.createTexture(scene, TEX.ICON_FUEL, 24, 24, this.drawIconFuel);
    this.createTexture(scene, TEX.STAR_BG, 2, 2, this.drawStarBg);

    this.createTexture(scene, TEX.COMMODITY_FOOD, 24, 24, this.drawCommodityFood);
    this.createTexture(scene, TEX.COMMODITY_FUEL, 24, 24, this.drawCommodityFuel);
    this.createTexture(scene, TEX.COMMODITY_ORE, 24, 24, this.drawCommodityOre);
    this.createTexture(scene, TEX.COMMODITY_ELECTRONICS, 24, 24, this.drawCommodityElectronics);
    this.createTexture(scene, TEX.COMMODITY_WEAPONS, 24, 24, this.drawCommodityWeapons);
    this.createTexture(scene, TEX.COMMODITY_MEDICINE, 24, 24, this.drawCommodityMedicine);
    this.createTexture(scene, TEX.COMMODITY_LUXURIES, 24, 24, this.drawCommodityLuxuries);
    this.createTexture(scene, TEX.COMMODITY_CONTRABAND, 24, 24, this.drawCommodityContraband);
    this.createTexture(scene, TEX.COMMODITY_ARTIFACTS, 24, 24, this.drawCommodityArtifacts);
    this.createTexture(scene, TEX.COMMODITY_VOID_CRYSTALS, 24, 24, this.drawCommodityVoidCrystals);
  }

  private static createTexture(
    scene: Phaser.Scene,
    key: string,
    width: number,
    height: number,
    draw: DrawCallback
  ): void {
    if (scene.textures.exists(key)) {
      scene.textures.remove(key);
    }
    const g = scene.add.graphics();
    draw(g);
    g.generateTexture(key, width, height);
    g.destroy();
  }

  private static rgb(color: number): Phaser.Display.Color {
    return Phaser.Display.Color.ValueToColor(color);
  }

  private static interpolateColor(start: number, end: number, amount: number): number {
    const s = this.rgb(start);
    const e = this.rgb(end);
    const r = Phaser.Math.Linear(s.red, e.red, amount);
    const g = Phaser.Math.Linear(s.green, e.green, amount);
    const b = Phaser.Math.Linear(s.blue, e.blue, amount);
    return Phaser.Display.Color.GetColor(Math.round(r), Math.round(g), Math.round(b));
  }

  private static drawBar(g: Phaser.GameObjects.Graphics, w: number, h: number, start: number, end: number): void {
    g.clear();
    const segments = 24;
    const bw = w / segments;
    for (let i = 0; i < segments; i++) {
      const amount = i / Math.max(segments - 1, 1);
      g.fillStyle(this.interpolateColor(start, end, amount), 1);
      g.fillRect(i * bw, 0, bw + 1, h);
    }
  }

  private static drawShipSparrow(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0x00ced1, 1);
    g.beginPath();
    g.moveTo(32, 6);
    g.lineTo(10, 54);
    g.lineTo(54, 54);
    g.closePath();
    g.fillPath();
    g.fillStyle(0xffffff, 1);
    g.fillCircle(32, 24, 6);
  }

  private static drawShipHauler(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0xff8c00, 1);
    g.fillRoundedRect(5, 20, 54, 22, 4);
    g.fillStyle(0x404040, 1);
    g.fillRoundedRect(14, 14, 12, 10, 3);
    g.fillRoundedRect(38, 14, 12, 10, 3);
    g.fillRoundedRect(14, 34, 12, 10, 3);
    g.fillRoundedRect(38, 34, 12, 10, 3);
    g.fillStyle(0x222222, 1);
    g.fillRect(28, 16, 8, 20);
    g.lineStyle(2, 0x111111, 0.8);
    g.strokeRoundedRect(8, 18, 46, 16, 3);
  }

  private static drawShipCorsair(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0xdc143c, 1);
    g.beginPath();
    g.moveTo(32, 6);
    g.lineTo(58, 32);
    g.lineTo(32, 54);
    g.lineTo(6, 32);
    g.closePath();
    g.fillPath();
    g.fillStyle(0xffd700, 1);
    g.fillTriangle(12, 32, 32, 20, 8, 32);
    g.fillTriangle(52, 32, 44, 20, 58, 32);
    g.fillTriangle(12, 32, 32, 44, 8, 32);
    g.fillTriangle(52, 32, 44, 44, 58, 32);
  }

  private static drawShipTitan(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0x8b008b, 1);
    g.beginPath();
    g.moveTo(32, 4);
    g.lineTo(58, 20);
    g.lineTo(54, 48);
    g.lineTo(32, 60);
    g.lineTo(8, 48);
    g.lineTo(4, 20);
    g.closePath();
    g.fillPath();
    g.fillStyle(0x4169e1, 1);
    g.fillRect(16, 20, 8, 20);
    g.fillRect(40, 20, 8, 20);
    g.fillRect(27, 30, 10, 16);
    g.fillStyle(0x2f3f9f, 1);
    g.fillCircle(32, 30, 5);
    g.fillStyle(0xeeeeff, 1);
    g.fillRect(20, 26, 6, 3);
    g.fillRect(38, 26, 6, 3);
  }

  private static drawEnemyDrone(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0x8b0000, 1);
    g.fillTriangle(24, 6, 6, 42, 42, 42);
    g.lineStyle(2, 0x550000, 1);
    g.strokeTriangle(24, 6, 6, 42, 42, 42);
  }

  private static drawEnemyScout(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0xff4500, 1);
    g.beginPath();
    g.moveTo(24, 8);
    g.lineTo(44, 24);
    g.lineTo(24, 44);
    g.lineTo(4, 24);
    g.closePath();
    g.fillPath();
    g.fillStyle(0xffa070, 1);
    g.fillTriangle(24, 16, 24, 32, 40, 24);
    g.fillTriangle(24, 16, 24, 32, 8, 24);
  }

  private static drawEnemyRaider(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0xdc143c, 1);
    g.fillTriangle(24, 4, 6, 40, 42, 40);
    g.fillStyle(0x6f6f6f, 1);
    g.fillTriangle(6, 28, 24, 12, 24, 40);
    g.fillTriangle(42, 28, 24, 12, 24, 40);
  }

  private static drawEnemyCaptain(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0x8b008b, 1);
    g.beginPath();
    for (let i = 0; i < 5; i++) {
      const angle = Phaser.Math.DegToRad(i * 72 - 90);
      const x = 24 + Math.cos(angle) * 18;
      const y = 24 + Math.sin(angle) * 18;
      if (i === 0) {
        g.moveTo(x, y);
      } else {
        g.lineTo(x, y);
      }
    }
    g.closePath();
    g.fillPath();
    g.fillStyle(0xff66aa, 1);
    g.fillCircle(24, 24, 7);
  }

  private static drawEnemyBoss(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0xff0000, 1);
    g.beginPath();
    g.moveTo(24, 2);
    g.lineTo(46, 12);
    g.lineTo(46, 36);
    g.lineTo(24, 46);
    g.lineTo(2, 36);
    g.lineTo(2, 12);
    g.closePath();
    g.fillPath();
    g.fillStyle(0xffd700, 1);
    g.fillRect(10, 16, 5, 16);
    g.fillRect(19, 10, 5, 28);
    g.fillRect(28, 10, 5, 28);
    g.fillRect(37, 16, 5, 16);
    g.fillStyle(0x7a0000, 1);
    g.fillCircle(24, 24, 6);
    g.lineStyle(1, 0xffdd55, 0.8);
    g.beginPath();
    g.moveTo(2, 24);
    g.lineTo(46, 24);
    g.strokePath();
  }

  private static drawSectorTrading(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0x32cd32, 1);
    g.fillCircle(16, 16, 12);
    g.lineStyle(2, 0x90ff90, 0.8);
    g.strokeCircle(16, 16, 11);
  }

  private static drawSectorPirate(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0xff0000, 1);
    g.fillCircle(16, 16, 12);
    g.fillStyle(0x111111, 1);
    g.fillCircle(16, 16, 7);
    g.lineStyle(3, 0xffffff, 0.9);
    g.beginPath();
    g.moveTo(8, 8);
    g.lineTo(24, 24);
    g.moveTo(24, 8);
    g.lineTo(8, 24);
    g.strokePath();
  }

  private static drawSectorNebula(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0x9370db, 1);
    g.fillCircle(10, 14, 8);
    g.fillCircle(18, 20, 9);
    g.fillCircle(24, 12, 8);
    g.fillCircle(12, 22, 6);
    g.fillCircle(22, 22, 5);
  }

  private static drawSectorStation(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0x4169e1, 1);
    g.fillRect(6, 8, 20, 16);
    g.fillRect(10, 22, 12, 8);
    g.fillStyle(0x88aaff, 1);
    g.fillRect(14, 4, 4, 4);
    g.fillRect(14, 26, 4, 4);
    g.lineStyle(2, 0x00ced1, 1);
    g.beginPath();
    g.moveTo(16, 2);
    g.lineTo(16, -4);
    g.strokePath();
  }

  private static drawSectorDerelict(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0x2e2e2e, 1);
    g.lineStyle(2, 0x808080, 0.8);
    g.beginPath();
    g.arc(16, 16, 12, -0.2, 2.9, false);
    g.strokePath();
    g.beginPath();
    g.arc(16, 16, 10, 3.4, 6.4, false);
    g.strokePath();
    g.beginPath();
    g.arc(16, 16, 11, 2.2, 5.1, false);
    g.strokePath();
  }

  private static drawSectorAsteroid(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0x8b4513, 1);
    g.beginPath();
    const points = [
      { x: 10, y: 22 },
      { x: 16, y: 8 },
      { x: 24, y: 6 },
      { x: 29, y: 13 },
      { x: 28, y: 20 },
      { x: 30, y: 27 },
      { x: 18, y: 28 },
      { x: 9, y: 22 },
    ];
    g.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      g.lineTo(points[i].x, points[i].y);
    }
    g.closePath();
    g.fillPath();
  }

  private static drawSectorVoid(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0x000000, 1);
    g.fillCircle(16, 16, 12);
    g.lineStyle(2, 0x4b0082, 1);
    g.strokeCircle(16, 16, 12);
    g.strokeCircle(16, 16, 9);
    g.strokeCircle(16, 16, 6);
  }

  private static drawSectorBoss(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0xffd700, 1);
    g.beginPath();
    g.moveTo(16, 4);
    g.lineTo(30, 14);
    g.lineTo(22, 30);
    g.lineTo(10, 30);
    g.lineTo(2, 14);
    g.closePath();
    g.fillPath();
    g.fillStyle(0xb08000, 1);
    g.beginPath();
    g.moveTo(8, 16);
    g.lineTo(16, 8);
    g.lineTo(24, 16);
    g.lineTo(16, 24);
    g.closePath();
    g.fillPath();
    g.lineStyle(2, 0x7a5a00, 0.8);
    g.strokeRect(5, 10, 22, 12);
  }

  private static drawButtonNormal(g: Phaser.GameObjects.Graphics): void {
    g.clear();
    g.fillStyle(0x1a1a3e, 1);
    g.fillRoundedRect(0, 0, 200, 50, 8);
    g.lineStyle(2, 0x00ced1, 1);
    g.strokeRoundedRect(1, 1, 198, 48, 8);
  }

  private static drawButtonHover(g: Phaser.GameObjects.Graphics): void {
    g.clear();
    g.fillStyle(0x2a2a5e, 1);
    g.fillRoundedRect(0, 0, 200, 50, 8);
    g.lineStyle(3, 0x33ffff, 1);
    g.strokeRoundedRect(0, 0, 200, 50, 8);
  }

  private static drawButtonDisabled(g: Phaser.GameObjects.Graphics): void {
    g.clear();
    g.fillStyle(0x333333, 1);
    g.fillRoundedRect(0, 0, 200, 50, 8);
    g.lineStyle(2, 0x666666, 1);
    g.strokeRoundedRect(1, 1, 198, 48, 8);
  }

  private static drawIconCredits(g: Phaser.GameObjects.Graphics): void {
    g.clear();
    g.fillStyle(0xffd700, 1);
    g.fillCircle(12, 12, 9);
    g.lineStyle(1, 0xfff2a0, 1);
    g.strokeCircle(12, 12, 6);
    g.fillStyle(0xe6b800, 1);
    g.fillCircle(12, 12, 3);
  }

  private static drawIconCargo(g: Phaser.GameObjects.Graphics): void {
    g.clear();
    g.fillStyle(0x8b4513, 1);
    g.fillRoundedRect(3, 5, 18, 14, 3);
    g.fillStyle(0xa56d2b, 1);
    g.fillRect(3, 6, 18, 3);
    g.fillRect(8, 3, 3, 4);
    g.fillRect(13, 3, 3, 4);
  }

  private static drawIconFuel(g: Phaser.GameObjects.Graphics): void {
    g.clear();
    g.fillStyle(0xffaa00, 1);
    g.beginPath();
    g.moveTo(12, 2);
    g.lineTo(20, 10);
    g.lineTo(12, 22);
    g.lineTo(4, 14);
    g.closePath();
    g.fillPath();
  }

  private static drawStarBg(g: Phaser.GameObjects.Graphics): void {
    g.clear();
    g.fillStyle(0xffffff, 1);
    g.fillRect(0, 0, 2, 2);
  }

  private static drawCommodityFood(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0x32cd32, 1);
    g.fillCircle(12, 12, 8);
    g.fillStyle(0x00a000, 1);
    g.fillRect(9, 9, 6, 6);
  }

  private static drawCommodityFuel(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0xffaa00, 1);
    g.fillRect(4, 10, 16, 1);
    g.fillRect(6, 8, 4, 12);
    g.fillRect(12, 8, 4, 12);
    g.fillTriangle(12, 6, 16, 12, 8, 12);
  }

  private static drawCommodityOre(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0x8b4513, 1);
    g.beginPath();
    g.moveTo(12, 3);
    g.lineTo(22, 9);
    g.lineTo(18, 20);
    g.lineTo(6, 20);
    g.lineTo(2, 9);
    g.closePath();
    g.fillPath();
  }

  private static drawCommodityElectronics(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0x00ced1, 1);
    g.fillRect(4, 4, 16, 16);
    g.lineStyle(2, 0x44fefe, 1);
    g.beginPath();
    g.moveTo(4, 10);
    g.lineTo(20, 10);
    g.moveTo(12, 4);
    g.lineTo(12, 20);
    g.strokePath();
  }

  private static drawCommodityWeapons(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0xff4040, 1);
    g.fillTriangle(12, 4, 2, 20, 22, 20);
    g.fillStyle(0xffaa00, 1);
    g.fillRect(10, 10, 4, 8);
  }

  private static drawCommodityMedicine(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0xffffff, 1);
    g.fillRect(10, 4, 4, 16);
    g.fillRect(4, 10, 16, 4);
  }

  private static drawCommodityLuxuries(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0xffd700, 1);
    g.beginPath();
    for (let i = 0; i < 5; i++) {
      const angle = Phaser.Math.DegToRad(i * 72 - 90);
      const x = 12 + Math.cos(angle) * 10;
      const y = 12 + Math.sin(angle) * 10;
      if (i === 0) {
        g.moveTo(x, y);
      } else {
        g.lineTo(x, y);
      }
    }
    g.closePath();
    g.fillPath();
  }

  private static drawCommodityContraband(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0x4b0082, 1);
    g.fillCircle(12, 12, 9);
    g.lineStyle(2, 0xd0d0d0, 1);
    g.beginPath();
    g.moveTo(4, 4);
    g.lineTo(20, 20);
    g.moveTo(4, 20);
    g.lineTo(20, 4);
    g.strokePath();
  }

  private static drawCommodityArtifacts(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0x00ced1, 1);
    g.beginPath();
    g.moveTo(12, 3);
    g.lineTo(22, 11);
    g.lineTo(18, 21);
    g.lineTo(6, 21);
    g.lineTo(2, 11);
    g.closePath();
    g.fillPath();
  }

  private static drawCommodityVoidCrystals(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0xaa3cce, 1);
    g.fillTriangle(12, 4, 4, 20, 20, 20);
    g.lineStyle(1, 0xc56cff, 1);
    g.beginPath();
    g.moveTo(12, 4);
    g.lineTo(12, 20);
    g.moveTo(4, 20);
    g.lineTo(20, 12);
    g.moveTo(20, 20);
    g.lineTo(12, 12);
    g.strokePath();
  }
}
