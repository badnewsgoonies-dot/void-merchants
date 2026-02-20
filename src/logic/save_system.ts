import { MetaProgress, SaveData, GameState } from '@shared/types';

const SAVE_KEY = 'void_merchants_save';
const META_KEY = 'void_merchants_meta';
const CURRENT_VERSION = 1;

const inMemoryStore: Record<string, string> = {};

const hasWindowStorage =
  typeof globalThis !== 'undefined' &&
  typeof (globalThis as any).localStorage !== 'undefined';

const storage = {
  getItem: (key: string): string | null => {
    if (hasWindowStorage) {
      return (globalThis as any).localStorage.getItem(key);
    }
    return inMemoryStore[key] ?? null;
  },
  setItem: (key: string, value: string): void => {
    if (hasWindowStorage) {
      (globalThis as any).localStorage.setItem(key, value);
      return;
    }
    inMemoryStore[key] = value;
  },
  removeItem: (key: string): void => {
    if (hasWindowStorage) {
      (globalThis as any).localStorage.removeItem(key);
      return;
    }
    delete inMemoryStore[key];
  },
};

export function createDefaultMeta(): MetaProgress {
  return {
    totalRuns: 0,
    totalCreditsEarned: 0,
    totalEnemiesDefeated: 0,
    totalSectorsVisited: 0,
    bestRunDepth: 0,
    victories: 0,
    unlocks: [],
    achievements: [],
  };
}

export function save(state: GameState, meta: MetaProgress): void {
  const payload: SaveData = {
    version: CURRENT_VERSION,
    timestamp: Date.now(),
    gameState: state,
    metaProgress: meta,
  };
  storage.setItem(SAVE_KEY, JSON.stringify(payload));
}

export function load(): SaveData | null {
  const text = storage.getItem(SAVE_KEY);
  if (!text) {
    return null;
  }

  try {
    const parsed = JSON.parse(text) as SaveData;
    if (!parsed.version || parsed.version !== CURRENT_VERSION || !parsed.gameState) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function hasSave(): boolean {
  return storage.getItem(SAVE_KEY) !== null;
}

export function deleteSave(): void {
  storage.removeItem(SAVE_KEY);
}

export function saveMetaProgress(meta: MetaProgress): void {
  storage.setItem(META_KEY, JSON.stringify(meta));
}

export function loadMetaProgress(): MetaProgress {
  const text = storage.getItem(META_KEY);
  if (!text) {
    return createDefaultMeta();
  }

  try {
    const parsed = JSON.parse(text) as MetaProgress;
    return parsed;
  } catch {
    return createDefaultMeta();
  }
}
