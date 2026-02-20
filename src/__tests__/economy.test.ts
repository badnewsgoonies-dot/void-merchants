import { describe, expect, it } from 'vitest';

import { createNewGame } from '../logic/game_state';
import {
  buyCommodity,
  calculateProfit,
  generateMarket,
  getCargoWeight,
  getBuyPrice,
  getSellPrice,
  sellCommodity,
} from '../logic/economy';
import { CommodityId, DifficultyLevel, SectorType } from '../shared/types';

const baseSector = (type: SectorType, index: number) => ({
  id: `L0-${index}`,
  position: { x: 0, y: 0 },
  type,
  name: `${type} Test`,
  visited: true,
  revealed: true,
  connections: [],
  dangerLevel: 1,
  tradeModifier: 1,
});

describe('economy', () => {
  it('generateMarket has correct listing counts by sector', () => {
    const seed = 11;
    const trading = generateMarket(baseSector(SectorType.Trading, 0), seed, 0);
    expect(trading.listings.length).toBeGreaterThanOrEqual(5);
    expect(trading.listings.length).toBeLessThanOrEqual(8);

    const station = generateMarket(baseSector(SectorType.Station, 1), seed, 0);
    expect(station.listings.length).toBeGreaterThanOrEqual(4);
    expect(station.listings.length).toBeLessThanOrEqual(6);

    const nebula = generateMarket(baseSector(SectorType.Nebula, 2), seed, 0);
    expect(nebula.listings.length).toBeGreaterThanOrEqual(2);
    expect(nebula.listings.length).toBeLessThanOrEqual(3);
  });

  it('buyCommodity deducts credits and adds cargo', () => {
    const state = createNewGame(1, DifficultyLevel.Normal, 'merchant-1');
    const market = state.currentMarket;
    if (!market) {
      throw new Error('market expected');
    }
    const listing = market.listings[0];
    const beforeCredits = state.player.credits;
    const next = buyCommodity(state, listing.commodityId, 1);
    const after = next.player.cargo.find((item) => item.commodityId === listing.commodityId);
    expect(after).not.toBeUndefined();
    expect(next.player.credits).toBe(beforeCredits - getBuyPrice(listing));
    expect(after!.quantity).toBe(1);
  });

  it('buyCommodity fails when credits are insufficient', () => {
    const state = createNewGame(2, DifficultyLevel.Normal, 'merchant-1');
    const market = state.currentMarket;
    if (!market) {
      throw new Error('market expected');
    }
    const listing = market.listings[0];
    const poor = {
      ...state,
      player: {
        ...state.player,
        credits: 0,
      },
    };
    const next = buyCommodity(poor, listing.commodityId, 1);
    expect(next).toBe(poor);
  });

  it('buyCommodity fails when cargo space is exceeded', () => {
    const state = createNewGame(3, DifficultyLevel.Normal, 'merchant-1');
    const market = state.currentMarket;
    if (!market) {
      throw new Error('market expected');
    }
    const listing = market.listings[0];
    const cargoState = {
      ...state,
      player: {
        ...state.player,
        ship: {
          ...state.player.ship,
          cargoCapacity: 0,
        },
      },
    };
    const next = buyCommodity(cargoState, listing.commodityId, 1);
    expect(next).toBe(cargoState);
  });

  it('sellCommodity credits reward and removes cargo', () => {
    const state = createNewGame(4, DifficultyLevel.Normal, 'merchant-1');
    const market = state.currentMarket;
    if (!market) {
      throw new Error('market expected');
    }
    const listing = market.listings[0];
    const bought = buyCommodity(state, listing.commodityId, 1);
    const sold = sellCommodity(bought, listing.commodityId, 1);
    expect(sold.player.cargo.length).toBe(0);
    expect(sold.player.credits).toBe(
      state.player.credits - getBuyPrice(listing) + getSellPrice(listing),
    );
    expect(sold.player.creditsEarned).toBeGreaterThanOrEqual(0);
  });

  it('sellCommodity fails without player cargo', () => {
    const state = createNewGame(5, DifficultyLevel.Normal, 'merchant-1');
    const market = state.currentMarket;
    if (!market) {
      throw new Error('market expected');
    }
    const listing = market.listings[0];
    const sold = sellCommodity(state, listing.commodityId, 1);
    expect(sold).toBe(state);
  });

  it('calculateProfit uses simple arithmetic', () => {
    expect(calculateProfit(5, 8, 3)).toBe(9);
  });

  it('contraband appears only in pirate sectors or at poor reputation', () => {
    const pirate = generateMarket(baseSector(SectorType.Pirate, 0), 42, 0);
    const tradingSafe = generateMarket(baseSector(SectorType.Trading, 1), 42, 50);
    const tradingUnsafe = generateMarket(baseSector(SectorType.Trading, 2), 42, -30);
    const hasContraband = (market: ReturnType<typeof generateMarket>) =>
      market.listings.some((listing) => listing.commodityId === CommodityId.Contraband);

    expect(hasContraband(pirate) || hasContraband(tradingUnsafe)).toBe(true);
    expect(hasContraband(tradingSafe)).toBe(false);
  });

  it('getCargoWeight sums commodity mass', () => {
    const cargo = [
      { commodityId: CommodityId.Food, quantity: 2, purchasePrice: 10 },
      { commodityId: CommodityId.Fuel, quantity: 1, purchasePrice: 10 },
    ];
    expect(getCargoWeight(cargo)).toBe(3);
  });
});
