import { DOSING_LEVELS, ENERGY_MODES, SCORING, WATER_CFG } from "./config.js";
import { clamp } from "./collision.js";

let nextParcelId = 1;

export function getRecommendedModes(turbidity) {
  if (turbidity < 0.36) {
    return { dosing: 0, energy: 0 };
  }
  if (turbidity <= 0.68) {
    return { dosing: 1, energy: 1 };
  }
  return { dosing: 2, energy: 2 };
}

export function spawnWaterParcel(state) {
  if (!state.waypoints || state.waypoints.length < 2) return null;
  if (state.parcels.length >= WATER_CFG.MAX_ACTIVE_PARCELS) return null;

  const start = state.waypoints[0];
  const parcel = {
    id: nextParcelId++,
    x: start.x,
    y: start.y,
    wpIndex: 1,
    turbidity: state.turbidity,
    chemProgress: 0,
    filterProgress: 0,
    toxicity: 0,
    purity: 0.2,
    status: "raw",
  };
  state.parcels.push(parcel);
  return parcel;
}

export function updateWaterSystem(state, levelData, dt) {
  const events = [];

  // Update incoming raw water turbidity wave
  state.spawnTimers.turbidityPhase += dt * levelData.turbiditySpeed;
  const wave = Math.sin(state.spawnTimers.turbidityPhase);
  state.turbidity = clamp(
    levelData.baseTurbidity + levelData.turbidityAmplitude * wave,
    0.14,
    0.94
  );

  const rec = getRecommendedModes(state.turbidity);
  state.recommendedDosing = rec.dosing;
  state.recommendedEnergy = rec.energy;

  // Spawn new water parcels from intake if intake valve is open
  const energyMode = ENERGY_MODES[state.energyModeIndex];
  const dosingMode = DOSING_LEVELS[state.dosingIndex];
  const flowMultiplier = state.brownoutActive
    ? 0.52
    : 0.78 + energyMode.power * 0.42;

  if (state.intakeOpen) {
    state.spawnTimers.parcel -= dt * flowMultiplier;
    if (state.spawnTimers.parcel <= 0) {
      const created = spawnWaterParcel(state);
      if (created) {
        events.push({ type: "parcel_spawn", x: created.x, y: created.y });
      }
      state.spawnTimers.parcel = levelData.parcelSpawnInterval;
    }
  }

  // Advance active water parcels along waypoints
  const baseSpeed = 88 * flowMultiplier;
  for (let i = state.parcels.length - 1; i >= 0; i--) {
    const p = state.parcels[i];
    const target = state.waypoints[p.wpIndex];
    if (!target) {
      state.parcels.splice(i, 1);
      continue;
    }

    const dx = target.x - p.x;
    const dy = target.y - p.y;
    const dist = Math.hypot(dx, dy);
    const step = baseSpeed * dt;

    // Apply stage-specific treatment while traversing pipe segments
    if (target.stage === "chem") {
      if (!state.chemStarvedActive) {
        p.chemProgress = clamp(p.chemProgress + dosingMode.rate * 0.95 * dt, 0, 1.45);
        const neededDose = 0.45 + p.turbidity * 0.85;
        const overdosing = state.dosingIndex > state.recommendedDosing;
        if (overdosing && dosingMode.rate > neededDose + 0.42) {
          p.toxicity = clamp(p.toxicity + (dosingMode.rate - neededDose) * 0.48 * dt, 0, 1);
        } else {
          p.toxicity = Math.max(0, p.toxicity - 0.28 * dt);
        }
      }
      p.status = "treating";
    } else if (target.stage === "filter") {
      const filterEff = state.brownoutActive ? 0.35 : energyMode.power;
      p.filterProgress = clamp(p.filterProgress + filterEff * 0.88 * dt, 0, 1.3);
      p.status = "treating";
    }

    // Update live purity preview for color-coding
    const chemResidual = Math.max(0, p.turbidity - p.chemProgress * 0.72);
    const filterResidual = Math.max(0, 0.48 - p.filterProgress * 0.55);
    p.purity = clamp(1 - chemResidual - filterResidual - p.toxicity * 0.85, 0.05, 1);

    if (p.purity >= 0.72) {
      p.status = "clean";
    } else if (p.toxicity > 0.32) {
      p.status = "toxic";
    }

    if (dist <= step) {
      p.x = target.x;
      p.y = target.y;
      p.wpIndex += 1;

      if (p.wpIndex >= state.waypoints.length) {
        // Parcel reached clean reservoir outlet
        state.parcels.splice(i, 1);

        if (p.purity >= 0.58) {
          const optimal = p.purity >= 0.83;
          const liters = WATER_CFG.LITERS_PER_PARCEL + (optimal ? 10 : 0);
          state.waterProcessed += liters;
          state.parcelsProcessed += 1;
          if (optimal) {
            state.parcelsOptimal += 1;
            state.combo += 1;
            state.bestCombo = Math.max(state.bestCombo, state.combo);
            state.score += SCORING.CLEAN_PARCEL + SCORING.OPTIMAL_BONUS + Math.min(state.combo, 8) * 10;
          } else {
            state.combo = 0;
            state.score += SCORING.CLEAN_PARCEL;
          }
          events.push({
            type: "parcel_clean",
            x: p.x,
            y: p.y,
            optimal,
            liters,
            purity: p.purity,
          });
        } else {
          state.parcelsRejected += 1;
          state.combo = 0;
          state.plantIntegrity = Math.max(0, state.plantIntegrity - 10);
          state.score = Math.max(0, state.score - SCORING.SLUDGE_PENALTY);
          events.push({
            type: "parcel_sludge",
            x: p.x,
            y: p.y,
            toxic: p.toxicity > 0.3,
            purity: p.purity,
          });
        }
      }
    } else {
      p.x += (dx / dist) * step;
      p.y += (dy / dist) * step;
    }
  }

  return events;
}
