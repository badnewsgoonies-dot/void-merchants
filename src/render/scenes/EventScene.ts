import Phaser from 'phaser';

import { EventChoice, EventOutcome, EventRequirement, GameEvent, GameState, CommodityId } from '@shared/types';
import { TEX } from '../TextureKeys';

interface EventSceneData {
  event?: GameEvent;
  state?: GameState;
}

export class EventScene extends Phaser.Scene {
  private gameEvent?: GameEvent;
  private state?: GameState;
  private typeText?: Phaser.GameObjects.Text;
  private titleText?: Phaser.GameObjects.Text;
  private descText?: Phaser.GameObjects.Text;
  private outcomeText?: Phaser.GameObjects.Text;
  private choicesContainer?: Phaser.GameObjects.Container;
  private revealInProgress = false;
  private typingIndex = 0;
  private fullDescription = '';

  constructor() {
    super({ key: 'EventScene' });
  }

  create(data?: EventSceneData): void {
    const sceneData = data ?? (this.scene.settings.data as EventSceneData | undefined);
    this.gameEvent = sceneData?.event;
    this.state = sceneData?.state;

    this.cameras.main.setBackgroundColor(0x03050f);
    this.add.rectangle(0, 0, this.scale.width, this.scale.height, 0x000000, 0.64).setOrigin(0);
    this.createEventCard();
  }

  private createEventCard(): void {
    const panelW = this.scale.width * 0.84;
    const panelH = this.scale.height * 0.88;
    const x = this.scale.width * 0.08;
    const y = this.scale.height * 0.06;
    const card = this.add.rectangle(x, y, panelW, panelH, 0x0f1734, 0.94).setOrigin(0).setDepth(1);
    card.setStrokeStyle(2, 0x3860aa, 0.95);

    const eventTitle = this.gameEvent?.title ?? 'Unknown Event';
    const icon = this.iconForCategory(this.gameEvent?.category);
    this.add.image(x + 30, y + 38, icon).setScale(1.25).setOrigin(0);
    this.titleText = this.add.text(x + 78, y + 24, eventTitle, {
      fontFamily: 'monospace',
      fontSize: '28px',
      color: '#ffffff',
    });
    this.typeText = this.add.text(x + 84, y + 56, `${this.gameEvent?.category ?? 'event'}`, {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#9ec2f8',
    });

    this.descText = this.add.text(x + 24, y + 92, '', {
      fontFamily: 'monospace',
      fontSize: '22px',
      color: '#d8e5ff',
      align: 'left',
      wordWrap: { width: panelW - 48 },
    });
    this.fullDescription = this.gameEvent?.description ?? 'No details available.';
    this.typeDescription();

    this.choicesContainer = this.add.container(0, 0).setDepth(3);
    const choices = this.gameEvent?.choices ?? [];
    this.createChoiceButtons(choices, x + 24, y + 220);

    if (this.input.keyboard) {
      this.input.keyboard.on('keydown-ENTER', () => {
        if (!this.revealInProgress) this.showDummyChoice();
      });
    }
  }

  private typeDescription(): void {
    if (!this.descText) return;
    this.descText.setText('');
    this.typingIndex = 0;
    this.time.addEvent({
      delay: 18,
      repeat: this.fullDescription.length,
      callback: () => {
        this.descText?.setText(this.fullDescription.slice(0, this.typingIndex));
        this.typingIndex += 1;
      },
    });
  }

  private createChoiceButtons(choices: EventChoice[], startX: number, startY: number): void {
    choices.slice(0, 4).forEach((choice, index) => {
      const y = startY + index * 90;
      const reqMet = this.requirementsMet(choice.requirement);
      const btn = this.add
        .image(startX + 96, y, reqMet ? TEX.BUTTON_NORMAL : TEX.BUTTON_DISABLED)
        .setScale(0.76, 0.75)
        .setInteractive();
      const label = this.add.text(startX + 96, y, choice.text, {
        fontFamily: 'monospace',
        fontSize: '19px',
        color: '#ffffff',
      });
      label.setOrigin(0.5);

      if (!reqMet && choice.requirement) {
        const req = this.formatRequirement(choice.requirement);
        const warning = this.add.text(startX + 340, y + 22, req, {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#666f85',
        });
        this.choicesContainer?.add(warning);
      }

      btn.on('pointerover', () => {
        if (reqMet) {
          btn.setTexture(TEX.BUTTON_HOVER);
        }
      });
      btn.on('pointerout', () => {
        btn.setTexture(reqMet ? TEX.BUTTON_HOVER : TEX.BUTTON_DISABLED);
      });
      btn.on('pointerdown', () => {
        if (!reqMet || this.revealInProgress) return;
        this.resolveChoice(choice);
      });

      this.choicesContainer?.add([btn, label]);
    });
  }

  private resolveChoice(choice: EventChoice): void {
    this.revealInProgress = true;
    const outcome = this.resolveOutcome(choice.id);
    this.disableAllChoices();

    const outcomeText = outcome?.text ?? 'No effect.';
    this.outcomeText = this.add.text(
      this.scale.width / 2,
      this.scale.height * 0.82,
      outcomeText,
      {
        fontFamily: 'monospace',
        fontSize: '20px',
        color: '#ffdda2',
        align: 'center',
        wordWrap: { width: this.scale.width * 0.7 },
      }
    );
    this.outcomeText.setOrigin(0.5);
    this.events.emit('eventChoice', { choiceId: choice.id });

    if (outcome?.triggerCombat) {
      this.showOutcomeFlash(0xff4444);
      return;
    }

    this.showLootIfAny(outcome);
  }

