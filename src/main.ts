import Phaser from 'phaser';

import { BootScene } from './render/scenes/BootScene';
import { TitleScene } from './render/scenes/TitleScene';
import { SectorMapScene } from './render/scenes/SectorMapScene';
import { StationScene } from './render/scenes/StationScene';
import { CombatScene } from './render/scenes/CombatScene';
import { EventScene } from './render/scenes/EventScene';
import { GameOverScene } from './render/scenes/GameOverScene';
import { PauseScene } from './render/scenes/PauseScene';
import { GameBridge } from './bridge/GameBridge';
import { wireScenes } from './bridge/SceneWiring';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: 1024,
  height: 768,
  backgroundColor: '#0a0a1a',
  scene: [
    BootScene,
    TitleScene,
    SectorMapScene,
    StationScene,
    CombatScene,
    EventScene,
    GameOverScene,
    PauseScene,
  ],
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
};

const game = new Phaser.Game(config);
const bridge = new GameBridge(game);
wireScenes(game, bridge);
