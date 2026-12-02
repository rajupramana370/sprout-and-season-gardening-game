// The screenshot scenes behind ?shot=start|play|end. Each one stages a real game
// state (the same state the rules build while playing), so the frame is what the
// game genuinely looks like, and the same seed always gives the same frame.
import { bedRect, SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Put a crop on a bed at a chosen growth progress. */
function setCrop(state, index, cropId, progress, watered) {
  const bed = state.beds[index];
  bed.crop = cropId;
  bed.progress = progress;
  bed.watered = watered;
  bed.pop = 0;
}

/** A garden with crops at every stage, for the title backdrop. */
function demoGarden(state) {
  const plan = [
    ['carrot', 1, false], ['carrot', 2, true], ['tomato', 2, false], ['tomato', 4, true],
    ['pumpkin', 1, true], ['sunflower', 3, false], ['carrot', 3, true], ['tomato', 1, false],
    ['sunflower', 4, true], ['pumpkin', 5, false], ['carrot', 3, true], ['tomato', 5, true],
    ['pumpkin', 8, true], ['sunflower', 2, false], ['carrot', 2, true], ['tomato', 3, true],
    ['sunflower', 1, true], ['pumpkin', 3, false], ['tomato', 4, true], ['carrot', 1, false],
    ['tomato', 2, true], ['sunflower', 4, true], ['pumpkin', 6, true], ['carrot', 3, true],
  ];
  for (let i = 0; i < plan.length; i += 1) setCrop(state, i, plan[i][0], plan[i][1], plan[i][2]);
}

/**
 * Set `state` to the named scene (start, play or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, state) {
  if (name === 'play') {
    state.day = 4;
    state.coins = 47;
    state.earned = 35;
    state.harvests = 6;
    state.weedsPulled = 3;
    state.pestsShooed = 1;
    state.seeds = { carrot: 3, tomato: 2, pumpkin: 1, sunflower: 2 };
    state.harvested = { carrot: 4, tomato: 2, pumpkin: 0, sunflower: 0 };
    state.tool = 'can';
    state.selectedSeed = 'tomato';
    state.dayTime = 9;
    state.message = 'Tomato selected — water the thirsty beds!';
    demoGarden(state);
    // One weed to pull and one pest to shoo, like a real mid-season garden.
    state.beds[6].weed = false;
    state.beds[7].crop = null;
    state.beds[7].weed = true;
    state.beds[13].pest = true;
    // The watering can, in hand over a bed, as a player would hold it.
    const rect = bedRect(9);
    state.cursor = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, inside: true };
    return { screen: SCREEN_PLAY, best: 86 };
  }
  if (name === 'end') {
    state.day = 28;
    state.coins = 132;
    state.earned = 148;
    state.harvests = 21;
    state.weedsPulled = 9;
    state.pestsShooed = 4;
    state.seeds = { carrot: 2, tomato: 1, pumpkin: 0, sunflower: 3 };
    state.harvested = { carrot: 8, tomato: 6, pumpkin: 2, sunflower: 5 };
    state.tool = 'hand';
    state.over = true;
    state.message = 'The spring season is over.';
    demoGarden(state);
    return { screen: SCREEN_END, best: 258 };
  }
  demoGarden(state);
  state.message = 'Plant a seed, then water it with the can.';
  return { screen: SCREEN_TITLE, best: 0 };
}
