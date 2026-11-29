// CrashForge parts: every thing the player can spawn, and the demo builds that show
// what the sandbox can do. Each part owns its particles and links; snapping joins a new
// part to an old one with a pin link, so deleting a part never tears another apart.

import { Link, Particle } from './physics.js';

let partId = 1;

export function newPart(kind, particles, links, data = {}) {
  const part = { id: partId, kind, particles, links, ...data };
  partId += 1;
  return part;
}

export function resetPartIds() {
  partId = 1;
}

export function makeBeam(world, x1, y1, x2, y2) {
  const a = world.addParticle(new Particle(x1, y1, 6));
  const b = world.addParticle(new Particle(x2, y2, 6));
  a.partKind = 'beam';
  b.partKind = 'beam';
  const link = world.addLink(new Link(a, b, 'beam', 0.22));
  return newPart('beam', [a, b], [link]);
}

export function makeBox(world, cx, cy, w = 56, h = 56, breakStrain = 0.25) {
  const hw = w / 2;
  const hh = h / 2;
  const corners = [
    world.addParticle(new Particle(cx - hw, cy - hh, 7)),
    world.addParticle(new Particle(cx + hw, cy - hh, 7)),
    world.addParticle(new Particle(cx + hw, cy + hh, 7)),
    world.addParticle(new Particle(cx - hw, cy + hh, 7)),
  ];
  for (const c of corners) c.partKind = 'box';
  const links = [];
  const edge = (i, j) => links.push(world.addLink(new Link(corners[i], corners[j], 'box', breakStrain)));
  edge(0, 1);
  edge(1, 2);
  edge(2, 3);
  edge(3, 0);
  edge(0, 2);
  edge(1, 3);
  return newPart('box', corners, links, { w, h });
}

export function makeBall(world, x, y, radius = 14) {
  const p = world.addParticle(new Particle(x, y, radius));
  p.partKind = 'ball';
  return newPart('ball', [p], [], { radius });
}

export function makeWheel(world, x, y, radius = 22) {
  const p = world.addParticle(new Particle(x, y, radius));
  p.partKind = 'wheel';
  // Wheels roll: they keep almost all of their sideways speed on the ground,
  // where any other part is scrubbed to a stop by friction.
  p.friction = 0.98;
  return newPart('wheel', [p], [], { radius, angle: 0, lastX: x });
}

export function makeRope(world, x1, y1, x2, y2) {
  const length = Math.hypot(x2 - x1, y2 - y1);
  const count = Math.max(2, Math.round(length / 16));
  const particles = [];
  for (let i = 0; i <= count; i += 1) {
    const t = i / count;
    const p = world.addParticle(new Particle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 4));
    p.partKind = 'rope';
    particles.push(p);
  }
  const links = [];
  for (let i = 0; i < count; i += 1) {
    links.push(world.addLink(new Link(particles[i], particles[i + 1], 'rope', 0.5)));
  }
  return newPart('rope', particles, links);
}

export function makeThruster(world, particle, angle = -Math.PI / 2) {
  const thruster = world.addThruster({ particle, angle, power: 3400, on: true });
  return newPart('thruster', [particle], [], { thruster });
}

export function makeBolt(world, x, y) {
  const p = world.addParticle(new Particle(x, y, 5, true));
  p.partKind = 'bolt';
  return newPart('bolt', [p], []);
}

export function makePin(world, a, b) {
  const link = world.addLink(new Link(a, b, 'pin', Infinity));
  return newPart('pin', [a, b], [link]);
}

// Join a fresh particle to a nearby existing one with a pin link (snapping).
export function snapTo(world, particle, maxDist = 22) {
  const near = world.nearestParticle(particle.x, particle.y, maxDist);
  if (near && near !== particle) {
    particle.x = near.x;
    particle.y = near.y;
    particle.px = near.x;
    particle.py = near.y;
    return world.addLink(new Link(particle, near, 'pin', Infinity));
  }
  return null;
}

export function removePart(world, part) {
  for (const link of part.links) world.removeLink(link);
  for (const p of part.particles) {
    const usedElsewhere = world.links.some((l) => l.a === p || l.b === p);
    if (!usedElsewhere) world.removeParticle(p);
  }
  if (part.kind === 'thruster' && part.thruster) {
    world.thrusters = world.thrusters.filter((t) => t !== part.thruster);
  }
}

// ---- Demo builds -----------------------------------------------------------

export function buildTower(world, x, baseY) {
  // A truss tower: two legs, rungs and diagonal braces, every joint a shared
  // particle. Stacked boxes look simpler but their corner particles sit within a
  // radius of each other and shove each other apart, so a box tower shakes
  // itself to pieces; a truss has no such contact and stands still.
  const parts = [];
  const halfW = 26;
  const levelH = 52;
  const levels = 5;
  const joints = [];
  for (let row = 0; row <= levels; row += 1) {
    const y = baseY - 7 - row * levelH;
    const left = world.addParticle(new Particle(x - halfW, y, 6));
    const right = world.addParticle(new Particle(x + halfW, y, 6));
    left.partKind = 'beam';
    right.partKind = 'beam';
    joints.push([left, right]);
    if (row > 0) {
      const prev = joints[row - 1];
      parts.push(newPart('beam', [prev[0], left], [world.addLink(new Link(prev[0], left, 'beam', 0.06))]));
      parts.push(newPart('beam', [prev[1], right], [world.addLink(new Link(prev[1], right, 'beam', 0.06))]));
      const diag = row % 2 === 0 ? [prev[0], right] : [prev[1], left];
      parts.push(newPart('beam', diag, [world.addLink(new Link(diag[0], diag[1], 'beam', 0.06))]));
    }
    parts.push(newPart('beam', [left, right], [world.addLink(new Link(left, right, 'beam', 0.06))]));
  }
  const topY = baseY - 7 - levels * levelH;
  parts.push(makeBall(world, x, topY - 16, 13));
  return parts;
}

