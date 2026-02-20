import * as Phaser from 'phaser';
import { SectorMap, SectorNode } from '../shared/types';

export class MiniMap extends Phaser.GameObjects.Container {
  private readonly mapWidth: number;
  private readonly mapHeight: number;
  private readonly background: Phaser.GameObjects.Graphics;
  private readonly mapLayer: Phaser.GameObjects.Graphics;

  private currentId = '';

  constructor(scene: Phaser.Scene, x: number, y: number, width: number, height: number) {
    super(scene, x, y);
    this.mapWidth = width;
    this.mapHeight = height;

    this.background = scene.add.graphics();
    this.mapLayer = scene.add.graphics();
    this.add([this.background, this.mapLayer]);

    this.setSize(width, height);
    this.setInteractive(new Phaser.Geom.Rectangle(0, 0, width, height), Phaser.Geom.Rectangle.Contains);
    this.drawFrame();

    if (scene?.add?.existing) {
      scene.add.existing(this);
    }
  }

  private drawFrame(): void {
    this.background.clear();
    this.background.fillStyle(0x000000, 0.32);
    this.background.fillRoundedRect(0, 0, this.mapWidth, this.mapHeight, 6);
    this.background.lineStyle(2, 0x00ced1, 0.4);
    this.background.strokeRoundedRect(0, 0, this.mapWidth, this.mapHeight, 6);
  }

  public updateMap(sectorMap: SectorMap, currentId: string): void {
    this.currentId = currentId;
    this.mapLayer.clear();
    this.mapLayer.setDepth(1);
    this.drawFrame();

    const nodes = sectorMap?.nodes || [];
    if (!nodes.length) {
      return;
    }

    const padding = 12;
    const minX = Math.min(...nodes.map((n) => n.position?.x ?? 0));
    const maxX = Math.max(...nodes.map((n) => n.position?.x ?? 0));
    const minY = Math.min(...nodes.map((n) => n.position?.y ?? 0));
    const maxY = Math.max(...nodes.map((n) => n.position?.y ?? 0));

    const sx = (this.mapWidth - padding * 2) / Math.max(1, maxX - minX);
    const sy = (this.mapHeight - padding * 2) / Math.max(1, maxY - minY);

    const nodeLookup = new Map<string, SectorNode>();
    nodes.forEach((node) => nodeLookup.set(node.id, node));

    const getPos = (node: SectorNode) => {
      const x = padding + (node.position.x - minX) * sx;
      const y = padding + (node.position.y - minY) * sy;
      return { x, y };
    };

    const currentNode = nodeLookup.get(currentId);
    const connected = new Set<string>(currentNode?.connections || []);
    const drawnEdges = new Set<string>();

    nodes.forEach((node) => {
      const from = getPos(node);
      node.connections.forEach((id) => {
        const key = `${node.id}->${id}`;
        const reverse = `${id}->${node.id}`;
        if (drawnEdges.has(reverse) || drawnEdges.has(key)) {
          return;
        }
        const toNode = nodeLookup.get(id);
        if (!toNode) {
          return;
        }
        const to = getPos(toNode);
        const edgeColor = node.id === currentId || toNode.id === currentId ? 0x00ced1 : 0x3b4a5f;
        const connectedEdge = node.id === currentId || toNode.id === currentId || connected.has(toNode.id) || connected.has(node.id);
        const alpha = connectedEdge ? 0.9 : 0.45;
        this.mapLayer.lineStyle(2, edgeColor, alpha);
        this.mapLayer.lineBetween(from.x, from.y, to.x, to.y);
        drawnEdges.add(key);
      });
    });

    nodes.forEach((node) => {
      const point = getPos(node);
      const isCurrent = node.id === this.currentId;
      const isConnected = connected.has(node.id);
      const nodeColor = isCurrent ? 0x00ff88 : isConnected ? 0x00ced1 : 0xaaaaaa;
      const radius = isCurrent ? 6 : 4;
      const alpha = node.visited ? 1 : 0.55;

      this.mapLayer.fillStyle(nodeColor, alpha);
      this.mapLayer.fillCircle(point.x, point.y, radius);
      if (isCurrent) {
        this.mapLayer.lineStyle(2, 0xffffff, 1);
        this.mapLayer.strokeCircle(point.x, point.y, radius + 2);
      }
    });
  }

  public destroy(fromScene?: boolean): void {
    this.removeAll(true);
    super.destroy(fromScene);
  }
}
