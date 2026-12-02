// Sprout & Season state: beds, seeds, harvests, coins, the day clock and the rules
// that move a crop from sprout to ready. No drawing lives here.
import {
  CROPS, CROP_ORDER, DAY_LENGTH_SECONDS, GRID_COLS, GRID_ROWS,
  SEASON_DAYS, SEASON_NAME, STAR_CROP, START_COINS, TOOL_HAND,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_DAY = 1;
export const EVENT_SEASON_OVER = 2;

export function emptyBed() {
  return { crop: null, progress: 0, watered: false, dryDays: 0, weed: false, pest: false, pestDays: 0, pop: 0 };
}

export function createState(random) {
  const seeds = {};
  const harvested = {};
  for (const id of CROP_ORDER) {
    seeds[id] = CROPS[id].startSeeds;
    harvested[id] = 0;
  }
  const beds = [];
  for (let index = 0; index < GRID_COLS * GRID_ROWS; index += 1) beds.push(emptyBed());
  return {
    random,
    day: 1,
    season: SEASON_NAME,
    daysInSeason: SEASON_DAYS,
    coins: START_COINS,
    earned: 0,
    harvests: 0,
    weedsPulled: 0,
    pestsShooed: 0,
    seeds,
    harvested,
    tool: TOOL_HAND,
    selectedSeed: 'carrot',
    dayTime: 0,
    dayLength: DAY_LENGTH_SECONDS,
    beds,
    message: 'Plant a seed, then water it with the can.',
    messageTime: 0,
    over: false,
    muted: false,
    cursor: { x: 640, y: 360, inside: false },
  };
}

/** Stage 0..4 of a crop from how many watered days it has banked. */
export function stageOf(cropId, progress) {
  const days = CROPS[cropId].days;
  if (progress <= 0) return 0;
  if (progress >= days) return 4;
  if (days <= 1) return 4;
  return 1 + Math.floor(((progress - 1) / (days - 1)) * 2);
}

export function isReady(bed) {
  return bed.crop !== null && stageOf(bed.crop, bed.progress) === 4;
}

export function saleValue(cropId) {
  return CROPS[cropId].value * (cropId === STAR_CROP ? 2 : 1);
}

export function scoreOf(state) {
  return state.earned + state.harvests * 5 + state.weedsPulled + state.pestsShooed;
}

function setMessage(state, text) {
  state.message = text;
  state.messageTime = 0;
}

/** Plant the selected seed in an empty, weed-free bed. Returns true when it took. */
export function plantSeed(state, bed) {
  if (bed.crop !== null) { setMessage(state, 'That bed already has a crop.'); return false; }
  if (bed.weed) { setMessage(state, 'Pull the weed first, then plant.'); return false; }
  const id = state.selectedSeed;
  if (state.seeds[id] <= 0) { setMessage(state, `No ${CROPS[id].name} seeds left — buy more (B).`); return false; }
  state.seeds[id] -= 1;
  bed.crop = id;
  bed.progress = 0;
  bed.watered = false;
  bed.dryDays = 0;
  bed.pest = false;
  bed.pestDays = 0;
  bed.pop = 1;
  setMessage(state, `${CROPS[id].name} planted. Water it so it grows!`);
  return true;
}

/** Water a planted bed. Returns true when it took. */
export function waterBed(state, bed) {
  if (bed.crop === null) { setMessage(state, 'Nothing planted here to water.'); return false; }
  if (bed.watered) { setMessage(state, 'Already watered today.'); return false; }
  bed.watered = true;
  bed.dryDays = 0;
  bed.pop = 1;
  setMessage(state, 'Splish! Watered — it will grow overnight.');
  return true;
}

/** Harvest a ripe crop. Returns the coins earned, or 0. */
export function harvestBed(state, bed) {
  if (!isReady(bed)) return 0;
  const value = saleValue(bed.crop);
  state.coins += value;
  state.earned += value;
  state.harvests += 1;
  state.harvested[bed.crop] += 1;
  const name = CROPS[bed.crop].name;
  Object.assign(bed, emptyBed());
  bed.pop = 1;
  setMessage(state, `Harvested a ${name} for ${value} coins${value > CROPS[name.toLowerCase()]?.value ? ' — Spring Star bonus!' : ''}!`);
  return value;
}

/** Pull a weed out of a bed. Returns true when one was pulled. */
export function pullWeed(state, bed) {
  if (!bed.weed) return false;
  bed.weed = false;
  state.weedsPulled += 1;
  setMessage(state, 'Weed pulled. The beds breathe again.');
  return true;
}

/** Shoo a pest off a crop. Returns true when one was shooed. */
export function shooPest(state, bed) {
  if (!bed.pest) return false;
  bed.pest = false;
  bed.pestDays = 0;
  state.pestsShooed += 1;
  setMessage(state, 'Pest shooed away!');
  return true;
}

/** Buy one seed of the selected crop. Returns true when bought. */
export function buySeed(state, id) {
  const crop = CROPS[id];
  if (state.coins < crop.seedPrice) { setMessage(state, `Not enough coins for ${crop.name} seeds (${crop.seedPrice}).`); return false; }
  state.coins -= crop.seedPrice;
  state.seeds[id] += 1;
  setMessage(state, `Bought 1 ${crop.name} seed for ${crop.seedPrice} coins.`);
  return true;
}

/** What a click on a bed does with the current tool. Returns a sound key or ''. */
export function clickBed(state, bed) {
  if (bed.pest) return shooPest(state, bed) ? 'pest' : '';
  if (bed.weed) return pullWeed(state, bed) ? 'weed' : '';
  if (isReady(bed)) return harvestBed(state, bed) > 0 ? 'harvest' : '';
  if (state.tool === 'can') return waterBed(state, bed) ? 'water' : '';
  return plantSeed(state, bed) ? 'plant' : '';
}

/** Close the day: watered crops grow, weeds and pests arrive, the season may end. */
export function nextDay(state) {
  if (state.over) return EVENT_NONE;
  for (const bed of state.beds) {
    if (bed.crop !== null) {
      if (bed.pest) {
        bed.pestDays += 1;
        if (bed.pestDays >= 2) {
          bed.progress = Math.max(0, bed.progress - 1);
          bed.pestDays = 0;
          setMessage(state, 'A pest nibbled a crop back a day!');
        }
      } else if (bed.weed) {
        // A weedy bed chokes its crop: no growth even when watered.
      } else if (bed.watered) {
        bed.progress += 1;
      } else {
        bed.dryDays += 1;
        if (bed.dryDays >= 3) {
          setMessage(state, `A ${CROPS[bed.crop].name} withered from thirst!`);
          Object.assign(bed, emptyBed());
          continue;
        }
      }
      bed.watered = false;
    }
  }
  state.day += 1;
  state.dayTime = 0;
  if (state.day > state.daysInSeason) {
    state.over = true;
    return EVENT_SEASON_OVER;
  }
  // Overnight arrivals: weeds on empty beds, the odd pest on a crop.
  const emptyBeds = state.beds.filter((bed) => bed.crop === null && !bed.weed);
  const weedCount = 1 + state.random.int(2);
  for (let i = 0; i < weedCount && emptyBeds.length > 0; i += 1) {
    const bed = emptyBeds.splice(state.random.int(emptyBeds.length), 1)[0];
    bed.weed = true;
  }
  const planted = state.beds.filter((bed) => bed.crop !== null && !bed.pest);
  if (planted.length > 0 && state.random.next() < 0.35) {
    planted[state.random.int(planted.length)].pest = true;
  }
  setMessage(state, `Day ${state.day} of ${state.season}. A fresh morning in the garden.`);
  return EVENT_DAY;
}

/** Advance the day timer; returns an event when the day rolls over on its own. */
export function step(state, dt) {
  if (state.over) return EVENT_NONE;
  state.dayTime += dt;
  state.messageTime += dt;
  for (const bed of state.beds) if (bed.pop > 0) bed.pop = Math.max(0, bed.pop - dt * 3);
  if (state.dayTime >= state.dayLength) return nextDay(state);
  return EVENT_NONE;
}
