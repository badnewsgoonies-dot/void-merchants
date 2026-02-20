import Phaser from 'phaser';

import {
  CommodityDef,
  CommodityId,
  DifficultyLevel,
  GamePhase,
  GameState,
  CombatAction_t,
  MetaProgress,
  ShipModule,
  MusicTrack,
  SoundEffect,
} from '../shared/types';
import {
  createNewGame,
  moveToSector,
  buyCommodity,
  sellCommodity,
  executeCombatRound,
  resolveEventChoice,
  installModule,
  removeModule,
  repairShip,
  refuel,
  checkVictoryCondition,
  checkDefeatCondition,
  advanceTurn,
} from '../logic/game_state';
import { selectEvent, getAvailableChoices } from '../logic/events';
import {
  generateMarket,
  getAvailableModules,
  getCommodityDef,
} from '../logic/economy';
import { checkQuestCompletion, expireQuests } from '../logic/quest';
import {
  hasSave,
  load,
  loadMetaProgress,
  save,
  saveMetaProgress,
} from '../logic/save_system';
import { EVENTS } from '../content/events';
import { AudioManager } from '../audio/AudioManager';
import { createRNG } from '../logic/rng';

interface SceneState {
  state: GameState;
  market?: any;
  availableModules?: ShipModule[];
  commodityDefs?: CommodityDef[];
  quests?: GameState['player']['activeQuests'];
}

export class GameBridge {
  private readonly game: Phaser.Game;
  public readonly audioManager: AudioManager;
  public gameState: GameState | null = null;
  public metaProgress: MetaProgress;
  private completedRun = false;

  constructor(game: Phaser.Game) {
    this.game = game;
    this.audioManager = new AudioManager();
    this.audioManager.init();
    this.metaProgress = loadMetaProgress();
  }

  startNewGame(shipId: string, difficulty: DifficultyLevel): void {
    const seed = this.nextSeed();
    this.gameState = createNewGame(seed, difficulty, shipId);
    this.completedRun = false;
    this.applyTransition(this.gameState);
  }

  continueGame(): void {
    const saved = load();
    if (!saved?.gameState) {
      this.returnToTitle();
      return;
    }
    this.gameState = saved.gameState;
    this.metaProgress = saved.metaProgress ?? loadMetaProgress();
    this.completedRun =
      saved.gameState.gameOver || saved.gameState.phase === GamePhase.GameOver || saved.gameState.victory;
    this.applyTransition(this.gameState);
  }

  travelToSector(sectorId: string): void {
    if (!this.gameState) return;
    let next = moveToSector(this.gameState, sectorId);
    next = checkQuestCompletion(next);
    next = expireQuests(next);
    next = advanceTurn(next);
    next = this.triggerEvent(next);
    this.applyTransition(next);
  }

  buy(commodityId: CommodityId, qty: number): void {
    if (!this.gameState) return;
    const next = buyCommodity(this.gameState, commodityId, qty);
    if (next !== this.gameState) {
      this.audioManager.playSFX(SoundEffect.Purchase);
    }
    this.applyTransition(next);
  }

  sell(commodityId: CommodityId, qty: number): void {
    if (!this.gameState) return;
    const next = sellCommodity(this.gameState, commodityId, qty);
    if (next !== this.gameState) {
      this.audioManager.playSFX(SoundEffect.Sell);
    }
    this.applyTransition(next);
  }

  combatAction(action: CombatAction_t): void {
    if (!this.gameState) return;
    const next = executeCombatRound(this.gameState, action);
    const fx =
      action.action === 'repair'
        ? SoundEffect.Repair
        : action.action === 'shield'
          ? SoundEffect.ShieldUp
          : action.action === 'evade'
            ? SoundEffect.Evade
            : SoundEffect.LaserFire;
    this.audioManager.playSFX(fx);
    this.applyTransition(next);
  }

  eventChoice(choiceId: string): void {
    if (!this.gameState) return;
    const next = resolveEventChoice(this.gameState, choiceId);
    this.applyTransition(next);
  }

