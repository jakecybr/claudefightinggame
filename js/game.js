// ==========================================
// Game - main game loop, HUD, fight logic
// ==========================================

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stage = new Stage();
    this.particles = new ParticleSystem();

    this.player = null;
    this.cpu = null;
    this.cpuAI = null;

    this.state = 'menu'; // menu, countdown, fighting, ko, gameover
    this.countdownTimer = 0;
    this.countdownNumber = 3;
    this.koDisplayTimer = 0;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.time = 0;
    this.matchTimer = 99;
    this.matchTimerCounter = 0;

    // Combo display
    this.comboDisplay = { text: '', timer: 0, x: 0, y: 0 };

    // Announcer text
    this.announceText = '';
    this.announceTimer = 0;
  }

  startFight(playerConfig, cpuConfig) {
    const p1Controls = {
      left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
      punch: 'KeyF', kick: 'KeyG', special: 'KeyH'
    };

    this.player = new Fighter(playerConfig, 280, 200, 1, p1Controls);
    this.cpu = new Fighter(cpuConfig, 680, 200, -1, null);
    this.cpuAI = new FighterAI(this.cpu, 'normal');

    this.state = 'countdown';
    this.countdownTimer = 0;
    this.countdownNumber = 3;
    this.matchTimer = 99;
    this.matchTimerCounter = 0;
    this.announceText = '';
  }

  update() {
    this.time++;
    this.particles.update();

    if (this.shakeTimer > 0) this.shakeTimer--;

    switch (this.state) {
      case 'countdown':
        this.updateCountdown();
        break;
      case 'fighting':
        this.updateFight();
        break;
      case 'ko':
        this.updateKO();
        break;
    }

    // Update announce text timer
    if (this.announceTimer > 0) this.announceTimer--;
  }

  updateCountdown() {
    this.countdownTimer++;

    if (this.countdownTimer === 60) {
      this.countdownNumber = 2;
    } else if (this.countdownTimer === 120) {
      this.countdownNumber = 1;
    } else if (this.countdownTimer === 180) {
      this.countdownNumber = 0;
      this.announceText = 'FIGHT!';
      this.announceTimer = 60;
      this.state = 'fighting';
    }
  }

  updateFight() {
    const platforms = this.stage.getPlatforms();

    // Update fighters
    this.player.update(this.cpu, platforms, this.particles);
    this.cpuAI.update(this.player);
    this.cpu.update(this.player, platforms, this.particles);

    // Match timer
    this.matchTimerCounter++;
    if (this.matchTimerCounter >= 60) {
      this.matchTimerCounter = 0;
      this.matchTimer--;
      if (this.matchTimer <= 0) {
        this.matchTimer = 0;
        this.onTimeUp();
      }
    }

    // Check combo display
    if (this.player.comboCount >= 2) {
      this.comboDisplay = {
        text: `${this.player.comboCount} HIT COMBO!`,
        timer: 90,
        x: this.cpu.x,
        y: this.cpu.y - 80
      };
    }
    if (this.cpu.comboCount >= 2) {
      this.comboDisplay = {
        text: `${this.cpu.comboCount} HIT COMBO!`,
        timer: 90,
        x: this.player.x,
        y: this.player.y - 80
      };
    }
    if (this.comboDisplay.timer > 0) this.comboDisplay.timer--;

    // Screen shake on hard hits
    if (this.player.state === 'hit' && this.player.hitstun === 12) {
      this.shakeTimer = 6;
      this.shakeIntensity = 4;
    }
    if (this.cpu.state === 'hit' && this.cpu.hitstun === 12) {
      this.shakeTimer = 6;
      this.shakeIntensity = 4;
    }

    // Check KO
    if (this.player.isKO || this.cpu.isKO) {
      this.state = 'ko';
      this.koDisplayTimer = 0;

      if (this.player.isKO) {
        this.shakeTimer = 15;
        this.shakeIntensity = 8;
      }
      if (this.cpu.isKO) {
        this.shakeTimer = 15;
        this.shakeIntensity = 8;
      }
    }
  }

  onTimeUp() {
    // Whoever has more HP wins
    if (this.player.hp > this.cpu.hp) {
      this.cpu.isKO = true;
      this.cpu.state = 'ko';
    } else if (this.cpu.hp > this.player.hp) {
      this.player.isKO = true;
      this.player.state = 'ko';
    } else {
      // Draw - both KO
      this.player.isKO = true;
      this.cpu.isKO = true;
    }
    this.state = 'ko';
    this.koDisplayTimer = 0;
  }

  updateKO() {
    this.koDisplayTimer++;

    // Let KO animation play
    const platforms = this.stage.getPlatforms();
    if (this.player.isKO) this.player.update(this.cpu, platforms, this.particles);
    if (this.cpu.isKO) this.cpu.update(this.player, platforms, this.particles);

    if (this.koDisplayTimer === 30) {
      this.announceText = 'K.O.!';
      this.announceTimer = 90;
    }

    if (this.koDisplayTimer >= 150) {
      this.state = 'gameover';
      this.showGameOver();
    }
  }

  showGameOver() {
    const overlay = document.getElementById('gameOver');
    const text = document.getElementById('winnerText');

    if (this.player.isKO && this.cpu.isKO) {
      text.textContent = 'DRAW!';
    } else if (this.cpu.isKO) {
      text.textContent = `${this.player.name} WINS!`;
    } else {
      text.textContent = `${this.cpu.name} WINS!`;
    }

    overlay.classList.remove('hidden');
  }

  draw() {
    const ctx = this.ctx;

    // Screen shake
    ctx.save();
    if (this.shakeTimer > 0) {
      const sx = (Math.random() - 0.5) * this.shakeIntensity;
      const sy = (Math.random() - 0.5) * this.shakeIntensity;
      ctx.translate(sx, sy);
    }

    // Draw stage
    this.stage.draw(ctx, this.time);

    // Draw fighters
    if (this.player) this.player.draw(ctx);
    if (this.cpu) this.cpu.draw(ctx);

    // Particles
    this.particles.draw(ctx);

    // HUD
    if (this.state !== 'menu') {
      this.drawHUD(ctx);
    }

    // Countdown
    if (this.state === 'countdown') {
      this.drawCountdown(ctx);
    }

    // Combo display
    if (this.comboDisplay.timer > 0) {
      const alpha = Math.min(1, this.comboDisplay.timer / 30);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#ffcc00';
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(this.comboDisplay.text, this.comboDisplay.x, this.comboDisplay.y);
      ctx.globalAlpha = 1;
    }

    // Announce text (FIGHT!, K.O.!)
    if (this.announceTimer > 0) {
      const scale = this.announceTimer > 45 ? 1 + (this.announceTimer - 45) * 0.02 : 1;
      const alpha = Math.min(1, this.announceTimer / 20);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(480, 200);
      ctx.scale(scale, scale);
      ctx.fillStyle = '#e94560';
      ctx.font = 'bold 60px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(this.announceText, 0, 0);
      // Outline
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeText(this.announceText, 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }

  drawHUD(ctx) {
    const barWidth = 300;
    const barHeight = 20;
    const meterHeight = 6;
    const padding = 30;

    // Player 1 HP bar (left side)
    this.drawHPBar(ctx, padding, 20, barWidth, barHeight, this.player, false);

    // Player 2 HP bar (right side, mirrored)
    this.drawHPBar(ctx, 960 - padding - barWidth, 20, barWidth, barHeight, this.cpu, true);

    // Special meter bars
    this.drawMeterBar(ctx, padding, 44, barWidth, meterHeight, this.player);
    this.drawMeterBar(ctx, 960 - padding - barWidth, 44, barWidth, meterHeight, this.cpu);

    // Names
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(this.player.name.toUpperCase(), padding, 16);
    ctx.textAlign = 'right';
    ctx.fillText(this.cpu.name.toUpperCase(), 960 - padding, 16);

    // Stocks
    for (let i = 0; i < this.player.stocks; i++) {
      ctx.fillStyle = '#e94560';
      ctx.fillRect(padding + i * 14, 54, 10, 10);
    }
    for (let i = 0; i < this.cpu.stocks; i++) {
      ctx.fillStyle = '#e94560';
      ctx.fillRect(960 - padding - (i + 1) * 14, 54, 10, 10);
    }

    // Timer
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(this.matchTimer).padStart(2, '0'), 480, 36);

    // Controls hint
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('WASD: Move | F: Punch | G: Kick | H: Special', 480, 530);
  }

  drawHPBar(ctx, x, y, w, h, fighter, mirrored) {
    const hpPercent = fighter.hp / fighter.maxHp;

    // Background
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(x, y, w, h);

    // HP fill
    const hpColor = hpPercent > 0.5 ? '#22cc44' : hpPercent > 0.25 ? '#ddaa00' : '#cc2233';
    const fillW = w * hpPercent;

    if (mirrored) {
      ctx.fillStyle = hpColor;
      ctx.fillRect(x + w - fillW, y, fillW, h);
    } else {
      ctx.fillStyle = hpColor;
      ctx.fillRect(x, y, fillW, h);
    }

    // Border
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    // HP text
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.ceil(fighter.hp)}/${fighter.maxHp}`, x + w / 2, y + h - 5);
  }

  drawMeterBar(ctx, x, y, w, h, fighter) {
    const meterPercent = fighter.meter / fighter.maxMeter;
    ctx.fillStyle = '#111';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = meterPercent >= 0.3 ? '#4488ff' : '#223366';
    ctx.fillRect(x, y, w * meterPercent, h);
    ctx.strokeStyle = '#445566';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
  }

  drawCountdown(ctx) {
    if (this.countdownNumber > 0) {
      const pulse = 1 + Math.sin(this.countdownTimer * 0.2) * 0.1;
      ctx.save();
      ctx.translate(480, 220);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 80px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(this.countdownNumber), 0, 0);
      ctx.restore();
    }
  }
}
