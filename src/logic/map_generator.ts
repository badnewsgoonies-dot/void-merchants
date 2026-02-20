import {
  DifficultyLevel,
  RNG,
  SectorMap,
  SectorNode,
  SectorType,
} from '@shared/types';
import { createRNG } from './rng';

const DIFFICULTY_SCALE: Record<DifficultyLevel, number> = {
  [DifficultyLevel.Easy]: 0.9,
  [DifficultyLevel.Normal]: 1,
  [DifficultyLevel.Hard]: 1.15,
  [DifficultyLevel.Void]: 1.35,
};

const TYPE_WEIGHTS: Array<{ type: SectorType; weight: number }> = [
  { type: SectorType.Trading, weight: 35 },
  { type: SectorType.Pirate, weight: 20 },
  { type: SectorType.Station, weight: 15 },
  { type: SectorType.Nebula, weight: 10 },
  { type: SectorType.Derelict, weight: 10 },
  { type: SectorType.Asteroid, weight: 5 },
  { type: SectorType.Void, weight: 5 },
];

const SECTOR_TYPE_TOTAL_WEIGHT = TYPE_WEIGHTS.reduce((sum, entry) => sum + entry.weight, 0);

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

function chooseSectorType(rng: RNG): SectorType {
  let roll = rng.next() * SECTOR_TYPE_TOTAL_WEIGHT;
  for (const entry of TYPE_WEIGHTS) {
    roll -= entry.weight;
    if (roll <= 0) {
      return entry.type;
    }
  }
  return SectorType.Void;
}

function parseLayerFromId(nodeId: string): number {
  const prefix = nodeId.split('-')[0];
  return Number(prefix.slice(1));
}

const layerToSectorTypes = (rng: RNG, type: SectorType): number =>
  type === SectorType.Trading
    ? rng.nextFloat(0.8, 1.2)
    : type === SectorType.Station
      ? rng.nextFloat(0.9, 1.1)
      : type === SectorType.Pirate
        ? rng.nextFloat(1.3, 1.8)
        : rng.nextFloat(1.0, 1.5);

const makeNode = (
  layer: number,
  index: number,
  type: SectorType,
  rng: RNG,
  maxLayer: number,
  difficultyScale: number,
): SectorNode => {
  const danger = Math.round((layer / Math.max(1, maxLayer)) * 10 * difficultyScale);
  return {
    id: `L${layer}-${index}`,
    position: { x: layer, y: index },
    type,
    name: generateSectorName(rng, type),
    visited: layer === 0,
    revealed: layer === 0,
    connections: [],
    dangerLevel: clamp(danger, 0, 10),
    tradeModifier: layerToSectorTypes(rng, type),
  };
};

export function generateSectorMap(
  seed: number,
  depth = 8,
  difficulty: DifficultyLevel = DifficultyLevel.Normal,
): SectorMap {
  const layerCount = Math.max(2, Math.floor(depth));
  const maxLayer = layerCount - 1;
  const scale = DIFFICULTY_SCALE[difficulty] ?? 1;
  const rng = createRNG(seed ^ (layerCount * 31) ^ (depth * 7));
  const layers: SectorNode[][] = [];

  for (let layer = 0; layer < layerCount; layer += 1) {
    if (layer === 0) {
      layers.push([makeNode(layer, 0, SectorType.Station, rng, maxLayer, scale)]);
      continue;
    }

    if (layer === maxLayer) {
      layers.push([makeNode(layer, 0, SectorType.Boss, rng, maxLayer, scale)]);
      continue;
    }

    const count = rng.nextInt(2, 4);
    const nodes: SectorNode[] = [];
    for (let index = 0; index < count; index += 1) {
      nodes.push(makeNode(layer, index, chooseSectorType(rng), rng, maxLayer, scale));
    }
    layers.push(nodes);
  }

  for (let layer = 0; layer < maxLayer; layer += 1) {
    const current = layers[layer];
    const next = layers[layer + 1];
    const maxLinks = Math.min(next.length, 3);

    current.forEach((source) => {
      const connectCount = rng.nextInt(1, maxLinks);
      const targets = rng.shuffle(next).slice(0, connectCount);
      source.connections = targets.map((target) => target.id);
      if (source.connections.length === 0) {
        source.connections = [rng.pick(next).id];
      }
    });

    next.forEach((target) => {
      if (!current.some((source) => source.connections.includes(target.id))) {
        const fallback = rng.pick(current);
        fallback.connections.push(target.id);
      }
    });
  }

  return {
    nodes: layers.flat(),
    currentNodeId: layers[0][0].id,
    depth: maxLayer,
    maxDepth: maxLayer,
    seed,
  };
}

