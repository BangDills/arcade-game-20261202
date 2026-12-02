// Keyboard + pointer input. Mouse aim is immediate; arrow keys turn the rim for keyboard-only play.
import { VIEW } from './config.js';
import { unlockAudio } from './audio.js';

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: VIEW.cx, y: VIEW.cy - 260, moved: false };
  let clicked = false;

  const local = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.w,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.h,
    };
  };

  window.addEventListener('keydown', (event) => {
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    keys.add(event.code);
    unlockAudio();
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());
  window.addEventListener('pointermove', (event) => {
    const p = local(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.moved = true;
  });
  window.addEventListener('pointerdown', (event) => {
    const p = local(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.moved = true;
    clicked = true;
    unlockAudio();
  });
  window.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    keys,
    pressed,
    mouse,
    takeClick() {
      const was = clicked;
      clicked = false;
      return was;
    },
    endFrame() {
      pressed.clear();
      mouse.moved = false;
    },
  };
}
