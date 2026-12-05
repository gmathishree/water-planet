import { CANVAS, PALETTE } from "./config.js";

export function renderWorld(ctx, state, timeSec) {
  // Floor background
  ctx.fillStyle = PALETTE.BG_FLOOR;
  ctx.fillRect(0, 0, CANVAS.WIDTH, CANVAS.HEIGHT);

  // Blueprint floor grid inside active plant floor
  ctx.save();
  ctx.beginPath();
  ctx.rect(
    CANVAS.FLOOR_LEFT,
    CANVAS.FLOOR_TOP,
    CANVAS.FLOOR_RIGHT - CANVAS.FLOOR_LEFT,
    CANVAS.FLOOR_BOTTOM - CANVAS.FLOOR_TOP
  );
  ctx.clip();

  ctx.strokeStyle = PALETTE.GRID_LINE;
  ctx.lineWidth = 1;
  const gridSize = 40;
  for (let x = CANVAS.FLOOR_LEFT; x <= CANVAS.FLOOR_RIGHT; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, CANVAS.FLOOR_TOP);
    ctx.lineTo(x, CANVAS.FLOOR_BOTTOM);
    ctx.stroke();
  }
  for (let y = CANVAS.FLOOR_TOP; y <= CANVAS.FLOOR_BOTTOM; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(CANVAS.FLOOR_LEFT, y);
    ctx.lineTo(CANVAS.FLOOR_RIGHT, y);
    ctx.stroke();
  }

  // Subtle brownout dim overlay
  if (state.brownoutActive) {
    const flicker = 0.14 + 0.08 * Math.sin(timeSec * 18);
    ctx.fillStyle = `rgba(255, 190, 40, ${flicker.toFixed(3)})`;
    ctx.fillRect(
      CANVAS.FLOOR_LEFT,
      CANVAS.FLOOR_TOP,
      CANVAS.FLOOR_RIGHT - CANVAS.FLOOR_LEFT,
      CANVAS.FLOOR_BOTTOM - CANVAS.FLOOR_TOP
    );
  }

  renderPipeNetwork(ctx, state, timeSec);
  renderGateTracks(ctx, state, timeSec);
  renderWalls(ctx, state);
  renderGates(ctx, state);

  ctx.restore();

  // Floor perimeter border
  ctx.strokeStyle = state.brownoutActive ? PALETTE.ENERGY : "#245175";
  ctx.lineWidth = 2;
  ctx.strokeRect(
    CANVAS.FLOOR_LEFT,
    CANVAS.FLOOR_TOP,
    CANVAS.FLOOR_RIGHT - CANVAS.FLOOR_LEFT,
    CANVAS.FLOOR_BOTTOM - CANVAS.FLOOR_TOP
  );
}

function renderPipeNetwork(ctx, state, timeSec) {
  if (!state.pipeSegments || state.pipeSegments.length === 0) return;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Pipe outer casing
  ctx.strokeStyle = "#143048";
  ctx.lineWidth = 24;
  ctx.beginPath();
  state.pipeSegments.forEach((seg, idx) => {
    if (idx === 0) ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
  });
  ctx.stroke();

  // Pipe inner channel
  ctx.strokeStyle = PALETTE.PIPE_BG;
  ctx.lineWidth = 16;
  ctx.stroke();

  // Animated flow current inside pipe
  if (state.intakeOpen) {
    ctx.strokeStyle = state.brownoutActive ? "#2e526b" : PALETTE.PIPE_FLOW;
    ctx.lineWidth = 8;
    ctx.setLineDash([14, 14]);
    ctx.lineDashOffset = -timeSec * (state.brownoutActive ? 22 : 52);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Intake Sump & Clean Reservoir Terminals
  const start = state.waypoints[0];
  const end = state.waypoints[state.waypoints.length - 1];
  if (start) {
    drawTerminalTank(ctx, start.x, start.y, "RAW INTAKE", "#597e96", state.intakeOpen);
  }
  if (end) {
    drawTerminalTank(ctx, end.x, end.y, "CLEAN OUT", PALETTE.AQUA, true);
  }
  ctx.restore();
}

function drawTerminalTank(ctx, x, y, label, accentColor, active) {
  ctx.save();
  ctx.fillStyle = "#0b2234";
  ctx.strokeStyle = active ? accentColor : "#465e70";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = active ? accentColor : "#5b7182";
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.arc(x, y, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.font = "bold 9px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.TEXT;
  ctx.fillText(label, x, y + 36);
  ctx.restore();
}

function renderWalls(ctx, state) {
  for (let i = 0; i < state.walls.length; i++) {
    const w = state.walls[i];
    ctx.save();
    ctx.fillStyle = PALETTE.WALL_FILL;
    ctx.strokeStyle = PALETTE.WALL_STROKE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(w.x, w.y, w.w, w.h, 6);
    ctx.fill();
    ctx.stroke();

    // Top metallic highlight
    ctx.fillStyle = "rgba(130, 210, 255, 0.12)";
    ctx.fillRect(w.x + 4, w.y + 3, Math.max(0, w.w - 8), 5);

    if (w.label) {
      ctx.font = "bold 10px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#c9e7f7";
      ctx.fillText(w.label, w.x + w.w / 2, w.y + w.h / 2);
    }
    ctx.restore();
  }
}

function renderGateTracks(ctx, state, timeSec) {
  if (!state.gates) return;
  for (let i = 0; i < state.gates.length; i++) {
    const g = state.gates[i];
    const cr = g.closedRect;
    ctx.save();
    ctx.strokeStyle = g.warning
      ? `rgba(255, 159, 67, ${0.45 + 0.45 * Math.sin(timeSec * 14)})`
      : "rgba(140, 178, 201, 0.25)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.strokeRect(cr.x, cr.y, cr.w, cr.h);
    ctx.setLineDash([]);

    if (g.warning) {
      ctx.fillStyle = "rgba(255, 159, 67, 0.16)";
      ctx.fillRect(cr.x, cr.y, cr.w, cr.h);
    }
    ctx.restore();
  }
}

function renderGates(ctx, state) {
  if (!state.gates) return;
  for (let i = 0; i < state.gates.length; i++) {
    const g = state.gates[i];
    ctx.save();
    ctx.fillStyle = g.active ? "#3c4f63" : "#273b4e";
    ctx.strokeStyle = g.warning ? PALETTE.WARNING : g.active ? "#ff9f43" : "#4b7496";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(g.x, g.y, g.w, g.h, 4);
    ctx.fill();
    ctx.stroke();

    // Hazard stripe accent along active gate
    if (g.active) {
      ctx.fillStyle = "rgba(255, 159, 67, 0.55)";
      if (g.h > g.w) {
        for (let y = g.y + 8; y < g.y + g.h - 8; y += 18) {
          ctx.fillRect(g.x + 4, y, g.w - 8, 6);
        }
      } else {
        for (let x = g.x + 8; x < g.x + g.w - 8; x += 18) {
          ctx.fillRect(x, g.y + 4, 6, g.h - 8);
        }
      }
    }
    ctx.restore();
  }
}
