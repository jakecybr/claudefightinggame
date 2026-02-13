// ==========================================
// Fighter - handles physics, state machine,
// animation, attacks, and rendering for
// each player/CPU character in the fight.
// ==========================================

class Fighter {
  constructor(config, x, y, facing, controls) {
    this.config = config;
    this.name = config.name;
    this.sprites = config.sprites;

    // Position & physics
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = right, -1 = left
    this.grounded = false;

    // Stats
    this.maxHp = config.hp;
    this.hp = config.hp;
    this.speed = config.speed;
    this.jumpForce = config.jumpForce;
    this.weight = config.weight;
    this.attackPower = config.attackPower;
    this.defense = config.defense;

    // Controls (null for CPU)
    this.controls = controls;

    // State machine
    this.state = 'idle'; // idle, walk, jump, fall, punch, kick, special, hit, block, ko
    this.stateTimer = 0;
    this.animFrame = 0;
    this.animTimer = 0;
    this.animSpeed = 6; // frames per sprite frame

    // Combat
    this.attackHitbox = null;
    this.hasHitThisAttack = false;
    this.hitstun = 0;
    this.blockstun = 0;
    this.invincible = 0;
    this.comboCount = 0;
    this.lastHitTime = 0;

    // Special meter
    this.meter = 0;
    this.maxMeter = 100;

    // KO state
    this.isKO = false;
    this.koTimer = 0;

    // Stocks / lives
    this.stocks = 3;

    // Dimensions for collision
    this.width = 28;
    this.height = 48;

    // Jump tracking
    this.jumpsLeft = 2; // double jump
    this.jumpHeld = false;
  }

  update(opponent, platforms, particles) {
    if (this.isKO) {
      this.koTimer++;
      this.updateAnimation();
      return;
    }

    // Decrement timers
    if (this.hitstun > 0) this.hitstun--;
    if (this.blockstun > 0) this.blockstun--;
    if (this.invincible > 0) this.invincible--;

    // Handle input (player) or AI decisions get applied externally
    if (this.controls && this.hitstun <= 0 && this.blockstun <= 0) {
      this.handleInput(opponent);
    }

    // Physics
    this.applyPhysics(platforms, particles);

    // Face opponent
    if (this.state === 'idle' || this.state === 'walk' || this.state === 'jump' || this.state === 'fall') {
      if (opponent && !opponent.isKO) {
        this.facing = opponent.x > this.x ? 1 : -1;
      }
    }

    // State logic
    this.updateState(opponent, particles);

    // Animation
    this.updateAnimation();

    // Combo timeout
    if (performance.now() - this.lastHitTime > 1500) {
      this.comboCount = 0;
    }

    // Meter slowly builds
    this.meter = Math.min(this.maxMeter, this.meter + 0.03);
  }

  handleInput(opponent) {
    const c = this.controls;
    const canAct = this.state === 'idle' || this.state === 'walk' ||
      this.state === 'jump' || this.state === 'fall';

    // Movement
    if (canAct) {
      if (keys[c.left]) {
        this.vx = -this.speed;
        if (this.grounded) this.state = 'walk';
      } else if (keys[c.right]) {
        this.vx = this.speed;
        if (this.grounded) this.state = 'walk';
      } else {
        if (this.grounded && this.state === 'walk') {
          this.state = 'idle';
        }
      }

      // Jump
      if (keys[c.up]) {
        if (!this.jumpHeld && this.jumpsLeft > 0) {
          this.vy = -this.jumpForce;
          this.jumpsLeft--;
          this.grounded = false;
          this.state = 'jump';
          this.jumpHeld = true;
        }
      } else {
        this.jumpHeld = false;
      }

      // Fast fall
      if (keys[c.down] && !this.grounded) {
        this.vy += 0.8;
      }

      // Block
      if (keys[c.down] && this.grounded && this.state !== 'block') {
        this.state = 'block';
        this.stateTimer = 0;
      }
    }

    // Attacks
    if (canAct) {
      if (keys[c.punch]) {
        this.startAttack('punch');
        keys[c.punch] = false; // consume
      } else if (keys[c.kick]) {
        this.startAttack('kick');
        keys[c.kick] = false;
      } else if (keys[c.special] && this.meter >= 30) {
        this.startAttack('special');
        this.meter -= 30;
        keys[c.special] = false;
      }
    }
  }