export function buildBridge(world, gapLeft, gapRight, deckY) {
  const parts = [];
  const span = gapRight - gapLeft;
  const segments = 8;
  const step = span / segments;
  // The deck: eight short beam spans at ground level, close enough together that a
  // ball cannot slip between them, so a car can drive across it.
  let prev = null;
  const deckParticles = [];
  for (let i = 0; i <= segments; i += 1) {
    const x = gapLeft + step * i;
    const p = world.addParticle(new Particle(x, deckY, 10));
    p.partKind = 'beam';
    deckParticles.push(p);
    if (prev) {
      const link = world.addLink(new Link(prev, p, 'beam', 0.6));
      parts.push(newPart('beam', [prev, p], [link]));
    }
    prev = p;
  }
  // Two posts hold the deck up with ropes, like a little suspension bridge.
  for (const [edgeX, deckIndex] of [
    [gapLeft - 8, 3],
    [gapRight + 8, 5],
  ]) {
    const base = makeBolt(world, edgeX, deckY);
    parts.push(base);
    const post = makeBeam(world, edgeX, deckY, edgeX, deckY - 150);
    parts.push(post);
    parts.push(newPart('pin', [base.particles[0], post.particles[0]], [world.addLink(new Link(base.particles[0], post.particles[0], 'pin', Infinity))]));
    const top = post.particles[1];
    const deckPoint = deckParticles[deckIndex];
    const rope = newPart('rope', [top, deckPoint], [world.addLink(new Link(top, deckPoint, 'rope', 0.5))]);
    parts.push(rope);
  }
  return parts;
}

export function buildCar(world, x, y) {
  const parts = [];
  // The body rides well clear of the wheel tops, so the wheels never touch the
  // body's bottom corners — contact there shoves a wheel down through the floor
  // and stalls the car.
  const body = makeBox(world, x, y - 70, 56, 24);
  parts.push(body);
  const wheelBack = makeWheel(world, x - 30, y - 20, 20);
  const wheelFront = makeWheel(world, x + 30, y - 20, 20);
  parts.push(wheelBack, wheelFront);
  // Each wheel is pinned to BOTH corners on its side, so the wheel, the two
  // corners and the body edge form a rigid triangle. A single axle lets the
  // wheel swing like a pendulum and the body tips over onto the ground.
  const axleBackTop = world.addLink(new Link(body.particles[0], wheelBack.particles[0], 'pin', Infinity));
  const axleBackBottom = world.addLink(new Link(body.particles[3], wheelBack.particles[0], 'pin', Infinity));
  const axleFrontTop = world.addLink(new Link(body.particles[1], wheelFront.particles[0], 'pin', Infinity));
  const axleFrontBottom = world.addLink(new Link(body.particles[2], wheelFront.particles[0], 'pin', Infinity));
  parts.push(newPart('axle', [body.particles[0], wheelBack.particles[0]], [axleBackTop]));
  parts.push(newPart('axle', [body.particles[3], wheelBack.particles[0]], [axleBackBottom]));
  parts.push(newPart('axle', [body.particles[1], wheelFront.particles[0]], [axleFrontTop]));
  parts.push(newPart('axle', [body.particles[2], wheelFront.particles[0]], [axleFrontBottom]));
  return { parts, wheels: [wheelBack.particles[0], wheelFront.particles[0]], body };
}

export function buildCatapult(world, x, baseY) {
  const parts = [];
  // The fulcrum is a base, not a breakable structure: its links are strong
  // (0.6, like the bridge deck) so the arm's weight on the hinge cannot snap
  // it. A normal 0.25 box lost a diagonal link on the first steps.
  const fulcrum = makeBox(world, x, baseY - 27, 44, 40, 0.6);
  parts.push(fulcrum);
  // The arm turns on a real hinge: a particle sitting exactly on the
  // fulcrum's top-right corner, pinned to it, with the arm split into two
  // beams through the hinge. The old build pinned the arm's far end to the
  // corner, which yanked the whole arm sideways on the first step and tore
  // the fulcrum apart (visible as break rings in screenshots).
  const hinge = world.addParticle(new Particle(x + 22, baseY - 47, 6));
  hinge.partKind = 'beam';
  const armLeft = world.addParticle(new Particle(x - 90, baseY - 90, 6));
  armLeft.partKind = 'beam';
  const armRight = world.addParticle(new Particle(x + 70, baseY - 40, 6));
  armRight.partKind = 'beam';
  parts.push(newPart('beam', [armLeft, hinge], [world.addLink(new Link(armLeft, hinge, 'beam', 0.22))]));
  parts.push(newPart('beam', [hinge, armRight], [world.addLink(new Link(hinge, armRight, 'beam', 0.22))]));
  const pivot = world.addLink(new Link(hinge, fulcrum.particles[1], 'pin', Infinity));
  parts.push(newPart('pivot', [hinge, fulcrum.particles[1]], [pivot]));
  // The ball starts just above the arm (a ~5px settle, not a 14px drop) and
  // clear of the arm's end particle: resting exactly on the arm overlapped
  // that particle and snapped two fulcrum links on the first step.
  const ball = makeBall(world, x + 58, baseY - 60, 13);
  parts.push(ball);
  return parts;
}
