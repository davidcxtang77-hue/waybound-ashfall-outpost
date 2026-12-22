// Figure entry points: heroes, garrison soldiers and townsfolk. Pose:
// { t, face (-1|1), walk (0..1 phase or -1 idle), swing (0..1), cast (0..1), hit, aim, windup, dead, flying }.
export { HERO_DRAW, drawHero } from './heroSprites.js';
export { drawSoldier as drawTrooper } from './enemySprites.js';
export { drawTownsfolk as drawNPC } from './npcSprites.js';
