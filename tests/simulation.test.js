import test from "node:test";
import assert from "node:assert/strict";

import { CANVAS, GAME_SCREEN, PLAYER_CFG } from "../js/config.js";
import {
  circlesOverlap,
  resolveCircleRect,
  resolveCircleWorldBounds,
} from "../js/collision.js";
import { applyLevelToState, createGameState, getHudSnapshot } from "../js/state.js";
import { getActiveObstacles, getLevelData, updateShiftingGeometry } from "../js/levels.js";
import {
  adjustDosing,
  adjustEnergyMode,
  cycleDosing,
  cycleEnergyMode,
  updateBalanceSystem,
} from "../js/balanceSystem.js";
import { createInputController } from "../js/input.js";
import { createGameEngine } from "../js/game.js";

test("collision utilities resolve circle vs wall and world bounds", () => {
  const entity = { x: 280, y: 260 };
  const wall = { x: 270, y: 245, w: 170, h: 42 };
  const collided = resolveCircleRect(entity, PLAYER_CFG.RADIUS, wall);
  assert.equal(collided, true);

  // Verify entity was ejected cleanly out of the wall
  const stillInside =
    entity.x > wall.x - PLAYER_CFG.RADIUS &&
    entity.x < wall.x + wall.w + PLAYER_CFG.RADIUS &&
    entity.y > wall.y - PLAYER_CFG.RADIUS &&
    entity.y < wall.y + wall.h + PLAYER_CFG.RADIUS;
  assert.equal(stillInside, false);

  const outOfBounds = { x: 2, y: 40 };
  assert.equal(resolveCircleWorldBounds(outOfBounds, PLAYER_CFG.RADIUS, CANVAS), true);
  assert.equal(outOfBounds.x, CANVAS.FLOOR_LEFT + PLAYER_CFG.RADIUS);
  assert.equal(outOfBounds.y, CANVAS.FLOOR_TOP + PLAYER_CFG.RADIUS);

  assert.equal(circlesOverlap(100, 100, 15, 120, 100, 10), true);
  assert.equal(circlesOverlap(100, 100, 15, 140, 100, 10), false);
});

test("Level 1 is low-hazard static and Level 2 activates shifting geometry and countdown", () => {
  const l1 = getLevelData(0);
  const l2 = getLevelData(1);

  assert.equal(l1.countdownSeconds, null);
  assert.equal(l1.gates.length, 0);
  assert.equal(l1.maxHazards, 0);
  assert.equal(l1.waterTarget, 1000);

  assert.equal(l2.countdownSeconds, 95);
  assert.equal(l2.gates.length, 3);
  assert.ok(l2.maxHazards > 0);
  assert.equal(l2.waterTarget, 1500);

  const state = createGameState(1);
  applyLevelToState(state, l2);

  // Step through cycle to confirm Group A closes, then Group B closes
  for (let i = 0; i < 20; i++) {
    updateShiftingGeometry(state, 0.1);
  }
  const groupAGates = state.gates.filter((g) => g.group === "A");
  const groupBGates = state.gates.filter((g) => g.group === "B");
  assert.ok(groupAGates.every((g) => g.active));
  assert.ok(groupBGates.every((g) => !g.active));
  assert.ok(getActiveObstacles(state).length > state.walls.length);

  // Advance into Group B locked window (~7s total)
  for (let i = 0; i < 55; i++) {
    updateShiftingGeometry(state, 0.1);
  }
  assert.ok(groupBGates.every((g) => g.active));
});

