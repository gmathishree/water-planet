import { PALETTE } from "./config.js";

const MAX_PARTICLES = 180;
const MAX_FLOATING_TEXTS = 24;

export function spawnBurst(state, x, y, color, count = 10, speed = 90, life = 0.55) {
  for (let i = 0; i < count; i++) {
    if (state.particles.length >= MAX_PARTICLES) {
      state.particles.shift();
    }
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const mag = speed * (0.45 + Math.random() * 0.75);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * mag,
      vy: Math.sin(angle) * mag,
      r: 2 + Math.random() * 2.5,
      color,
      life,
      maxLife: life,
    });
  }
}

export function spawnFloatingText(state, x, y, text, color = PALETTE.TEXT) {
  if (state.floatingTexts.length >= MAX_FLOATING_TEXTS) {
    state.floatingTexts.shift();
  }
  state.floatingTexts.push({
    x,
    y,
    text,
    color,
    life: 1.15,
    maxLife: 1.15,
  });
}

export function applyEventsToFeedback(state, events) {
  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    switch (ev.type) {
      case "parcel_clean":
        spawnBurst(
          state,
          ev.x,
          ev.y,
          ev.optimal ? PALETTE.CHEM : PALETTE.AQUA,
          ev.optimal ? 14 : 9,
          95,
          0.6
        );
        spawnFloatingText(
          state,
          ev.x - 18,
          ev.y - 16,
          ev.optimal ? `+${ev.liters}L OPTIMAL!` : `+${ev.liters}L`,
          ev.optimal ? PALETTE.CHEM : PALETTE.AQUA
        );
        break;
      case "parcel_sludge":
        spawnBurst(state, ev.x, ev.y, PALETTE.DANGER, 12, 100, 0.65);
        spawnFloatingText(
          state,
          ev.x - 20,
          ev.y - 16,
          ev.toxic ? "TOXIC OVERDOSE!" : "UNTREATED!",
          PALETTE.DANGER
        );
        state.screenShake = Math.max(state.screenShake, 0.18);
        break;
      case "pickup_collect": {
        const isChem = ev.kind === "chemical";
        const color = isChem ? PALETTE.CHEM : PALETTE.ENERGY;
        spawnBurst(state, ev.x, ev.y, color, 12, 90, 0.5);
        spawnFloatingText(
          state,
          ev.x,
          ev.y - 14,
          isChem ? "+28% CHEM" : "+28% ENERGY",
          color
        );
        break;
      }
      case "hazard_hit":
        spawnBurst(state, ev.x, ev.y, PALETTE.DANGER, 16, 130, 0.55);
        spawnFloatingText(
          state,
          ev.x,
          ev.y - 20,
          ev.kind === "arc" ? "ARC SHOCK!" : "SLUDGE BURN!",
          PALETTE.DANGER
        );
        break;
      case "station_chem":
        spawnBurst(state, ev.x, ev.y, ev.color, 8, 70, 0.45);
        spawnFloatingText(state, ev.x, ev.y - 28, `DOSE: ${ev.label}`, ev.color);
        break;
      case "station_energy":
        spawnBurst(state, ev.x, ev.y, ev.color, 8, 70, 0.45);
        spawnFloatingText(state, ev.x, ev.y - 28, `POWER: ${ev.label}`, ev.color);
        break;
      case "station_intake":
        spawnFloatingText(
          state,
          ev.x,
          ev.y - 28,
          ev.open ? "INTAKE OPEN" : "INTAKE PAUSED",
          ev.open ? PALETTE.AQUA : PALETTE.WARNING
        );
        break;
      case "station_purge":
        spawnBurst(state, ev.x, ev.y, "#7dd3fc", 12, 85, 0.55);
        spawnFloatingText(
          state,
          ev.x,
          ev.y - 28,
          ev.clearedHazard ? `+${ev.gained}% & PURGED` : `INTEGRITY +${ev.gained}%`,
          "#7dd3fc"
        );
        break;
      case "station_purge_fail":
        spawnFloatingText(state, ev.x, ev.y - 28, "NEED 8% ENERGY", PALETTE.WARNING);
        break;
      case "brownout_start":
        spawnFloatingText(state, state.player.x, state.player.y - 30, "BROWNOUT!", PALETTE.ENERGY);
        break;
      case "chem_low_start":
        spawnFloatingText(state, state.player.x, state.player.y - 30, "CHEM EMPTY!", PALETTE.DANGER);
        break;
      case "overdose_start":
        spawnFloatingText(state, state.player.x, state.player.y - 30, "CHEM OVERDOSE!", PALETTE.WARNING);
        break;
      default:
        break;
    }
  }
}

export function updateParticles(state, dt) {
  if (state.screenShake > 0) {
    state.screenShake = Math.max(0, state.screenShake - dt);
  }
  if (state.hintTimer > 0) {
    state.hintTimer = Math.max(0, state.hintTimer - dt);
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.exp(-3.5 * dt);
    p.vy *= Math.exp(-3.5 * dt);
    p.life -= dt;
    if (p.life <= 0) {
      state.particles.splice(i, 1);
    }
  }

  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const ft = state.floatingTexts[i];
    ft.y -= 28 * dt;
    ft.life -= dt;
    if (ft.life <= 0) {
      state.floatingTexts.splice(i, 1);
    }
  }
}

export function renderParticles(ctx, state) {
  for (let i = 0; i < state.particles.length; i++) {
    const p = state.particles[i];
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * (0.6 + 0.4 * alpha), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.font = "bold 12px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  for (let i = 0; i < state.floatingTexts.length; i++) {
    const ft = state.floatingTexts[i];
    const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "rgba(4, 12, 20, 0.85)";
    ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.restore();
}
