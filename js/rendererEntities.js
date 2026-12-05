import { DOSING_LEVELS, ENERGY_MODES, PALETTE, PLAYER_CFG } from "./config.js";

export function renderEntities(ctx, state, timeSec) {
  renderStations(ctx, state, timeSec);
  renderWaterParcels(ctx, state);
  renderPickups(ctx, state, timeSec);
  renderHazards(ctx, state, timeSec);
  renderPlayer(ctx, state, timeSec);
}

function renderStations(ctx, state, timeSec) {
  for (let i = 0; i < state.stations.length; i++) {
    const st = state.stations[i];
    const isNear = state.player.nearestStationId === st.id;

    let accent = st.color;
    let statusText = "";
    if (st.kind === "intake") {
      accent = state.intakeOpen ? PALETTE.AQUA : PALETTE.WARNING;
      statusText = state.intakeOpen ? "OPEN" : "PAUSED";
    } else if (st.kind === "chemical") {
      const d = DOSING_LEVELS[state.dosingIndex];
      accent = d.color;
      statusText = d.label;
    } else if (st.kind === "energy") {
      const e = ENERGY_MODES[state.energyModeIndex];
      accent = e.color;
      statusText = e.label;
    } else if (st.kind === "purge") {
      statusText = "REPAIR";
    }

    ctx.save();

    // Activation pulse ring
    if (st.pulse > 0) {
      ctx.strokeStyle = accent;
      ctx.globalAlpha = st.pulse * 0.7;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r + (1 - st.pulse) * 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Proximity interaction ring
    if (isNear) {
      const glow = 0.5 + 0.4 * Math.sin(timeSec * 8);
      ctx.strokeStyle = "#ffffff";
      ctx.globalAlpha = glow;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    // Console base
    ctx.fillStyle = "#102a40";
    ctx.strokeStyle = accent;
    ctx.lineWidth = isNear ? 3.5 : 2.5;
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner status text
    ctx.font = "bold 9px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = accent;
    ctx.fillText(statusText, st.x, st.y);

    // Station label above
    ctx.font = "bold 10px 'Segoe UI', sans-serif";
    ctx.fillStyle = PALETTE.TEXT;
    ctx.fillText(st.label, st.x, st.y - st.r - 10);

    // Context action badge below when operator is close
    if (isNear) {
      ctx.fillStyle = "rgba(8, 23, 36, 0.9)";
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(st.x - 46, st.y + st.r + 5, 92, 18, 5);
      ctx.fill();
      ctx.stroke();

      ctx.font = "bold 9px 'Segoe UI', sans-serif";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(st.hint, st.x, st.y + st.r + 14);
    }

    ctx.restore();
  }
}

function renderWaterParcels(ctx, state) {
  for (let i = 0; i < state.parcels.length; i++) {
    const p = state.parcels[i];
    let fill = "#7a6d56";
    let rim = "#a8987b";

    if (p.status === "toxic") {
      fill = "#b8df44";
      rim = PALETTE.WARNING;
    } else if (p.purity >= 0.83) {
      fill = PALETTE.CHEM;
      rim = "#b8ffe0";
    } else if (p.purity >= 0.58) {
      fill = PALETTE.AQUA;
      rim = "#b5f6ff";
    } else if (p.purity >= 0.36) {
      fill = "#4689a3";
      rim = "#7abbd4";
    }

    ctx.save();
    ctx.fillStyle = fill;
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Specular highlight
    ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
    ctx.beginPath();
    ctx.arc(p.x - 2.6, p.y - 2.6, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function renderPickups(ctx, state, timeSec) {
  for (let i = 0; i < state.pickups.length; i++) {
    const p = state.pickups[i];
    const isChem = p.kind === "chemical";
    const color = isChem ? PALETTE.CHEM : PALETTE.ENERGY;
    const bobY = p.y + Math.sin(p.bobPhase) * 3.5;

    ctx.save();
    // Outer aura
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.35 + 0.25 * Math.sin(timeSec * 5 + i);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, bobY, p.r + 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Canister / Cell body
    ctx.fillStyle = "#0e2638";
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(p.x, bobY, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = "bold 9px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(isChem ? "CHEM" : "PWR", p.x, bobY);
    ctx.restore();
  }
}

function renderHazards(ctx, state, timeSec) {
  for (let i = 0; i < state.hazards.length; i++) {
    const h = state.hazards[i];
    ctx.save();

    if (h.kind === "arc") {
      // Electric arc orb with rotating sparks
      ctx.fillStyle = "rgba(255, 202, 58, 0.22)";
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.r + 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = PALETTE.ENERGY;
      ctx.lineWidth = 2.2;
      for (let s = 0; s < 6; s++) {
        const a = timeSec * 7 + (Math.PI * 2 * s) / 6;
        ctx.beginPath();
        ctx.moveTo(h.x + Math.cos(a) * 5, h.y + Math.sin(a) * 5);
        ctx.lineTo(h.x + Math.cos(a + 0.25) * h.r, h.y + Math.sin(a + 0.25) * h.r);
        ctx.stroke();
      }

      ctx.fillStyle = "#fff5b8";
      ctx.beginPath();
      ctx.arc(h.x, h.y, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Toxic sludge puddle
      const pulseR = h.r + Math.sin(timeSec * 4 + i) * 2;
      ctx.fillStyle = "rgba(255, 93, 108, 0.26)";
      ctx.strokeStyle = PALETTE.DANGER;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(h.x, h.y, pulseR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "rgba(180, 240, 70, 0.5)";
      ctx.beginPath();
      ctx.arc(h.x - 4, h.y - 3, 4.5, 0, Math.PI * 2);
      ctx.arc(h.x + 5, h.y + 4, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function renderPlayer(ctx, state, timeSec) {
  const pl = state.player;
  if (pl.invulnTimer > 0 && Math.floor(timeSec * 18) % 2 === 0) {
    // Brief blink frame during post-hit invulnerability
    ctx.save();
    ctx.globalAlpha = 0.45;
  } else {
    ctx.save();
  }

  const r = PLAYER_CFG.RADIUS;
  const bob = Math.sin(pl.walkCycle) * 1.4;
  const angle = Math.atan2(pl.facingY, pl.facingX);

  // Drop shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.beginPath();
  ctx.ellipse(pl.x, pl.y + r * 0.72, r * 0.88, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sprint / interact aura
  if (pl.sprinting || pl.interactFlash > 0) {
    ctx.strokeStyle = pl.interactFlash > 0 ? "#ffffff" : PALETTE.AQUA;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pl.x, pl.y + bob, r + 5, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.translate(pl.x, pl.y + bob);
  ctx.rotate(angle);

  // Rear reagent/battery pack
  ctx.fillStyle = "#1a4d6e";
  ctx.strokeStyle = PALETTE.AQUA;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-r - 3, -8, 8, 16, 3);
  ctx.fill();
  ctx.stroke();

  // Operator torso/suit circle
  ctx.fillStyle = "#1f6f96";
  ctx.strokeStyle = "#d9f6ff";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Helmet visor facing forward
  ctx.fillStyle = PALETTE.AQUA;
  ctx.beginPath();
  ctx.roundRect(3, -7, 9, 14, 4);
  ctx.fill();

  ctx.restore();
}
