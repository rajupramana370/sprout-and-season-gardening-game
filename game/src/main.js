// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps, and the renderer paints what is there. The game moves between four
// screens: title, play, paused and end-of-season.
//
// ?seed=N fixes the garden's overnight weeds and pests. ?shot=start|play|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, CROP_ORDER, CROPS, STEP, TOOL_CAN, TOOL_HAND } from './config.js';
import { createRandom } from './random.js';
import { buySeed, clickBed, createState, EVENT_DAY, EVENT_SEASON_OVER, nextDay, scoreOf, step } from './state.js';
import { playSound, setMuted, unlockAudio } from './audio.js';
import {
  ACTION_BUY, ACTION_CAN, ACTION_CONFIRM, ACTION_MUTE, ACTION_NEXT_DAY, ACTION_PAUSE, createInput,
} from './input.js';
import { createRenderer, hitTest, SCREEN_END, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createState(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, state);
  let painted = 0;
  let time = 0;
  function paint() {
    renderer.draw(state, scene.screen, scene.best, time);
    time += 1 / 30;
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let time = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    const fresh = createState(createRandom(Math.floor(Math.random() * 4294967296)));
    Object.keys(state).forEach((key) => delete state[key]);
    Object.assign(state, fresh);
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest before day 28.');
  }

  function endSeason() {
    screen = SCREEN_END;
    const score = scoreOf(state);
    if (score > best) {
      best = score;
      saveBest(best);
    }
    announce(`Season complete. Score ${score}. Best ${best}.`);
  }

  function handleClick(click) {
    if (!click) return;
    unlockAudio();
    if (screen === SCREEN_TITLE || screen === SCREEN_END) {
      startGame();
      return;
    }
    if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      return;
    }
    const hit = hitTest(click);
    if (!hit) return;
    if (hit.kind === 'bed') {
      const sound = clickBed(state, state.beds[hit.index]);
      if (sound) playSound(sound);
      else playSound('error');
    } else if (hit.kind === 'seed') {
      state.selectedSeed = CROP_ORDER[hit.index];
      state.tool = TOOL_HAND;
      playSound('click');
      announce(`${CROPS[state.selectedSeed].name} seeds selected.`);
    } else if (hit.kind === 'buy') {
      if (buySeed(state, CROP_ORDER[hit.index])) playSound('coin');
      else playSound('error');
    } else if (hit.kind === 'tool') {
      state.tool = hit.tool;
      playSound('click');
    } else if (hit.kind === 'nextDay') {
      const event = nextDay(state);
      playSound('day');
      if (event === EVENT_SEASON_OVER) endSeason();
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    const seedKey = input.takeSeedKey();
    if (seedKey !== null && screen === SCREEN_PLAY) {
      const index = Number(seedKey) - 1;
      state.selectedSeed = CROP_ORDER[index];
      state.tool = TOOL_HAND;
      playSound('click');
    }
    if (actions & ACTION_MUTE) {
      state.muted = !state.muted;
      setMuted(state.muted);
    }
    if (actions & ACTION_CONFIRM) {
      unlockAudio();
      if (screen === SCREEN_TITLE || screen === SCREEN_END) startGame();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
      else if (screen === SCREEN_PLAY) {
        // Space/Enter during play ends the day, like the Next Day button.
        const event = nextDay(state);
        playSound('day');
        if (event === EVENT_SEASON_OVER) endSeason();
      }
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    if (actions & ACTION_CAN && screen === SCREEN_PLAY) {
      state.tool = state.tool === TOOL_CAN ? TOOL_HAND : TOOL_CAN;
      playSound('click');
    }
    if (actions & ACTION_BUY && screen === SCREEN_PLAY) {
      if (buySeed(state, state.selectedSeed)) playSound('coin');
      else playSound('error');
    }
    if (actions & ACTION_NEXT_DAY && screen === SCREEN_PLAY) {
      const event = nextDay(state);
      playSound('day');
      if (event === EVENT_SEASON_OVER) endSeason();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleClick(input.takeClick());
    handleActions();
    state.cursor = input.pointer;
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        const event = step(state, STEP);
        time += STEP;
        accumulator -= STEP;
        if (event === EVENT_DAY) playSound('day');
        else if (event === EVENT_SEASON_OVER) { endSeason(); break; }
      }
    } else {
      accumulator = 0;
      time += 1 / 60;
    }
    renderer.draw(state, screen, best, time);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sprout and Season. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
