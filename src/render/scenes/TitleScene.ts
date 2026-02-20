import Phaser from 'phaser';

import { DifficultyLevel, ShipDef } from '@shared/types';
import { SHIPS } from '../../content/ships';
import { TEX } from '../TextureKeys';

interface ShipOption {
  id: string;
  texture: string;
  name: string;
  baseSpeed: number;
  baseCargo: number;
  baseShield: number;
}

interface TitleSceneData {
  saveExists?: boolean;
  shipId?: string;
  difficulty?: DifficultyLevel;
}

export class TitleScene extends Phaser.Scene {
  private selectedShipId = 'ship_sparrow';
  private selectedDifficulty: DifficultyLevel = DifficultyLevel.Normal;
  private saveExists = false;

  private shipCards: Phaser.GameObjects.Container[] = [];
  private starfield!: Phaser.GameObjects.TileSprite;
  private promptText!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'TitleScene' });
  }

  create(data?: TitleSceneData): void {
    const width = this.scale.width;
    const height = this.scale.height;
    const sceneData = data ?? (this.scene.settings.data as TitleSceneData | undefined);
    const requestedShipId = sceneData?.shipId;

    this.saveExists = !!sceneData?.saveExists;
    this.selectedShipId =
      requestedShipId && SHIPS.some((ship) => ship.id === requestedShipId)
        ? requestedShipId
        : 'ship_sparrow';
    this.selectedDifficulty = sceneData?.difficulty ?? DifficultyLevel.Normal;

    this.cameras.main.setBackgroundColor(0x0a0a1a);

    this.starfield = this.add
      .tileSprite(0, 0, width, height, TEX.STARFIELD_BG)
      .setOrigin(0)
      .setDisplaySize(width, height);

    const title = this.add
      .text(width / 2, 92, 'VOID MERCHANTS', {
        fontFamily: 'monospace',
        fontSize: '76px',
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: title,
      alpha: { from: 0.65, to: 1 },
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.add
      .text(width / 2, 170, 'A Space Trading Roguelike', {
        fontFamily: 'monospace',
        fontSize: '24px',
        color: '#b6d9ff',
      })
      .setOrigin(0.5);

    this.createShipSelection(width / 2, 300);
    this.createDifficultyBar(width / 2, 520);
    this.createButtons(width / 2, 620);

    this.promptText = this.add
      .text(width / 2, height - 40, 'Press any key to start', {
        fontFamily: 'monospace',
        fontSize: '26px',
        color: '#66ffff',
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: this.promptText,
      alpha: { from: 0.25, to: 1 },
      yoyo: true,
      repeat: -1,
      duration: 900,
    });

    this.add
      .text(width - 16, height - 18, 'v1.0', {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: '#8ba0d8',
      })
      .setOrigin(1, 1);

    this.input.keyboard?.once('keydown', () => this.emitStart());
  }

  update(): void {
    this.starfield.tilePositionY -= 0.12;
    this.starfield.tilePositionX += 0.07;
  }

  private createShipSelection(cx: number, y: number): void {
    const shipTextureMap: Record<ShipDef['id'], string> = {
      ship_sparrow: TEX.SHIP_SPARROW,
      ship_hauler: TEX.SHIP_HAULER,
      ship_corsair: TEX.SHIP_CORSAIR,
      ship_titan: TEX.SHIP_TITAN,
    };

    const options: ShipOption[] = [
      'ship_sparrow',
      'ship_hauler',
      'ship_corsair',
      'ship_titan',
    ]
      .map((id): ShipOption | null => {
        const ship = SHIPS.find((entry) => entry.id === id);
        if (!ship) return null;
        const texture = shipTextureMap[ship.id] as string | undefined;
        if (!texture) return null;
        return {
          id: ship.id,
          texture,
          name: ship.name,
          baseSpeed: ship.baseSpeed,
          baseCargo: ship.baseCargo,
          baseShield: ship.baseShield,
        };
      })
      .filter((ship): ship is ShipOption => ship !== null);

    this.add
      .text(cx, y - 48, 'SELECT SHIP', {
        fontFamily: 'monospace',
        fontSize: '24px',
        color: '#88bbee',
      })
      .setOrigin(0.5);

    this.shipCards.forEach((card) => card.destroy(true));
    this.shipCards = [];
    const gap = 150;
    const startX = cx - ((options.length - 1) * gap) / 2;

    options.forEach((ship, index) => {
      const cardX = startX + gap * index;
      const card = this.add.container(cardX, y + 16);
      const frame = this.add.rectangle(0, 0, 116, 150, 0x1a1f39, 0.8);
      frame.setStrokeStyle(2, this.isSelectedShip(ship.id) ? 0x00ffff : 0x334466);
      const sprite = this.add.image(0, -22, ship.texture).setScale(0.9);
      const name = this.add
        .text(0, 18, ship.name, { fontFamily: 'monospace', fontSize: '16px', color: '#ffffff' })
        .setOrigin(0.5);
      const stat = this.add
        .text(
          0,
          44,
          `SPD ${ship.baseSpeed}  CARGO ${ship.baseCargo}  SHIELD ${ship.baseShield}`,
          { fontFamily: 'monospace', fontSize: '12px', color: '#a7a7a7', align: 'center' }
        )
        .setOrigin(0.5);

      frame.setInteractive(new Phaser.Geom.Rectangle(-58, -75, 116, 150), Phaser.Geom.Rectangle.Contains);
      frame.on('pointerdown', () => this.selectShip(ship.id));
      frame.on('pointerover', () => {
        if (this.isSelectedShip(ship.id)) return;
        frame.setStrokeStyle(2, 0x00ced1);
      });
      frame.on('pointerout', () => {
        frame.setStrokeStyle(2, this.isSelectedShip(ship.id) ? 0x00ffff : 0x334466);
      });

      card.add([frame, sprite, name, stat]);
      card.setSize(116, 150);
      card.setData('shipId', ship.id);
      this.shipCards.push(card);
      this.add.existing(card);
      this.refreshShipCard(ship.id);
    });
  }

  private createDifficultyBar(cx: number, y: number): void {
    const options = [
      DifficultyLevel.Easy,
      DifficultyLevel.Normal,
      DifficultyLevel.Hard,
      DifficultyLevel.Void,
    ];
    this.add
      .text(cx, y - 40, 'DIFFICULTY', {
        fontFamily: 'monospace',
        fontSize: '24px',
        color: '#88bbee',
      })
      .setOrigin(0.5);

    const width = 210;
    const gap = 8;
    const total = options.length;
    const start = cx - ((total * width + (total - 1) * gap) / 2) + width / 2;

    options.forEach((diff, index) => {
      const buttonX = start + index * (width + gap);
      const isActive = this.selectedDifficulty === diff;
      const bg = this.add.image(buttonX, y, isActive ? TEX.BUTTON_HOVER : TEX.BUTTON_NORMAL);
      const label = this.add.text(buttonX, y, diff.toUpperCase(), {
        fontFamily: 'monospace',
        fontSize: '20px',
        color: '#ffffff',
      });
      label.setOrigin(0.5);
      bg.setInteractive();
      bg.on('pointerdown', () => this.selectDifficulty(diff));
      bg.on('pointerover', () => {
        bg.setTexture(TEX.BUTTON_HOVER);
        label.setColor('#ffffff');
      });
      bg.on('pointerout', () => {
        bg.setTexture(this.selectedDifficulty === diff ? TEX.BUTTON_HOVER : TEX.BUTTON_NORMAL);
      });
    });
  }

  private createButtons(cx: number, y: number): void {
    const newGame = this.createTextButton(cx, y, 'New Game', () => this.emitStart());
    newGame.on('pointerover', () => newGame.setTexture(TEX.BUTTON_HOVER));
    newGame.on('pointerout', () => newGame.setTexture(TEX.BUTTON_NORMAL));

    if (this.saveExists) {
      const continueBtn = this.createTextButton(cx, y + 72, 'Continue', () => {
        this.events.emit('continueGame');
      });
      continueBtn.on('pointerover', () => continueBtn.setTexture(TEX.BUTTON_HOVER));
      continueBtn.on('pointerout', () => continueBtn.setTexture(TEX.BUTTON_NORMAL));
    }

    const settingsBtn = this.createTextButton(cx, y + (this.saveExists ? 144 : 72), 'Settings', () => {
      this.events.emit('openSettings');
    });
    settingsBtn.on('pointerover', () => settingsBtn.setTexture(TEX.BUTTON_HOVER));
    settingsBtn.on('pointerout', () => settingsBtn.setTexture(TEX.BUTTON_NORMAL));
  }

  private createTextButton(x: number, y: number, text: string, onClick: () => void): Phaser.GameObjects.Image {
    const button = this.add.image(x, y, TEX.BUTTON_NORMAL).setInteractive();
    const label = this.add
      .text(x, y, text, {
        fontFamily: 'monospace',
        fontSize: '24px',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    label.setDepth(button.depth + 1);
    button.on('pointerdown', onClick);
    button.on('pointerup', () => button.setScale(0.98));
    return button;
  }

  private selectShip(id: string): void {
    this.selectedShipId = id;
    this.refreshShipCards();
  }

  private selectDifficulty(level: DifficultyLevel): void {
    this.selectedDifficulty = level;
    this.createDifficultyBar(this.scale.width / 2, 520);
  }

  private isSelectedShip(id: string): boolean {
    return this.selectedShipId === id;
  }

  private refreshShipCards(): void {
    this.shipCards.forEach((card) => {
      card.iterate((child: Phaser.GameObjects.GameObject) => {
        if (child instanceof Phaser.GameObjects.Rectangle) {
          const isSelected = card.getData('shipId') === this.selectedShipId;
          child.setStrokeStyle(2, isSelected ? 0x00ffff : 0x334466);
        }
      });
    });
  }

  private refreshShipCard(shipId: string): void {
    const card = this.shipCards.find((item) => item.getData('shipId') === shipId);
    if (!card) return;
    const frame = card.getAt(0);
    if (frame instanceof Phaser.GameObjects.Rectangle) {
      frame.setStrokeStyle(2, shipId === this.selectedShipId ? 0x00ffff : 0x334466);
    }
    card.setData('shipId', shipId);
  }

  private emitStart(): void {
    this.events.emit('startGame', {
      shipId: this.selectedShipId,
      difficulty: this.selectedDifficulty,
    });
  }
}