  equipModule(module: ShipModule, slotIndex: number): void {
    if (!this.gameState) return;
    const next = installModule(this.gameState, module, slotIndex);
    this.audioManager.playSFX(SoundEffect.PickupItem);
    this.applyTransition(next);
  }

  unequipModule(slotIndex: number): void {
    if (!this.gameState) return;
    const next = removeModule(this.gameState, slotIndex);
    this.applyTransition(next);
  }

  repair(amount: number): void {
    if (!this.gameState) return;
    const next = repairShip(this.gameState, amount);
    if (next !== this.gameState) {
      this.audioManager.playSFX(SoundEffect.Repair);
    }
    this.applyTransition(next);
  }

  refuelShip(amount: number): void {
    if (!this.gameState) return;
    const next = refuel(this.gameState, amount);
    if (next !== this.gameState) {
      this.audioManager.playSFX(SoundEffect.Jump);
    }
    this.applyTransition(next);
  }

  saveGame(): void {
    if (!this.gameState) return;
    save(this.gameState, this.metaProgress);
    saveMetaProgress(this.metaProgress);
  }

  pause(): void {
    this.audioManager.stopMusic();
    const settings = this.audioManager.getSettings();
    this.game.scene.start('PauseScene', settings);
  }

  resume(): void {
    this.audioManager.playSFX(SoundEffect.MenuClose);
    if (!this.gameState) {
      return;
    }
    this.applyTransition(this.gameState);
  }

  returnToTitle(): void {
    this.audioManager.playMusic(MusicTrack.TitleTheme);
    this.gameState = null;
    this.completedRun = false;
    this.game.scene.start('TitleScene', {
      saveExists: hasSave(),
    });
  }

  returnToSectorMap(): void {
    if (!this.gameState) {
      return;
    }

    this.applyTransition({
      ...this.gameState,
      phase: GamePhase.SectorMap,
    });
  }

  getState(): GameState {
    if (!this.gameState) {
      throw new Error('No active game state');
    }
    return this.gameState;
  }

  private applyTransition(next: GameState): void {
    this.gameState = next;
    this.enforceRunState();
    if (this.completedRun && this.gameState.phase !== GamePhase.GameOver) {
      this.gameState = {
        ...this.gameState,
        phase: GamePhase.GameOver,
      };
    }
    this.syncScene();
  }

  private enforceRunState(): void {
    if (!this.gameState || this.completedRun) {
      return;
    }

    const defeat = checkDefeatCondition(this.gameState);
    if (defeat.defeated) {
      this.completeRun(false, defeat.reason);
      return;
    }

    if (checkVictoryCondition(this.gameState)) {
      this.completeRun(true, 'Boss defeated.');
    }
  }

  private completeRun(victory: boolean, reason: string): void {
    if (!this.gameState || this.completedRun) return;
    this.completedRun = true;

    this.metaProgress = {
      ...this.metaProgress,
      totalRuns: this.metaProgress.totalRuns + 1,
      victories: this.metaProgress.victories + (victory ? 1 : 0),
      totalCreditsEarned: this.metaProgress.totalCreditsEarned + Math.max(0, this.gameState.player.creditsEarned),
      totalEnemiesDefeated:
        this.metaProgress.totalEnemiesDefeated + Math.max(0, this.gameState.player.enemiesDefeated),
      totalSectorsVisited:
        this.metaProgress.totalSectorsVisited + Math.max(0, this.gameState.player.sectorsVisited),
      bestRunDepth: Math.max(this.metaProgress.bestRunDepth, this.gameState.player.sectorsVisited),
    };
    saveMetaProgress(this.metaProgress);

    if (victory) {
      this.audioManager.playSFX(SoundEffect.Victory);
      this.audioManager.playMusic(MusicTrack.Victory);
      this.gameState = {
        ...this.gameState,
        victory: true,
        gameOverReason: reason,
        phase: GamePhase.GameOver,
      };
    } else {
      this.audioManager.playSFX(SoundEffect.Defeat);
      this.audioManager.playMusic(MusicTrack.GameOver);
      this.gameState = {
        ...this.gameState,
        gameOver: true,
        gameOverReason: reason,
        phase: GamePhase.GameOver,
      };
    }

    save(this.gameState, this.metaProgress);
  }

