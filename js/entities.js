import {
  DOSING_LEVELS,
  ENERGY_MODES,
  PLAYER_CFG,
  RESOURCES,
  SCORING,
} from "./config.js";
import { circlesOverlap, clamp, distance } from "./collision.js";
import { cycleDosing, cycleEnergyMode } from "./balanceSystem.js";
import { applyPlayerKnockback } from "./player.js";

let nextEntityId = 1;

export function interactWithNearestStation(state) {
  const stationId = state.player.nearestStationId;
  if (!stationId) return null;

  const station = state.stations.find((s) => s.id === stationId);
  if (!station) return null;

  station.pulse = 1.0;
  state.player.interactFlash = 0.28;

  if (station.kind === "intake") {
    state.intakeOpen = !state.intakeOpen;
    return {
      type: "station_intake",
      x: station.x,
      y: station.y,
      open: state.intakeOpen,
    };
  }

  if (station.kind === "chemical") {
    const idx = cycleDosing(state);
    return {
      type: "station_chem",
      x: station.x,
      y: station.y,
      label: DOSING_LEVELS[idx].label,
      color: DOSING_LEVELS[idx].color,
    };
  }

  if (station.kind === "energy") {
    const idx = cycleEnergyMode(state);
    return {
      type: "station_energy",
      x: station.x,
      y: station.y,
      label: ENERGY_MODES[idx].label,
      color: ENERGY_MODES[idx].color,
    };
  }

  if (station.kind === "purge") {
    if (state.energyReserve < 8) {
      return {
        type: "station_purge_fail",
        x: station.x,
        y: station.y,
      };
    }
    state.energyReserve = Math.max(0, state.energyReserve - 8);
    const prev = state.plantIntegrity;
    state.plantIntegrity = clamp(state.plantIntegrity + 12, 0, RESOURCES.MAX);
    const clearedHazard = state.hazards.length > 0 ? state.hazards.shift() : null;
    return {
      type: "station_purge",
      x: station.x,
      y: station.y,
      gained: Math.round(state.plantIntegrity - prev),
      clearedHazard: Boolean(clearedHazard),
    };
  }

  return null;
}

function pickAvailableZone(zones, existingItems, minGap = 42) {
  if (!zones || zones.length === 0) return null;
  const candidates = zones.filter((z) =>
    existingItems.every((item) => distance(z.x, z.y, item.x, item.y) >= minGap)
  );
  if (candidates.length === 0) return null;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export function spawnPickup(state, levelData, forcedKind = null) {
  if (state.pickups.length >= levelData.maxPickups) return null;
  const zone = pickAvailableZone(levelData.pickupZones, state.pickups);
  if (!zone) return null;

  const kind =
    forcedKind ||
    (state.chemicalReserve <= state.energyReserve ? "chemical" : "energy");

  const pickup = {
    id: nextEntityId++,
    kind,
    x: zone.x,
    y: zone.y,
    r: 13,
    bobPhase: Math.random() * Math.PI * 2,
    ttl: 18,
  };
  state.pickups.push(pickup);
  return pickup;
}

export function spawnHazard(state, levelData) {
  if (!levelData.hazardZones || levelData.hazardZones.length === 0) return null;
  if (state.hazards.length >= levelData.maxHazards) return null;

  const zone = pickAvailableZone(levelData.hazardZones, state.hazards, 60);
  if (!zone) return null;

  // Keep hazards from spawning right on top of the player
  if (distance(zone.x, zone.y, state.player.x, state.player.y) < 75) {
    return null;
  }

  const hazard = {
    id: nextEntityId++,
    kind: zone.kind || "sludge",
    originX: zone.x,
    originY: zone.y,
    x: zone.x,
    y: zone.y,
    r: zone.kind === "arc" ? 16 : 20,
    phase: Math.random() * Math.PI * 2,
    ttl: 12.5,
  };
  state.hazards.push(hazard);
  return hazard;
}

export function updateEntities(state, levelData, dt) {
  const events = [];

  for (let i = 0; i < state.stations.length; i++) {
    if (state.stations[i].pulse > 0) {
      state.stations[i].pulse = Math.max(0, state.stations[i].pulse - dt * 2.4);
    }
  }

  // Spawn pickups periodically
  state.spawnTimers.pickup -= dt;
  if (state.spawnTimers.pickup <= 0) {
    const p = spawnPickup(state, levelData);
    if (p) {
      events.push({ type: "pickup_spawn", kind: p.kind, x: p.x, y: p.y });
    }
    state.spawnTimers.pickup = levelData.pickupInterval;
  }

  // Update pickups & check sprite collision with operator
  for (let i = state.pickups.length - 1; i >= 0; i--) {
    const p = state.pickups[i];
    p.bobPhase += dt * 3.5;
    p.ttl -= dt;

    if (p.ttl <= 0) {
      state.pickups.splice(i, 1);
      continue;
    }

    if (circlesOverlap(state.player.x, state.player.y, PLAYER_CFG.RADIUS, p.x, p.y, p.r)) {
      if (p.kind === "chemical") {
        state.chemicalReserve = clamp(state.chemicalReserve + 28, 0, RESOURCES.MAX);
      } else {
        state.energyReserve = clamp(state.energyReserve + 28, 0, RESOURCES.MAX);
      }
      state.score += SCORING.PICKUP_BONUS;
      events.push({ type: "pickup_collect", kind: p.kind, x: p.x, y: p.y });
      state.pickups.splice(i, 1);
    }
  }

  // Spawn hazards in Level 2
  if (levelData.maxHazards > 0) {
    state.spawnTimers.hazard -= dt;
    if (state.spawnTimers.hazard <= 0) {
      const h = spawnHazard(state, levelData);
      if (h) {
        events.push({ type: "hazard_spawn", kind: h.kind, x: h.x, y: h.y });
      }
      state.spawnTimers.hazard = levelData.hazardInterval;
    }
  }

  // Update hazards & check sprite collision with operator
  for (let i = state.hazards.length - 1; i >= 0; i--) {
    const h = state.hazards[i];
    h.phase += dt * 3.0;
    h.ttl -= dt;

    if (h.kind === "arc") {
      h.x = h.originX + Math.sin(h.phase * 0.9) * 34;
      h.y = h.originY + Math.cos(h.phase * 0.7) * 18;
    }

    if (h.ttl <= 0) {
      state.hazards.splice(i, 1);
      continue;
    }

    if (
      state.player.invulnTimer <= 0 &&
      circlesOverlap(state.player.x, state.player.y, PLAYER_CFG.RADIUS, h.x, h.y, h.r)
    ) {
      applyPlayerKnockback(state.player, h.x, h.y, 270);
      state.screenShake = 0.25;
      state.score = Math.max(0, state.score - SCORING.HAZARD_PENALTY);

      if (h.kind === "arc") {
        state.energyReserve = Math.max(0, state.energyReserve - 14);
        state.plantIntegrity = Math.max(0, state.plantIntegrity - 10);
      } else {
        state.chemicalReserve = Math.max(0, state.chemicalReserve - 10);
        state.plantIntegrity = Math.max(0, state.plantIntegrity - 12);
      }

      events.push({ type: "hazard_hit", kind: h.kind, x: h.x, y: h.y });
    }
  }

  return events;
}
