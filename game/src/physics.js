// CrashForge physics: a small verlet point-mass engine. Bodies are particles joined by
// distance links. Links carry strain, colour by it, and snap when pulled too far, so
// structures really collapse instead of bending forever.

export class Particle {
  constructor(x, y, radius, pinned = false) {
    this.x = x;
    this.y = y;
    this.px = x;
    this.py = y;
    this.radius = radius;
    this.pinned = pinned;
    this.fx = 0;
    this.fy = 0;
    this.friction = 0.82;
    this.id = 0;
    this.partKind = '';
  }
}

export class Link {
  constructor(a, b, kind, breakStrain) {
    this.a = a;
    this.b = b;
    this.kind = kind;
    this.rest = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    this.breakStrain = breakStrain;
    this.strain = 0;
    this.broken = false;
  }
}

export class World {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.gravity = 1500;
    this.particles = [];
    this.links = [];
    this.ground = [];
    this.thrusters = [];
    this.events = [];
    this.rng = Math.random;
    this.time = 0;
    this.nextId = 1;
  }

  addParticle(particle) {
    particle.id = this.nextId;
    this.nextId += 1;
    this.particles.push(particle);
    return particle;
  }

  addLink(link) {
    this.links.push(link);
    return link;
  }

  addGround(x1, y1, x2, y2) {
    this.ground.push({ x1, y1, x2, y2 });
  }

  addThruster(thruster) {
    this.thrusters.push(thruster);
    return thruster;
  }

  removeParticle(particle) {
    this.particles = this.particles.filter((p) => p !== particle);
    this.links = this.links.filter((l) => l.a !== particle && l.b !== particle);
    this.thrusters = this.thrusters.filter((t) => t.particle !== particle);
  }

  removeLink(link) {
    this.links = this.links.filter((l) => l !== link);
  }

  // One fixed step of the simulation, split into substeps for stability.
  step(dt) {
    const substeps = 2;
    const h = dt / substeps;
    for (let s = 0; s < substeps; s += 1) {
      this.applyThrusters();
      this.integrate(h);
      for (let i = 0; i < 12; i += 1) this.solveLinks();
      this.collideGround();
      this.collideEdges();
      this.collideParticles();
      this.clampBounds();
    }
    this.time += dt;
    this.links = this.links.filter((l) => !l.broken);
  }

  applyThrusters() {
    for (const t of this.thrusters) {
      if (!t.on) continue;
      t.particle.fx += Math.cos(t.angle) * t.power;
      t.particle.fy += Math.sin(t.angle) * t.power;
    }
  }

  integrate(h) {
    for (const p of this.particles) {
      if (p.pinned) {
        p.px = p.x;
        p.py = p.y;
        continue;
      }
      const vx = (p.x - p.px) * 0.999;
      const vy = (p.y - p.py) * 0.999;
      p.px = p.x;
      p.py = p.y;
      p.x += vx + p.fx * h * h;
      p.y += vy + (this.gravity + p.fy) * h * h;
      p.fx = 0;
      p.fy = 0;
    }
  }

  solveLinks() {
    for (const l of this.links) {
      if (l.broken) continue;
      const dx = l.b.x - l.a.x;
      const dy = l.b.y - l.a.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      const strain = (dist - l.rest) / l.rest;
      l.strain = strain;
      if (l.kind === 'rope' && dist < l.rest) continue;
      if (Math.abs(strain) > l.breakStrain) {
        l.broken = true;
        this.events.push({ kind: 'break', x: (l.a.x + l.b.x) / 2, y: (l.a.y + l.b.y) / 2, t: this.time });
        continue;
      }
      const diff = (dist - l.rest) / dist;
      const stiff = l.kind === 'rope' ? 1 : 0.9;
      const wa = l.a.pinned ? 0 : 1;
      const wb = l.b.pinned ? 0 : 1;
      const sum = wa + wb;
      if (sum === 0) continue;
      const ox = dx * diff * stiff;
      const oy = dy * diff * stiff;
      if (!l.a.pinned) {
        l.a.x += ox * (wa / sum);
        l.a.y += oy * (wa / sum);
      }
      if (!l.b.pinned) {
        l.b.x -= ox * (wb / sum);
        l.b.y -= oy * (wb / sum);
      }
    }
  }

  collideGround() {
    for (const p of this.particles) {
      if (p.pinned) continue;
      for (const g of this.ground) {
        const gx = g.x2 - g.x1;
        const gy = g.y2 - g.y1;
        const len2 = gx * gx + gy * gy || 1;
        let t = ((p.x - g.x1) * gx + (p.y - g.y1) * gy) / len2;
        t = Math.max(0, Math.min(1, t));
        const cx = g.x1 + gx * t;
        const cy = g.y1 + gy * t;
        let nx = p.x - cx;
        let ny = p.y - cy;
        const dist = Math.hypot(nx, ny);
        if (dist >= p.radius || dist === 0) continue;
        // A floor always pushes up. Pushing out on the side the particle came from
        // sounds right, but once a particle has tunnelled under the floor its
        // previous position is under it too, and the push drives it deeper instead
        // of back up — a wheel ends up stuck twenty pixels under the ground.
        if (Math.abs(gy) < 0.001) {
          nx = 0;
          ny = -1;
        } else {
          let sx = p.px - cx;
          let sy = p.py - cy;
          const sdist = Math.hypot(sx, sy);
          if (sdist > 0.001) {
            nx = sx / sdist;
            ny = sy / sdist;
          } else {
            nx = p.x < this.width / 2 ? 1 : -1;
            ny = 0;
          }
        }
        p.x = cx + nx * p.radius;
        p.y = cy + ny * p.radius;
        let vx = p.x - p.px;
        let vy = p.y - p.py;
        const vn = vx * nx + vy * ny;
        if (vn < 0) {
          const tx = -ny;
          const ty = nx;
          const vt = vx * tx + vy * ty;
          const nvx = tx * vt * p.friction + nx * (-vn * 0.25);
          const nvy = ty * vt * p.friction + ny * (-vn * 0.25);
          p.px = p.x - nvx;
          p.py = p.y - nvy;
        }
      }
    }
  }

  // Solid edges: a box or beam link is a surface other particles rest on, so a ball
  // can sit on a box top or a bridge deck instead of slipping between its ends.
  collideEdges() {
    for (const l of this.links) {
      if (l.broken) continue;
      if (l.kind !== 'box' && l.kind !== 'beam') continue;
      for (const p of this.particles) {
        if (p.pinned) continue;
        if (p === l.a || p === l.b) continue;
        const ax = l.a.x;
        const ay = l.a.y;
        const dx = l.b.x - ax;
        const dy = l.b.y - ay;
        const len2 = dx * dx + dy * dy || 1;
        let t = ((p.x - ax) * dx + (p.y - ay) * dy) / len2;
        t = Math.max(0, Math.min(1, t));
        const cx = ax + dx * t;
        const cy = ay + dy * t;
        let nx = p.x - cx;
        let ny = p.y - cy;
        const dist = Math.hypot(nx, ny);
        if (dist >= p.radius || dist === 0) continue;
        // Push the particle out on the side it came from (its previous position),
        // so a resting contact never flips to the wrong side of the edge.
        let sx = p.px - cx;
        let sy = p.py - cy;
        const sdist = Math.hypot(sx, sy);
        if (sdist > 0.001) {
          nx = sx / sdist;
          ny = sy / sdist;
        } else {
          nx /= dist;
          ny /= dist;
        }
        p.x = cx + nx * p.radius;
        p.y = cy + ny * p.radius;
        let vx = p.x - p.px;
        let vy = p.y - p.py;
        const vn = vx * nx + vy * ny;
        if (vn < 0) {
          const tx = -ny;
          const ty = nx;
          const vt = vx * tx + vy * ty;
          const nvx = tx * vt * p.friction + nx * (-vn * 0.25);
          const nvy = ty * vt * p.friction + ny * (-vn * 0.25);
          p.px = p.x - nvx;
          p.py = p.y - nvy;
        }
      }
    }
  }

  collideParticles() {
    const list = this.particles;
    for (let i = 0; i < list.length; i += 1) {
      const a = list[i];
      for (let j = i + 1; j < list.length; j += 1) {
        const b = list[j];
        if (a.pinned && b.pinned) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const min = a.radius + b.radius;
        const dist2 = dx * dx + dy * dy;
        if (dist2 >= min * min || dist2 === 0) continue;
        const dist = Math.sqrt(dist2);
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = (min - dist) / 2;
        if (!a.pinned) {
          a.x -= nx * overlap;
          a.y -= ny * overlap;
        }
        if (!b.pinned) {
          b.x += nx * overlap;
          b.y += ny * overlap;
        }
      }
    }
  }

  clampBounds() {
    for (const p of this.particles) {
      if (p.pinned) continue;
      if (p.x < p.radius) p.x = p.radius;
      if (p.x > this.width - p.radius) p.x = this.width - p.radius;
      if (p.y < p.radius) p.y = p.radius;
      if (p.y > this.height - p.radius) {
        p.y = this.height - p.radius;
        p.py = p.y;
      }
    }
  }

  // A radial blast: particles near (x, y) are thrown away from it.
  blast(x, y, radius, power) {
    for (const p of this.particles) {
      if (p.pinned) continue;
      const dx = p.x - x;
      const dy = p.y - y;
      const d = Math.hypot(dx, dy);
      if (d >= radius || d < 1) continue;
      const f = (1 - d / radius) * power * 0.016;
      p.px -= (dx / d) * f;
      p.py -= (dy / d) * f;
    }
    this.events.push({ kind: 'boom', x, y, t: this.time });
  }

  // A quake: every loose particle is jolted sideways.
  quake(power) {
    for (const p of this.particles) {
      if (p.pinned) continue;
      p.px -= (this.rng() - 0.5) * power * 0.016;
      p.py -= this.rng() * power * 0.006;
    }
    this.events.push({ kind: 'quake', x: this.width / 2, y: this.height / 2, t: this.time });
  }

  nearestParticle(x, y, maxDist) {
    let best = null;
    let bestDist = maxDist;
    for (const p of this.particles) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best;
  }
}
