// Keyboard and mouse input for Starlight Salvage.
// WASD / arrows fly the ship, Space scans, E docks and collects,
// M mutes, P pauses, Esc closes menus. Mouse clicks drive the menus.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 0, y: 0, clicked: false, down: false },
    pressed: new Set(),
  };

  const KEYMAP = {
    KeyW: 'up',
    ArrowUp: 'up',
    KeyS: 'down',
    ArrowDown: 'down',
    KeyA: 'left',
    ArrowLeft: 'left',
    KeyD: 'right',
    ArrowRight: 'right',
    Space: 'scan',
    KeyE: 'interact',
    KeyM: 'mute',
    KeyP: 'pause',
    Escape: 'escape',
    Enter: 'confirm',
  };

  window.addEventListener('keydown', (event) => {
    const action = KEYMAP[event.code];
    if (!action) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) {
      input.pressed.add(action);
    }
    input.keys.add(action);
  });
  window.addEventListener('keyup', (event) => {
    const action = KEYMAP[event.code];
    if (action) input.keys.delete(action);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (event) => {
    input.mouse.down = true;
    input.mouse.clicked = true;
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    event.preventDefault();
  });
  window.addEventListener('mouseup', () => {
    input.mouse.down = false;
  });

  input.isDown = (action) => input.keys.has(action);
  input.wasPressed = (action) => input.pressed.has(action);
  input.endFrame = () => {
    input.pressed.clear();
    input.mouse.clicked = false;
  };
  input.consumeClick = () => {
    const was = input.mouse.clicked;
    input.mouse.clicked = false;
    return was;
  };

  return input;
}

export function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
