import { CANVAS, PLAYER_CFG } from "./config.js";
import { distance, resolveCircleObstacles } from "./collision.js";
import { getActiveObstacles } from "./levels.js";

export function updatePlayer(state, moveVec, isSprinting, dt) {
  const player = state.player;

  if (player.invulnTimer > 0) {
    player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  }
  if (player.interactFlash > 0) {
    player.interactFlash = Math.max(0, player.interactFlash - dt);
  }

  const moving = moveVec.x !== 0 || moveVec.y !== 0;
  const canSprint = isSprinting && moving && state.energyReserve > 8 && !state.brownoutActive;
  player.sprinting = canSprint;

  if (canSprint) {
    state.energyReserve = Math.max(0, state.energyReserve - PLAYER_CFG.SPRINT_ENERGY_COST * dt);
  }

  let speed = PLAYER_CFG.SPEED;
  if (canSprint) {
    speed *= PLAYER_CFG.SPRINT_MULT;
  } else if (state.brownoutActive) {
    speed *= 0.82;
  }

  player.vx = moveVec.x * speed;
  player.vy = moveVec.y * speed;

  if (moving) {
    player.facingX = moveVec.x;
    player.facingY = moveVec.y;
    player.walkCycle += dt * (canSprint ? 15 : 10);
  }

  player.x += (player.vx + player.knockVx) * dt;
  player.y += (player.vy + player.knockVy) * dt;

  const decay = Math.exp(-PLAYER_CFG.KNOCKBACK_DECAY * dt);
  player.knockVx *= decay;
  player.knockVy *= decay;

  const obstacles = getActiveObstacles(state);
  resolveCircleObstacles(player, PLAYER_CFG.RADIUS, obstacles, CANVAS);

  // Detect nearest interactive station within reach
  let nearestId = null;
  let bestDist = Infinity;
  for (let i = 0; i < state.stations.length; i++) {
    const st = state.stations[i];
    const d = distance(player.x, player.y, st.x, st.y);
    if (d <= PLAYER_CFG.INTERACT_RANGE + st.r && d < bestDist) {
      bestDist = d;
      nearestId = st.id;
    }
  }
  player.nearestStationId = nearestId;
}

export function applyPlayerKnockback(player, fromX, fromY, force = 260) {
  const dx = player.x - fromX;
  const dy = player.y - fromY;
  const len = Math.hypot(dx, dy) || 1;
  player.knockVx = (dx / len) * force;
  player.knockVy = (dy / len) * force;
  player.invulnTimer = PLAYER_CFG.INVULN_DURATION;
}
