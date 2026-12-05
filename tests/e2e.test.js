import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { GAME_SCREEN } from "../js/config.js";
import { createInputController } from "../js/input.js";
import { createAudioEngine } from "../js/audio.js";
import { createGameEngine } from "../js/game.js";
import { getOverlayButtons } from "../js/screens.js";
import { spawnHazard } from "../js/entities.js";
import { getLevelData } from "../js/levels.js";

function createMockCanvasContext() {
  const calls = [];
  const noop = () => {};
  const ctx = {
    fillStyle: "#000",
    strokeStyle: "#000",
    lineWidth: 1,
    lineCap: "butt",
    lineJoin: "miter",
    font: "12px sans-serif",
    textAlign: "left",
    textBaseline: "alphabetic",
    globalAlpha: 1,
    lineDashOffset: 0,
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    beginPath: noop,
    rect: noop,
    roundRect: noop,
    arc: noop,
    ellipse: noop,
    moveTo: noop,
    lineTo: noop,
    clip: noop,
    fill: noop,
    stroke: noop,
    setLineDash: noop,
    fillRect: (...args) => calls.push(["fillRect", ...args]),
    strokeRect: noop,
    fillText: (...args) => calls.push(["fillText", args[0]]),
  };
  return { ctx, calls };
}

test("end-to-end canvas rendering and overlay click transitions work across all screens", () => {
  const input = createInputController(null);
  const audio = createAudioEngine();
  const engine = createGameEngine({ input, audio });
  const { ctx, calls } = createMockCanvasContext();
  const state = engine.getState();

  // 1. Render Title screen and click START LEVEL 1 button
  engine.render(ctx, 0.5);
  assert.ok(calls.some((c) => c[0] === "fillText" && c[1] === "0294: WATER PLANT"));
  const titleBtn = getOverlayButtons(state).find((b) => b.id === "start_l1");
  assert.ok(titleBtn);
  assert.equal(engine.handleCanvasClick(titleBtn.x + 10, titleBtn.y + 10), true);
  assert.equal(state.screen, GAME_SCREEN.PLAYING);

  // 2. Move operator to Chemical Doser station and interact via E
  const chemStation = state.stations.find((s) => s.kind === "chemical");
  state.player.x = chemStation.x;
  state.player.y = chemStation.y;
  const prevDose = state.dosingIndex;
  engine.step(0.02);
  input.triggerAction("interact");
  engine.step(0.02);
  assert.notEqual(state.dosingIndex, prevDose);

  // 3. Pause and Resume via button click
  input.triggerAction("pause");
  engine.step(0.02);
  assert.equal(state.screen, GAME_SCREEN.PAUSED);
  engine.render(ctx, 1.0);
  const resumeBtn = getOverlayButtons(state).find((b) => b.id === "resume");
  assert.equal(engine.handleCanvasClick(resumeBtn.x + 10, resumeBtn.y + 10), true);
  assert.equal(state.screen, GAME_SCREEN.PLAYING);

  // 4. Jump to Level 2, render shifting gates & hazard collision knockback
  engine.startLevel(1, { keepScore: false });
  assert.equal(state.levelIndex, 1);
  const l2 = getLevelData(1);
  const hazard = spawnHazard(state, l2);
  if (hazard) {
    state.player.x = hazard.x;
    state.player.y = hazard.y;
    state.player.invulnTimer = 0;
  }
  for (let i = 0; i < 40; i++) {
    engine.step(0.05);
  }
  engine.render(ctx, 2.5);
  assert.ok(state.gatePhase !== "STATIC");
  if (hazard) {
    assert.ok(state.plantIntegrity < 100);
  }

  // 5. Render Victory and Game Over overlays without errors
  state.waterProcessed = state.waterTarget;
  engine.step(0.02);
  assert.equal(state.screen, GAME_SCREEN.VICTORY);
  engine.render(ctx, 3.0);

  engine.startLevel(1, { keepScore: false });
  state.plantIntegrity = 0;
  engine.step(0.02);
  assert.equal(state.screen, GAME_SCREEN.GAME_OVER);
  engine.render(ctx, 3.5);
});

test("all ES module imports referenced by index.html exist on disk", () => {
  const html = fs.readFileSync(path.resolve("index.html"), "utf8");
  assert.match(html, /href="css\/styles\.css"/);
  assert.match(html, /src="js\/main\.js"/);
  assert.equal(fs.existsSync(path.resolve("css/styles.css")), true);
  assert.equal(fs.existsSync(path.resolve("js/main.js")), true);
});
