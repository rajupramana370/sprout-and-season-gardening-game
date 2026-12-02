// Sprout & Season: every tunable number and the crop catalogue in one place.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const STEP = 1 / 60;
export const BEST_KEY = 'sprout-and-season-best';

export const SEASON_NAME = 'Spring';
export const SEASON_DAYS = 28;
export const DAY_LENGTH_SECONDS = 24;
export const GRID_COLS = 6;
export const GRID_ROWS = 4;
export const START_COINS = 20;
export const STAR_CROP = 'sunflower';

// Growth stages: 0 empty, 1 sprout, 2 growing, 3 mature, 4 ready to harvest.
export const STAGE_NAMES = ['empty', 'sprout', 'growing', 'mature', 'ready'];

// Each crop: days of watering to ripen, seed price, sale value, starting seeds.
export const CROPS = {
  carrot: { name: 'Carrot', days: 3, seedPrice: 2, value: 6, startSeeds: 4, key: '1', colour: '#e8712a' },
  tomato: { name: 'Tomato', days: 5, seedPrice: 4, value: 12, startSeeds: 2, key: '2', colour: '#d93b2b' },
  pumpkin: { name: 'Pumpkin', days: 8, seedPrice: 8, value: 25, startSeeds: 1, key: '3', colour: '#f08c1e' },
  sunflower: { name: 'Sunflower', days: 4, seedPrice: 3, value: 10, startSeeds: 2, key: '4', colour: '#f7c531' },
};
export const CROP_ORDER = ['carrot', 'tomato', 'pumpkin', 'sunflower'];

export const TOOL_HAND = 'hand';
export const TOOL_CAN = 'can';

// Garden geometry (logical 1280x720 canvas).
export const HUD_HEIGHT = 60;
export const PANEL_X = 0;
export const PANEL_WIDTH = 208;
export const GARDEN = { x: 224, y: 76, width: 1040, height: 560, gap: 14 };
export const BOTTOM_BAR_Y = 648;
