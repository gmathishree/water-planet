import { CANVAS, GAME_SCREEN, PALETTE } from "./config.js";
import { formatTime } from "./rendererHud.js";
import { getOverlayButtons } from "./screens.js";

export function renderScreenOverlay(ctx, state) {
  if (state.screen === GAME_SCREEN.PLAYING) return;

  ctx.save();
  ctx.fillStyle = "rgba(4, 12, 20, 0.78)";
  ctx.fillRect(0, 0, CANVAS.WIDTH, CANVAS.HEIGHT);

  const cx = CANVAS.WIDTH / 2;
  const cardW = 560;
  const cardH = 330;
  const cardX = cx - cardW / 2;
  const cardY = 145;

  // Modal panel
  ctx.fillStyle = "#0d2234";
  ctx.strokeStyle =
    state.screen === GAME_SCREEN.GAME_OVER
      ? PALETTE.DANGER
      : state.screen === GAME_SCREEN.VICTORY || state.screen === GAME_SCREEN.LEVEL_CLEAR
      ? PALETTE.CHEM
      : PALETTE.AQUA;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 14);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "center";

  if (state.screen === GAME_SCREEN.TITLE) {
    drawBadge(ctx, cx, cardY + 34, "SIMULATION G0294", PALETTE.AQUA);
    drawHeading(ctx, cx, cardY + 78, "0294: WATER PLANT", PALETTE.TEXT);
    drawBodyLines(ctx, cx, cardY + 114, [
      "Process water while balancing chemical dosing & energy usage.",
      "Level 1: Low-hazard training floor — reach 1,000 L processed.",
      "Level 2: Shifting hydraulic gates + 95s countdown — reach 1,500 L.",
      "Move: WASD / Arrows  |  Station: E/Space  |  Dose: 1/2  |  Power: Q/Z",
    ]);
  } else if (state.screen === GAME_SCREEN.PAUSED) {
    drawBadge(ctx, cx, cardY + 42, `LEVEL ${state.levelIndex + 1}`, PALETTE.AQUA);
    drawHeading(ctx, cx, cardY + 95, "SIMULATION PAUSED", PALETTE.TEXT);
    drawBodyLines(ctx, cx, cardY + 142, [
      `Water: ${state.waterProcessed} / ${state.waterTarget} L`,
      "Press P or Resume to continue operations.",
    ]);
  } else if (state.screen === GAME_SCREEN.LEVEL_CLEAR) {
    const s = state.winStats || {};
    drawBadge(ctx, cx, cardY + 34, "LEVEL 1 COMPLETE", PALETTE.CHEM);
    drawHeading(ctx, cx, cardY + 76, "SECTOR STABILIZED!", PALETTE.TEXT);
    drawBodyLines(ctx, cx, cardY + 116, [
      `Processed: ${s.waterProcessed || state.waterProcessed} L   |   Time: ${formatTime(s.elapsedTime || state.elapsedTime)}`,
      `Integrity Bonus: +${s.integrityBonus || 0}   |   Score: ${s.totalScore || Math.round(state.score)}`,
      "Next: Level 2 introduces shifting hydraulic bulkheads, floor hazards,",
      "and a strict 95-second countdown constraint!",
    ]);
  } else if (state.screen === GAME_SCREEN.VICTORY) {
    const s = state.winStats || {};
    drawBadge(ctx, cx, cardY + 34, "ALL SECTORS CLEARED", PALETTE.CHEM);
    drawHeading(ctx, cx, cardY + 76, "WATER PLANT MASTERED!", PALETTE.CHEM);
    drawBodyLines(ctx, cx, cardY + 118, [
      `Final Score: ${(s.totalScore || Math.round(state.score)).toLocaleString()}`,
      `Best Optimal Combo: x${s.bestCombo || state.bestCombo}   |   Integrity Bonus: +${s.integrityBonus || 0}`,
      `Countdown Time Bonus: +${s.timeBonus || 0} (${formatTime(s.countdownRemaining || 0)} left)`,
      "Chemical dosing and grid energy balanced under full surge load.",
    ]);
  } else if (state.screen === GAME_SCREEN.GAME_OVER) {
    drawBadge(ctx, cx, cardY + 34, `LEVEL ${state.levelIndex + 1} FAILED`, PALETTE.DANGER);
    drawHeading(ctx, cx, cardY + 76, "PLANT SHUTDOWN", PALETTE.DANGER);
    drawBodyLines(ctx, cx, cardY + 120, [
      state.loseReason || "Operations halted before quota completion.",
      `Water Processed: ${state.waterProcessed} / ${state.waterTarget} L`,
      `Score: ${Math.round(state.score).toLocaleString()}   |   Integrity: ${Math.round(state.plantIntegrity)}%`,
    ]);
  }

  // Render clickable buttons
  const buttons = getOverlayButtons(state);
  for (let i = 0; i < buttons.length; i++) {
    const b = buttons[i];
    ctx.fillStyle = b.primary ? PALETTE.AQUA : "#163854";
    ctx.strokeStyle = b.primary ? "#b6f6ff" : "#3a7099";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    ctx.stroke();

    ctx.font = "bold 13px 'Segoe UI', sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillStyle = b.primary ? "#061420" : PALETTE.TEXT;
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2);
  }

  ctx.restore();
}

function drawBadge(ctx, cx, y, text, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(cx - 88, y - 12, 176, 24, 12);
  ctx.fill();
  ctx.font = "bold 11px 'Segoe UI', sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#061522";
  ctx.fillText(text, cx, y);
}

function drawHeading(ctx, cx, y, text, color) {
  ctx.font = "bold 28px 'Segoe UI', sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, cx, y);
}

function drawBodyLines(ctx, cx, startY, lines) {
  ctx.font = "14px 'Segoe UI', sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#c9e4f3";
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], cx, startY + i * 26);
  }
}
