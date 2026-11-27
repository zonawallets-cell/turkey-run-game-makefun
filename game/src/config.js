// Turkey Run: Thanksgiving Escape — tuning constants.
// A side-view runner: the turkey flees the farmer across the farmyard, the
// garden and the kitchen, jumping fences and ovens, ducking thrown carving
// knives, grabbing corn and pie. Reach 1000 m and the woods mean freedom.
export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 600; // y of the ground line
export const GOAL_M = 1000; // metres to the woods
export const PX_PER_M = 40; // world pixels per metre
export const TURKEY_X = 220; // fixed screen x of the turkey
export const GRAVITY = 2200; // px / s^2
export const JUMP_V = 1150; // px / s
export const BASE_SPEED = 320; // px / s at the start line
export const MAX_SPEED = 580; // px / s in the kitchen
export const SPEED_PER_100M = 14; // px / s added per 100 m
export const LIVES = 3;
export const STEP = 1 / 60; // fixed simulation step

// Stages by distance (metres). Each stage has its own palette, its own
// obstacles, and a faster, meaner farmer.
export const STAGES = [
  { name: 'Farmyard', from: 0, sky: ['#8ec9ee', '#dff3ff'], hill: '#7fae62', ground: '#b98a4e', grass: '#6da24f' },
  { name: 'Garden', from: 300, sky: ['#9fd6a8', '#e8fbe8'], hill: '#5f9e57', ground: '#8a6a3f', grass: '#4f8f3e' },
  { name: 'Kitchen', from: 650, sky: ['#f2b879', '#ffe9c4'], hill: '#a8763e', ground: '#7d5a38', grass: '#8a6a45' },
];

// Obstacles: width, height, whether they must be jumped (true) or ducked (false).
export const OBSTACLES = {
  fence: { w: 26, h: 72, jump: true },
  haybale: { w: 72, h: 64, jump: true },
  puddle: { w: 120, h: 16, jump: true },
  scarecrow: { w: 42, h: 98, jump: true },
  piecart: { w: 84, h: 62, jump: true },
  oven: { w: 96, h: 112, jump: true },
};

// What each stage can throw at the turkey, with weights.
export const STAGE_TABLE = [
  { kinds: ['fence', 'haybale', 'puddle', 'scarecrow'], weights: [3, 3, 2, 2] },
  { kinds: ['fence', 'haybale', 'puddle', 'scarecrow', 'piecart'], weights: [3, 3, 2, 2, 2] },
  { kinds: ['fence', 'haybale', 'oven', 'piecart', 'scarecrow'], weights: [2, 2, 3, 2, 1] },
];

export const PICKUPS = {
  corn: { score: 10, w: 30, h: 30 },
  pie: { score: 25, w: 34, h: 26 },
  gravy: { score: 50, w: 36, h: 30 },
};

// A thrown carving knife: flies at chest height on a flat arc, duck under it.
// It stays high enough to clear a ducking turkey, low enough to catch one
// standing tall — that is the whole dodge.
export const KNIFE = { w: 46, h: 12, speed: 380, y: GROUND_Y - 70 };
