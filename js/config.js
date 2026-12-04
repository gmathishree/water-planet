export const CANVAS = {
  WIDTH: 960,
  HEIGHT: 600,
  HUD_HEIGHT: 74,
  FLOOR_TOP: 80,
  FLOOR_BOTTOM: 584,
  FLOOR_LEFT: 16,
  FLOOR_RIGHT: 944,
};

export const GAME_SCREEN = {
  TITLE: "title",
  PLAYING: "playing",
  PAUSED: "paused",
  LEVEL_CLEAR: "level_clear",
  VICTORY: "victory",
  GAME_OVER: "game_over",
};

export const DOSING_LEVELS = [
  { id: 0, label: "LOW", rate: 0.45, chemUse: 2.0, color: "#58b8ff" },
  { id: 1, label: "OPTIMAL", rate: 1.0, chemUse: 4.3, color: "#4ee68d" },
  { id: 2, label: "HIGH", rate: 1.65, chemUse: 8.2, color: "#ff9f43" },
];

export const ENERGY_MODES = [
  { id: 0, label: "ECO", power: 0.65, energyUse: 1.9, regenBonus: 1.8, color: "#6be5a4" },
  { id: 1, label: "BALANCED", power: 1.0, energyUse: 4.0, regenBonus: 0.4, color: "#29d3e8" },
  { id: 2, label: "OVERDRIVE", power: 1.55, energyUse: 8.6, regenBonus: 0, color: "#ffca3a" },
];

export const PLAYER_CFG = {
  RADIUS: 15,
  SPEED: 230,
  SPRINT_MULT: 1.45,
  SPRINT_ENERGY_COST: 7.5,
  INTERACT_RANGE: 54,
  INVULN_DURATION: 1.15,
  KNOCKBACK_DECAY: 8.5,
};

export const RESOURCES = {
  INITIAL_CHEM: 84,
  INITIAL_ENERGY: 86,
  INITIAL_INTEGRITY: 100,
  MAX: 100,
  PASSIVE_ENERGY_REGEN: 2.6,
  PASSIVE_CHEM_DRIP: 0.55,
  BROWNOUT_THRESHOLD: 14,
  CHEM_STARVE_THRESHOLD: 4,
};

export const WATER_CFG = {
  PARCEL_RADIUS: 10,
  MAX_ACTIVE_PARCELS: 28,
  LITERS_PER_PARCEL: 50,
  OPTIMAL_TOLERANCE: 0.28,
};

export const SCORING = {
  CLEAN_PARCEL: 120,
  OPTIMAL_BONUS: 65,
  PICKUP_BONUS: 45,
  HAZARD_PENALTY: 35,
  SLUDGE_PENALTY: 55,
  INTEGRITY_BONUS_MULT: 10,
  TIME_BONUS_PER_SEC: 18,
};

export const PALETTE = {
  BG_FLOOR: "#081724",
  GRID_LINE: "#10283d",
  WALL_FILL: "#183954",
  WALL_STROKE: "#326992",
  PIPE_BG: "#0d2336",
  PIPE_FLOW: "#1d5f88",
  AQUA: "#29d3e8",
  CHEM: "#4ee68d",
  ENERGY: "#ffca3a",
  DANGER: "#ff5d6c",
  WARNING: "#ff9f43",
  TEXT: "#e6f4fa",
  MUTED: "#8cb2c9",
};