  startAttack(type) {
    this.state = type;
    this.stateTimer = 0;
    this.animFrame = 0;
    this.animTimer = 0;
    this.hasHitThisAttack = false;
    this.attackHitbox = null;
  }

  updateState(opponent, particles) {
    this.stateTimer++;

    switch (this.state) {
      case 'punch': {
        const move = this.config.moves.punch;
        if (this.stateTimer === move.startup) {
          this.createAttackHitbox(40, 20, 14, 20);
        }
        if (this.stateTimer > move.startup + 4) {
          this.attackHitbox = null;
        }
        if (this.stateTimer >= move.startup + move.recovery) {
          this.state = this.grounded ? 'idle' : 'fall';
        }
        break;
      }

      case 'kick': {
        const move = this.config.moves.kick;
        if (this.stateTimer === move.startup) {
          this.createAttackHitbox(35, 28, 18, 16);
        }
        if (this.stateTimer > move.startup + 5) {
          this.attackHitbox = null;
        }
        if (this.stateTimer >= move.startup + move.recovery) {
          this.state = this.grounded ? 'idle' : 'fall';
        }
        break;
      }

      case 'special': {
        const move = this.config.moves.special;
        if (this.stateTimer === move.startup) {
          const range = move.range || 80;
          this.createAttackHitbox(30, -10, range, 30);
        }
        if (this.stateTimer > move.startup + 8) {
          this.attackHitbox = null;
        }
        if (this.stateTimer >= move.startup + move.recovery) {
          this.state = this.grounded ? 'idle' : 'fall';
        }
        break;
      }

      case 'hit':
        if (this.hitstun <= 0) {
          this.state = this.grounded ? 'idle' : 'fall';
        }
        break;

      case 'block':
        if (!this.controls || !keys[this.controls.down]) {
          this.state = 'idle';
        }
        break;
    }

    // Check attack collision
    if (this.attackHitbox && !this.hasHitThisAttack && opponent && !opponent.isKO) {
      const hb = this.attackHitbox;
      const opRect = { x: opponent.x - opponent.width / 2, y: opponent.y - opponent.height, w: opponent.width, h: opponent.height };

      if (rectsOverlap(hb, opRect)) {
        this.hasHitThisAttack = true;
        this.onHitOpponent(opponent, particles);
      }
    }
  }

  createAttackHitbox(offsetX, offsetY, w, h) {
    const dir = this.facing;
    this.attackHitbox = {
      x: this.x + (dir === 1 ? offsetX : -offsetX - w),
      y: this.y - this.height / 2 + offsetY,
      w, h
    };
  }

  onHitOpponent(opponent, particles) {
    const moveType = this.state;
    const move = this.config.moves[moveType];
    if (!move) return;

    // Check if blocking
    if (opponent.state === 'block') {
      const reducedDamage = Math.max(1, move.damage * 0.2);
      opponent.hp -= reducedDamage;
      opponent.blockstun = 10;
      opponent.vx = this.facing * move.knockback * 0.3;
      particles.emit(
        (this.x + opponent.x) / 2,
        opponent.y - opponent.height / 2,
        5, '#ffffff', { speed: 2, life: 10 }
      );
      return;
    }

    // Calculate damage
    const baseDmg = move.damage * (this.attackPower / 10);
    const defMod = 1 - (opponent.defense * 0.03);
    const damage = Math.max(1, Math.round(baseDmg * defMod));

    opponent.hp -= damage;
    opponent.hitstun = 12;
    opponent.state = 'hit';
    opponent.stateTimer = 0;
    opponent.animFrame = 0;

    // Knockback
    const kb = move.knockback;
    opponent.vx = this.facing * kb * 1.5;
    opponent.vy = -kb * 0.8;
    opponent.grounded = false;

    // Combo tracking
    this.comboCount++;
    this.lastHitTime = performance.now();

    // Meter gain
    this.meter = Math.min(this.maxMeter, this.meter + 8);

    // Particles
    const hitX = (this.x + opponent.x) / 2;
    const hitY = opponent.y - opponent.height / 2;
    particles.hitSpark(hitX, hitY, this.config.effectColor);

    // Check KO
    if (opponent.hp <= 0) {
      opponent.hp = 0;
      opponent.isKO = true;
      opponent.state = 'ko';
      opponent.stateTimer = 0;
      opponent.animFrame = 0;
      opponent.vy = -10;
      opponent.vx = this.facing * 6;
      particles.koExplosion(opponent.x, opponent.y - opponent.height / 2, opponent.config.effectColor);
    }
  }

