import { CANVAS } from "./config.js";
import { lerp } from "./collision.js";

export const LEVELS = [
  {
    index: 0,
    title: "Level 1: Training Sector",
    subtitle: "Low-hazard floor — balance chemicals & energy to process 1,000 L",
    waterTarget: 1000,
    countdownSeconds: null,
    baseTurbidity: 0.48,
    turbidityAmplitude: 0.24,
    turbiditySpeed: 0.28,
    parcelSpawnInterval: 2.1,
    pickupInterval: 5.5,
    maxPickups: 4,
    hazardInterval: 999,
    maxHazards: 0,
    playerSpawn: { x: 210, y: 330 },
    initialHint:
      "Balance Chemical Dosing (1/2) & Energy Load (Q/Z) to match incoming water turbidity!",
    walls: [
      // Treatment basin structures (solid obstacles with clear walkways around them)
      { x: 270, y: 245, w: 170, h: 42, label: "COAGULATION TANK" },
      { x: 545, y: 365, w: 175, h: 42, label: "FILTRATION CORE" },
      // Small safety pillar dividers
      { x: 475, y: 120, w: 28, h: 72, label: "" },
      { x: 475, y: 465, w: 28, h: 72, label: "" },
    ],
    gates: [],
    stations: [
      {
        id: "intake",
        kind: "intake",
        label: "INTAKE VALVE",
        hint: "E: Toggle Flow",
        x: 118,
        y: 215,
        r: 24,
        color: "#29d3e8",
      },
      {
        id: "chemical",
        kind: "chemical",
        label: "CHEM DOSER",
        hint: "E or 1/2: Dose",
        x: 355,
        y: 178,
        r: 26,
        color: "#4ee68d",
      },
      {
        id: "energy",
        kind: "energy",
        label: "TURBINE GRID",
        hint: "E or Q/Z: Power",
        x: 632,
        y: 478,
        r: 26,
        color: "#ffca3a",
      },
      {
        id: "purge",
        kind: "purge",
        label: "PURGE / REPAIR",
        hint: "E: Stabilize +12%",
        x: 815,
        y: 185,
        r: 24,
        color: "#7dd3fc",
      },
    ],
    pipeSegments: [
      { x1: 72, y1: 335, x2: 268, y2: 335 },
      { x1: 268, y1: 335, x2: 268, y2: 266 },
      { x1: 268, y1: 266, x2: 440, y2: 266 },
      { x1: 440, y1: 266, x2: 498, y2: 266 },
      { x1: 498, y1: 266, x2: 498, y2: 386 },
      { x1: 498, y1: 386, x2: 720, y2: 386 },
      { x1: 720, y1: 386, x2: 790, y2: 386 },
      { x1: 790, y1: 386, x2: 790, y2: 315 },
      { x1: 790, y1: 315, x2: 892, y2: 315 },
    ],
    waypoints: [
      { x: 72, y: 335, stage: "intake" },
      { x: 268, y: 335, stage: "intake" },
      { x: 268, y: 266, stage: "chem" },
      { x: 440, y: 266, stage: "chem" },
      { x: 498, y: 266, stage: "transit" },
      { x: 498, y: 386, stage: "filter" },
      { x: 720, y: 386, stage: "filter" },
      { x: 790, y: 386, stage: "output" },
      { x: 790, y: 315, stage: "output" },
      { x: 892, y: 315, stage: "done" },
    ],
    pickupZones: [
      { x: 165, y: 455 },
      { x: 355, y: 465 },
      { x: 560, y: 175 },
      { x: 795, y: 475 },
      { x: 215, y: 145 },
      { x: 675, y: 210 },
    ],
    hazardZones: [],
  },
  {
    index: 1,
    title: "Level 2: Surge Sector",
    subtitle: "Shifting hydraulic gates & 95s countdown — process 1,500 L!",
    waterTarget: 1500,
    countdownSeconds: 95,
    baseTurbidity: 0.54,
    turbidityAmplitude: 0.36,
    turbiditySpeed: 0.44,
    parcelSpawnInterval: 1.65,
    pickupInterval: 4.8,
    maxPickups: 5,
    hazardInterval: 7.5,
    maxHazards: 3,
    playerSpawn: { x: 170, y: 340 },
    initialHint:
      "Watch flashing bulkheads! Navigate shifting gates and beat the 95s countdown.",
    walls: [
      // Core basins
      { x: 250, y: 225, w: 165, h: 40, label: "COAGULATION TANK" },
      { x: 545, y: 375, w: 170, h: 40, label: "TURBINE FILTER" },
      // Fixed structural piers anchoring the shifting gates
      { x: 460, y: 80, w: 28, h: 52, label: "" },
      { x: 460, y: 278, w: 28, h: 42, label: "" },
      { x: 735, y: 415, w: 28, h: 169, label: "" },
    ],
    gates: [
      {
        id: "gate_north",
        label: "BULKHEAD A",
        group: "A",
        openRect: { x: 462, y: 132, w: 24, h: 16 },
        closedRect: { x: 462, y: 132, w: 24, h: 146 },
      },
      {
        id: "gate_south",
        label: "BRIDGE B",
        group: "B",
        openRect: { x: 265, y: 332, w: 18, h: 24 },
        closedRect: { x: 265, y: 332, w: 170, h: 24 },
      },
      {
        id: "gate_east",
        label: "FLOODGATE A",
        group: "A",
        openRect: { x: 737, y: 220, w: 24, h: 16 },
        closedRect: { x: 737, y: 220, w: 24, h: 155 },
      },
    ],
    stations: [
      {
        id: "intake",
        kind: "intake",
        label: "INTAKE VALVE",
        hint: "E: Toggle Flow",
        x: 112,
        y: 205,
        r: 24,
        color: "#29d3e8",
      },
      {
        id: "chemical",
        kind: "chemical",
        label: "CHEM DOSER",
        hint: "E or 1/2: Dose",
        x: 332,
        y: 162,
        r: 26,
        color: "#4ee68d",
      },
      {
        id: "energy",
        kind: "energy",
        label: "TURBINE GRID",
        hint: "E or Q/Z: Power",
        x: 630,
        y: 488,
        r: 26,
        color: "#ffca3a",
      },
      {
        id: "purge",
        kind: "purge",
        label: "PURGE / REPAIR",
        hint: "E: Stabilize +12%",
        x: 845,
        y: 175,
        r: 24,
        color: "#7dd3fc",
      },
    ],
    pipeSegments: [
      { x1: 66, y1: 335, x2: 248, y2: 335 },
      { x1: 248, y1: 335, x2: 248, y2: 245 },
      { x1: 248, y1: 245, x2: 415, y2: 245 },
      { x1: 415, y1: 245, x2: 505, y2: 245 },
      { x1: 505, y1: 245, x2: 505, y2: 395 },
      { x1: 505, y1: 395, x2: 715, y2: 395 },
      { x1: 715, y1: 395, x2: 805, y2: 395 },
      { x1: 805, y1: 395, x2: 805, y2: 310 },
      { x1: 805, y1: 310, x2: 896, y2: 310 },
    ],
    waypoints: [
      { x: 66, y: 335, stage: "intake" },
      { x: 248, y: 335, stage: "intake" },
      { x: 248, y: 245, stage: "chem" },
      { x: 415, y: 245, stage: "chem" },
      { x: 505, y: 245, stage: "transit" },
      { x: 505, y: 395, stage: "filter" },
      { x: 715, y: 395, stage: "filter" },
      { x: 805, y: 395, stage: "output" },
      { x: 805, y: 310, stage: "output" },
      { x: 896, y: 310, stage: "done" },
    ],
    pickupZones: [
      { x: 145, y: 485 },
      { x: 355, y: 495 },
      { x: 585, y: 175 },
      { x: 855, y: 475 },
      { x: 205, y: 130 },
      { x: 665, y: 215 },
    ],
    hazardZones: [
      { x: 210, y: 445, kind: "sludge" },
      { x: 380, y: 435, kind: "arc" },
      { x: 565, y: 235, kind: "sludge" },
      { x: 660, y: 285, kind: "arc" },
      { x: 830, y: 405, kind: "sludge" },
    ],
  },
];

