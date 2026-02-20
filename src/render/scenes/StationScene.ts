import Phaser from 'phaser';

import { CommodityDef, CommodityId, GameState, Market, Quest, ShipModule } from '@shared/types';
import { TEX } from '../TextureKeys';

interface StationSceneData {
  state?: GameState;
  market?: Market;
  availableModules?: ShipModule[];
  commodityDefs?: CommodityDef[];
  quests?: Quest[];
  repairCostPerHp?: number;
  fuelCostPerUnit?: number;
}

export class StationScene extends Phaser.Scene {
  private state?: GameState;
  private market?: Market;
  private availableModules: ShipModule[] = [];
  private commodityDefs: CommodityDef[] = [];
  private quests: Quest[] = [];
  private repairCostPerHp = 12;
  private fuelCostPerUnit = 4;

  private commodityQty = new Map<string, number>();
  private qtyTextByCommodity = new Map<string, Phaser.GameObjects.Text>();
  private activeTab: 'Trade' | 'Equipment' | 'Quests' = 'Trade';
  private tradeTab!: Phaser.GameObjects.Container;
  private equipTab!: Phaser.GameObjects.Container;
  private questTab!: Phaser.GameObjects.Container;
  private tabButtons = new Map<'Trade' | 'Equipment' | 'Quests', Phaser.GameObjects.Image>();
  private tooltipText?: Phaser.GameObjects.Text;
  private statsContainer!: Phaser.GameObjects.Container;

  constructor() {
    super({ key: 'StationScene' });
  }

  create(data?: StationSceneData): void {
    const sceneData = data ?? (this.scene.settings.data as StationSceneData | undefined);
    this.state = sceneData?.state;
    const market = sceneData?.market ?? this.state?.currentMarket;
    this.market = market ?? undefined;
    this.availableModules = sceneData?.availableModules ?? [];
    this.commodityDefs = sceneData?.commodityDefs ?? [];
    this.quests = sceneData?.quests ?? this.state?.player.activeQuests ?? [];
    this.repairCostPerHp = sceneData?.repairCostPerHp ?? 12;
    this.fuelCostPerUnit = sceneData?.fuelCostPerUnit ?? 4;

    this.cameras.main.setBackgroundColor(0x060a18);
    this.add.image(0, 0, TEX.STARFIELD_BG).setDisplaySize(this.scale.width, this.scale.height).setOrigin(0);

    this.createHeader();
    this.createTabs();
    this.createTradeTab();
    this.createEquipmentTab();
    this.createQuestTab();
    this.createBottomBars();
    this.updateTabVisibility();
    this.updateTabButtonVisuals();
  }

