// Keyboard and mouse: tracks the pointer in logical canvas coordinates and turns
// key presses into one-shot actions the main loop consumes.
import { VIEW_WIDTH, VIEW_HEIGHT } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_NEXT_DAY = 4;
export const ACTION_CAN = 8;
export const ACTION_BUY = 16;
export const ACTION_MUTE = 32;

const KEY_ACTIONS = {
  Enter: ACTION_CONFIRM,
  ' ': ACTION_CONFIRM,
  p: ACTION_PAUSE,
  P: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  n: ACTION_NEXT_DAY,
  N: ACTION_NEXT_DAY,
  w: ACTION_CAN,
  W: ACTION_CAN,
  b: ACTION_BUY,
  B: ACTION_BUY,
  m: ACTION_MUTE,
  M: ACTION_MUTE,
};

export function createInput(canvas) {
  const input = {
    pointer: { x: VIEW_WIDTH / 2, y: VIEW_HEIGHT / 2, inside: false },
    clicked: null,
    actions: 0,
    seedKey: null,
  };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_HEIGHT,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const point = toLogical(event);
    input.pointer.x = point.x;
    input.pointer.y = point.y;
    input.pointer.inside = true;
  });
  canvas.addEventListener('pointerleave', () => { input.pointer.inside = false; });
  canvas.addEventListener('pointerdown', (event) => {
    input.pointer = { ...toLogical(event), inside: true };
    input.clicked = { ...input.pointer };
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const action = KEY_ACTIONS[event.key];
    if (action !== undefined) {
      input.actions |= action;
      event.preventDefault();
    } else if (event.key >= '1' && event.key <= '4') {
      input.seedKey = event.key;
    }
  });

  input.takeClick = () => {
    const click = input.clicked;
    input.clicked = null;
    return click;
  };
  input.takeActions = () => {
    const actions = input.actions;
    input.actions = 0;
    return actions;
  };
  input.takeSeedKey = () => {
    const key = input.seedKey;
    input.seedKey = null;
    return key;
  };
  return input;
}