  private showLootIfAny(outcome?: EventOutcome): void {
    if (!outcome?.addCargo && !outcome?.creditsChange && !outcome?.reputationChange && !outcome?.hullChange) return;

    const popupW = this.scale.width * 0.6;
    const popup = this.add
      .rectangle(this.scale.width / 2, this.scale.height * 0.74, this.scale.width * 0.6, 84, 0x122042, 0.96)
      .setOrigin(0.5);
    popup.setStrokeStyle(1, 0x7697bf, 1);
    const lines: string[] = [];
    let iconOffset = 0;
    let cargoIcon: Phaser.GameObjects.Image | undefined;

    if (outcome.addCargo) {
      const iconObj = this.add
        .image(popup.x - popupW / 2 + 24, popup.y - 8, this.commodityTextureKey(outcome.addCargo.commodityId))
        .setScale(1.1);
      iconObj.setOrigin(0, 0.5);
      cargoIcon = iconObj;
      lines.push(`Cargo: ${outcome.addCargo.commodityId} x${outcome.addCargo.quantity}`);
      iconOffset = 36;
    }

    if (outcome.creditsChange) {
      lines.push(`Credits: ${outcome.creditsChange >= 0 ? '+' : ''}${outcome.creditsChange}`);
    }
    if (outcome.hullChange) {
      lines.push(`Hull: ${outcome.hullChange >= 0 ? '+' : ''}${outcome.hullChange}`);
    }
    if (outcome.reputationChange) {
      lines.push(`Rep: ${outcome.reputationChange >= 0 ? '+' : ''}${outcome.reputationChange}`);
    }
    const text = this.add.text(popup.x - popupW / 2 + 24 + iconOffset, popup.y - 28, lines.join('  |  '), {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#f8ffff',
      align: 'center',
    });
    text.setOrigin(0, 0);
    popup.setAlpha(0.02);
    text.setDepth(6);
    popup.setDepth(5);
    this.tweens.add({ targets: popup, alpha: 0.98, duration: 250 });
    this.time.delayedCall(1200, () => popup.destroy());
    this.time.delayedCall(1250, () => text.destroy());
    if (cargoIcon) {
      this.time.delayedCall(1200, () => cargoIcon?.destroy());
    }
  }

  private showOutcomeFlash(color: number): void {
    const fx = this.add.rectangle(0, 0, this.scale.width, this.scale.height, color, 0.3).setOrigin(0);
    fx.setAlpha(0);
    this.tweens.add({
      targets: fx,
      alpha: 1,
      duration: 120,
      yoyo: true,
      hold: 200,
      onComplete: () => fx.destroy(),
    });
  }

  private showDummyChoice(): void {
    const firstChoice = this.gameEvent?.choices?.[0];
    if (!firstChoice) return;
    this.resolveChoice(firstChoice);
  }


  private disableAllChoices(): void {
    this.choicesContainer?.iterate((child: Phaser.GameObjects.GameObject) => {
      if (child instanceof Phaser.GameObjects.Image) {
        child.removeAllListeners();
        child.setTexture(TEX.BUTTON_DISABLED);
        child.disableInteractive();
      }
    });
  }

  private resolveOutcome(choiceId: string): EventOutcome | undefined {
    if (!this.gameEvent) return undefined;
    const outcomes = this.gameEvent.outcomes;
    if (outcomes instanceof Map) {
      return outcomes.get(choiceId) as EventOutcome | undefined;
    }
    return outcomes[choiceId];
  }

  private formatRequirement(requirement?: EventRequirement): string {
    if (!requirement) return '';
    const parts: string[] = [];
    if (requirement.minCredits !== undefined) {
      parts.push(`Need ${requirement.minCredits} credits`);
    }
    if (requirement.minHull !== undefined) {
      parts.push(`Need ${requirement.minHull} hull`);
    }
    if (requirement.hasCommodity !== undefined) {
      const commodityLabel = this.commodityLabel(requirement.hasCommodity);
      parts.push(`Requires ${commodityLabel}`);
    }
    if (requirement.hasModuleSlot !== undefined) {
      parts.push(`Requires module slot ${requirement.hasModuleSlot}`);
    }
    return parts.join(' · ');
  }

  private commodityLabel(id: CommodityId): string {
    const name = id.toString().replace('_', ' ');
    return name[0].toUpperCase() + name.slice(1);
  }

  private requirementsMet(requirement?: EventRequirement): boolean {
    if (!requirement) return true;
    const player = this.state?.player;
    if (!player) return false;

    if (requirement.minCredits !== undefined && player.credits < requirement.minCredits) return false;
    if (requirement.minHull !== undefined && player.ship.currentHull < requirement.minHull) return false;
    if (requirement.hasCommodity !== undefined) {
      const hasCommodity = player.cargo.some((item) => item.commodityId === requirement.hasCommodity);
      if (!hasCommodity) return false;
    }
    if (requirement.minReputation !== undefined && player.reputation < requirement.minReputation) return false;
    if (requirement.hasModuleSlot !== undefined && !player.ship.def.moduleSlots.includes(requirement.hasModuleSlot)) return false;
    return true;
  }

  private iconForCategory(category?: string): string {
    switch (category) {
      case 'trade':
        return TEX.SECTOR_TRADING;
      case 'combat':
        return TEX.SECTOR_PIRATE;
      case 'discovery':
        return TEX.SECTOR_NEBULA;
      case 'dialogue':
        return TEX.SECTOR_STATION;
      case 'hazard':
        return TEX.SECTOR_VOID;
      case 'quest':
        return TEX.SECTOR_BOSS;
      default:
        return TEX.SECTOR_TRADING;
    }
  }

  private commodityTextureKey(id: CommodityId): string {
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
}
