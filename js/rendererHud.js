import { CANVAS, DOSING_LEVELS, ENERGY_MODES, PALETTE } from "./config.js";
import { getHudSnapshot } from "./state.js";

export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function renderHud(ctx, state, timeSec) {
  const hud = getHudSnapshot(state);

  ctx.save();

  // HUD background bar
  ctx.fillStyle = "#0b1e2e";
  ctx.fillRect(0, 0, CANVAS.WIDTH, CANVAS.HUD_HEIGHT);
  ctx.strokeStyle = "#1f4769";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, CANVAS.HUD_HEIGHT);
  ctx.lineTo(CANVAS.WIDTH, CANVAS.HUD_HEIGHT);
  ctx.stroke();

  // 1. Level, Timer, and Score block
  drawLevelAndTimer(ctx, hud, timeSec);

  // 2. Water Quota & Turbidity block
  drawWaterQuota(ctx, hud);

  // 3. Chemical Reserve & Dosing Mode
  const dosing = DOSING_LEVELS[hud.dosingIndex];
  const recDosing = DOSING_LEVELS[hud.recommendedDosing];
  drawResourcePanel(ctx, {
    x: 432,
    y: 8,
    w: 174,
    h: 58,
    title: "CHEMICAL",
    pct: hud.chemicalReserve / 100,
    barColor: hud.chemStarvedActive
      ? PALETTE.DANGER
      : hud.toxicityActive
      ? PALETTE.WARNING
      : PALETTE.CHEM,
    modeText: `DOSE: ${dosing.label}`,
    modeColor: dosing.color,
    targetText: `REQ: ${recDosing.label}`,
    warn: hud.chemStarvedActive || hud.toxicityActive,
  });

  // 4. Energy Grid & Load Mode
  const energy = ENERGY_MODES[hud.energyModeIndex];
  const recEnergy = ENERGY_MODES[hud.recommendedEnergy];
  drawResourcePanel(ctx, {
    x: 616,
    y: 8,
    w: 174,
    h: 58,
    title: "ENERGY",
    pct: hud.energyReserve / 100,
    barColor: hud.brownoutActive ? PALETTE.DANGER : PALETTE.ENERGY,
    modeText: `PWR: ${energy.label}`,
    modeColor: energy.color,
    targetText: `REQ: ${recEnergy.label}`,
    warn: hud.brownoutActive,
  });

  // 5. Plant Integrity & Balance Status
  drawIntegrityPanel(ctx, hud);

  // 6. Contextual bottom hint / Level 2 gate status bar
  renderBottomBar(ctx, state, hud);

  ctx.restore();
}

function drawLevelAndTimer(ctx, hud, timeSec) {
  ctx.fillStyle = "#122c42";
  ctx.strokeStyle = "#29557a";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(14, 8, 192, 58, 7);
  ctx.fill();
  ctx.stroke();

  // Level badge
  ctx.fillStyle = PALETTE.AQUA;
  ctx.beginPath();
  ctx.roundRect(22, 14, 62, 18, 4);
  ctx.fill();
  ctx.font = "bold 10px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#061522";
  ctx.fillText(`LEVEL ${hud.levelNumber}`, 53, 23);

  // Timer (Elapsed for L1, Countdown for L2)
  const isCountdown = hud.countdownRemaining !== null;
  const timeVal = isCountdown ? hud.countdownRemaining : hud.elapsedTime;
  const urgent = isCountdown && timeVal <= 20;
  const timeStr = `${isCountdown ? "TIME" : "ELAPSED"} ${formatTime(timeVal)}`;

  ctx.font = "bold 12px 'Segoe UI', sans-serif";
  ctx.textAlign = "right";
  ctx.fillStyle = urgent
    ? Math.sin(timeSec * 10) > 0
      ? PALETTE.DANGER
      : "#ffd2d7"
    : PALETTE.TEXT;
  ctx.fillText(timeStr, 198, 23);

  // Score + Combo
  ctx.textAlign = "left";
  ctx.font = "bold 13px 'Segoe UI', sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(`SCORE ${hud.score.toLocaleString()}`, 22, 48);

  if (hud.combo > 1) {
    ctx.textAlign = "right";
    ctx.font = "bold 11px 'Segoe UI', sans-serif";
    ctx.fillStyle = PALETTE.CHEM;
    ctx.fillText(`x${hud.combo} OPT`, 198, 48);
  }
}

function drawWaterQuota(ctx, hud) {
  const x = 216;
  const y = 8;
  const w = 206;
  const h = 58;

  ctx.fillStyle = "#122c42";
  ctx.strokeStyle = "#29557a";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 7);
  ctx.fill();
  ctx.stroke();

  ctx.font = "bold 10px 'Segoe UI', sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = PALETTE.MUTED;
  ctx.fillText("WATER PROCESSED", x + 10, y + 15);

  ctx.textAlign = "right";
  ctx.fillStyle = PALETTE.AQUA;
  ctx.fillText(`${hud.waterProcessed} / ${hud.waterTarget} L`, x + w - 10, y + 15);

  // Progress bar
  const barX = x + 10;
  const barY = y + 23;
  const barW = w - 20;
  const barH = 12;
  ctx.fillStyle = "#081724";
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 4);
  ctx.fill();

  const fillW = Math.max(0, barW * hud.waterProgress);
  if (fillW > 0) {
    ctx.fillStyle = PALETTE.AQUA;
    ctx.beginPath();
    ctx.roundRect(barX, barY, fillW, barH, 4);
    ctx.fill();
  }

  // Incoming turbidity & intake state
  const turbPct = Math.round(hud.turbidity * 100);
  const turbLabel = turbPct < 36 ? "LOW" : turbPct <= 68 ? "MED" : "HIGH";
  ctx.textAlign = "left";
  ctx.font = "bold 10px 'Segoe UI', sans-serif";
  ctx.fillStyle = turbPct > 68 ? PALETTE.WARNING : PALETTE.TEXT;
  ctx.fillText(`TURBIDITY: ${turbLabel} (${turbPct}%)`, x + 10, y + 48);

  ctx.textAlign = "right";
  ctx.fillStyle = hud.intakeOpen ? PALETTE.CHEM : PALETTE.WARNING;
  ctx.fillText(hud.intakeOpen ? "FLOW ON" : "PAUSED", x + w - 10, y + 48);
}

