import { DOSING_LEVELS, ENERGY_MODES, RESOURCES } from "./config.js";
import { clamp } from "./collision.js";

export function adjustDosing(state, delta) {
  const next = clamp(state.dosingIndex + delta, 0, DOSING_LEVELS.length - 1);
  const changed = next !== state.dosingIndex;
  state.dosingIndex = next;
  return changed;
}

export function cycleDosing(state) {
  state.dosingIndex = (state.dosingIndex + 1) % DOSING_LEVELS.length;
  return state.dosingIndex;
}

export function adjustEnergyMode(state, delta) {
  const next = clamp(state.energyModeIndex + delta, 0, ENERGY_MODES.length - 1);
  const changed = next !== state.energyModeIndex;
  state.energyModeIndex = next;
  return changed;
}

export function cycleEnergyMode(state) {
  state.energyModeIndex = (state.energyModeIndex + 1) % ENERGY_MODES.length;
  return state.energyModeIndex;
}

export function updateBalanceSystem(state, dt) {
  const events = [];
  const prevBrownout = state.brownoutActive;
  const prevChemStarved = state.chemStarvedActive;
  const prevToxicity = state.toxicityActive;

  const dosing = DOSING_LEVELS[state.dosingIndex];
  const energy = ENERGY_MODES[state.energyModeIndex];

  // Chemical consumption & passive supply drip
  const activeFlowFactor = state.intakeOpen ? 1.0 : 0.25;
  const chemNet = RESOURCES.PASSIVE_CHEM_DRIP - dosing.chemUse * activeFlowFactor;
  state.chemicalReserve = clamp(state.chemicalReserve + chemNet * dt, 0, RESOURCES.MAX);

  // Energy grid load vs passive/eco turbine recovery
  const pumpLoad = state.intakeOpen ? energy.energyUse : energy.energyUse * 0.45;
  const energyRegen = RESOURCES.PASSIVE_ENERGY_REGEN + energy.regenBonus;
  state.energyReserve = clamp(state.energyReserve + (energyRegen - pumpLoad) * dt, 0, RESOURCES.MAX);

  state.chemStarvedActive = state.chemicalReserve <= RESOURCES.CHEM_STARVE_THRESHOLD;
  state.brownoutActive = state.energyReserve <= RESOURCES.BROWNOUT_THRESHOLD;
  state.toxicityActive =
    state.dosingIndex === 2 &&
    state.recommendedDosing === 0 &&
    !state.chemStarvedActive;

  if (!prevBrownout && state.brownoutActive) {
    events.push({ type: "brownout_start" });
  }
  if (!prevChemStarved && state.chemStarvedActive) {
    events.push({ type: "chem_low_start" });
  }
  if (!prevToxicity && state.toxicityActive) {
    events.push({ type: "overdose_start" });
  }

  // Evaluate holistic balance status
  if (state.chemStarvedActive) {
    state.balanceStatus = "CHEM LOW";
  } else if (state.brownoutActive) {
    state.balanceStatus = "BROWNOUT";
  } else if (state.toxicityActive) {
    state.balanceStatus = "OVERDOSE";
  } else if (
    state.dosingIndex === state.recommendedDosing &&
    state.energyModeIndex === state.recommendedEnergy
  ) {
    state.balanceStatus = "OPTIMAL";
    if (state.intakeOpen) {
      state.score += 6 * dt;
    }
  } else if (
    state.dosingIndex < state.recommendedDosing ||
    state.energyModeIndex < state.recommendedEnergy
  ) {
    state.balanceStatus = "UNDER-POWERED";
  } else {
    state.balanceStatus = "HEAVY LOAD";
  }

  // Plant integrity penalties from sustained chemical overdose or total resource stall
  if (state.toxicityActive) {
    state.plantIntegrity = Math.max(0, state.plantIntegrity - 1.8 * dt);
  }
  if (state.chemicalReserve <= 0.5 && state.energyReserve <= 0.5) {
    state.plantIntegrity = Math.max(0, state.plantIntegrity - 3.2 * dt);
  }

  return events;
}
