import { GAME_SCREEN, RESOURCES } from "./config.js";

export function createInitialPlayer(spawn = { x: 160, y: 330 }) {
  return {
    x: spawn.x,
    y: spawn.y,
    vx: 0,
    vy: 0,
    knockVx: 0,
    knockVy: 0,
    facingX: 1,
    facingY: 0,
    sprinting: false,
    invulnTimer: 0,
    interactFlash: 0,
    nearestStationId: null,
    walkCycle: 0,
  };
}

export function createGameState(levelIndex = 0) {
  return {
    screen: GAME_SCREEN.TITLE,
    levelIndex,
    levelTitle: "",
    score: 0,
    carryScore: 0,
    combo: 0,
    bestCombo: 0,
    elapsedTime: 0,
    countdownRemaining: null,
    waterProcessed: 0,
    waterTarget: 1000,
    parcelsProcessed: 0,
    parcelsOptimal: 0,
    parcelsRejected: 0,
    chemicalReserve: RESOURCES.INITIAL_CHEM,
    energyReserve: RESOURCES.INITIAL_ENERGY,
    plantIntegrity: RESOURCES.INITIAL_INTEGRITY,
    dosingIndex: 1,
    energyModeIndex: 1,
    intakeOpen: true,
    turbidity: 0.5,
    recommendedDosing: 1,
    recommendedEnergy: 1,
    balanceStatus: "OPTIMAL",
    brownoutActive: false,
    chemStarvedActive: false,
    toxicityActive: false,
    gateCycleTime: 0,
    gatePhase: "OPEN",
    player: createInitialPlayer(),
    walls: [],
    gates: [],
    stations: [],
    pipeSegments: [],
    waypoints: [],
    parcels: [],
    pickups: [],
    hazards: [],
    particles: [],
    floatingTexts: [],
    spawnTimers: {
      parcel: 0.6,
      pickup: 2.5,
      hazard: 4.0,
      turbidityPhase: 0,
    },
    hintMessage: "",
    hintTimer: 0,
    loseReason: "",
    winStats: null,
    muted: false,
    screenShake: 0,
  };
}

export function applyLevelToState(state, levelData, { keepScore = false } = {}) {
  state.levelIndex = levelData.index;
  state.levelTitle = levelData.title;
  state.score = keepScore ? state.score : 0;
  state.carryScore = keepScore ? state.score : 0;
  state.combo = 0;
  state.elapsedTime = 0;
  state.countdownRemaining = levelData.countdownSeconds;
  state.waterProcessed = 0;
  state.waterTarget = levelData.waterTarget;
  state.parcelsProcessed = 0;
  state.parcelsOptimal = 0;
  state.parcelsRejected = 0;
  state.chemicalReserve = RESOURCES.INITIAL_CHEM;
  state.energyReserve = RESOURCES.INITIAL_ENERGY;
  state.plantIntegrity = RESOURCES.INITIAL_INTEGRITY;
  state.dosingIndex = 1;
  state.energyModeIndex = 1;
  state.intakeOpen = true;
  state.turbidity = levelData.baseTurbidity;
  state.recommendedDosing = 1;
  state.recommendedEnergy = 1;
  state.balanceStatus = "OPTIMAL";
  state.brownoutActive = false;
  state.chemStarvedActive = false;
  state.toxicityActive = false;
  state.gateCycleTime = 0;
  state.gatePhase = "OPEN";
  state.player = createInitialPlayer(levelData.playerSpawn);
  state.walls = levelData.walls.map((w) => ({ ...w }));
  state.gates = levelData.gates.map((g) => ({
    ...g,
    x: g.openRect.x,
    y: g.openRect.y,
    w: g.openRect.w,
    h: g.openRect.h,
    progress: 0,
    active: false,
    warning: false,
  }));
  state.stations = levelData.stations.map((s) => ({ ...s, pulse: 0 }));
  state.pipeSegments = levelData.pipeSegments.map((p) => ({ ...p }));
  state.waypoints = levelData.waypoints.map((wp) => ({ ...wp }));
  state.parcels = [];
  state.pickups = [];
  state.hazards = [];
  state.particles = [];
  state.floatingTexts = [];
  state.spawnTimers = {
    parcel: 0.4,
    pickup: 1.8,
    hazard: levelData.hazardInterval ?? 999,
    turbidityPhase: 0,
  };
  state.hintMessage = levelData.initialHint || "";
  state.hintTimer = levelData.initialHint ? 7.5 : 0;
  state.loseReason = "";
  state.winStats = null;
  state.screenShake = 0;
}

export function getHudSnapshot(state) {
  return {
    screen: state.screen,
    levelNumber: state.levelIndex + 1,
    levelTitle: state.levelTitle,
    score: Math.round(state.score),
    combo: state.combo,
    elapsedTime: state.elapsedTime,
    countdownRemaining: state.countdownRemaining,
    waterProcessed: state.waterProcessed,
    waterTarget: state.waterTarget,
    waterProgress: Math.min(1, state.waterProcessed / Math.max(1, state.waterTarget)),
    chemicalReserve: state.chemicalReserve,
    energyReserve: state.energyReserve,
    plantIntegrity: state.plantIntegrity,
    dosingIndex: state.dosingIndex,
    energyModeIndex: state.energyModeIndex,
    intakeOpen: state.intakeOpen,
    turbidity: state.turbidity,
    recommendedDosing: state.recommendedDosing,
    recommendedEnergy: state.recommendedEnergy,
    balanceStatus: state.balanceStatus,
    brownoutActive: state.brownoutActive,
    chemStarvedActive: state.chemStarvedActive,
    toxicityActive: state.toxicityActive,
    gatePhase: state.gatePhase,
  };
}