test("chemical and energy balancing detects overdose, brownout, and eco recovery", () => {
  const state = createGameState(0);
  applyLevelToState(state, getLevelData(0));

  // Clamp & cycle checks
  assert.equal(adjustDosing(state, 1), true);
  assert.equal(state.dosingIndex, 2);
  assert.equal(adjustDosing(state, 1), false);
  assert.equal(cycleDosing(state), 0);

  assert.equal(adjustEnergyMode(state, -1), true);
  assert.equal(state.energyModeIndex, 0);
  assert.equal(cycleEnergyMode(state), 1);

  // Overdose condition: HIGH dosing on LOW turbidity
  state.recommendedDosing = 0;
  state.dosingIndex = 2;
  updateBalanceSystem(state, 0.1);
  assert.equal(state.toxicityActive, true);
  assert.equal(state.balanceStatus, "OVERDOSE");

  // Brownout detection + ECO recovery
  state.dosingIndex = 1;
  state.recommendedDosing = 1;
  state.energyReserve = 10;
  updateBalanceSystem(state, 0.1);
  assert.equal(state.brownoutActive, true);
  assert.equal(state.balanceStatus, "BROWNOUT");

  state.energyModeIndex = 0; // ECO
  state.intakeOpen = false;
  const before = state.energyReserve;
  updateBalanceSystem(state, 2.0);
  assert.ok(state.energyReserve > before);
});

test("full engine simulation completes Level 1, advances to Level 2, handles lose and restart", () => {
  const input = createInputController(null);
  const engine = createGameEngine({ input, audio: null });
  const state = engine.getState();

  assert.equal(state.screen, GAME_SCREEN.TITLE);

  // Start Level 1 via confirm action
  input.triggerAction("confirm");
  engine.step(0.016);
  assert.equal(state.screen, GAME_SCREEN.PLAYING);
  assert.equal(state.levelIndex, 0);

  // Simulate balanced operator running Level 1 until quota reached
  let steps = 0;
  while (state.screen === GAME_SCREEN.PLAYING && steps < 4000) {
    // Keep operator matching recommended dosing & energy and refilling reserves if low
    state.dosingIndex = state.recommendedDosing;
    state.energyModeIndex = state.recommendedEnergy;
    if (state.chemicalReserve < 45) state.chemicalReserve = 80;
    if (state.energyReserve < 45) state.energyReserve = 80;
    engine.step(0.04);
    steps++;
  }

  assert.equal(state.screen, GAME_SCREEN.LEVEL_CLEAR);
  assert.ok(state.waterProcessed >= 1000);
  assert.ok(state.score > 0);

  // Confirm advances to Level 2 keeping score
  const l1Score = state.score;
  input.triggerAction("confirm");
  engine.step(0.016);
  assert.equal(state.screen, GAME_SCREEN.PLAYING);
  assert.equal(state.levelIndex, 1);
  assert.equal(state.score, l1Score);
  assert.ok(state.countdownRemaining <= 95);

  // Verify HUD snapshot tracks Level 2 countdown and target
  const hud = getHudSnapshot(state);
  assert.equal(hud.levelNumber, 2);
  assert.equal(hud.waterTarget, 1500);

  // Simulate Level 2 victory
  steps = 0;
  while (state.screen === GAME_SCREEN.PLAYING && steps < 4000) {
    state.dosingIndex = state.recommendedDosing;
    state.energyModeIndex = state.recommendedEnergy;
    if (state.chemicalReserve < 45) state.chemicalReserve = 80;
    if (state.energyReserve < 45) state.energyReserve = 80;
    engine.step(0.04);
    steps++;
  }
  assert.equal(state.screen, GAME_SCREEN.VICTORY);
  assert.ok(state.waterProcessed >= 1500);

  // Test Level 2 countdown game over + restart reset
  engine.startLevel(1, { keepScore: false });
  state.intakeOpen = false;
  state.countdownRemaining = 0.05;
  engine.step(0.04);
  engine.step(0.04);
  assert.equal(state.screen, GAME_SCREEN.GAME_OVER);
  assert.match(state.loseReason, /Countdown expired/);

  input.triggerAction("restart");
  engine.step(0.016);
  assert.equal(state.screen, GAME_SCREEN.PLAYING);
  assert.equal(state.waterProcessed, 0);
  assert.equal(state.countdownRemaining, 95);
});
