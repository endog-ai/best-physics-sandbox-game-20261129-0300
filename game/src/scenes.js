// CrashForge scenes: the staged setups behind ?shot=1..4 and the welcome scene for
// normal play. Each shot builds a real scene, runs the real simulation forward a fixed
// number of steps with a fixed seed, and stops — so the frame is what the game really
// looks like, and the same shot always gives the same frame.

import { WORLD } from './config.js';
import { mulberry32 } from './random.js';
import { Link, Particle } from './physics.js';
import { buildBridge, buildCar, buildCatapult, buildTower, makeBall, makeBeam, makeBolt, makeBox, makeWheel, newPart } from './parts.js';

// Advance the simulation `count` fixed steps, driving wheels and spinning them.
export function runSteps(game, count) {
  const dt = 1 / 60;
  for (let i = 0; i < count; i += 1) {
    if (game.drive !== 0) {
      for (const part of game.parts) {
        if (part.kind !== 'wheel') continue;
        const p = part.particles[0];
        const speed = p.x - p.px;
        if (Math.abs(speed) < 4.5) p.fx += game.drive * 900;
      }
    }
    game.world.step(dt);
    for (const part of game.parts) {
      if (part.kind === 'wheel') {
        const p = part.particles[0];
        part.angle += (p.x - part.lastX) / part.radius;
        part.lastX = p.x;
      }
    }
    for (const e of game.world.events) game.effects.push({ ...e });
    game.world.events = [];
  }
}

function freshScene(game, seed) {
  game.world = game.createWorld();
  game.world.rng = mulberry32(seed);
  game.parts = [];
  game.effects = [];
  game.challengesDone = new Set();
  game.score = 0;
  game.banner = null;
  game.drive = 0;
  game.shake = 0;
}

// Shot 1: the cover — a bridge, a tower, a car driving across, balls in motion.
// The tower stands on the left and the car starts well to its right, so the car
// drives toward the bridge instead of ramming the tower down.
function stageAction(game) {
  freshScene(game, 1001);
  game.parts.push(...buildTower(game.world, 150, WORLD.groundY));
  game.parts.push(...buildBridge(game.world, WORLD.gapLeft, WORLD.gapRight, WORLD.groundY));
  const car = buildCar(game.world, 320, WORLD.groundY);
  game.parts.push(...car.parts);
  // A loaded catapult on the far platform fills the right-hand middle.
  game.parts.push(...buildCatapult(game.world, 950, WORLD.groundY));
  game.parts.push(makeBall(game.world, 420, 300, 14));
  game.parts.push(makeBall(game.world, 700, 240, 14));
  game.parts.push(makeBall(game.world, 950, 500, 14));
  game.score = 130;
  game.drive = 1;
  runSteps(game, 120);
  game.drive = 0;
  // A second wave of balls, dropped late so they are still in the air when
  // the frame is taken — the middle of the scene reads as alive, not empty.
  const late1 = makeBall(game.world, 640, 260, 14);
  late1.particles[0].py = late1.particles[0].y + 6;
  game.parts.push(late1);
  const late2 = makeBall(game.world, 830, 200, 14);
  late2.particles[0].py = late2.particles[0].y + 8;
  game.parts.push(late2);
  runSteps(game, 30);
}

// Shot 2: a tower mid-collapse, hit by a quake — red stress, snapping beams, debris.
function stageCollapse(game) {
  freshScene(game, 2002);
  game.parts.push(...buildTower(game.world, 240, WORLD.groundY));
  game.parts.push(makeBox(game.world, 240, WORLD.groundY - 320, 60, 60));
  game.parts.push(makeBox(game.world, 330, WORLD.groundY - 33, 52, 52));
  game.parts.push(makeBall(game.world, 420, 260, 14));
  runSteps(game, 90);
  game.world.blast(240, WORLD.groundY - 60, 190, 460);
  game.world.quake(360);
  game.shake = 10;
  // Stop while the tower is still coming down — leaning, snapping, debris in
  // the air — instead of after it has settled into a flat pile.
  runSteps(game, 20);
  game.score = 80;
}

