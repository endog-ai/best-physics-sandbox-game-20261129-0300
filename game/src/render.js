// CrashForge rendering: everything on the canvas. Parts are bright on a dark workshop
// background, links colour by strain so a stressed structure reads at a glance, and
// breaks, blasts and quakes leave visible puffs and flashes behind.

import { COLORS, WORLD } from './config.js';

function strainColor(strain) {
  const s = Math.abs(strain);
  if (s < 0.03) return COLORS.stressLow;
  if (s < 0.08) return COLORS.stressMid;
  if (s < 0.14) return COLORS.stressHigh;
  return COLORS.stressMax;
}

function drawGround(ctx, game) {
  const { groundY, gapLeft, gapRight, width, height } = WORLD;
  ctx.fillStyle = COLORS.ground;
  ctx.fillRect(0, groundY, gapLeft, height - groundY);
  ctx.fillRect(gapRight, groundY, width - gapRight, height - groundY);
  ctx.fillStyle = COLORS.groundEdge;
  ctx.fillRect(0, groundY, gapLeft, 4);
  ctx.fillRect(gapRight, groundY, width - gapRight, 4);
  // Hazard stripes on both gap edges.
  for (const edgeX of [gapLeft - 16, gapRight]) {
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? COLORS.hazard : '#20242c';
      ctx.beginPath();
      ctx.moveTo(edgeX + i * 4, groundY);
      ctx.lineTo(edgeX + i * 4 + 4, groundY);
      ctx.lineTo(edgeX + i * 4 - 6, groundY + 14);
      ctx.lineTo(edgeX + i * 4 - 10, groundY + 14);
      ctx.closePath();
      ctx.fill();
    }
  }
  // The sky line: build above it to finish the Sky Tower challenge.
  ctx.strokeStyle = 'rgba(125,216,125,0.55)';
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(0, WORLD.skyLineY);
  ctx.lineTo(width, WORLD.skyLineY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(125,216,125,0.8)';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('SKY LINE', 12, WORLD.skyLineY - 8);
  // The flag on the far platform.
  const fx = WORLD.flagX;
  ctx.strokeStyle = '#e8ecf1';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(fx, groundY);
  ctx.lineTo(fx, groundY - 72);
  ctx.stroke();
  ctx.fillStyle = '#e2574c';
  ctx.beginPath();
  ctx.moveTo(fx, groundY - 72);
  ctx.lineTo(fx + 34, groundY - 60);
  ctx.lineTo(fx, groundY - 48);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.muted;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('FLAG', fx - 12, groundY + 22);
  void game;
}

function drawBeam(ctx, part) {
  const link = part.links[0];
  if (!link) return;
  const a = link.a;
  const b = link.b;
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(angle);
  ctx.fillStyle = COLORS.beam;
  ctx.strokeStyle = COLORS.beamEdge;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(0, -5, len, 10, 4);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = strainColor(link.strain);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.lineTo(len - 4, 0);
  ctx.stroke();
  ctx.restore();
}

function drawBox(ctx, part) {
  const c = part.particles;
  if (c.length < 4) return;
  ctx.beginPath();
  ctx.moveTo(c[0].x, c[0].y);
  for (let i = 1; i < 4; i += 1) ctx.lineTo(c[i].x, c[i].y);
  ctx.closePath();
  ctx.fillStyle = COLORS.box;
  ctx.fill();
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    const link = part.links[i];
    ctx.strokeStyle = link ? strainColor(link.strain) : COLORS.boxEdge;
    ctx.beginPath();
    ctx.moveTo(c[i].x, c[i].y);
    ctx.lineTo(c[(i + 1) % 4].x, c[(i + 1) % 4].y);
    ctx.stroke();
  }
  ctx.strokeStyle = COLORS.boxEdge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(c[0].x, c[0].y);
  ctx.lineTo(c[2].x, c[2].y);
  ctx.moveTo(c[1].x, c[1].y);
  ctx.lineTo(c[3].x, c[3].y);
  ctx.stroke();
}

