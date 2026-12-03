// Keyboard and mouse input. Arrows/WASD drive, Space is nitro, Enter
// confirms, Escape returns to the title. Mouse clicks are reported as
// {x, y} so the game can hit its on-screen buttons.

export function makeInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    nitro: false,
    anyKey: false, // set on any keydown, cleared by the game after it reacts
    anyClick: null, // {x, y} of the last click, cleared the same way
    pressedEnter: false,
    pressedEscape: false,
  };
}

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'nitro',
};

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (event) => {
    const field = KEYMAP[event.code];
    if (field) {
      input[field] = true;
      event.preventDefault();
    }
    if (event.code === 'Enter') input.pressedEnter = true;
    if (event.code === 'Escape') input.pressedEscape = true;
    input.anyKey = true;
  });
  window.addEventListener('keyup', (event) => {
    const field = KEYMAP[event.code];
    if (field) input[field] = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.anyClick = {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
    input.anyKey = true;
  });
  // Losing the window must not leave a key stuck down.
  window.addEventListener('blur', () => {
    input.up = false;
    input.down = false;
    input.left = false;
    input.right = false;
    input.nitro = false;
  });
}
