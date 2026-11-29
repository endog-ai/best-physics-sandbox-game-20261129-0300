// CrashForge input: the build toolbar, mouse tools, and keyboard shortcuts.
// Mouse drag builds beams, boxes and ropes; clicks spawn balls, wheels, bolts and
// thrusters; grab drags parts around; erase deletes a part with one click.

import { TOOLS } from './config.js';
import { makeBall, makeBeam, makeBolt, makeBox, makePin, makeRope, makeThruster, makeWheel, removePart, snapTo } from './parts.js';

export function createToolbelt(game) {
  return {
    game,
    tool: 'beam',
    dragging: false,
    startX: 0,
    startY: 0,
    mouseX: 0,
    mouseY: 0,
    ghost: null,
    grabbed: null,
    pinFirst: null,
    bombArmed: false,
  };
}

export function selectTool(belt, toolId) {
  belt.tool = toolId;
  belt.dragging = false;
  belt.ghost = null;
  belt.grabbed = null;
  belt.pinFirst = null;
  const buttons = document.querySelectorAll('#toolbar [data-tool]');
  for (const b of buttons) b.classList.toggle('active', b.dataset.tool === toolId);
}

export function toolAt(belt, x, y) {
  return belt.game.world.nearestParticle(x, y, 26);
}

export function partAt(belt, x, y) {
  const game = belt.game;
  for (let i = game.parts.length - 1; i >= 0; i -= 1) {
    const part = game.parts[i];
    for (const p of part.particles) {
      if (Math.hypot(p.x - x, p.y - y) < p.radius + 10) return part;
    }
  }
  return null;
}

function finishDrag(belt, x, y) {
  const game = belt.game;
  const world = game.world;
  const dx = x - belt.startX;
  const dy = y - belt.startY;
  const dist = Math.hypot(dx, dy);
  if (belt.tool === 'beam') {
    if (dist < 12) return;
    const part = makeBeam(world, belt.startX, belt.startY, x, y);
    snapTo(world, part.particles[0]);
    snapTo(world, part.particles[1]);
    game.parts.push(part);
    game.score += 10;
  } else if (belt.tool === 'box') {
    if (dist < 14) return;
    const cx = (belt.startX + x) / 2;
    const cy = (belt.startY + y) / 2;
    const w = Math.max(24, Math.min(140, Math.abs(dx)));
    const h = Math.max(24, Math.min(140, Math.abs(dy)));
    game.parts.push(makeBox(world, cx, cy, w, h));
    game.score += 10;
  } else if (belt.tool === 'rope') {
    if (dist < 20) return;
    game.parts.push(makeRope(world, belt.startX, belt.startY, x, y));
    game.score += 10;
  }
}

function clickTool(belt, x, y) {
  const game = belt.game;
  const world = game.world;
  if (belt.tool === 'ball') {
    game.parts.push(makeBall(world, x, y, 14));
    game.score += 10;
  } else if (belt.tool === 'wheel') {
    game.parts.push(makeWheel(world, x, y, 22));
    game.score += 10;
  } else if (belt.tool === 'bolt') {
    game.parts.push(makeBolt(world, x, y));
    game.score += 10;
  } else if (belt.tool === 'thruster') {
    const near = toolAt(belt, x, y);
    if (near) {
      const part = makeThruster(world, near, -Math.PI / 2);
      game.parts.push(part);
      game.score += 10;
    }
  } else if (belt.tool === 'pin') {
    const near = toolAt(belt, x, y);
    if (!near) return;
    if (!belt.pinFirst) {
      belt.pinFirst = near;
    } else if (belt.pinFirst !== near) {
      game.parts.push(makePin(world, belt.pinFirst, near));
      belt.pinFirst = null;
      game.score += 10;
    }
  } else if (belt.tool === 'erase') {
    const part = partAt(belt, x, y);
    if (part) {
      removePart(world, part);
      game.parts = game.parts.filter((p) => p !== part);
    }
  }
}

export function attachInput(belt, canvas) {
  const game = belt.game;

  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    belt.mouseX = x;
    belt.mouseY = y;
    if (belt.bombArmed) {
      game.world.blast(x, y, 230, 1100);
      game.shake = 14;
      belt.bombArmed = false;
      return;
    }
    if (belt.tool === 'grab') {
      belt.grabbed = toolAt(belt, x, y);
      return;
    }
    const def = TOOLS.find((t) => t.id === belt.tool);
    if (def && def.drag) {
      belt.dragging = true;
      belt.startX = x;
      belt.startY = y;
      belt.ghost = { x1: x, y1: y, x2: x, y2: y, tool: belt.tool };
    } else {
      clickTool(belt, x, y);
    }
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    belt.mouseX = x;
    belt.mouseY = y;
    if (belt.ghost) {
      belt.ghost.x2 = x;
      belt.ghost.y2 = y;
    }
    if (belt.grabbed) {
      const p = belt.grabbed;
      p.x += (x - p.x) * 0.55;
      p.y += (y - p.y) * 0.55;
      p.px = p.x;
      p.py = p.y;
    }
  });

  canvas.addEventListener('mouseup', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (belt.dragging) finishDrag(belt, x, y);
    belt.dragging = false;
    belt.ghost = null;
    belt.grabbed = null;
  });

  canvas.addEventListener('mouseleave', () => {
    belt.dragging = false;
    belt.ghost = null;
    belt.grabbed = null;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ') {
      event.preventDefault();
      game.paused = !game.paused;
      return;
    }
    if (key === 'q') {
      game.world.quake(340);
      game.shake = 12;
      return;
    }
    if (key === 'k') {
      belt.bombArmed = !belt.bombArmed;
      return;
    }
    if (key === 'c') {
      clearWorld(game);
      return;
    }
    if (key === 'a' || key === 'd') {
      game.drive = key === 'd' ? 1 : -1;
      return;
    }
    if (key === 'h') {
      const help = document.getElementById('help');
      if (help) help.classList.toggle('hidden');
      return;
    }
    const tool = TOOLS.find((t) => t.key === key);
    if (tool) selectTool(belt, tool.id);
  });

  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    if ((key === 'a' && game.drive === -1) || (key === 'd' && game.drive === 1)) game.drive = 0;
  });
}

export function clearWorld(game) {
  game.world = game.createWorld();
  game.parts = [];
  game.challengesDone = new Set();
  game.score = 0;
  game.banner = null;
  game.drive = 0;
}

export function attachToolbar(belt) {
  const bar = document.getElementById('toolbar');
  if (!bar) return;
  for (const button of bar.querySelectorAll('[data-tool]')) {
    button.addEventListener('click', () => selectTool(belt, button.dataset.tool));
  }
  const bind = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', fn);
  };
  bind('btn-quake', () => {
    belt.game.world.quake(340);
    belt.game.shake = 12;
  });
  bind('btn-bomb', () => {
    belt.bombArmed = !belt.bombArmed;
  });
  bind('btn-pause', () => {
    belt.game.paused = !belt.game.paused;
  });
  bind('btn-clear', () => clearWorld(belt.game));
  bind('btn-demo-tower', () => belt.game.demo('tower'));
  bind('btn-demo-bridge', () => belt.game.demo('bridge'));
  bind('btn-demo-car', () => belt.game.demo('car'));
  bind('btn-demo-catapult', () => belt.game.demo('catapult'));
  bind('btn-help', () => {
    const help = document.getElementById('help');
    if (help) help.classList.toggle('hidden');
  });
}
