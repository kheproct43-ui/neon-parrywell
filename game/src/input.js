// Same-frame keyboard and mouse input controller with buffered parry and dash triggers.

import { HEIGHT, PLAYER_CFG, WIDTH } from './constants.js';

export function createInputController(canvas) {
  const keys = new Set();
  const state = {
    mouseX: WIDTH * 0.5 + 120,
    mouseY: HEIGHT * 0.5,
    parryBuffer: 0,
    dashBuffer: 0,
    overdrivePressed: false,
    startPressed: false,
    restartPressed: false,
    mutePressed: false,
    usingMouse: false,
  };

  function mapCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    state.mouseX = ((clientX - rect.left) / rect.width) * WIDTH;
    state.mouseY = ((clientY - rect.top) / rect.height) * HEIGHT;
    state.usingMouse = true;
  }

  window.addEventListener('keydown', (e) => {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    if (!keys.has(code)) {
      if (code === 'Space' || code === 'KeyJ') {
        state.parryBuffer = PLAYER_CFG.inputBuffer;
        state.startPressed = true;
      }
      if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyK') {
        state.dashBuffer = PLAYER_CFG.inputBuffer;
      }
      if (code === 'KeyE' || code === 'KeyQ') {
        state.overdrivePressed = true;
      }
      if (code === 'KeyR') {
        state.restartPressed = true;
      }
      if (code === 'Enter') {
        state.startPressed = true;
      }
      if (code === 'KeyM') {
        state.mutePressed = true;
      }
    }
    keys.add(code);
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
  });

  window.addEventListener('blur', () => {
    keys.clear();
  });

  canvas.addEventListener('mousemove', (e) => {
    mapCanvasCoords(e.clientX, e.clientY);
  });

  canvas.addEventListener('mousedown', (e) => {
    mapCanvasCoords(e.clientX, e.clientY);
    if (e.button === 0) {
      state.parryBuffer = PLAYER_CFG.inputBuffer;
      state.startPressed = true;
    } else if (e.button === 2) {
      state.dashBuffer = PLAYER_CFG.inputBuffer;
    }
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    getMoveVector() {
      let x = 0;
      let y = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
      const len = Math.hypot(x, y);
      if (len > 0) {
        x /= len;
        y /= len;
      }
      return { x, y };
    },
    getAimAngle(px, py, fallbackAngle) {
      if (!state.usingMouse) return fallbackAngle;
      return Math.atan2(state.mouseY - py, state.mouseX - px);
    },
    tickBuffers(dt) {
      if (state.parryBuffer > 0) state.parryBuffer = Math.max(0, state.parryBuffer - dt);
      if (state.dashBuffer > 0) state.dashBuffer = Math.max(0, state.dashBuffer - dt);
    },
    consumeParry() {
      if (state.parryBuffer > 0) {
        state.parryBuffer = 0;
        return true;
      }
      return false;
    },
    consumeDash() {
      if (state.dashBuffer > 0) {
        state.dashBuffer = 0;
        return true;
      }
      return false;
    },
    consumeOverdrive() {
      const hit = state.overdrivePressed;
      state.overdrivePressed = false;
      return hit;
    },
    consumeStart() {
      const hit = state.startPressed;
      state.startPressed = false;
      return hit;
    },
    consumeRestart() {
      const hit = state.restartPressed;
      state.restartPressed = false;
      return hit;
    },
    consumeMute() {
      const hit = state.mutePressed;
      state.mutePressed = false;
      return hit;
    },
    clearTransient() {
      state.parryBuffer = 0;
      state.dashBuffer = 0;
      state.overdrivePressed = false;
      state.startPressed = false;
      state.restartPressed = false;
    },
  };
}
