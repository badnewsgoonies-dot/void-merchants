import Phaser from 'phaser';

import { GameState, SectorNode, SectorType } from '@shared/types';
import { TEX } from '../TextureKeys';

interface SectorMapSceneData {
  state?: GameState;
}

interface MapPoint {
  x: number;
  y: number;
}

export class SectorMapScene extends Phaser.Scene {
  private state?: GameState;
  private nodeSprites = new Map<string, Phaser.GameObjects.Sprite>();
  private connectionLayer?: Phaser.GameObjects.Graphics;
  private routeLayer?: Phaser.GameObjects.Graphics;
  private mapBounds = { x: 0, y: 0, w: 0, h: 0 };
  private infoPanel?: Phaser.GameObjects.Container;
  private rightPanel?: Phaser.GameObjects.Container;
  private currentPulse?: Phaser.GameObjects.Graphics;
  private fogLayer?: Phaser.GameObjects.Container;
  private revealTints = { shown: 1, hidden: 0.2, visited: 0.5 };

  constructor() {
    super({ key: 'SectorMapScene' });
  }

  create(data?: SectorMapSceneData): void {
    const sceneData = data ?? (this.scene.settings.data as SectorMapSceneData | undefined);
    this.state = sceneData?.state;

    this.cameras.main.setBackgroundColor(0x060617);
    this.add.image(0, 0, TEX.STARFIELD_BG).setDisplaySize(this.scale.width, this.scale.height).setOrigin(0);

    this.connectionLayer = this.add.graphics();
    this.routeLayer = this.add.graphics();
    this.fogLayer = this.add.container(0, 0);

    const nodes = this.state?.sectorMap?.nodes ?? [];
    const currentNode = this.getCurrentNode(nodes);
    this.mapBounds = {
      x: 24,
      y: 20,
      w: this.scale.width * 0.62,
      h: this.scale.height * 0.62,
    };

    this.drawConnections(nodes);
    this.drawNodes(nodes, currentNode);

    this.createRightPanel();
    this.createBottomPanel(currentNode);
    this.createTravelHint(nodes);

    if (currentNode) {
      this.highlightCurrent(currentNode);
      this.cameras.main.pan(
        this.mapBounds.x + ((currentNode.position.x - this.getMapRange(nodes).minX) / this.getMapRange(nodes).spanX) * this.mapBounds.w,
        this.mapBounds.y + ((currentNode.position.y - this.getMapRange(nodes).minY) / this.getMapRange(nodes).spanY) * this.mapBounds.h,
        600,
        'Sine.easeInOut'
      );
    }
  }

  private drawConnections(nodes: SectorNode[]): void {
    if (!this.connectionLayer) return;
    this.connectionLayer.clear();
    const points = this.toScreenPositions(nodes);
    this.connectionLayer.lineStyle(2, 0x1f3563, 0.75);

    const indexById = new Map(nodes.map((node, index) => [node.id, index]));
    nodes.forEach((node) => {
      const pointA = points.get(node.id);
      if (!pointA) return;
      node.connections.forEach((conn) => {
        const indexA = indexById.get(node.id) ?? 0;
        const indexB = indexById.get(conn);
        if (indexB === undefined) return;
        if (indexB < indexA) return;
        const pointB = points.get(conn);
        if (!pointB) return;
        this.connectionLayer!.lineBetween(pointA.x, pointA.y, pointB.x, pointB.y);
        if (node.revealed && this.isConnected(node.id, conn)) {
          this.connectionLayer!.strokePath();
        }
      });
    });
  }

