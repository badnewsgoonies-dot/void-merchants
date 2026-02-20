export const TEX = {
  STARFIELD_BG: 'starfield_bg',

  SHIP_SPARROW: 'ship_sparrow',
  SHIP_HAULER: 'ship_hauler',
  SHIP_CORSAIR: 'ship_corsair',
  SHIP_TITAN: 'ship_titan',

  ENEMY_DRONE: 'enemy_drone',
  ENEMY_SCOUT: 'enemy_scout',
  ENEMY_RAIDER: 'enemy_raider',
  ENEMY_CAPTAIN: 'enemy_captain',
  ENEMY_BOSS: 'enemy_boss',

  SECTOR_TRADING: 'sector_trading',
  SECTOR_PIRATE: 'sector_pirate',
  SECTOR_NEBULA: 'sector_nebula',
  SECTOR_STATION: 'sector_station',
  SECTOR_DERELICT: 'sector_derelict',
  SECTOR_ASTEROID: 'sector_asteroid',
  SECTOR_VOID: 'sector_void',
  SECTOR_BOSS: 'sector_boss',

  BUTTON_NORMAL: 'button_normal',
  BUTTON_HOVER: 'button_hover',
  BUTTON_DISABLED: 'button_disabled',
  BAR_HEALTH: 'bar_health',
  BAR_SHIELD: 'bar_shield',
  BAR_FUEL: 'bar_fuel',
  ICON_CREDITS: 'icon_credits',
  ICON_CARGO: 'icon_cargo',
  ICON_FUEL: 'icon_fuel',
  STAR_BG: 'star_bg',

  COMMODITY_FOOD: 'commodity_food',
  COMMODITY_FUEL: 'commodity_fuel',
  COMMODITY_ORE: 'commodity_ore',
  COMMODITY_ELECTRONICS: 'commodity_electronics',
  COMMODITY_WEAPONS: 'commodity_weapons',
  COMMODITY_MEDICINE: 'commodity_medicine',
  COMMODITY_LUXURIES: 'commodity_luxuries',
  COMMODITY_CONTRABAND: 'commodity_contraband',
  COMMODITY_ARTIFACTS: 'commodity_artifacts',
  COMMODITY_VOID_CRYSTALS: 'commodity_void_crystals',
} as const;

export type TextureKey = (typeof TEX)[keyof typeof TEX];