function drawBall(ctx, part) {
  const p = part.particles[0];
  ctx.fillStyle = COLORS.ball;
  ctx.beginPath();
  ctx.arc(p.x, p.y, part.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.ballEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(p.x - part.radius * 0.35, p.y - part.radius * 0.35, part.radius * 0.28, 0, Math.PI * 2);
  ctx.fill();
}

function drawWheel(ctx, part) {
  const p = part.particles[0];
  ctx.fillStyle = COLORS.wheelTire;
  ctx.beginPath();
  ctx.arc(p.x, p.y, part.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#454c59';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = COLORS.wheelHub;
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i += 1) {
    const a = part.angle + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + Math.cos(a) * (part.radius - 4), p.y + Math.sin(a) * (part.radius - 4));
    ctx.stroke();
  }
  ctx.fillStyle = COLORS.wheelHub;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawRope(ctx, part) {
  ctx.strokeStyle = COLORS.rope;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(part.particles[0].x, part.particles[0].y);
  for (let i = 1; i < part.particles.length; i += 1) ctx.lineTo(part.particles[i].x, part.particles[i].y);
  ctx.stroke();
}

function drawThruster(ctx, part) {
  const t = part.thruster;
  if (!t) return;
  const p = t.particle;
  const a = t.angle;
  const nx = p.x + Math.cos(a) * 10;
  const ny = p.y + Math.sin(a) * 10;
  ctx.fillStyle = COLORS.thruster;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a4d12';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (t.on) {
    const flick = 14 + Math.sin(performance.now() / 40) * 5;
    const grad = ctx.createLinearGradient(nx, ny, nx + Math.cos(a) * flick, ny + Math.sin(a) * flick);
    grad.addColorStop(0, '#ffd23e');
    grad.addColorStop(1, '#ff7a18');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(nx + Math.cos(a + 2.5) * 6, ny + Math.sin(a + 2.5) * 6);
    ctx.lineTo(nx + Math.cos(a) * flick, ny + Math.sin(a) * flick);
    ctx.lineTo(nx + Math.cos(a - 2.5) * 6, ny + Math.sin(a - 2.5) * 6);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBolt(ctx, part) {
  const p = part.particles[0];
  ctx.fillStyle = COLORS.bolt;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5a636e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x - 4, p.y);
  ctx.lineTo(p.x + 4, p.y);
  ctx.moveTo(p.x, p.y - 4);
  ctx.lineTo(p.x, p.y + 4);
  ctx.stroke();
}

function drawPinLink(ctx, part) {
  for (const link of part.links) {
    ctx.strokeStyle = 'rgba(232,232,232,0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(link.a.x, link.a.y);
    ctx.lineTo(link.b.x, link.b.y);
    ctx.stroke();
    ctx.fillStyle = COLORS.pin;
    ctx.beginPath();
    ctx.arc((link.a.x + link.b.x) / 2, (link.a.y + link.b.y) / 2, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPart(ctx, part) {
  if (part.kind === 'beam') drawBeam(ctx, part);
  else if (part.kind === 'box') drawBox(ctx, part);
  else if (part.kind === 'ball') drawBall(ctx, part);
  else if (part.kind === 'wheel') drawWheel(ctx, part);
  else if (part.kind === 'rope') drawRope(ctx, part);
  else if (part.kind === 'thruster') drawThruster(ctx, part);
  else if (part.kind === 'bolt') drawBolt(ctx, part);
  else if (part.kind === 'pin' || part.kind === 'axle' || part.kind === 'pivot') drawPinLink(ctx, part);
}

function drawGhost(ctx, ghost) {
  if (!ghost) return;
  ctx.save();
  if (ghost.tool === 'beam') {
    // A beam preview that reads like a real beam: thick body, gold outline,
    // dashed centre line and bright end dots — the drag is visible at a glance.
    const angle = Math.atan2(ghost.y2 - ghost.y1, ghost.x2 - ghost.x1);
    const len = Math.hypot(ghost.x2 - ghost.x1, ghost.y2 - ghost.y1);
    ctx.translate(ghost.x1, ghost.y1);
    ctx.rotate(angle);
    ctx.fillStyle = 'rgba(217,160,102,0.92)';
    ctx.strokeStyle = '#f2c14e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(0, -6, len, 12, 5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(len - 6, 0);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.arc(len, 0, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (ghost.tool === 'rope') {
    ctx.strokeStyle = COLORS.rope;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(ghost.x1, ghost.y1);
    ctx.lineTo(ghost.x2, ghost.y2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ghost.x1, ghost.y1);
    ctx.lineTo(ghost.x2, ghost.y2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (ghost.tool === 'box') {
    ctx.strokeStyle = 'rgba(232,236,241,0.9)';
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 2;
    ctx.strokeRect(Math.min(ghost.x1, ghost.x2), Math.min(ghost.y1, ghost.y2), Math.abs(ghost.x2 - ghost.x1), Math.abs(ghost.y2 - ghost.y1));
  }
  ctx.restore();
}

function drawEffects(ctx, game) {
  const now = game.world.time;
  game.effects = game.effects.filter((e) => now - e.t < 0.6);
  for (const e of game.effects) {
    const age = (now - e.t) / 0.6;
    if (e.kind === 'break') {
      ctx.strokeStyle = `rgba(242,193,78,${1 - age})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 6 + age * 22, 0, Math.PI * 2);
      ctx.stroke();
    } else if (e.kind === 'boom') {
      ctx.strokeStyle = `rgba(255,122,24,${1 - age})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 10 + age * 90, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(255,210,62,${(1 - age) * 0.5})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 8 + age * 60, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBanner(ctx, game) {
  if (!game.banner) return;
  if (game.world.time > game.banner.until && game.banner.until < 9000) return;
  ctx.save();
  ctx.font = 'bold 22px system-ui, sans-serif';
  const w = ctx.measureText(game.banner.text).width + 48;
  const x = (WORLD.width - w) / 2;
  ctx.fillStyle = 'rgba(20,26,34,0.92)';
  ctx.strokeStyle = '#7dd87d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, 74, w, 44, 22);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7dd87d';
  ctx.textAlign = 'center';
  ctx.fillText(game.banner.text, WORLD.width / 2, 103);
  ctx.restore();
}

export function drawWorld(ctx, game) {
  ctx.save();
  if (game.shake > 0.5) {
    const rx = (game.world.rng() - 0.5) * game.shake;
    const ry = (game.world.rng() - 0.5) * game.shake;
    ctx.translate(rx, ry);
    game.shake *= 0.86;
    if (game.shake < 0.5) game.shake = 0;
  }
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(-20, -20, WORLD.width + 40, WORLD.height + 40);
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  for (let x = 0; x <= WORLD.width; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, WORLD.height);
    ctx.stroke();
  }
  for (let y = 0; y <= WORLD.height; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WORLD.width, y);
    ctx.stroke();
  }
  drawGround(ctx, game);
  for (const part of game.parts) {
    if (part.kind === 'rope') drawPart(ctx, part);
  }
  for (const part of game.parts) {
    if (part.kind !== 'rope') drawPart(ctx, part);
  }
  drawGhost(ctx, game.belt ? game.belt.ghost : null);
  drawEffects(ctx, game);
  drawBanner(ctx, game);
  if (game.paused) {
    ctx.fillStyle = 'rgba(10,13,18,0.6)';
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — press Space to resume', WORLD.width / 2, WORLD.height / 2);
    ctx.textAlign = 'left';
  }
  if (game.belt && game.belt.bombArmed) {
    ctx.fillStyle = '#ff7a18';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BOMB ARMED — click anywhere to detonate', WORLD.width / 2, 40);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}