  private createHeader(): void {
    this.add
      .rectangle(0, 0, this.scale.width, 52, 0x0f1736, 0.9)
      .setOrigin(0)
      .setDepth(2);
    this.add
      .text(18, 16, 'STATION', {
        fontFamily: 'monospace',
        fontSize: '28px',
        color: '#ffffff',
      })
      .setDepth(3);
    this.add
      .text(this.scale.width - 18, 16, 'Market & Repairs', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#97b6dd',
      })
      .setOrigin(1, 0)
      .setDepth(3);
  }

  private createTabs(): void {
    const tabY = 72;
    const width = 176;
    const spacing = 16;
    const startX = 18;
    const names: Array<'Trade' | 'Equipment' | 'Quests'> = ['Trade', 'Equipment', 'Quests'];
    names.forEach((name, index) => {
      const x = startX + index * (width + spacing);
      const btnBg = this.add.image(x + 88, tabY, TEX.BUTTON_NORMAL).setInteractive();
      const label = this.add.text(x + 88, tabY, name, {
        fontFamily: 'monospace',
        fontSize: '20px',
        color: '#ffffff',
      });
      label.setOrigin(0.5);
      btnBg.on('pointerdown', () => this.switchTab(name));
      btnBg.on('pointerover', () => {
        if (this.activeTab !== name) {
          btnBg.setTexture(TEX.BUTTON_HOVER);
        }
        label.setColor('#ffffff');
      });
      btnBg.on('pointerout', () => {
        this.updateSingleTabButton(name);
      });
      this.tabButtons.set(name, btnBg);
    });
  }

  private createTradeTab(): void {
    const leftWidth = this.scale.width * 0.64;
    this.tradeTab = this.add.container(0, 108);

    const title = this.add
      .text(24, 0, 'MARKET LISTINGS', {
        fontFamily: 'monospace',
        fontSize: '22px',
        color: '#7dd6ff',
      });
    this.tradeTab.add(title);

    const list = this.market?.listings ?? [];
    const rowHeight = 86;
    list.forEach((listing, index) => {
      const commodity = this.getCommodityDef(listing.commodityId);
      const rowY = index * rowHeight + 52;
      const background = this.add
        .rectangle(20, rowY, leftWidth - 40, 70, 0x0b1538, 0.82)
        .setOrigin(0);
      background.setStrokeStyle(1, 0x2a3b65, 0.95);

      const icon = this.add
        .image(46, rowY + 35, this.commodityTextureKey(listing.commodityId))
        .setScale(1.5)
        .setOrigin(0.5);

      this.tradeTab.add(background);
      this.tradeTab.add(icon);

      const desc = `${commodity?.name ?? listing.commodityId.toUpperCase()}  ${
        commodity?.description ?? ''
      }`;
      const names = this.add
        .text(76, rowY + 12, desc, {
          fontFamily: 'monospace',
          fontSize: '13px',
          color: '#d0dbf8',
        })
        .setWordWrapWidth(240);
      const stock = this.add.text(76, rowY + 31, `Stock: ${listing.stock}`, {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#b0bbde',
      });
      const buy = this.add.text(76, rowY + 50, `Buy: ${listing.buyPrice}`, {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#8af7a8',
      });
      const sell = this.add.text(190, rowY + 50, `Sell: ${listing.sellPrice}`, {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: listing.sellPrice >= listing.buyPrice ? '#6bff6b' : '#ff7373',
      });
      const profit = listing.sellPrice - listing.buyPrice;
      const delta = this.add.text(304, rowY + 31, `${profit >= 0 ? '+' : ''}${profit}`, {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: profit >= 0 ? '#7aff7a' : '#ff6f6f',
      });

      this.tradeTab.add([names, stock, buy, sell, delta]);

      const row = `${listing.commodityId}`;
      const currentQty = this.getQuantity(row);
      const qtyTxt = this.add
        .text(470, rowY + 36, `x${currentQty}`, {
          fontFamily: 'monospace',
          fontSize: '14px',
          color: '#ffffff',
        })
        .setOrigin(0.5);
      this.qtyTextByCommodity.set(row, qtyTxt);
      this.commodityQty.set(row, currentQty);

      const b1 = this.makeQtyButton(505, rowY + 24, '+1', () => this.adjustQuantity(row, 1));
      const b2 = this.makeQtyButton(563, rowY + 24, '+5', () => this.adjustQuantity(row, 5));
      const b3 = this.makeQtyButton(621, rowY + 24, 'Max', () => this.adjustQuantity(row, listing.stock, true));
      const buyBtn = this.makeActionButton(505, rowY + 58, 'Buy', 0x00ff88, () =>
        this.events.emit('buy', { commodityId: listing.commodityId, quantity: this.getQuantity(row) })
      );
      const sellBtn = this.makeActionButton(620, rowY + 58, 'Sell', 0xffaa44, () =>
        this.events.emit('sell', { commodityId: listing.commodityId, quantity: this.getQuantity(row) })
      );

      [b1, b2, b3, buyBtn, sellBtn, qtyTxt].forEach((obj) => {
        this.tradeTab.add(obj as Phaser.GameObjects.GameObject);
      });

      const rowBox = this.add.zone(20, rowY, leftWidth - 40, 70).setOrigin(0);
      rowBox.setInteractive();
      rowBox.on('pointerover', () => {
        const averagePurchase = listing.buyPrice - listing.sellPrice;
        const color = profit >= 0 ? '#66ff77' : '#ff6f70';
        this.showTooltip(
          `${commodity?.name ?? row}: Profit per unit ${profit >= 0 ? '+' : '-'}${Math.abs(averagePurchase)} at this port`,
          rowBox,
          color
        );
      });
      rowBox.on('pointerout', () => this.hideTooltip());
      this.tradeTab.add(rowBox);
    });
    this.createCargoPanel(leftWidth);

    this.tradeTab.setScrollFactor(0);
  }

  private createCargoPanel(leftWidth: number): void {
    const player = this.state?.player;
    if (!player) return;

    const panelX = leftWidth + 24;
    const panelW = this.scale.width - panelX - 16;
    const panelH = this.scale.height - 236;
    const panel = this.add.rectangle(panelX, 0, panelW, panelH, 0x08122f, 0.86).setOrigin(0);
    panel.setStrokeStyle(1, 0x284878, 0.95);
    const title = this.add
      .text(panelX + 10, 8, 'CARGO HOLD', {
        fontFamily: 'monospace',
        fontSize: '22px',
        color: '#7dd6ff',
      });
    this.tradeTab.add([panel, title]);

    const cargo = player.cargo;
    if (!cargo.length) {
      const empty = this.add.text(panelX + 12, 52, 'Cargo hold empty', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#9ab4d8',
      });
      this.tradeTab.add(empty);
      return;
    }

    cargo.forEach((item, index) => {
      const rowY = 52 + index * 44;
      if (rowY + 34 > panelH - 12) return;
      const icon = this.add
        .image(panelX + 20, rowY + 16, this.commodityTextureKey(item.commodityId))
        .setScale(1.1)
        .setOrigin(0.5);
      const name = this.add
        .text(panelX + 42, rowY + 8, `${this.commodityLabel(item.commodityId)} x${item.quantity}`, {
          fontFamily: 'monospace',
          fontSize: '13px',
          color: '#d5e3ff',
        })
        .setOrigin(0, 0);
      const purchased = this.add
        .text(panelX + 42, rowY + 24, `Bought at ${item.purchasePrice}c`, {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: '#88a1c7',
        });
      this.tradeTab.add([icon, name, purchased]);
    });
  }

  private createEquipmentTab(): void {
    this.equipTab = this.add.container(0, 108);
    const left = 24;
    const y = 20;

    this.add
      .text(left, y, 'INSTALLED MODULES', { fontFamily: 'monospace', fontSize: '22px', color: '#7dd6ff' })
      .setOrigin(0, 0);

    const moduleRowsY = y + 36;
    (this.state?.player?.ship.modules ?? []).forEach((module, idx) => {
      const rowY = moduleRowsY + idx * 44;
      const text = module ? `${module.name}  [${module.slot}] T${module.tier}` : 'Empty Slot';
      const slot = this.add.text(left, rowY, text, {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: module ? '#b8d1ff' : '#666666',
      });
      this.equipTab.add(slot);
    });

    this.add
      .text(this.scale.width * 0.52, y, 'AVAILABLE MODULES', {
        fontFamily: 'monospace',
        fontSize: '22px',
        color: '#7dd6ff',
      });
    this.availableModules.forEach((module, idx) => {
      const rowY = moduleRowsY + idx * 44;
      const bg = this.add
        .rectangle(this.scale.width * 0.52, rowY, this.scale.width * 0.46 - 34, 34, 0x0b1538, 0.88)
        .setOrigin(0);
      bg.setStrokeStyle(1, 0x22335a, 0.9);
      const label = this.add.text(this.scale.width * 0.52 + 10, rowY + 7, `${module.name} (${module.slot})`, {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#d6e5ff',
      });
      const cost = this.add.text(this.scale.width * 0.52 + 280, rowY + 7, `${module.cost}C`, {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#ffdc66',
      });
      const buyButton = this.makeSmallAction(this.scale.width * 0.52 + 360, rowY + 8, 'Buy', () => {
        const moduleSlots = this.state?.player?.ship.def.moduleSlots ?? [];
        const slotIndex = moduleSlots.findIndex(
          (slot, index) => slot === module.slot && !this.state?.player?.ship.modules[index],
        );
        this.events.emit('equip', {
          module,
          slotIndex,
        });
      });

      this.equipTab.add([bg, label, cost, buyButton]);
    });

    const shipY = moduleRowsY + 270;
    this.add
      .text(left, shipY, 'SHIP MAINTENANCE', {
        fontFamily: 'monospace',
        fontSize: '20px',
        color: '#7dd6ff',
      })
      .setOrigin(0);

    const player = this.state?.player;
    if (player) {
      const missingHull = Math.max(player.ship.maxHull - player.ship.currentHull, 0);
      const missingFuel = Math.max(player.fuelMax - player.fuelCurrent, 0);
      const repairCost = missingHull * this.repairCostPerHp;
      const refuelCost = missingFuel * this.fuelCostPerUnit;
      this.equipTab.add(this.makeRectButton(left + 160, shipY + 20, 'Repair', repairCost, 0, () =>
        this.events.emit('repair', { amount: missingHull, cost: repairCost })
      ));
      this.equipTab.add(this.makeRectButton(left + 300, shipY + 20, 'Refuel', refuelCost, 0, () =>
        this.events.emit('refuel', { amount: missingFuel, cost: refuelCost })
      ));
    }

    this.statsContainer = this.add.container(0, 0);
  }

  private createQuestTab(): void {
    this.questTab = this.add.container(0, 108);
    this.add
      .text(26, 0, 'QUEST BOARD', {
        fontFamily: 'monospace',
        fontSize: '24px',
        color: '#7dd6ff',
      });
    const quests = this.quests;
    quests.forEach((quest, idx) => {
      const y = 50 + idx * 96;
      const bg = this.add
        .rectangle(24, y, this.scale.width - 48, 80, 0x0b1439, 0.82)
        .setOrigin(0);
      bg.setStrokeStyle(1, 0x2d3d67, 1);
      const title = this.add.text(40, y + 8, quest.title, {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: '#e7f5ff',
      });
      const body = this.add.text(40, y + 34, quest.description, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#b1c0e5',
      });
      const reward = this.add.text(this.scale.width - 180, y + 40, `Reward: ${quest.rewardCredits}`, {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#ffd966',
      });
      const accept = this.makeSmallAction(this.scale.width - 90, y + 40, quest.completed ? 'DONE' : 'Accept', () =>
        this.events.emit('acceptQuest', { questId: quest.id })
      );
      if (quest.completed) {
        accept.setVisible(false);
      }
      this.questTab.add([bg, title, body, reward, accept]);
    });
  }

  private createBottomBars(): void {
    const player = this.state?.player;
    if (!player) return;

    const y = this.scale.height - 118;
    this.add
      .rectangle(0, y, this.scale.width, 118, 0x0a1638, 0.92)
      .setOrigin(0)
      .setDepth(9);

    this.add
      .text(18, y + 10, `Credits: ${player.credits}`, {
        fontFamily: 'monospace',
        fontSize: '20px',
        color: '#ffee6a',
      })
      .setDepth(10);

    const barWidth = 380;
    const used = player.ship.cargoUsed;
    const max = player.ship.cargoCapacity;
    this.add
      .text(18, y + 48, `Cargo Space: ${used}/${max}`, {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#b5cdf3',
      })
      .setDepth(10);
    const bg = this.add.rectangle(146, y + 72, barWidth, 16, 0x061124, 0.95).setOrigin(0, 0.5);
    const fill = this.add
      .rectangle(146, y + 72, barWidth * (max ? used / max : 0), 14, 0x00ced1, 1)
      .setOrigin(0, 0.5);
    bg.setDepth(10);
    fill.setDepth(10);

    const departBtn = this.add
      .image(this.scale.width - 150, y + 58, TEX.BUTTON_NORMAL)
      .setScale(1.08)
      .setInteractive();
    const departLabel = this.add
      .text(this.scale.width - 150, y + 58, 'DEPART', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    departBtn.setDepth(12);
    departLabel.setDepth(13);

    departBtn.on('pointerover', () => departBtn.setTexture(TEX.BUTTON_HOVER));
    departBtn.on('pointerout', () => departBtn.setTexture(TEX.BUTTON_NORMAL));
    departBtn.on('pointerdown', () => {
      this.events.emit('depart');
      this.scene.start('SectorMapScene');
    });
  }

  private makeQtyButton(x: number, y: number, label: string, cb: () => void): Phaser.GameObjects.Image {
    const bg = this.add.image(x, y, TEX.BUTTON_NORMAL).setScale(0.35, 0.7).setInteractive();
    const text = this.add
      .text(x, y, label, {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    bg.on('pointerdown', cb);
    bg.setData('label', label);
    return bg;
  }

  private makeActionButton(x: number, y: number, label: string, color: number, cb: () => void): Phaser.GameObjects.Image {
    const bg = this.add.image(x, y, TEX.BUTTON_NORMAL).setScale(0.42, 0.55).setInteractive();
    bg.setTint(color);
    this.add
      .text(x, y, label, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    bg.on('pointerdown', cb);
    return bg;
  }

  private makeSmallAction(x: number, y: number, label: string, cb: () => void): Phaser.GameObjects.Image {
    const btn = this.add.image(x, y, TEX.BUTTON_NORMAL).setScale(0.35).setInteractive();
    this.add
      .text(x, y, label, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    btn.on('pointerdown', cb);
    return btn;
  }

  private makeRectButton(x: number, y: number, label: string, cost: number, _yOffset: number, cb: () => void): Phaser.GameObjects.Container {
    const labelText = `${label} (${cost})`;
    const btn = this.add.image(x, y, TEX.BUTTON_NORMAL).setScale(0.45, 0.65).setInteractive();
    this.add
      .text(x, y, labelText, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    const container = this.add.container(x, y, [btn]);
    btn.on('pointerdown', cb);
    return container;
  }

  private adjustQuantity(commodityId: string, amount: number, asMax = false): void {
    const current = this.getQuantity(commodityId);
    const listing = this.market?.listings.find((entry) => entry.commodityId === commodityId);
    const max = listing?.stock ?? 0;
    if (asMax) {
      this.commodityQty.set(commodityId, max);
    } else {
      this.commodityQty.set(commodityId, Math.min(max, Math.max(0, current + amount)));
    }
    this.updateQtyText(commodityId);
  }

  private updateQtyText(commodityId: string): void {
    const text = this.qtyTextByCommodity.get(commodityId);
    if (!text) return;
    text.setText(`x${this.getQuantity(commodityId)}`);
  }

  private getQuantity(commodityId: string): number {
    return this.commodityQty.get(commodityId) ?? 0;
  }

  private getCommodityDef(id: CommodityId | string): CommodityDef | undefined {
    return this.commodityDefs.find((commodity) => commodity.id === id) ?? undefined;
  }

  private commodityTextureKey(id: CommodityId | string): string {
    switch (id) {
      case CommodityId.Food:
        return TEX.COMMODITY_FOOD;
      case CommodityId.Fuel:
        return TEX.COMMODITY_FUEL;
      case CommodityId.Ore:
        return TEX.COMMODITY_ORE;
      case CommodityId.Electronics:
        return TEX.COMMODITY_ELECTRONICS;
      case CommodityId.Weapons:
        return TEX.COMMODITY_WEAPONS;
      case CommodityId.Medicine:
        return TEX.COMMODITY_MEDICINE;
      case CommodityId.Luxuries:
        return TEX.COMMODITY_LUXURIES;
      case CommodityId.Contraband:
        return TEX.COMMODITY_CONTRABAND;
      case CommodityId.Artifacts:
        return TEX.COMMODITY_ARTIFACTS;
      case CommodityId.VoidCrystals:
        return TEX.COMMODITY_VOID_CRYSTALS;
      default:
        return TEX.ICON_CARGO;
    }
  }

  private switchTab(tab: 'Trade' | 'Equipment' | 'Quests'): void {
    if (this.activeTab === tab) return;
    const prev = this.activeTab;
    this.activeTab = tab;
    this.updateTabVisibility();

    const prevPanel = this.getPanel(prev);
    const nextPanel = this.getPanel(tab);
    if (prevPanel) {
      prevPanel.setVisible(false);
    }
    if (nextPanel) {
      nextPanel.setAlpha(0);
      nextPanel.setVisible(true);
      this.tweens.add({
        targets: nextPanel,
        alpha: { from: 0, to: 1 },
        duration: 180,
        ease: 'Linear',
      });
    }
    this.updateTabButtonVisuals();
  }

  private updateTabVisibility(): void {
    this.tradeTab?.setVisible(this.activeTab === 'Trade');
    this.equipTab?.setVisible(this.activeTab === 'Equipment');
    this.questTab?.setVisible(this.activeTab === 'Quests');
  }

  private updateTabButtonVisuals(): void {
    this.updateSingleTabButton('Trade');
    this.updateSingleTabButton('Equipment');
    this.updateSingleTabButton('Quests');
  }

  private updateSingleTabButton(tab: 'Trade' | 'Equipment' | 'Quests'): void {
    const button = this.tabButtons.get(tab);
    if (!button) return;
    button.setTexture(tab === this.activeTab ? TEX.BUTTON_HOVER : TEX.BUTTON_NORMAL);
  }

  private getPanel(tab: 'Trade' | 'Equipment' | 'Quests'): Phaser.GameObjects.Container {
    switch (tab) {
      case 'Trade':
        return this.tradeTab;
      case 'Equipment':
        return this.equipTab;
      case 'Quests':
        return this.questTab;
    }
  }

  private commodityLabel(id: CommodityId | string): string {
    const item = this.getCommodityDef(id);
    const label = item?.name ?? String(id).replace('_', ' ');
    return `${label[0].toUpperCase()}${label.slice(1)}`;
  }

  private showTooltip(text: string, source: Phaser.GameObjects.GameObject, color: string): void {
    if (!this.tooltipText) {
      this.tooltipText = this.add
        .text(this.input.mousePointer.x + 14, this.input.mousePointer.y + 14, '', {
          fontFamily: 'monospace',
          fontSize: '12px',
          color,
          backgroundColor: '#101a2f',
          padding: { x: 8, y: 6 },
        })
        .setDepth(100);
    }
    this.tooltipText.setText(text);
    const positionedSource = source as unknown as Phaser.GameObjects.Components.Transform;
    this.tooltipText.setPosition(positionedSource.x + 80, positionedSource.y);
    this.tooltipText.setColor(color);
    this.tooltipText.setVisible(true);
  }

  private hideTooltip(): void {
    if (this.tooltipText) {
      this.tooltipText.setVisible(false);
    }
  }
}
