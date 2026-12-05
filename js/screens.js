import { CANVAS, GAME_SCREEN, SCORING } from "./config.js";

export function evaluateWinLose(state, dt) {
  state.elapsedTime += dt;

  if (state.countdownRemaining !== null) {
    state.countdownRemaining = Math.max(0, state.countdownRemaining - dt);
  }

  // Check Win condition first if quota reached on the same tick
  if (state.waterProcessed >= state.waterTarget) {
    const integrityBonus = Math.round(state.plantIntegrity * SCORING.INTEGRITY_BONUS_MULT);
    const timeBonus =
      state.countdownRemaining !== null
        ? Math.round(state.countdownRemaining * SCORING.TIME_BONUS_PER_SEC)
        : 0;

    state.score += integrityBonus + timeBonus;
    state.winStats = {
      levelNumber: state.levelIndex + 1,
      waterProcessed: state.waterProcessed,
      integrity: Math.round(state.plantIntegrity),
      integrityBonus,
      timeBonus,
      bestCombo: state.bestCombo,
      elapsedTime: state.elapsedTime,
      countdownRemaining: state.countdownRemaining,
      totalScore: Math.round(state.score),
    };

    if (state.levelIndex === 0) {
      state.screen = GAME_SCREEN.LEVEL_CLEAR;
      return "level_clear";
    }
    state.screen = GAME_SCREEN.VICTORY;
    return "victory";
  }

  // Check Lose conditions
  if (state.plantIntegrity <= 0) {
    state.screen = GAME_SCREEN.GAME_OVER;
    state.loseReason =
      "Plant integrity collapsed from untreated sludge, chemical overdose, or floor hazards.";
    return "game_over";
  }

  if (state.countdownRemaining !== null && state.countdownRemaining <= 0) {
    state.screen = GAME_SCREEN.GAME_OVER;
    state.loseReason = `Countdown expired at ${state.waterProcessed} / ${state.waterTarget} L processed.`;
    return "game_over";
  }

  return null;
}

export function getOverlayButtons(state) {
  const cx = CANVAS.WIDTH / 2;

  if (state.screen === GAME_SCREEN.TITLE) {
    return [
      { id: "start_l1", label: "START LEVEL 1", x: cx - 195, y: 405, w: 185, h: 44, primary: true },
      { id: "start_l2", label: "PLAY LEVEL 2", x: cx + 10, y: 405, w: 185, h: 44, primary: false },
    ];
  }

  if (state.screen === GAME_SCREEN.PAUSED) {
    return [
      { id: "resume", label: "RESUME (P)", x: cx - 175, y: 345, w: 165, h: 42, primary: true },
      { id: "restart_level", label: "RESTART (R)", x: cx + 10, y: 345, w: 165, h: 42, primary: false },
    ];
  }

  if (state.screen === GAME_SCREEN.LEVEL_CLEAR) {
    return [
      { id: "next_level", label: "PROCEED TO LEVEL 2", x: cx - 195, y: 410, w: 210, h: 44, primary: true },
      { id: "restart_level", label: "REPLAY L1", x: cx + 25, y: 410, w: 160, h: 44, primary: false },
    ];
  }

  if (state.screen === GAME_SCREEN.VICTORY) {
    return [
      { id: "restart_run", label: "PLAY AGAIN (ENTER)", x: cx - 110, y: 415, w: 220, h: 44, primary: true },
    ];
  }

  if (state.screen === GAME_SCREEN.GAME_OVER) {
    return [
      { id: "restart_level", label: "RETRY LEVEL (R)", x: cx - 185, y: 395, w: 175, h: 44, primary: true },
      { id: "restart_run", label: "NEW RUN (L1)", x: cx + 10, y: 395, w: 175, h: 44, primary: false },
    ];
  }

  return [];
}
