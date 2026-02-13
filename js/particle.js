// ==========================================
// Particle system for hit effects, dust, etc.
// ==========================================

class Particle {
  constructor(x, y, vx, vy, color, life, size) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.life = life;
    this.maxLife = life;
    this.size = size;
    this.gravity = 0.1;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += this.gravity;
    this.life--;
  }

  draw(ctx) {
    const alpha = this.life / this.maxLife;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.fillRect(
      Math.round(this.x - this.size / 2),
      Math.round(this.y - this.size / 2),
      this.size, this.size
    );
    ctx.globalAlpha = 1;
  }

  get dead() {
    return this.life <= 0;
  }
}

class ParticleSystem {
  constructor() {
    this.particles = [];
  }

  emit(x, y, count, color, opts = {}) {
    for (let i = 0; i < count; i++) {
      const speed = opts.speed || 3;
      const angle = Math.random() * Math.PI * 2;
      const vel = Math.random() * speed;
      this.particles.push(new Particle(
        x + randInt(-4, 4),
        y + randInt(-4, 4),
        Math.cos(angle) * vel + (opts.dirX || 0),
        Math.sin(angle) * vel + (opts.dirY || 0),
        color,
        opts.life || randInt(15, 30),
        opts.size || randInt(2, 5)
      ));
    }
  }

  // Hit spark effect
  hitSpark(x, y, color) {
    this.emit(x, y, 12, color, { speed: 5, life: 15, size: 3 });
    this.emit(x, y, 6, '#ffffff', { speed: 3, life: 8, size: 2 });
  }

  // Dust when landing
  dustPuff(x, y) {
    this.emit(x, y, 6, '#aa9977', { speed: 1.5, dirY: -1, life: 20, size: 3 });
  }

  // KO explosion
  koExplosion(x, y, color) {
    this.emit(x, y, 30, color, { speed: 7, life: 40, size: 4 });
    this.emit(x, y, 20, '#ffffff', { speed: 5, life: 25, size: 3 });
    this.emit(x, y, 15, '#ffff00', { speed: 4, life: 30, size: 5 });
  }

  update() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      this.particles[i].update();
      if (this.particles[i].dead) {
        this.particles.splice(i, 1);
      }
    }
  }

  draw(ctx) {
    for (const p of this.particles) {
      p.draw(ctx);
    }
  }
}