export function generateSectorName(rng: RNG, type: SectorType): string {
  const prefixes: Record<SectorType, string[]> = {
    [SectorType.Trading]: ['Harbor', 'Exchange', 'Bazaar', 'Relay'],
    [SectorType.Pirate]: ['Rift', 'Corsair', 'Scourge', 'Black'],
    [SectorType.Nebula]: ['Veil', 'Drift', 'Cloud', 'Echo'],
    [SectorType.Station]: ['Beacon', 'Dock', 'Aegis', 'Orbital'],
    [SectorType.Derelict]: ['Wreckage', 'Ghost', 'Relic', 'Ruins'],
    [SectorType.Asteroid]: ['Belt', 'Shard', 'Mine', 'Ridge'],
    [SectorType.Void]: ['Abyss', 'Null', 'Gap', 'Shroud'],
    [SectorType.Boss]: ['Citadel', 'Nexus', 'Spire', 'Heart'],
  };

  const suffixes: Record<SectorType, string[]> = {
    [SectorType.Trading]: ['Ring', 'Node', 'Exchange', 'Deck'],
    [SectorType.Pirate]: ['Nest', 'Den', 'Lair', 'Bay'],
    [SectorType.Nebula]: ['Cloud', 'Wake', 'Gale', 'Bloom'],
    [SectorType.Station]: ['Hub', 'Array', 'Station', 'Dock'],
    [SectorType.Derelict]: ['Wreck', 'Shell', 'Hulk', 'Vault'],
    [SectorType.Asteroid]: ['Rim', 'Belt', 'Cleft', 'Mine'],
    [SectorType.Void]: ['Rift', 'Breach', 'Null', 'Abyss'],
    [SectorType.Boss]: ['Core', 'Throne', 'Heart', 'Gate'],
  };

  return `${rng.pick(prefixes[type])} ${rng.pick(suffixes[type])}`;
}

export function getConnectedSectors(map: SectorMap, nodeId: string): SectorNode[] {
  const source = map.nodes.find((node) => node.id === nodeId);
  if (!source) {
    return [];
  }
  const connectedSet = new Set<string>(source.connections);
  return map.nodes.filter((node) => connectedSet.has(node.id));
}

export function getShortestPath(map: SectorMap, fromId: string, toId: string): string[] {
  if (fromId === toId) {
    return [fromId];
  }

  const queue = [fromId];
  const parents = new Map<string, string>();
  const seen = new Set<string>([fromId]);

  while (queue.length > 0) {
    const nodeId = queue.shift() as string;
    const node = map.nodes.find((entry) => entry.id === nodeId);
    if (!node) {
      continue;
    }

    for (const nextId of node.connections) {
      if (seen.has(nextId)) {
        continue;
      }
      seen.add(nextId);
      parents.set(nextId, nodeId);
      if (nextId === toId) {
        queue.length = 0;
        break;
      }
      queue.push(nextId);
    }
  }

  if (!parents.has(toId)) {
    return [];
  }

  const path: string[] = [toId];
  let cursor = toId;
  while (parents.has(cursor)) {
    cursor = parents.get(cursor) as string;
    path.unshift(cursor);
  }
  return path;
}

export function revealNearby(map: SectorMap, nodeId: string, range: number): SectorMap {
  const start = map.nodes.find((node) => node.id === nodeId);
  if (!range || range < 0 || !start) {
    return {
      ...map,
      nodes: map.nodes.map((node) => ({ ...node })),
    };
  }

  const nextNodes = map.nodes.map((node) => ({ ...node }));
  const queue = [{ id: start.id, dist: 0 }];
  const seen = new Set<string>([start.id]);

  while (queue.length > 0) {
    const current = queue.shift() as { id: string; dist: number };
    const base = nextNodes.find((node) => node.id === current.id);
    if (!base) {
      continue;
    }
    base.revealed = true;
    if (current.dist >= range) {
      continue;
    }

    const original = map.nodes.find((node) => node.id === current.id);
    if (!original) {
      continue;
    }
    for (const nextId of original.connections) {
      if (seen.has(nextId)) {
        continue;
      }
      seen.add(nextId);
      queue.push({ id: nextId, dist: current.dist + 1 });
    }
  }

  return {
    ...map,
    nodes: nextNodes,
  };
}

export function getLayerIndex(map: SectorMap, nodeId: string): number {
  const node = map.nodes.find((entry) => entry.id === nodeId);
  if (!node) {
    return -1;
  }
  return parseLayerFromId(node.id);
}