  private drawNodes(nodes: SectorNode[], currentNode?: SectorNode): void {
    this.nodeSprites.clear();
    if (!nodes.length) {
      this.createNoMapFallback();
      return;
    }

    const pointMap = this.toScreenPositions(nodes);
    const currentId = currentNode?.id;

    nodes.forEach((node) => {
      const pos = pointMap.get(node.id);
      if (!pos) return;
      const texture = node.revealed ? this.textureForType(node.type) : TEX.SECTOR_VOID;
      const sprite = this.add
        .sprite(pos.x, pos.y, texture)
        .setScale(node.id === currentId ? 1.35 : 1)
        .setAlpha(node.revealed ? 1 : this.revealTints.hidden);

      if (node.visited) {
        sprite.setAlpha(this.revealTints.visited);
      }

      if (!node.revealed) {
        const fog = this.add
          .rectangle(pos.x, pos.y, 36, 36, 0x000000, 0.55)
          .setStrokeStyle(1, 0x555555, 0.8);
        const fogText = this.add
          .text(pos.x, pos.y, '?', { fontFamily: 'monospace', fontSize: '20px', color: '#aeb4c4' })
          .setOrigin(0.5);
        this.fogLayer?.add([fog, fogText]);
      }

      const isReachable = currentId ? currentNode?.connections.includes(node.id) : false;
      const canJump = isReachable && node.revealed && node.id !== currentId;
      const baseScale = node.id === currentId ? 1.35 : 1;

      if (node.id === currentId) {
        this.createNodeLabel(node, pos, '#00fff2');
      } else if (node.visited) {
        this.createNodeLabel(node, pos, '#9db4f2');
      } else {
        this.createNodeLabel(node, pos, '#8f8f8f');
      }

      if (canJump) {
        sprite.setInteractive({ cursor: 'pointer' });
        sprite.on('pointerdown', () => {
          this.emitTravel(node.id);
        });
        sprite.on('pointerover', () => {
          sprite.setScale(baseScale);
          this.previewRoute(node.id);
          this.tweens.add({
            targets: sprite,
            scale: { from: baseScale, to: baseScale + 0.12 },
            duration: 180,
            yoyo: true,
          });
        });
        sprite.on('pointerout', () => {
          this.routeLayer?.clear();
          sprite.setScale(baseScale);
        });
      } else if (node.revealed) {
        sprite.setTint(0x999999);
      }

      if (!node.revealed) {
        sprite.setAlpha(this.revealTints.hidden);
      } else if (node.visited) {
        sprite.setAlpha(this.revealTints.visited);
      } else {
        sprite.setAlpha(1);
      }

      const appears = !node.revealed ? 0 : 0.2;
      if (node.revealed) {
        this.tweens.add({
          targets: sprite,
          alpha: { from: 0, to: this.revealTints.shown },
          duration: 650,
          delay: appears,
        });
      }

      this.nodeSprites.set(node.id, sprite);
    });
  }

  private createNoMapFallback(): void {
    const x = this.scale.width / 2;
    const y = this.scale.height / 2;
    this.add
      .text(x, y, 'No sector map available', {
        fontFamily: 'monospace',
        fontSize: '32px',
        color: '#ffffff',
      })
      .setOrigin(0.5);
  }

  private createRightPanel(): void {
    const player = this.state?.player;
    const panelW = this.scale.width * 0.35 - 30;
    const panelX = this.scale.width - panelW - 12;
    const panel = this.add.rectangle(panelX, 20, panelW, this.scale.height * 0.58, 0x070d2f, 0.88).setOrigin(0, 0);
    this.add
      .text(panelX + 12, 34, 'SHIP STATUS', {
        fontFamily: 'monospace',
        fontSize: '22px',
        color: '#7dd7ff',
      })
      .setOrigin(0);

    const lines = [
      `Hull: ${player?.ship.currentHull ?? 0}/${player?.ship.maxHull ?? 0}`,
      `Shield: ${player?.ship.currentShield ?? 0}/${player?.ship.maxShield ?? 0}`,
      `Fuel: ${player?.fuelCurrent ?? 0}/${player?.fuelMax ?? 0}`,
      `Credits: ${player?.credits ?? 0}`,
      `Cargo: ${(player?.ship.cargoUsed ?? 0)}/${player?.ship.cargoCapacity ?? 0}`,
    ];
    lines.forEach((line, index) => {
      this.add.text(panelX + 14, 72 + index * 34, line, {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: '#b5c4ff',
      });
      if (line.startsWith('Fuel')) {
        this.createStatBar(panelX + 14, 250 + index * 2, 230, 14, this.normalizeFuel(), 0x5588ff);
      }
    });
  }

