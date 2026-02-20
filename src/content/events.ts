import {
  CommodityId,
  EnemyDef,
  EventCategory,
  EventChoice,
  GameEvent,
  SectorType,
  ShipModuleSlot,
} from '../shared/types';
import { ENEMIES } from './enemies';
import { MODULES } from './modules';
import type { EventRequirement } from '../shared/types';

const enemyById = (id: string): EnemyDef => {
  const enemy = ENEMIES.find((entry) => entry.id === id);
  if (!enemy) {
    throw new Error(`Missing enemy "${id}" for content event.`);
  }
  return enemy;
};

const moduleById = (id: string) => {
  const found = MODULES.find((entry) => entry.id === id);
  if (!found) {
    throw new Error(`Missing module "${id}" for content event.`);
  }
  return found;
};

const withRequirement = (
  requirement: EventRequirement,
  choices: { id: string; text: string; requirement?: EventRequirement; hidden?: boolean }[],
): EventChoice[] => choices.map((choice) => ({ ...choice, requirement: choice.requirement || requirement }));

export const EVENTS: GameEvent[] = [
  {
    id: 'event_merchant_convoy',
    title: 'Merchant Convoy',
    description:
      'A glittering line of cargo haulers drifts into your sensors, hailing you with an easy offer. They are moving too fast to bargain much, but their pricing tables look mercifully generous.',
    category: EventCategory.Trade,
    choices: [
      {
        id: 'buy_food',
        text: 'Buy food at half price',
      },
      {
        id: 'buy_fuel',
        text: 'Buy fuel at half price',
      },
      {
        id: 'ignore',
        text: 'Ignore the convoy and continue',
      },
    ],
    outcomes: {
      buy_food: {
        text: 'You buy cheap rations to extend your market flexibility.',
        addCargo: {
          commodityId: CommodityId.Food,
          quantity: 4,
          purchasePrice: 10,
        },
      },
      buy_fuel: {
        text: 'You top up your tanks with heavily discounted fuel.',
        addCargo: {
          commodityId: CommodityId.Fuel,
          quantity: 3,
          purchasePrice: 15,
        },
      },
      ignore: {
        text: 'You thank them for the offer and continue on course.',
      },
    },
    sectorTypes: [SectorType.Trading],
    weight: 18,
    unique: false,
  },
  {
    id: 'event_customs_inspection',
    title: 'Customs Inspection',
    description:
      'A customs frigate warps beside you and opens a legal checklist. Their scanners are strict, and their patience appears thinner than their paperwork.',
    category: EventCategory.Trade,
    choices: [
      {
        id: 'comply',
        text: 'Comply with inspection',
      },
      {
        id: 'bribe',
        text: 'Bribe the officers for silence',
        requirement: { minCredits: 100 },
      },
      {
        id: 'flee',
        text: 'Flee and accept the consequences',
      },
    ],
    outcomes: {
      comply: {
        text: 'Your hold is searched and any contraband is removed from your manifest.',
        removeCargo: CommodityId.Contraband,
      },
      bribe: {
        text: 'A discreet transfer quiets the inspectors, but costs a healthy fee.',
        creditsChange: -100,
        reputationChange: 2,
      },
      flee: {
        text: 'You bolt from the patrol corridor, forcing them into pursuit.',
        triggerCombat: enemyById('enemy_pirate_scout'),
      },
    },
    sectorTypes: [SectorType.Station],
    weight: 14,
    unique: false,
  },
  {
    id: 'event_distress_beacon',
    title: 'Distress Beacon',
    description:
      'A weak distress pulse breaks through static from a damaged freighter. Unknown cargo is listed, and nearby stations show no immediate help within range.',
    category: EventCategory.Discovery,
    choices: [
      {
        id: 'help_freighter',
        text: 'Rally your shields and stabilize the freighter',
      },
      {
        id: 'ignore_beacon',
        text: 'Ignore the warning and keep your route',
      },
      {
        id: 'salvage_beacon',
        text: 'Attempt to salvage what can be taken before rivals arrive',
      },
    ],
    outcomes: {
      help_freighter: {
        text: 'You patch hull plating and earn goodwill, though repairs cost time and integrity.',
        hullChange: -12,
        reputationChange: 8,
        addCargo: {
          commodityId: CommodityId.Medicine,
          quantity: 1,
          purchasePrice: 0,
        },
      },
      ignore_beacon: {
        text: 'The distress fades, and with it, your chance to aid someone in need.',
        reputationChange: -10,
      },
      salvage_beacon: {
        text: 'Loot raiders arrive during salvage, and combat ignites.',
        triggerCombat: enemyById('enemy_smuggler'),
      },
    },
    sectorTypes: [SectorType.Trading, SectorType.Pirate, SectorType.Station],
    weight: 12,
    unique: false,
  },
  {
    id: 'event_ambush',
    title: 'Ambush!',
    description:
      'Three warbeacons flare across your hull. Pirates have fanned out and no longer hide their intentions.',
    category: EventCategory.Combat,
    choices: [
      {
        id: 'fight',
        text: 'Fight through with full weapons power',
      },
      {
        id: 'bribe_pirates',
        text: 'Offer credits to continue your route',
        requirement: { minCredits: 150 },
      },
      {
        id: 'run',
        text: 'Try to outrun them through unstable lanes',
      },
    ],
    outcomes: {
      fight: {
        text: 'You engage immediately, weapons warming as they close.',
        triggerCombat: enemyById('enemy_raider'),
      },
      bribe_pirates: {
        text: 'The pirates take the credits and scatter toward safer hunting grounds.',
        creditsChange: -150,
      },
      run: {
        text: 'You run hot and evasive. Their return fire scratches your hull, but you keep momentum.',
        hullChange: -8,
        triggerCombat: enemyById('enemy_asteroid_rigger'),
      },
    },
    sectorTypes: [SectorType.Pirate],
    weight: 20,
    unique: false,
  },
  {
    id: 'event_arena_challenge',
    title: 'Arena Challenge',
    description:
      'A station sponsor offers a sanctioned duel for local spectators. The prize is high enough to fund a new hull plate, if you dare.',
    category: EventCategory.Combat,
    choices: [
      {
        id: 'enter_arena',
        text: 'Enter the arena fight',
      },
      {
        id: 'watch_arena',
        text: 'Watch from your berth and wager nothing',
      },
      {
        id: 'leave_arena',
        text: 'Leave the arena and keep exploring',
      },
    ],
    outcomes: {
      enter_arena: {
        text: 'The crowd roars as you accept. A trained opponent drops from the docking spine.',
        triggerCombat: enemyById('enemy_pirate_captain'),
        creditsChange: 300,
        reputationChange: 4,
      },
      watch_arena: {
        text: 'You enjoy the spectacle and keep your systems untouched.',
      },
      leave_arena: {
        text: 'You decline the spectacle and keep your hands on the helm.',
        reputationChange: -2,
      },
    },
    sectorTypes: [SectorType.Station],
    weight: 10,
    unique: false,
  },
  {
    id: 'event_derelict_ship',
    title: 'Derelict Ship',
    description:
      'An unpowered hull spins slowly past your bow, panels venting with each rotation. Someone abandoned this one in a hurry.',
    category: EventCategory.Discovery,
    choices: [
      {
        id: 'explore_derelict',
        text: 'Explore interior compartments for salvage',
      },
      {
        id: 'strip_parts',
        text: 'Strip the hull from a safe distance',
      },
      {
        id: 'leave_derelict',
        text: 'Leave the relic untouched',
      },
    ],
    outcomes: {
      explore_derelict: {
        text: 'You uncover sealed cargo and bring back rare equipment.',
        addModule: moduleById('scn_deep_2'),
        reputationChange: 2,
      },
      strip_parts: {
        text: 'You strip hull plating quickly and earn quick salvage credits.',
        creditsChange: 90,
      },
      leave_derelict: {
        text: 'No signs of threat remain, so you move on.',
      },
    },
    sectorTypes: [SectorType.Derelict],
    weight: 16,
    unique: false,
  },
  {
    id: 'event_void_anomaly',
    title: 'Void Anomaly',
    description:
      'Your scanner paints a trembling aurora around a dark pocket in the map. No known star charts mark this event.',
    category: EventCategory.Discovery,
    choices: [
      {
        id: 'investigate_anomaly',
        text: 'Investigate and risk the unknown',
      },
      {
        id: 'avoid_anomaly',
        text: 'Avoid the disturbance and continue',
      },
      {
        id: 'scan_anomaly',
        text: 'Scan deeply with advanced scanner',
        requirement: { hasModuleSlot: ShipModuleSlot.Scanner },
      },
    ],
    outcomes: {
      investigate_anomaly: {
        text: 'The anomaly bites at your hull sensors, but yields a crystal in exchange.',
        hullChange: -15,
        addCargo: {
          commodityId: CommodityId.VoidCrystals,
          quantity: 1,
          purchasePrice: 0,
        },
      },
      avoid_anomaly: {
        text: 'You sidestep the phenomenon and retain your shields for later.'
      },
      scan_anomaly: {
        text: 'Your scanner locks a stable signal and grants a guaranteed void find.',
        addCargo: {
          commodityId: CommodityId.VoidCrystals,
          quantity: 1,
          purchasePrice: 0,
        },
      },
    },
    sectorTypes: [SectorType.Void],
    weight: 9,
    unique: false,
  },
  {
    id: 'event_star_chart',
    title: 'Star Chart',
    description:
      'A burnt dataslate floats loose from a wrecking drone, showing unstable corridors and three nearby routes worth exploring.',
    category: EventCategory.Discovery,
    choices: [
      {
        id: 'chart_read',
        text: 'Decrypt the chart and mark the routes',
      },
      {
        id: 'scan_chart',
        text: 'Run a local scan to verify the routes',
      },
      {
        id: 'discard_chart',
        text: 'Discard the slate and maintain your path',
      },
    ],
    outcomes: {
      chart_read: {
        text: 'Your navigational rig expands vision and reveals neighboring sectors.',
        revealSectors: 3,
      },
      scan_chart: {
        text: 'Cross-checking confirms the old routes but takes time to process.',
        revealSectors: 2,
      },
      discard_chart: {
        text: 'You toss the slate aside, unsure whether curiosity is worth the risk.',
      },
    },
    sectorTypes: [SectorType.Trading, SectorType.Pirate, SectorType.Station, SectorType.Void, SectorType.Derelict],
    weight: 12,
    unique: false,
  },
  {
    id: 'event_asteroid_field',
    title: 'Asteroid Field',
    description:
      'A dense field of razor asteroids glitters ahead, and your route cuts right through the densest lane.',
    category: EventCategory.Hazard,
    choices: [
      {
        id: 'careful_pass',
        text: 'Take a careful path and lose a turn',
      },
      {
        id: 'fast_pass',
        text: 'Push through quickly with evasive burns',
      },
      {
        id: 'mine_asteroids',
        text: 'Mine what you can for extra cargo',
      },
    ],
    outcomes: {
      careful_pass: {
        text: 'No hull loss is sustained, but your jump window slips by one turn.',
      },
      fast_pass: {
        text: 'A shard impacts your side plating, drawing sparks.',
        hullChange: -10,
      },
      mine_asteroids: {
        text: 'You scrape enough ore before departing the belt.',
        addCargo: {
          commodityId: CommodityId.Ore,
          quantity: 3,
          purchasePrice: 0,
        },
      },
    },
    sectorTypes: [SectorType.Asteroid],
    weight: 15,
    unique: false,
  },
  {
    id: 'event_nebula_storm',
    title: 'Nebula Storm',
    description:
      'Magnetic turbulence crackles through the screens, and every system screams as signals bounce unpredictably.',
    category: EventCategory.Hazard,
    choices: [
      {
        id: 'wait_storm',
        text: 'Wait in orbit for the storm to pass',
      },
      {
        id: 'push_storm',
        text: 'Push through with all available power',
      },
      {
        id: 'reroute_storm',
        text: 'Reroute through an alternative corridor',
      },
    ],
    outcomes: {
      wait_storm: {
        text: 'The storm burns out and you continue with no hull damage.',
      },
      push_storm: {
        text: 'Your hull takes strain while you force a direct crossing.',
        hullChange: -12,
      },
      reroute_storm: {
        text: 'A longer path consumes resources but keeps your hull intact.',
        creditsChange: -30,
      },
    },
    sectorTypes: [SectorType.Nebula],
    weight: 13,
    unique: false,
  },
  {
    id: 'event_delivery_contract',
    title: 'Delivery Contract',
    description:
      'A station authority posts a private contract: deliver sealed cargo to a remote outpost with no detours.',
    category: EventCategory.Quest,
    choices: [
      {
        id: 'accept_contract',
        text: 'Accept the contract and route immediately',
      },
      {
        id: 'negotiate_contract',
        text: 'Negotiate for a higher payment',
        requirement: { minCredits: 200 },
      },
      {
        id: 'decline_contract',
        text: 'Decline and continue your current run',
      },
    ],
    outcomes: {
      accept_contract: {
        text: 'The contract is logged into your active mission queue.',
        reputationChange: 1,
      },
      negotiate_contract: {
        text: 'You secure a richer reward but forfeit some of your starting liquidity.',
        creditsChange: -40,
        reputationChange: 2,
      },
      decline_contract: {
        text: 'You decline the route and preserve your freedom.',
      },
    },
    sectorTypes: [SectorType.Station],
    weight: 11,
    unique: false,
  },
  {
    id: 'event_bounty_board',
    title: 'Bounty Board',
    description:
      'A digital board glows red across a derelict terminal, listing rewards for specific enemy hulls.',
    category: EventCategory.Quest,
    choices: [
      {
        id: 'bounty_scout',
        text: 'Take bounty for Pirate Scout',
      },
      {
        id: 'bounty_dread',
        text: 'Take bounty for Dreadnought',
        requirement: { minCredits: 150 },
      },
      {
        id: 'skip_bounty',
        text: 'Skip and continue to the next beacon',
      },
    ],
    outcomes: {
      bounty_scout: {
        text: 'The hunt is accepted. A fresh contract marker appears in your log.',
        reputationChange: 1,
      },
      bounty_dread: {
        text: 'The bounty payout awaits proof of a hard-fought victory.',
        reputationChange: 2,
      },
      skip_bounty: {
        text: 'You leave the list to other crews and move on.',
      },
    },
    sectorTypes: [SectorType.Station, SectorType.Trading],
    weight: 9,
    unique: false,
  },
  {
    id: 'event_traveling_scholar',
    title: 'Traveling Scholar',
    description:
      'A roving scholar asks for passage and offers to trade fragments of forgotten lore for your time.',
    category: EventCategory.Dialogue,
    choices: [
      {
        id: 'trade_artifact',
        text: 'Trade an artifact for a map shard',
        requirement: { hasCommodity: CommodityId.Artifacts },
      },
      {
        id: 'buy_map_data',
        text: 'Buy map data for 120 credits',
      },
      {
        id: 'chat_scholar',
        text: 'Chat and continue your route',
      },
    ],
    outcomes: {
      trade_artifact: {
        text: 'Knowledge is worth more than metal. You secure useful star-lane notes.',
        removeCargo: CommodityId.Artifacts,
        creditsChange: 180,
      },
      buy_map_data: {
        text: 'You buy his route notes and keep your cargo untouched.',
        creditsChange: -120,
        revealSectors: 1,
      },
      chat_scholar: {
        text: 'The scholar shares stories, and you leave with no immediate gain.',
      },
    },
    sectorTypes: [
      SectorType.Trading,
      SectorType.Pirate,
      SectorType.Station,
      SectorType.Derelict,
      SectorType.Void,
    ],
    weight: 12,
    unique: false,
  },
  {
    id: 'event_suspicious_trader',
    title: 'Suspicious Trader',
    description:
      'A hooded captain drifts into private channel with a cargo hold full of "off-ledger" goods and a very confident grin.',
    category: EventCategory.Dialogue,
    choices: [
      {
        id: 'buy_contraband',
        text: 'Buy contraband for profit',
      },
      {
        id: 'inspect_trader',
        text: 'Inspect his hull and demand proof of legality',
      },
      {
        id: 'report_trader',
        text: 'Report the trader to authorities',
      },
    ],
    outcomes: {
      buy_contraband: {
        text: 'You take the risk and pay heavily for rapid turnover goods.',
        addCargo: {
          commodityId: CommodityId.Contraband,
          quantity: 2,
          purchasePrice: 140,
        },
      },
      inspect_trader: {
        text: 'He shrugs, and the deal turns sour before it begins.',
        reputationChange: -2,
      },
      report_trader: {
        text: 'Your report likely saves a patrol run, but not everyone appreciates noise.',
        reputationChange: 4,
      },
    },
    sectorTypes: [SectorType.Trading, SectorType.Pirate],
    weight: 10,
    unique: false,
  },
  {
    id: 'event_gravity_gulf',
    title: 'Gravity Gulf',
    description:
      'Sensors detect an unstable gravity shear lane that could carry you fast... or fracture your route.',
    category: EventCategory.Hazard,
    choices: withRequirement(
      { hasModuleSlot: ShipModuleSlot.Engine },
      [
        {
          id: 'ride_gulf',
          text: 'Ride the gravity gulf with your engine at max',
        },
        {
          id: 'stabilize_gulf',
          text: 'Activate full stabilizers and go wide',
        },
        {
          id: 'abort_gulf',
          text: 'Abort and pick a safer lane',
        },
      ],
    ),
    outcomes: {
      ride_gulf: {
        text: 'You shave significant time off your jump, but pressure plates the hull.',
        hullChange: -14,
      },
      stabilize_gulf: {
        text: 'You keep the ship intact, though efficiency drops.',
      },
      abort_gulf: {
        text: 'You skip the shortcut and keep your engines in reserve.',
      },
    },
    sectorTypes: [SectorType.Nebula, SectorType.Asteroid, SectorType.Pirate],
    weight: 8,
    unique: false,
  },
  {
    id: 'event_research_outpost',
    title: 'Research Outpost',
    description:
      'An automated outpost beeps a low-priority invitation and requests a quick diagnostic trade.',
    category: EventCategory.Dialogue,
    choices: [
      {
        id: 'trade_data_cache',
        text: 'Buy cached research data',
      },
      {
        id: 'offer_supplies',
        text: 'Trade food for spare parts and goodwill',
      },
      {
        id: 'ignore_outpost',
        text: 'Ignore the ping and continue',
      },
    ],
    outcomes: {
      trade_data_cache: {
        text: 'Encrypted logs reveal a secure drift lane.',
        creditsChange: -70,
        revealSectors: 2,
      },
      offer_supplies: {
        text: 'The outpost trades tiny diagnostics gear for your rations.',
        addCargo: {
          commodityId: CommodityId.Electronics,
          quantity: 1,
          purchasePrice: 0,
        },
        reputationChange: 3,
      },
      ignore_outpost: {
        text: 'The signal fades into static as you leave.',
      },
    },
    sectorTypes: [SectorType.Station, SectorType.Trading],
    weight: 7,
    unique: false,
  },
  {
    id: 'event_repair_bay',
    title: 'Wounded Repair Bay',
    description:
      'A hidden repair pod hovers nearby, offering emergency shield restoration but at suspicious terms.',
    category: EventCategory.Trade,
    choices: [
      {
        id: 'repair_bay_use',
        text: 'Use the bay, partial hull coverage only',
      },
      {
        id: 'repair_bay_refuse',
        text: 'Refuse and keep your systems stable',
      },
      {
        id: 'repair_bay_pawn',
        text: 'Pawn cargo for full repair',
        requirement: { hasCommodity: CommodityId.Medicine },
      },
    ],
    outcomes: {
      repair_bay_use: {
        text: 'The bay tops up your shields before cutting connection.',
        shieldChange: 20,
        creditsChange: -90,
      },
      repair_bay_refuse: {
        text: 'You decline and keep every credit intact.',
      },
      repair_bay_pawn: {
        text: 'You trade medicine for a deeper patch and leave stronger.',
        removeCargo: CommodityId.Medicine,
        shieldChange: 35,
      },
    },
    sectorTypes: [SectorType.Station, SectorType.Derelict],
    weight: 10,
    unique: false,
  },
  {
    id: 'event_relic_cascade',
    title: 'Relic Cascade',
    description:
      'A chain of tiny relic beacons appears and vanishes in sequence. You might mine it before it fades.',
    category: EventCategory.Discovery,
    choices: [
      {
        id: 'collect_relic',
        text: 'Collect the beacon remnants',
      },
      {
        id: 'ignore_relic',
        text: 'Ignore the odd signal and press on',
      },
      {
        id: 'trade_relic',
        text: 'Trade signal access for credits',
      },
    ],
    outcomes: {
      collect_relic: {
        text: 'A small relic cache drops into your hold.',
        addCargo: {
          commodityId: CommodityId.Artifacts,
          quantity: 1,
          purchasePrice: 0,
        },
      },
      ignore_relic: {
        text: 'The signal disappears before you can react.',
      },
      trade_relic: {
        text: 'A relay operator pays a premium for partial access codes.',
        creditsChange: 220,
      },
    },
    sectorTypes: [SectorType.Void, SectorType.Derelict, SectorType.Trading],
    weight: 9,
    unique: true,
  },
  {
    id: 'event_rogue_swarm',
    title: 'Rogue Swarm',
    description:
      'A micro-swarm of automated drones drifts from a broken beacon and locks on your transponder.',
    category: EventCategory.Combat,
    choices: [
      {
        id: 'fight_swarm',
        text: 'Disperse the swarm with concentrated fire',
      },
      {
        id: 'jam_swarm',
        text: 'Deploy jammer and run a clean pattern',
      },
      {
        id: 'ride_swarm',
        text: 'Ride the swarm through and cross the sector quickly',
      },
    ],
    outcomes: {
      fight_swarm: {
        text: 'The swarm is destroyed in a blur of sparks.',
        triggerCombat: enemyById('enemy_scavenger_drone'),
      },
      jam_swarm: {
        text: 'Jamming buys time and saves your hull integrity.',
      },
      ride_swarm: {
        text: 'You cut your way through at extreme risk.',
        hullChange: -18,
      },
    },
    sectorTypes: [SectorType.Pirate, SectorType.Void],
    weight: 11,
    unique: false,
  },
  {
    id: 'event_patrol_confrontation',
    title: 'Patrol Confrontation',
    description:
      'A patrol formation has tagged your signature and broadcasts final terms: comply or fight.',
    category: EventCategory.Combat,
    choices: [
      {
        id: 'surrender',
        text: 'Surrender your cargo report and surrender',
        requirement: { minCredits: 100 },
      },
      {
        id: 'stand',
        text: 'Stand firm and keep your weapons hot',
      },
      {
        id: 'decoy',
        text: 'Attempt a false transponder decoy',
      },
    ],
    outcomes: {
      surrender: {
        text: 'The patrol confiscates some cargo as a peace toll.',
        removeCargo: CommodityId.Weapons,
        creditsChange: -120,
      },
      stand: {
        text: 'Engagement confirmed. You are now in open combat.',
        triggerCombat: enemyById('enemy_void_falcon'),
      },
      decoy: {
        text: 'Your false signature buys seconds before the guns fully align.',
      },
    },
    sectorTypes: [SectorType.Pirate, SectorType.Station],
    weight: 12,
    unique: false,
  },
  {
    id: 'event_time_warp',
    title: 'Temporal Drift',
    description:
      'The clocks drift in and out of sync, and your route planner offers to reroute with a risky timing window.',
    category: EventCategory.Hazard,
    choices: [
      {
        id: 'skip_time',
        text: 'Accept the drift skip',
      },
      {
        id: 'hold_course',
        text: 'Hold course and trust current clocks',
      },
      {
        id: 'lock_time',
        text: 'Lock emergency clocks and continue',
      },
    ],
    outcomes: {
      skip_time: {
        text: 'You gain a strange shortcut, though systems desync for a moment.',
      },
      hold_course: {
        text: 'You keep a stable rhythm and proceed normally.',
      },
      lock_time: {
        text: 'Manual synchronization strains systems but avoids timeline drift.',
      },
    },
    sectorTypes: [SectorType.Void, SectorType.Trading],
    weight: 6,
    unique: false,
  },
  {
    id: 'event_signal_auction',
    title: 'Signal Auction',
    description:
      'A station-side relay announces a sealed auction of random salvage, payable now or never.',
    category: EventCategory.Trade,
    choices: [
      {
        id: 'auction_bids_low',
        text: 'Place a low bid for a small crate',
      },
      {
        id: 'auction_bids_high',
        text: 'Go in hard for the highest crate',
        requirement: { minCredits: 250 },
      },
      {
        id: 'auction_skip',
        text: 'Skip the auction and leave',
      },
    ],
    outcomes: {
      auction_bids_low: {
        text: 'You spend a modest sum and pull a useful cargo piece.',
        creditsChange: -80,
        addCargo: {
          commodityId: CommodityId.Ore,
          quantity: 2,
          purchasePrice: 40,
        },
      },
      auction_bids_high: {
        text: 'You win big and gain a rare cache.',
        creditsChange: -240,
        addCargo: {
          commodityId: CommodityId.Artifacts,
          quantity: 1,
          purchasePrice: 240,
        },
      },
      auction_skip: {
        text: 'The auctioneer closes the channel as you move on.',
      },
    },
    sectorTypes: [SectorType.Station, SectorType.Trading],
    weight: 8,
    unique: false,
  },
  {
    id: 'event_hauler_guild',
    title: 'Hauler Guild Call',
    description:
      'A guild messenger requests your help to move contraband through a blind corridor, with dangerous rewards.',
    category: EventCategory.Quest,
    choices: [
      {
        id: 'smuggle_goods',
        text: 'Take the smuggling run',
      },
      {
        id: 'report_guild',
        text: 'Report the request to patrol channels',
      },
      {
        id: 'refuse_guild',
        text: 'Refuse the offer',
      },
    ],
    outcomes: {
      smuggle_goods: {
        text: 'You accept and the contract adds a risky run marker.',
        reputationChange: -3,
      },
      report_guild: {
        text: 'Authorities receive the tip and your reputation climbs a little.',
        reputationChange: 5,
      },
      refuse_guild: {
        text: 'You keep your conscience and your cargo light.',
      },
    },
    sectorTypes: [SectorType.Pirate, SectorType.Station],
    weight: 7,
    unique: false,
  },
  {
    id: 'event_shadow_outpost',
    title: 'Shadow Outpost',
    description:
      'A forgotten checkpoint pings you from inside a dim nebula and offers fuel at extortionate rates.',
    category: EventCategory.Trade,
    choices: [
      {
        id: 'pay_fuel',
        text: 'Buy a full fuel canister',
      },
      {
        id: 'hack_station',
        text: 'Attempt to hack the service control',
      },
      {
        id: 'flee_outpost',
        text: 'Flee before the charges stack',
      },
    ],
    outcomes: {
      pay_fuel: {
        text: 'You pay and leave quickly before negotiations sour.',
        creditsChange: -60,
        addCargo: {
          commodityId: CommodityId.Fuel,
          quantity: 2,
          purchasePrice: 30,
        },
      },
      hack_station: {
        text: 'Your systems seize control long enough to fill for free.',
        reputationChange: -8,
      },
      flee_outpost: {
        text: 'You accelerate past before the station can respond.',
        hullChange: -5,
      },
    },
    sectorTypes: [SectorType.Nebula],
    weight: 9,
    unique: true,
  },
  {
    id: 'event_lost_cargo_manifest',
    title: 'Lost Cargo Manifest',
    description:
      'An old manifest requests an itemized cargo review. Your own holds may be enough to fill an accidental bargain.',
    category: EventCategory.Dialogue,
    choices: [
      {
        id: 'open_manifest',
        text: 'Open and compare every line',
      },
      {
        id: 'forge_manifest',
        text: 'Attempt to forge your own records',
      },
      {
        id: 'burn_manifest',
        text: 'Destroy the manifest and keep moving',
      },
    ],
    outcomes: {
      open_manifest: {
        text: 'You gain a small market edge from better routing notes.',
        revealSectors: 1,
      },
      forge_manifest: {
        text: 'You succeed with only a small risk to legal standing.',
        reputationChange: -4,
      },
      burn_manifest: {
        text: 'You destroy the document and proceed without trace.',
      },
    },
    sectorTypes: [SectorType.Station, SectorType.Trading],
    weight: 6,
    unique: false,
  },
];