// Shot 3: a build in progress — a half-built suspension bridge, a thick beam
// being dragged into place, a car about to drive, a loaded catapult, balls
// mid-air. The toolbar stays visible at the top throughout.
function stageToolbar(game) {
  freshScene(game, 3003);
  const deckY = WORLD.groundY;
  const span = WORLD.gapRight - WORLD.gapLeft;
  const step = span / 5;
  // Half a bridge deck, left to right, with the suspension post and rope from
  // the finished bridge — so it reads as a bridge being built, not a plank
  // lying on the ground.
  const bolt = makeBolt(game.world, WORLD.gapLeft, deckY);
  game.parts.push(bolt);
  const deckPoints = [bolt.particles[0]];
  let prev = bolt.particles[0];
  for (let i = 1; i <= 4; i += 1) {
    const x = WORLD.gapLeft + step * i;
    const p = game.world.addParticle(new Particle(x, deckY, 6));
    p.partKind = 'beam';
    const link = game.world.addLink(new Link(prev, p, 'beam', 0.22));
    game.parts.push(newPart('beam', [prev, p], [link]));
    deckPoints.push(p);
    prev = p;
  }
  const postBase = makeBolt(game.world, WORLD.gapLeft - 8, deckY);
  game.parts.push(postBase);
  const post = makeBeam(game.world, WORLD.gapLeft - 8, deckY, WORLD.gapLeft - 8, deckY - 150);
  game.parts.push(post);
  game.parts.push(newPart('pin', [postBase.particles[0], post.particles[0]], [game.world.addLink(new Link(postBase.particles[0], post.particles[0], 'pin', Infinity))]));
  const ropeLink = game.world.addLink(new Link(post.particles[1], deckPoints[3], 'rope', 0.5));
  game.parts.push(newPart('rope', [post.particles[1], deckPoints[3]], [ropeLink]));
  // A second hanger to the free end of the deck, so the half-built deck
  // stays level instead of drooping into the gap like a rope.
  const ropeLink2 = game.world.addLink(new Link(post.particles[1], deckPoints[4], 'rope', 0.5));
  game.parts.push(newPart('rope', [post.particles[1], deckPoints[4]], [ropeLink2]));
  // A tower on the left, a car waiting to drive, a loaded catapult on the far
  // platform — the scene is busy on both sides of the gap.
  game.parts.push(...buildTower(game.world, 180, WORLD.groundY));
  const car = buildCar(game.world, 380, WORLD.groundY);
  game.parts.push(...car.parts);
  game.parts.push(...buildCatapult(game.world, 950, WORLD.groundY));
  const ball = makeBall(game.world, 640, 420, 14);
  ball.particles[0].py = ball.particles[0].y + 9;
  game.parts.push(ball);
  const ball2 = makeBall(game.world, 820, 300, 14);
  ball2.particles[0].py = ball2.particles[0].y + 7;
  game.parts.push(ball2);
  // A beam mid-drag: long diagonal, up in the air where it reads, reaching
  // from the half-built deck toward the far side of the gap.
  game.belt.ghost = { x1: 620, y1: 500, x2: 800, y2: WORLD.groundY, tool: 'beam' };
  game.drive = 1;
  runSteps(game, 24);
  game.drive = 0;
  game.score = 90;
}

// Shot 4: the finished result — a bridge holding a ball, a car at the flag, all done.
function stageResult(game) {
  freshScene(game, 4004);
  game.parts.push(...buildTower(game.world, 210, WORLD.groundY));
  game.parts.push(...buildBridge(game.world, WORLD.gapLeft, WORLD.gapRight, WORLD.groundY));
  const car = buildCar(game.world, 1060, WORLD.groundY);
  game.parts.push(...car.parts);
  const ball = makeBall(game.world, 900, WORLD.groundY - 90, 14);
  game.parts.push(ball);
  game.parts.push(makeBall(game.world, 990, WORLD.groundY - 130, 14));
  game.score = 340;
  for (const id of ['tower', 'bridge', 'rover']) game.challengesDone.add(id);
  game.banner = { text: 'All challenges complete! +300', until: 9999 };
  runSteps(game, 120);
}

// The scene a fresh player sees: a tower, a bridge and a car waiting to drive.
export function buildWelcome(game) {
  freshScene(game, 7);
  game.parts.push(...buildTower(game.world, 210, WORLD.groundY));
  game.parts.push(...buildBridge(game.world, WORLD.gapLeft, WORLD.gapRight, WORLD.groundY));
  const car = buildCar(game.world, 150, WORLD.groundY);
  game.parts.push(...car.parts);
  game.parts.push(...buildCatapult(game.world, 950, WORLD.groundY));
  game.score = 40;
}

export function stageShot(number, game) {
  if (number === 1) stageAction(game);
  else if (number === 2) stageCollapse(game);
  else if (number === 3) stageToolbar(game);
  else if (number === 4) stageResult(game);
  else stageAction(game);
}