  applyPhysics(platforms, particles) {
    // Gravity
    if (!this.grounded) {
      this.vy += 0.6 * this.weight;
      if (this.vy > 15) this.vy = 15;
    }

    // Friction
    if (this.grounded && this.state !== 'walk') {
      this.vx *= 0.7;
      if (Math.abs(this.vx) < 0.3) this.vx = 0;
    }

    // Air friction
    if (!this.grounded) {
      this.vx *= 0.98;
    }

    // Move
    this.x += this.vx;
    this.y += this.vy;

    // Platform collision
    let wasGrounded = this.grounded;
    this.grounded = false;

    for (const plat of platforms) {
      // Only collide when falling
      if (this.vy >= 0) {
        const feetY = this.y;
        const prevFeetY = this.y - this.vy;

        if (prevFeetY <= plat.y + 2 &&
          feetY >= plat.y &&
          this.x > plat.x - this.width / 2 &&
          this.x < plat.x + plat.w + this.width / 2) {
          this.y = plat.y;
          this.vy = 0;
          this.grounded = true;
          this.jumpsLeft = 2;

          if (!wasGrounded) {
            particles.dustPuff(this.x, this.y);
          }
        }
      }
    }

    // State transitions for air
    if (!this.grounded) {
      if ((this.state === 'idle' || this.state === 'walk') && this.vy > 0) {
        this.state = 'fall';
      }
    } else {
      if (this.state === 'fall' || this.state === 'jump') {
        this.state = 'idle';
      }
    }

    // Boundary - wrap or die
    if (this.y > 600) {
      this.onFallOff();
    }
    // Side boundaries - soft bounce
    if (this.x < 20) { this.x = 20; this.vx = Math.abs(this.vx) * 0.5; }
    if (this.x > 940) { this.x = 940; this.vx = -Math.abs(this.vx) * 0.5; }
  }

  onFallOff() {
    this.stocks--;
    if (this.stocks <= 0) {
      this.isKO = true;
      this.state = 'ko';
      this.hp = 0;
    } else {
      // Respawn
      this.x = 480;
      this.y = 100;
      this.vx = 0;
      this.vy = 0;
      this.hp = this.maxHp;
      this.state = 'fall';
      this.invincible = 120; // 2 seconds of invincibility
      this.hitstun = 0;
      this.blockstun = 0;
    }
  }

  updateAnimation() {
    this.animTimer++;
    let speed = this.animSpeed;

    // Faster animation for attacks
    if (this.state === 'punch' || this.state === 'kick') speed = 4;
    if (this.state === 'special') speed = 5;

    if (this.animTimer >= speed) {
      this.animTimer = 0;
      const frames = this.sprites[this.state];
      if (frames) {
        this.animFrame = (this.animFrame + 1) % frames.length;
      }
    }
  }

  draw(ctx) {
    const frames = this.sprites[this.state];
    if (!frames || frames.length === 0) return;

    const frame = frames[this.animFrame % frames.length];

    ctx.save();

    // Invincibility flash
    if (this.invincible > 0 && Math.floor(this.invincible / 4) % 2 === 0) {
      ctx.globalAlpha = 0.4;
    }

    // Position: sprite center-bottom aligns with fighter position
    const drawX = Math.round(this.x - 32); // sprite is 64 wide
    const drawY = Math.round(this.y - 60); // sprite is 64 tall, anchor at feet

    // Flip based on facing
    if (this.facing === -1) {
      ctx.translate(Math.round(this.x), 0);
      ctx.scale(-1, 1);
      ctx.translate(-Math.round(this.x), 0);
    }

    ctx.drawImage(frame, drawX, drawY, 64, 64);

    ctx.restore();

    // Draw name above character
    ctx.fillStyle = '#ffffff';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(this.name, Math.round(this.x), Math.round(this.y - 64));
  }

  // Debug: draw hitboxes
  drawDebug(ctx) {
    // Body box
    ctx.strokeStyle = '#00ff00';
    ctx.lineWidth = 1;
    ctx.strokeRect(
      this.x - this.width / 2, this.y - this.height,
      this.width, this.height
    );

    // Attack hitbox
    if (this.attackHitbox) {
      ctx.strokeStyle = '#ff0000';
      ctx.strokeRect(
        this.attackHitbox.x, this.attackHitbox.y,
        this.attackHitbox.w, this.attackHitbox.h
      );
    }
  }
}