export function getLevelData(index) {
  return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, index))];
}

/**
 * Updates shifting hydraulic bulkheads in Level 2.
 * Cycle period = 12s:
 *  0.0..3.6s: Group A closed, Group B open
 *  3.6..5.4s: Transition (Group B warning, Group A opening)
 *  5.4..9.0s: Group B closed, Group A open
 *  9.0..12.0s: Transition (Group A warning, Group B opening)
 */
export function updateShiftingGeometry(state, dt) {
  if (!state.gates || state.gates.length === 0) {
    state.gatePhase = "STATIC";
    return;
  }

  const PERIOD = 12.0;
  state.gateCycleTime = (state.gateCycleTime + dt) % PERIOD;
  const t = state.gateCycleTime;

  let targetA = 0;
  let targetB = 0;
  let warnA = false;
  let warnB = false;

  if (t < 3.6) {
    targetA = 1;
    targetB = 0;
    state.gatePhase = "GROUP A LOCKED";
  } else if (t < 5.4) {
    targetA = 0;
    targetB = 0;
    warnB = true;
    state.gatePhase = "SHIFTING -> B";
  } else if (t < 9.6) {
    targetA = 0;
    targetB = 1;
    state.gatePhase = "GROUP B LOCKED";
  } else {
    targetA = 0;
    targetB = 0;
    warnA = true;
    state.gatePhase = "SHIFTING -> A";
  }

  const moveSpeed = 3.2;
  for (let i = 0; i < state.gates.length; i++) {
    const gate = state.gates[i];
    const target = gate.group === "A" ? targetA : targetB;
    gate.warning = gate.group === "A" ? warnA : warnB;

    if (gate.progress < target) {
      gate.progress = Math.min(target, gate.progress + moveSpeed * dt);
    } else if (gate.progress > target) {
      gate.progress = Math.max(target, gate.progress - moveSpeed * dt);
    }

    gate.x = lerp(gate.openRect.x, gate.closedRect.x, gate.progress);
    gate.y = lerp(gate.openRect.y, gate.closedRect.y, gate.progress);
    gate.w = lerp(gate.openRect.w, gate.closedRect.w, gate.progress);
    gate.h = lerp(gate.openRect.h, gate.closedRect.h, gate.progress);
    gate.active = gate.progress > 0.25;
  }
}

export function getActiveObstacles(state) {
  const obstacles = state.walls.slice();
  for (let i = 0; i < state.gates.length; i++) {
    if (state.gates[i].active) {
      obstacles.push(state.gates[i]);
    }
  }
  return obstacles;
}

export function getFloorBounds() {
  return CANVAS;
}
