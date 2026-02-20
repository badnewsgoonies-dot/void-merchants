import Phaser from 'phaser';

import {
  CombatAction,
  CombatAction_t,
  CommodityId,
  DifficultyLevel,
  ShipModule,
} from '../shared/types';
import { GameBridge } from './GameBridge';

interface StationBuyPayload {
  commodityId: CommodityId;
  quantity: number;
}

interface StationEquipPayload {
  module: ShipModule;
  slotIndex: number;
}

interface StationRepairPayload {
  amount: number;
}

interface StationRefuelPayload {
  amount: number;
}

interface SectorTravelPayload {
  sectorId: string;
}

interface CombatActionPayload {
  action: CombatAction | CombatAction_t;
}

interface EventChoicePayload {
  choiceId: string;
}

export function wireScenes(game: Phaser.Game, bridge: GameBridge): void {
  const createHandlers = new Map<string, () => void>();

  function normalizeCombatAction(payloadAction: CombatAction | CombatAction_t): CombatAction_t {
    return typeof payloadAction === 'string' ? { action: payloadAction } : payloadAction;
  }

  const registerSceneBinder = (key: string, handler: (scene: Phaser.Scene) => void): void => {
    const scene = game.scene.getScene(key);
    if (!scene) {
      return;
    }

    handler(scene);

    const previous = createHandlers.get(key);
    if (previous) {
      scene.events.off('create', previous);
    }

    const onCreate = (): void => {
      handler(scene);
    };
    createHandlers.set(key, onCreate);
    scene.events.on('create', onCreate);
  };

  const bindTitleScene = (scene: Phaser.Scene): void => {
    const events = scene.events;
    events.off('startGame');
    events.off('continueGame');
    events.on('startGame', (payload: { shipId: string; difficulty: DifficultyLevel }) => {
      bridge.startNewGame(payload.shipId, payload.difficulty);
    });
    events.on('continueGame', () => {
      bridge.continueGame();
    });
  };

  const bindSectorMapScene = (scene: Phaser.Scene): void => {
    const events = scene.events;
    events.off('travelTo');
    events.on('travelTo', (payload: SectorTravelPayload) => {
      bridge.travelToSector(payload.sectorId);
    });
  };

  const bindStationScene = (scene: Phaser.Scene): void => {
    const events = scene.events;
    events.off('buy');
    events.off('sell');
    events.off('equip');
    events.off('repair');
    events.off('refuel');
    events.off('depart');
    events.on('buy', (payload: StationBuyPayload) => {
      bridge.buy(payload.commodityId, payload.quantity);
    });
    events.on('sell', (payload: StationBuyPayload) => {
      bridge.sell(payload.commodityId, payload.quantity);
    });
    events.on('equip', (payload: StationEquipPayload) => {
      bridge.equipModule(payload.module, payload.slotIndex);
    });
    events.on('repair', (payload: StationRepairPayload) => {
      bridge.repair(payload.amount);
    });
    events.on('refuel', (payload: StationRefuelPayload) => {
      bridge.refuelShip(payload.amount);
    });
    events.on('depart', () => {
      bridge.returnToSectorMap();
    });
  };

  const bindCombatScene = (scene: Phaser.Scene): void => {
    const events = scene.events;
    events.off('combatAction');
    events.on('combatAction', (payload: CombatActionPayload) => {
      bridge.combatAction(normalizeCombatAction(payload.action));
    });
  };

  const bindEventScene = (scene: Phaser.Scene): void => {
    const events = scene.events;
    events.off('eventChoice');
    events.on('eventChoice', (payload: EventChoicePayload) => {
      bridge.eventChoice(payload.choiceId);
    });
  };

  const bindPauseScene = (scene: Phaser.Scene): void => {
    const events = scene.events;
    events.off('resume');
    events.off('save');
    events.off('quit');
    events.on('resume', () => {
      bridge.resume();
    });
    events.on('save', () => {
      bridge.saveGame();
      bridge.resume();
    });
    events.on('quit', () => {
      bridge.returnToTitle();
    });
  };

  const bindGameOverScene = (scene: Phaser.Scene): void => {
    const events = scene.events;
    events.off('newRun');
    events.off('title');
    events.on('newRun', () => {
      bridge.returnToTitle();
    });
    events.on('title', () => {
      bridge.returnToTitle();
    });
  };

  const bindAll = (): void => {
    const sceneBindings = [
      ['TitleScene', bindTitleScene] as const,
      ['SectorMapScene', bindSectorMapScene] as const,
      ['StationScene', bindStationScene] as const,
      ['CombatScene', bindCombatScene] as const,
      ['EventScene', bindEventScene] as const,
      ['PauseScene', bindPauseScene] as const,
      ['GameOverScene', bindGameOverScene] as const,
    ] as const;

    sceneBindings.forEach(([key, handler]) => registerSceneBinder(key, handler));
  };

  bindAll();
  game.events.on('ready', bindAll);
}
