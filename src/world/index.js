import { group } from '../models.js';
import { worlds, terrainFor, sculptGround } from './terrain.js';
import { village } from './village.js';
import { makeGarden } from './garden.js';
import { makeWater, ripplePoints } from './water.js';

export function makeValley(base, actors, game) {
  const land = terrainFor(game),
    wind = { value: 0 };
  const ground = group(base),
    animated = group(actors);
  makeGarden(ground, land, wind);
  makeWater(ground, land, wind);
  const animateVillage = village(ground, animated, land);
  const updateRipple = ripplePoints(animated, land, wind);
  sculptGround(ground, land);
  return {
    land,
    update(t) {
      wind.value = t;
      updateRipple();
      animateVillage(t);
    },
  };
}
