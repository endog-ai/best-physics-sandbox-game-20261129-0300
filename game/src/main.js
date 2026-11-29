// CrashForge main: game state, the fixed-step loop, the HUD, and screenshot mode.
// With ?shot=1..4 in the URL the game stages one fixed scene, runs it forward a set
// number of steps, draws one frame and stops — that frame is the screenshot.

import { WORLD } from './config.js';
import { World } from './physics.js';
import { buildBridge, buildCar, buildCatapult, buildTower } from './parts.js';
import { challengeState, updateChallenges } from './challenges.js';
import { drawWorld } from './render.js';
import { buildWelcome, runSteps, stageShot } from './scenes.js';
import { attachInput, attachToolbar, createToolbelt, selectTool } from './tools.js';

export function createGame() {
  const game = {
    world: null,
    parts: [],
    effects: [],
    challengesDone: new Set(),
    score: 0,
    banner: null,
    drive: 0,
    paused: false,
    shake: 0,
    belt: null,
    createWorld,
    demo,
  };
  game.world = createWorld();
  return game;
}

function createWorld() {
  const world = new World(WORLD.width, WORLD.height);
  world.addGround(0, WORLD.groundY, WORLD.gapLeft, WORLD.groundY);
  world.addGround(WORLD.gapRight, WORLD.groundY, WORLD.width, WORLD.groundY);
  world.addGround(0, 0, 0, WORLD.height);
  world.addGround(WORLD.width, 0, WORLD.width, WORLD.height);
  return world;
}

function demo(kind) {
  const game = this;
  if (kind === 'tower') {
    game.parts.push(...buildTower(game.world, 210, WORLD.groundY));
    game.score += 10;
  } else if (kind === 'bridge') {
    game.parts.push(...buildBridge(game.world, WORLD.gapLeft, WORLD.gapRight, WORLD.groundY));
    game.score += 10;
  } else if (kind === 'car') {
    const car = buildCar(game.world, 150, WORLD.groundY);
    game.parts.push(...car.parts);
    game.score += 10;
  } else if (kind === 'catapult') {
    game.parts.push(...buildCatapult(game.world, 950, WORLD.groundY));
    game.score += 10;
  }
}

function updateHud(game) {
  const score = document.getElementById('score');
  if (score) score.textContent = `Score ${game.score}`;
  const parts = document.getElementById('parts-count');
  if (parts) parts.textContent = `${game.parts.length} parts`;
  const chips = document.getElementById('challenges');
  if (chips) {
    for (const state of challengeState(game)) {
      const chip = chips.querySelector(`[data-challenge="${state.id}"]`);
      if (chip) chip.classList.toggle('done', state.done);
    }
  }
}

function gameLoop(game, ctx) {
  let last = performance.now();
  let acc = 0;
  const step = 1 / 60;
  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!game.paused) {
      acc += elapsed;
      while (acc >= step) {
        runSteps(game, 1);
        acc -= step;
      }
      updateChallenges(game);
    }
    drawWorld(ctx, game);
    updateHud(game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = WORLD.width;
canvas.height = WORLD.height;

const game = createGame();
game.belt = createToolbelt(game);
attachToolbar(game.belt);
attachInput(game.belt, canvas);
selectTool(game.belt, 'beam');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  stageShot(Number(shot), game);
  drawWorld(ctx, game);
  updateHud(game);
  window.__shotReady = true;
} else {
  buildWelcome(game);
  gameLoop(game, ctx);
}
