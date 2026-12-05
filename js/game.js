import { CANVAS, DOSING_LEVELS, ENERGY_MODES, GAME_SCREEN } from "./config.js";
import { pointInRect } from "./collision.js";
import { applyLevelToState, createGameState } from "./state.js";
import { getLevelData, updateShiftingGeometry } from "./levels.js";
import { updatePlayer } from "./player.js";
import { adjustDosing, adjustEnergyMode, updateBalanceSystem } from "./balanceSystem.js";
import { updateWaterSystem } from "./waterSystem.js";
import { interactWithNearestStation, spawnPickup, updateEntities } from "./entities.js";
import { applyEventsToFeedback, spawnFloatingText, updateParticles } from "./particles.js";
import { evaluateWinLose, getOverlayButtons } from "./screens.js";
import { renderWorld } from "./rendererWorld.js";
import { renderEntities } from "./rendererEntities.js";
import { renderParticles } from "./particles.js";
import { renderHud } from "./rendererHud.js";
import { renderScreenOverlay } from "./rendererScreens.js";

export function createGameEngine({ input, audio, onHudSync = null }) {
  const state = createGameState(0);
  applyLevelToState(state, getLevelData(0), { keepScore: false });
  state.screen = GAME_SCREEN.TITLE;

  function syncUi() {
    if (onHudSync) onHudSync(state);
  }

  function startLevel(index, { keepScore = false } = {}) {
    const levelData = getLevelData(index);
    applyLevelToState(state, levelData, { keepScore });
    spawnPickup(state, levelData, "chemical");
    spawnPickup(state, levelData, "energy");
    state.screen = GAME_SCREEN.PLAYING;
    if (input) input.clearActions();
    syncUi();
  }

  function restartLevel() {
    const keepScore = state.levelIndex > 0;
    const savedCarry = state.carryScore;
    if (keepScore) {
      state.score = savedCarry;
    }
    startLevel(state.levelIndex, { keepScore });
  }

  function restartRun() {
    startLevel(0, { keepScore: false });
  }

  function togglePause() {
    if (state.screen === GAME_SCREEN.PLAYING) {
      state.screen = GAME_SCREEN.PAUSED;
      syncUi();
    } else if (state.screen === GAME_SCREEN.PAUSED) {
      state.screen = GAME_SCREEN.PLAYING;
      syncUi();
    }
  }

  function toggleMute() {
    if (!audio) return false;
    state.muted = audio.toggleMute();
    syncUi();
    return state.muted;
  }

  function handleOverlayButton(id) {
    if (audio) audio.unlock();
    if (id === "start_l1") startLevel(0, { keepScore: false });
    else if (id === "start_l2") startLevel(1, { keepScore: false });
    else if (id === "next_level") startLevel(1, { keepScore: true });
    else if (id === "resume") togglePause();
    else if (id === "restart_level") restartLevel();
    else if (id === "restart_run") restartRun();
  }

  function handleCanvasClick(canvasX, canvasY) {
    if (state.screen === GAME_SCREEN.PLAYING) return false;
    const buttons = getOverlayButtons(state);
    for (let i = 0; i < buttons.length; i++) {
      if (pointInRect(canvasX, canvasY, buttons[i])) {
        handleOverlayButton(buttons[i].id);
        return true;
      }
    }
    return false;
  }

  function step(rawDt) {
    const dt = Math.min(0.05, Math.max(0, rawDt));

    if (input) {
      if (input.consumeAction("mute")) {
        toggleMute();
      }
      if (input.consumeAction("restart")) {
        if (audio) audio.unlock();
        if (state.screen === GAME_SCREEN.VICTORY) {
          restartRun();
        } else if (state.screen !== GAME_SCREEN.TITLE) {
          restartLevel();
        }
        return;
      }
      if (input.consumeAction("pause")) {
        togglePause();
      }
      if (input.consumeAction("confirm")) {
        if (audio) audio.unlock();
        if (state.screen === GAME_SCREEN.TITLE) {
          startLevel(0, { keepScore: false });
          return;
        }
        if (state.screen === GAME_SCREEN.LEVEL_CLEAR) {
          startLevel(1, { keepScore: true });
          return;
        }
        if (state.screen === GAME_SCREEN.VICTORY) {
          restartRun();
          return;
        }
        if (state.screen === GAME_SCREEN.GAME_OVER) {
          restartLevel();
          return;
        }
      }
    }

    if (state.screen !== GAME_SCREEN.PLAYING) {
      return;
    }

    const levelData = getLevelData(state.levelIndex);
    const events = [];

    if (input) {
      if (input.consumeAction("chemDown") && adjustDosing(state, -1)) {
        const d = DOSING_LEVELS[state.dosingIndex];
        events.push({ type: "station_chem", x: state.player.x, y: state.player.y, label: d.label, color: d.color });
      }
      if (input.consumeAction("chemUp") && adjustDosing(state, 1)) {
        const d = DOSING_LEVELS[state.dosingIndex];
        events.push({ type: "station_chem", x: state.player.x, y: state.player.y, label: d.label, color: d.color });
      }
      if (input.consumeAction("energyDown") && adjustEnergyMode(state, -1)) {
        const e = ENERGY_MODES[state.energyModeIndex];
        events.push({ type: "station_energy", x: state.player.x, y: state.player.y, label: e.label, color: e.color });
      }
      if (input.consumeAction("energyUp") && adjustEnergyMode(state, 1)) {
        const e = ENERGY_MODES[state.energyModeIndex];
        events.push({ type: "station_energy", x: state.player.x, y: state.player.y, label: e.label, color: e.color });
      }
      if (input.consumeAction("interact")) {
        if (audio) audio.unlock();
        const ev = interactWithNearestStation(state);
        if (ev) {
          events.push(ev);
        } else {
          spawnFloatingText(state, state.player.x, state.player.y - 24, "MOVE NEAR STATION", "#8cb2c9");
        }
      }
    }

    const moveVec = input ? input.getMovementVector() : { x: 0, y: 0 };
    const sprinting = input ? input.isSprinting() : false;

    updateShiftingGeometry(state, dt);
    updatePlayer(state, moveVec, sprinting, dt);

    const balanceEvents = updateBalanceSystem(state, dt);
    const waterEvents = updateWaterSystem(state, levelData, dt);
    const entityEvents = updateEntities(state, levelData, dt);

    events.push(...balanceEvents, ...waterEvents, ...entityEvents);
    applyEventsToFeedback(state, events);
    if (audio) audio.playForEvents(events);

    updateParticles(state, dt);

    // Dynamic Level 1 onboarding guidance when no hint is active
    if (state.levelIndex === 0 && state.hintTimer <= 0) {
      if (state.chemicalReserve < 35) {
        state.hintMessage = "Chemical reserve low! Collect a green CHEM drum on the floor.";
        state.hintTimer = 4.5;
      } else if (state.energyReserve < 35) {
        state.hintMessage = "Energy grid low! Collect a gold PWR cell or press Q for ECO.";
        state.hintTimer = 4.5;
      } else if (state.recommendedDosing === 2 && state.dosingIndex < 2) {
        state.hintMessage = "Turbidity spike! Press 2 (HIGH dose) & Z (OVERDRIVE) to match REQ.";
        state.hintTimer = 4.5;
      } else if (state.recommendedDosing === 0 && state.dosingIndex > 0) {
        state.hintMessage = "Low turbidity! Press 1 (LOW dose) & Q (ECO) to conserve supplies.";
        state.hintTimer = 4.5;
      }
    }

    const outcome = evaluateWinLose(state, dt);
    if (outcome) {
      if (audio) {
        if (outcome === "game_over") audio.playGameOver();
        else audio.playLevelClear();
      }
      syncUi();
    }
  }

  function render(ctx, timeSec) {
    ctx.save();
    if (state.screenShake > 0) {
      const mag = state.screenShake * 16;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    renderWorld(ctx, state, timeSec);
    renderEntities(ctx, state, timeSec);
    renderParticles(ctx, state);
    ctx.restore();

    renderHud(ctx, state, timeSec);
    renderScreenOverlay(ctx, state);
  }

  return {
    getState: () => state,
    startLevel,
    restartLevel,
    restartRun,
    togglePause,
    toggleMute,
    handleCanvasClick,
    step,
    render,
    getCanvasDimensions: () => ({ width: CANVAS.WIDTH, height: CANVAS.HEIGHT }),
  };
}