function drawResourcePanel(ctx, opts) {
  ctx.fillStyle = "#122c42";
  ctx.strokeStyle = opts.warn ? PALETTE.DANGER : "#29557a";
  ctx.lineWidth = opts.warn ? 2 : 1.5;
  ctx.beginPath();
  ctx.roundRect(opts.x, opts.y, opts.w, opts.h, 7);
  ctx.fill();
  ctx.stroke();

  ctx.font = "bold 10px 'Segoe UI', sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = PALETTE.MUTED;
  ctx.fillText(opts.title, opts.x + 10, opts.y + 15);

  ctx.textAlign = "right";
  ctx.fillStyle = opts.barColor;
  ctx.fillText(`${Math.round(opts.pct * 100)}%`, opts.x + opts.w - 10, opts.y + 15);

  // Meter bar
  const barX = opts.x + 10;
  const barY = opts.y + 23;
  const barW = opts.w - 20;
  const barH = 11;
  ctx.fillStyle = "#081724";
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 4);
  ctx.fill();

  const fillW = Math.max(0, barW * Math.max(0, Math.min(1, opts.pct)));
  if (fillW > 0) {
    ctx.fillStyle = opts.barColor;
    ctx.beginPath();
    ctx.roundRect(barX, barY, fillW, barH, 4);
    ctx.fill();
  }

  // Active mode vs recommended target
  ctx.textAlign = "left";
  ctx.font = "bold 10px 'Segoe UI', sans-serif";
  ctx.fillStyle = opts.modeColor;
  ctx.fillText(opts.modeText, opts.x + 10, opts.y + 48);

  ctx.textAlign = "right";
  ctx.fillStyle = PALETTE.MUTED;
  ctx.fillText(opts.targetText, opts.x + opts.w - 10, opts.y + 48);
}

function drawIntegrityPanel(ctx, hud) {
  const x = 800;
  const y = 8;
  const w = 146;
  const h = 58;
  const integrityPct = Math.max(0, Math.min(1, hud.plantIntegrity / 100));

  ctx.fillStyle = "#122c42";
  ctx.strokeStyle = integrityPct < 0.35 ? PALETTE.DANGER : "#29557a";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 7);
  ctx.fill();
  ctx.stroke();

  ctx.font = "bold 10px 'Segoe UI', sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = PALETTE.MUTED;
  ctx.fillText("INTEGRITY", x + 9, y + 15);

  ctx.textAlign = "right";
  ctx.fillStyle = integrityPct < 0.35 ? PALETTE.DANGER : PALETTE.TEXT;
  ctx.fillText(`${Math.round(hud.plantIntegrity)}%`, x + w - 9, y + 15);

  const barX = x + 9;
  const barY = y + 23;
  const barW = w - 18;
  const barH = 11;
  ctx.fillStyle = "#081724";
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 4);
  ctx.fill();

  const fillW = Math.max(0, barW * integrityPct);
  if (fillW > 0) {
    ctx.fillStyle =
      integrityPct > 0.55
        ? PALETTE.CHEM
        : integrityPct > 0.3
        ? PALETTE.WARNING
        : PALETTE.DANGER;
    ctx.beginPath();
    ctx.roundRect(barX, barY, fillW, barH, 4);
    ctx.fill();
  }

  let statusColor = PALETTE.CHEM;
  if (hud.balanceStatus === "BROWNOUT" || hud.balanceStatus === "CHEM LOW") {
    statusColor = PALETTE.DANGER;
  } else if (hud.balanceStatus !== "OPTIMAL") {
    statusColor = PALETTE.WARNING;
  }
  ctx.textAlign = "center";
  ctx.font = "bold 10px 'Segoe UI', sans-serif";
  ctx.fillStyle = statusColor;
  ctx.fillText(hud.balanceStatus, x + w / 2, y + 48);
}

function renderBottomBar(ctx, state, hud) {
  if (state.hintTimer > 0 && state.hintMessage) {
    ctx.fillStyle = "rgba(8, 23, 36, 0.88)";
    ctx.strokeStyle = PALETTE.AQUA;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(150, 548, 660, 26, 6);
    ctx.fill();
    ctx.stroke();

    ctx.font = "600 12px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = PALETTE.TEXT;
    ctx.fillText(state.hintMessage, CANVAS.WIDTH / 2, 561);
    return;
  }

  if (state.gates && state.gates.length > 0) {
    ctx.fillStyle = "rgba(8, 23, 36, 0.84)";
    ctx.strokeStyle = hud.gatePhase.startsWith("SHIFT")
      ? PALETTE.WARNING
      : "#29557a";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(350, 550, 260, 24, 6);
    ctx.fill();
    ctx.stroke();

    ctx.font = "bold 11px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = hud.gatePhase.startsWith("SHIFT")
      ? PALETTE.WARNING
      : PALETTE.MUTED;
    ctx.fillText(`STAGE GEOMETRY: ${hud.gatePhase}`, CANVAS.WIDTH / 2, 562);
  }
}
