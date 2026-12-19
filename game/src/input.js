// Keyboard and mouse controls. Held keys drive flight; taps drive menus.
// Mouse position relative to centre adds gentle pitch/roll steering.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys, mousePitch: 0, mouseRoll: 0, mouseActive: false,
    pressed: [], click: null,
    get throttleUp() { return keys.has('KeyW') || keys.has('ShiftLeft') || keys.has('ShiftRight'); },
    get throttleDown() { return keys.has('KeyS') || keys.has('ControlLeft') || keys.has('ControlRight'); },
    get pitchUp() { return keys.has('ArrowUp'); },
    get pitchDown() { return keys.has('ArrowDown'); },
    get rollLeft() { return keys.has('ArrowLeft') || keys.has('KeyA'); },
    get rollRight() { return keys.has('ArrowRight') || keys.has('KeyD'); },
    get dropMail() { return keys.has('Space'); },
  };
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) input.pressed.push(e.code);
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    input.mouseActive = true;
    input.mouseRoll = Math.abs(nx) < 0.12 ? 0 : nx * 0.8;
    input.mousePitch = Math.abs(ny) < 0.12 ? 0 : -ny * 0.7;
  });
  canvas.addEventListener('mouseleave', () => { input.mousePitch = 0; input.mouseRoll = 0; input.mouseActive = false; });
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.click = {
      x: (e.clientX - rect.left) / rect.width * 1280,
      y: (e.clientY - rect.top) / rect.height * 720,
    };
  });
  input.takePressed = () => input.pressed.splice(0);
  input.takeClick = () => { const c = input.click; input.click = null; return c; };
  return input;
}
