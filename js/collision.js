export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function distanceSq(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return dx * dx + dy * dy;
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

export function pointInRect(px, py, rect) {
  return (
    px >= rect.x &&
    px <= rect.x + rect.w &&
    py >= rect.y &&
    py <= rect.y + rect.h
  );
}

export function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

export function circlesOverlap(ax, ay, ar, bx, by, br) {
  const sumR = ar + br;
  return distanceSq(ax, ay, bx, by) <= sumR * sumR;
}

export function circleIntersectsRect(cx, cy, radius, rect) {
  const nearestX = clamp(cx, rect.x, rect.x + rect.w);
  const nearestY = clamp(cy, rect.y, rect.y + rect.h);
  return distanceSq(cx, cy, nearestX, nearestY) < radius * radius;
}

/**
 * Push a circular sprite out of an axis-aligned solid rectangle along
 * the shortest penetration vector so movement slides smoothly along walls.
 */
export function resolveCircleRect(entity, radius, rect) {
  const nearestX = clamp(entity.x, rect.x, rect.x + rect.w);
  const nearestY = clamp(entity.y, rect.y, rect.y + rect.h);
  const dx = entity.x - nearestX;
  const dy = entity.y - nearestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= radius * radius) {
    return false;
  }

  if (distSq > 1e-6) {
    const dist = Math.sqrt(distSq);
    const overlap = radius - dist;
    entity.x += (dx / dist) * overlap;
    entity.y += (dy / dist) * overlap;
    return true;
  }

  // Center is inside the rect: eject along shallowest axis
  const leftPen = entity.x - rect.x;
  const rightPen = rect.x + rect.w - entity.x;
  const topPen = entity.y - rect.y;
  const bottomPen = rect.y + rect.h - entity.y;
  const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);

  if (minPen === leftPen) {
    entity.x = rect.x - radius;
  } else if (minPen === rightPen) {
    entity.x = rect.x + rect.w + radius;
  } else if (minPen === topPen) {
    entity.y = rect.y - radius;
  } else {
    entity.y = rect.y + rect.h + radius;
  }
  return true;
}

export function resolveCircleWorldBounds(entity, radius, bounds) {
  let hit = false;
  if (entity.x - radius < bounds.FLOOR_LEFT) {
    entity.x = bounds.FLOOR_LEFT + radius;
    hit = true;
  } else if (entity.x + radius > bounds.FLOOR_RIGHT) {
    entity.x = bounds.FLOOR_RIGHT - radius;
    hit = true;
  }

  if (entity.y - radius < bounds.FLOOR_TOP) {
    entity.y = bounds.FLOOR_TOP + radius;
    hit = true;
  } else if (entity.y + radius > bounds.FLOOR_BOTTOM) {
    entity.y = bounds.FLOOR_BOTTOM - radius;
    hit = true;
  }
  return hit;
}

export function resolveCircleObstacles(entity, radius, obstacles, bounds) {
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      if (obs.w > 2 && obs.h > 2) {
        resolveCircleRect(entity, radius, obs);
      }
    }
    resolveCircleWorldBounds(entity, radius, bounds);
  }
}
