import { CANVAS, GAME_SCREEN } from "./config.js";
import { pointInRect } from "./collision.js";
import { createInputController } from "./input.js";
import { createAudioEngine } from "./audio.js";
import { getOverlayButtons } from "./screens.js";
import { createGameEngine } from "./game.js";

function bootstrap() {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const btnL1 = document.getElementById("btn-l1");
  const btnL2 = document.getElementById("btn-l2");
  const btnMute = document.getElementById("btn-mute");
  const btnPause = document.getElementById("btn-pause");
  const btnRestart = document.getElementById("btn-restart");

  const input = createInputController(window);
  const audio = createAudioEngine();

  function syncTopButtons(state) {
    btnL1.classList.toggle("ctrl-btn-active", state.levelIndex === 0);
    btnL2.classList.toggle("ctrl-btn-active", state.levelIndex === 1);
    btnMute.textContent = state.muted ? "Audio: OFF" : "Audio: ON";
    btnMute.setAttribute("aria-pressed", String(state.muted));
    btnPause.textContent = state.screen === GAME_SCREEN.PAUSED ? "Resume" : "Pause";
    btnPause.disabled =
      state.screen !== GAME_SCREEN.PLAYING && state.screen !== GAME_SCREEN.PAUSED;
  }

  const engine = createGameEngine({
    input,
    audio,
    onHudSync: syncTopButtons,
  });

  syncTopButtons(engine.getState());

  btnL1.addEventListener("click", () => {
    audio.unlock();
    engine.startLevel(0, { keepScore: false });
    btnL1.blur();
  });

  btnL2.addEventListener("click", () => {
    audio.unlock();
    engine.startLevel(1, { keepScore: false });
    btnL2.blur();
  });

  btnMute.addEventListener("click", () => {
    audio.unlock();
    engine.toggleMute();
    btnMute.blur();
  });

  btnPause.addEventListener("click", () => {
    audio.unlock();
    engine.togglePause();
    btnPause.blur();
  });

  btnRestart.addEventListener("click", () => {
    audio.unlock();
    const st = engine.getState();
    if (st.screen === GAME_SCREEN.TITLE) {
      engine.startLevel(0, { keepScore: false });
    } else if (st.screen === GAME_SCREEN.VICTORY) {
      engine.restartRun();
    } else {
      engine.restartLevel();
    }
    btnRestart.blur();
  });

  function toCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * CANVAS.WIDTH,
      y: ((clientY - rect.top) / rect.height) * CANVAS.HEIGHT,
    };
  }

  canvas.addEventListener("click", (e) => {
    const pt = toCanvasCoords(e.clientX, e.clientY);
    engine.handleCanvasClick(pt.x, pt.y);
  });

  canvas.addEventListener("mousemove", (e) => {
    const st = engine.getState();
    if (st.screen === GAME_SCREEN.PLAYING) {
      canvas.style.cursor = "default";
      return;
    }
    const pt = toCanvasCoords(e.clientX, e.clientY);
    const hovering = getOverlayButtons(st).some((b) => pointInRect(pt.x, pt.y, b));
    canvas.style.cursor = hovering ? "pointer" : "default";
  });

  let lastTs = performance.now();
  function frame(now) {
    const dt = (now - lastTs) / 1000;
    lastTs = now;

    engine.step(dt);
    engine.render(ctx, now / 1000);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

bootstrap();
