// CrashForge challenges: three goals beyond free play. Each one watches the live world
// and completes the moment its condition is true, with a banner and points.

import { CHALLENGE_SCORE, WORLD } from './config.js';

export const CHALLENGE_DEFS = [
  {
    id: 'tower',
    name: 'Sky Tower',
    hint: 'Build anything above the sky line',
    check: (game) => game.world.particles.some((p) => !p.pinned && p.y < WORLD.skyLineY),
  },
  {
    id: 'bridge',
    name: 'Bridge the Gap',
    hint: 'Get a ball or box onto the far platform',
    check: (game) =>
      game.world.particles.some(
        (p) => !p.pinned && (p.partKind === 'ball' || p.partKind === 'box') && p.x > WORLD.gapRight + 20 && p.y > 620,
      ),
  },
  {
    id: 'rover',
    name: 'Rover Run',
    hint: 'Drive a wheel to the flag',
    check: (game) => game.world.particles.some((p) => !p.pinned && p.partKind === 'wheel' && p.x > WORLD.flagX - 30),
  },
];

export function updateChallenges(game) {
  for (const def of CHALLENGE_DEFS) {
    if (game.challengesDone.has(def.id)) continue;
    if (def.check(game)) {
      game.challengesDone.add(def.id);
      game.score += CHALLENGE_SCORE;
      game.banner = { text: `${def.name} complete! +${CHALLENGE_SCORE}`, until: game.world.time + 2.5 };
    }
  }
}

export function challengeState(game) {
  return CHALLENGE_DEFS.map((def) => ({ id: def.id, name: def.name, hint: def.hint, done: game.challengesDone.has(def.id) }));
}
