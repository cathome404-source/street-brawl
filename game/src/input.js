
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
  held(player, action) {
    return down.has(BINDINGS[player][action]);
  },
  pressed(player, action) {
    return justPressed.has(BINDINGS[player][action]);
  },
  enterPressed() {
    return justPressed.has("Enter");
  },
  keyPressed(code) {
    return justPressed.has(code);
  },
  endFrame() {
    justPressed.clear();
  },
};

window.addEventListener("keydown", (event) => {
  if (event.repeat) return;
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
