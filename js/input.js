const KEY_TO_ACTION = {
  KeyE: "interact",
  Space: "interact",
  Digit1: "chemDown",
  Digit2: "chemUp",
  KeyQ: "energyDown",
  KeyZ: "energyUp",
  KeyR: "restart",
  KeyP: "pause",
  Escape: "pause",
  KeyM: "mute",
  Enter: "confirm",
};

export function createInputController(targetWindow = typeof window !== "undefined" ? window : null) {
  const held = new Set();
  const actions = new Set();

  function onKeyDown(e) {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    if (!held.has(e.code)) {
      const action = KEY_TO_ACTION[e.code];
      if (action) {
        actions.add(action);
      }
    }
    held.add(e.code);
  }

  function onKeyUp(e) {
    held.delete(e.code);
  }

  function onBlur() {
    held.clear();
  }

  if (targetWindow) {
    targetWindow.addEventListener("keydown", onKeyDown);
    targetWindow.addEventListener("keyup", onKeyUp);
    targetWindow.addEventListener("blur", onBlur);
  }

  return {
    isHeld(code) {
      return held.has(code);
    },
    isSprinting() {
      return held.has("ShiftLeft") || held.has("ShiftRight");
    },
    getMovementVector() {
      let x = 0;
      let y = 0;
      if (held.has("KeyA") || held.has("ArrowLeft")) x -= 1;
      if (held.has("KeyD") || held.has("ArrowRight")) x += 1;
      if (held.has("KeyW") || held.has("ArrowUp")) y -= 1;
      if (held.has("KeyS") || held.has("ArrowDown")) y += 1;

      if (x !== 0 && y !== 0) {
        const inv = 1 / Math.SQRT2;
        x *= inv;
        y *= inv;
      }
      return { x, y };
    },
    consumeAction(name) {
      if (actions.has(name)) {
        actions.delete(name);
        return true;
      }
      return false;
    },
    triggerAction(name) {
      actions.add(name);
    },
    clearActions() {
      actions.clear();
    },
    destroy() {
      if (targetWindow) {
        targetWindow.removeEventListener("keydown", onKeyDown);
        targetWindow.removeEventListener("keyup", onKeyUp);
        targetWindow.removeEventListener("blur", onBlur);
      }
    },
  };
}
