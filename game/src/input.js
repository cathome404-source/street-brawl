// ALLEY KINGS — keyboard state + P1/P2 bindings with edge detection.
// `pressed` is true only on the frame the key went down.

const down = new Set();
const justPressed = new Set();

const BINDINGS = {
  p1: {
    left: "KeyA",
    right: "KeyD",
    jump: "KeyW",
    block: "KeyS",
    jab: "KeyF",
    kick: "KeyG",
    super: "KeyH",
    taunt: "KeyT",
  },
  p2: {
    left: "ArrowLeft",
    right: "ArrowRight",
    jump: "ArrowUp",
    block: "ArrowDown",
    jab: "KeyK",
    kick: "KeyL",
    super: "Semicolon",
    taunt: "KeyP",
  },
};

export const input = {
  // True while the action's key is held.
  held(player, action) {
    return down.has(BINDINGS[player][action]);
  },
  // True only on the frame the action's key was pressed.
  pressed(player, action) {
    return justPressed.has(BINDINGS[player][action]);
  },
  // True only on the frame Enter was pressed (shared, not per-player).
  enterPressed() {
    return justPressed.has("Enter");
  },
  // True only on the frame the raw key `code` (e.g. "KeyC") went down.
  keyPressed(code) {
    return justPressed.has(code);
  },
  // Call at the end of every frame to clear edge state.
  endFrame() {
    justPressed.clear();
  },
};

window.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  // Stop arrows/space from scrolling the page.
  if (event.code.startsWith("Arrow") || event.code === "Space") event.preventDefault();
  down.add(event.code);
  justPressed.add(event.code);
});

window.addEventListener("keyup", (event) => {
  down.delete(event.code);
});

window.addEventListener("blur", () => {
  down.clear();
  justPressed.clear();
});