  private createBottomPanel(currentNode?: SectorNode): void {
    const h = this.scale.height - 146;
    const panel = this.add.rectangle(14, h, this.scale.width - 28, 126, 0x0a1533, 0.84).setOrigin(0);
    this.infoPanel = this.add.container(0, 0);

    const title = this.add.text(
      28,
      h + 16,
      currentNode ? `${currentNode.name}` : 'Unknown Sector',
      { fontFamily: 'monospace', fontSize: '28px', color: '#e8fbff' }
    );
    const type = this.add.text(
      28,
      h + 52,
      `Type: ${currentNode?.type ?? 'Unknown'}  |  Danger: ${currentNode?.dangerLevel ?? 0}/10`,
      { fontFamily: 'monospace', fontSize: '18px', color: '#a6b5f5' }
    );
    const icon = this.add
      .image(280, h + 48, currentNode ? this.textureForType(currentNode.type) : TEX.SECTOR_VOID)
      .setScale(1.5);

    const fogText = this.add
      .text(this.scale.width * 0.65, h + 44, 'Unrevealed sectors are hidden behind fog', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#7a90a9',
      });
    this.infoPanel.add([panel, title, type, icon, fogText]);
  }

  private createTravelHint(nodes: SectorNode[]): void {
    const player = this.state?.player;
    const hint = this.add.text(
      this.scale.width / 2,
      this.scale.height - 28,
      `Revealed: ${nodes.filter((node) => node.revealed).length}/${nodes.length} • Sector: ${this.state?.sectorMap?.depth ?? 0}`,
      {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#7f8ca8',
      }
    );
    hint.setOrigin(0.5);
    hint.setScrollFactor(0);
    hint.setAlpha(0.8);
  }

  private highlightCurrent(node: SectorNode): void {
    const pos = this.toScreenPositions(this.state?.sectorMap?.nodes ?? []).get(node.id);
    if (!pos) return;

    if (this.currentPulse) this.currentPulse.destroy();
    const ring = this.add.graphics();
    ring.lineStyle(4, 0x00ced1, 0.9);
    ring.strokeCircle(pos.x, pos.y, 32);
    ring.setDepth(6);
    this.currentPulse = ring;
    this.tweens.add({
      targets: ring,
      scale: { from: 0.85, to: 1.12 },
      alpha: { from: 1, to: 0.25 },
      yoyo: true,
      repeat: -1,
      duration: 900,
    });
  }

  private previewRoute(targetId: string): void {
    this.routeLayer?.clear();
    if (!this.routeLayer || !this.state?.sectorMap) return;
    const current = this.getCurrentNode(this.state.sectorMap.nodes);
    if (!current) return;
    const path = this.findPath(current.id, targetId, this.state.sectorMap.nodes);
    if (!path.length) return;

    const pointMap = this.toScreenPositions(this.state.sectorMap.nodes);
    const first = pointMap.get(path[0]);
    if (!first) return;
    this.routeLayer.lineStyle(4, 0x00ffcc, 0.7);
    this.routeLayer.beginPath();
    this.routeLayer.moveTo(first.x, first.y);
    path.slice(1).forEach((id) => {
      const point = pointMap.get(id);
      if (!point) return;
      this.routeLayer?.lineTo(point.x, point.y);
    });
    this.routeLayer.strokePath();
  }

  private emitTravel(sectorId: string): void {
    const payload = { sectorId };
    this.routeLayer?.clear();
    this.events.emit('travelTo', payload);
  }

  private toScreenPositions(nodes: SectorNode[]): Map<string, MapPoint> {
    const result = new Map<string, MapPoint>();
    const range = this.getMapRange(nodes);
    const available = nodes.length ? nodes : [{ position: { x: 0.5, y: 0.5 }, id: 'fallback' } as SectorNode];
    const scaleX = this.mapBounds.w / Math.max(range.spanX, 0.0001);
    const scaleY = this.mapBounds.h / Math.max(range.spanY, 0.0001);

    available.forEach((node) => {
      const x = this.mapBounds.x + (node.position.x - range.minX) * scaleX;
      const y = this.mapBounds.y + (node.position.y - range.minY) * scaleY;
      result.set(node.id, { x, y });
    });
    return result;
  }

  private getMapRange(nodes: SectorNode[]): { minX: number; minY: number; maxX: number; maxY: number; spanX: number; spanY: number } {
    if (!nodes.length) {
      return { minX: 0, minY: 0, maxX: 1, maxY: 1, spanX: 1, spanY: 1 };
    }
    let minX = nodes[0].position.x;
    let maxX = nodes[0].position.x;
    let minY = nodes[0].position.y;
    let maxY = nodes[0].position.y;
    nodes.forEach((node) => {
      minX = Math.min(minX, node.position.x);
      maxX = Math.max(maxX, node.position.x);
      minY = Math.min(minY, node.position.y);
      maxY = Math.max(maxY, node.position.y);
    });
    return {
      minX,
      minY,
      maxX,
      maxY,
      spanX: Math.max(maxX - minX, 0.0001),
      spanY: Math.max(maxY - minY, 0.0001),
    };
  }

  private getCurrentNode(nodes: SectorNode[]): SectorNode | undefined {
    const currentId = this.state?.sectorMap?.currentNodeId;
    return nodes.find((node) => node.id === currentId);
  }

  private textureForType(type: SectorType): string {
    switch (type) {
      case SectorType.Trading:
        return TEX.SECTOR_TRADING;
      case SectorType.Pirate:
        return TEX.SECTOR_PIRATE;
      case SectorType.Nebula:
        return TEX.SECTOR_NEBULA;
      case SectorType.Station:
        return TEX.SECTOR_STATION;
      case SectorType.Derelict:
        return TEX.SECTOR_DERELICT;
      case SectorType.Asteroid:
        return TEX.SECTOR_ASTEROID;
      case SectorType.Void:
        return TEX.SECTOR_VOID;
      case SectorType.Boss:
        return TEX.SECTOR_BOSS;
      default:
        return TEX.SECTOR_VOID;
    }
  }

  private createNodeLabel(node: SectorNode, pos: MapPoint, color: string): void {
    this.add
      .text(pos.x, pos.y + 30, node.name, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color,
      })
      .setOrigin(0.5);
  }

  private createStatBar(x: number, y: number, w: number, h: number, value: number, color: number): void {
    const barBg = this.add.rectangle(x, y, w, h, 0x111111, 0.9).setOrigin(0, 0.5);
    const barFill = this.add.rectangle(x, y, Math.max(w * value, 0), h - 2, color, 1).setOrigin(0, 0.5);
    this.add.rectangle(x + w, y, 1, h, 0x000000, 0).setOrigin(1, 0.5);
  }

  private normalizeFuel(): number {
    const player = this.state?.player;
    if (!player) return 0;
    if (!player.fuelMax) return 0;
    return player.fuelCurrent / player.fuelMax;
  }

  private isConnected(fromId: string, toId: string): boolean {
    const from = this.state?.sectorMap?.nodes.find((node) => node.id === fromId);
    return from ? from.connections.includes(toId) : false;
  }

  private findPath(startId: string, targetId: string, nodes: SectorNode[]): string[] {
    const byId = new Map(nodes.map((node) => [node.id, node]));
    const queue: string[] = [startId];
    const prev = new Map<string, string>();
    const visited = new Set<string>([startId]);
    while (queue.length) {
      const current = queue.shift();
      if (!current) break;
      if (current === targetId) break;
      const node = byId.get(current);
      if (!node) continue;
      for (const next of node.connections) {
        const nextNode = byId.get(next);
        if (!nextNode || !nextNode.revealed) continue;
        if (visited.has(next)) continue;
        visited.add(next);
        prev.set(next, current);
        queue.push(next);
      }
    }
    if (!prev.has(targetId) && targetId !== startId) {
      return [];
    }
    const path: string[] = [];
    let cursor = targetId;
    while (cursor) {
      path.unshift(cursor);
      const parent = prev.get(cursor);
      if (!parent) break;
      cursor = parent;
    }
    return path;
  }
}
