import { describe, expect, it } from 'vitest';

import {
  DifficultyLevel,
  SectorType,
} from '../shared/types';
import { generateSectorMap, getConnectedSectors, getShortestPath, revealNearby } from '../logic/map_generator';

describe('map generation', () => {
  it('creates requested number of layers', () => {
    const depth = 8;
    const map = generateSectorMap(12, depth, DifficultyLevel.Normal);
    const layers = new Set(map.nodes.map((node) => Number(node.id.split('-')[0].slice(1))));
    expect(Math.max(...layers)).toBe(depth - 1);
    expect(layers.size).toBe(depth);
  });

  it('first node is station and last node is boss', () => {
    const map = generateSectorMap(5, 9, DifficultyLevel.Normal);
    const nodesByLayer: Record<number, string[]> = {};
    map.nodes.forEach((node) => {
      const layer = Number(node.id.split('-')[0].slice(1));
      nodesByLayer[layer] = [...(nodesByLayer[layer] ?? []), node.id];
    });
    expect(nodesByLayer[0]).toHaveLength(1);
    const first = map.nodes.find((node) => node.id === `L0-0`);
    const last = map.nodes.find((node) => node.id === `L${map.maxDepth}-0`);
    expect(first?.type).toBe(SectorType.Station);
    expect(last?.type).toBe(SectorType.Boss);
  });

  it('all nodes are reachable from start', () => {
    const map = generateSectorMap(21, 7, DifficultyLevel.Normal);
    const start = map.nodes[0];
    const visited = new Set<string>([start.id]);
    const stack = [start.id];

    while (stack.length > 0) {
      const current = stack.pop() as string;
      const neighbors = getConnectedSectors(map, current).map((entry) => entry.id);
      for (const next of neighbors) {
        if (!visited.has(next)) {
          visited.add(next);
          stack.push(next);
        }
      }
    }

    expect(visited.size).toBe(map.nodes.length);
  });

  it('getShortestPath finds a path from start to boss', () => {
    const map = generateSectorMap(9, 10, DifficultyLevel.Normal);
    const startId = map.nodes[0].id;
    const bossId = map.nodes.find((node) => node.type === SectorType.Boss)?.id;
    expect(bossId).toBeDefined();
    const path = bossId ? getShortestPath(map, startId, bossId) : [];
    expect(path[0]).toBe(startId);
    expect(path[path.length - 1]).toBe(bossId);
    expect(path.length).toBeGreaterThan(1);
  });

  it('revealNearby marks reachable nodes within range', () => {
    const map = generateSectorMap(6, 7, DifficultyLevel.Normal);
    const start = map.nodes[0];
    const revealed = revealNearby(map, start.id, 1);
    const ids = new Set(revealed.nodes.filter((node) => node.revealed).map((node) => node.id));
    const expected = new Set([start.id, ...start.connections]);
    expected.forEach((id) => expect(ids.has(id)).toBe(true));
    ids.forEach((id) => {
      if (id === start.id) {
        return;
      }
      expect(start.connections).toContain(id);
    });
  });
});