  private triggerEvent(state: GameState): GameState {
    if (!this.stateSupportsEvents(state.phase)) {
      return state;
    }

    const node = state.sectorMap.nodes.find((entry) => entry.id === state.sectorMap.currentNodeId);
    if (!node) return state;

    const rng = createRNG(state.runSeed + state.turnNumber + state.sectorMap.currentNodeId.length);
    const event = selectEvent(state, EVENTS, rng);
    if (!event) return state;

    const options = getAvailableChoices(state, event);
    if (!options.length) return state;

    return {
      ...state,
      phase: GamePhase.Event,
      currentEvent: event,
    };
  }

  private stateSupportsEvents(phase: GamePhase): boolean {
    return phase === GamePhase.SectorMap || phase === GamePhase.Trading || phase === GamePhase.Station;
  }

  private syncScene(): void {
    if (!this.gameState) return;

    switch (this.gameState.phase) {
      case GamePhase.Title: {
        this.audioManager.playMusic(MusicTrack.TitleTheme);
        this.game.scene.start('TitleScene', {
          saveExists: hasSave(),
          shipId: this.gameState.player.ship.def.id,
          difficulty: this.gameState.difficulty,
        });
        break;
      }
      case GamePhase.Event: {
        this.audioManager.playMusic(MusicTrack.Exploration);
        const eventSceneData = {
          event: this.gameState.currentEvent ?? undefined,
          state: this.gameState,
        };
        this.game.scene.start('EventScene', eventSceneData);
        break;
      }
      case GamePhase.Combat: {
        if (!this.gameState.currentCombat) {
          this.syncToSectorMap(this.gameState);
          return;
        }
        this.audioManager.playMusic(MusicTrack.Combat);
        this.game.scene.start('CombatScene', {
          state: this.gameState.currentCombat,
        });
        break;
      }
      case GamePhase.Station:
      case GamePhase.Trading: {
        this.audioManager.playMusic(MusicTrack.Station);
        const stationSceneData = this.buildStationSceneData(this.gameState);
        this.game.scene.start('StationScene', stationSceneData);
        break;
      }
      case GamePhase.GameOver:
      case GamePhase.Victory: {
        this.audioManager.playMusic(this.gameState.victory ? MusicTrack.Victory : MusicTrack.GameOver);
        this.game.scene.start('GameOverScene', {
          state: this.gameState,
          victory: this.gameState.victory,
          reason: this.gameState.gameOverReason,
          achievements: this.metaProgress.achievements,
        });
        break;
      }
      case GamePhase.Pause:
      case GamePhase.SectorMap:
      default:
        this.syncToSectorMap(this.gameState);
        break;
    }
  }

  private syncToSectorMap(state: GameState): void {
    this.audioManager.playMusic(MusicTrack.Exploration);
    this.game.scene.start('SectorMapScene', {
      state,
    });
  }

  private buildStationSceneData(state: GameState): SceneState {
    const node = state.sectorMap.nodes.find((entry) => entry.id === state.sectorMap.currentNodeId);
    const tier = node ? Math.max(1, Math.round(node.dangerLevel)) : 1;
    const market =
      state.currentMarket ??
      (node ? generateMarket(node, state.runSeed + state.turnNumber, state.player.reputation) : null);
    const moduleSeed = state.runSeed + state.turnNumber + Math.floor(this.metaProgress.totalRuns * 17);
    const availableModules = node ? getAvailableModules(node, moduleSeed, tier) : [];
    const commodityDefs = (Object.values(CommodityId) as CommodityId[]).map((id) => getCommodityDef(id));

    if (market && market !== state.currentMarket) {
      this.gameState = { ...state, currentMarket: market };
    }

    return {
      state: this.gameState ?? state,
      market: market ?? undefined,
      availableModules,
      commodityDefs,
      quests: state.player.activeQuests,
    };
  }

  private nextSeed(): number {
    return (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
  }
}
