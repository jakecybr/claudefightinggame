// ==========================================
// CPU AI Controller
// Simple but effective fighting game AI
// with difficulty levels and varied behavior.
// ==========================================

class FighterAI {
  constructor(fighter, difficulty = 'normal') {
    this.fighter = fighter;
    this.difficulty = difficulty;
    this.decisionTimer = 0;
    this.currentAction = 'idle';
    this.actionTimer = 0;

    // Difficulty settings
    const settings = {
      easy: { reactionTime: 30, aggression: 0.3, blockChance: 0.2, specialUse: 0.1 },
      normal: { reactionTime: 15, aggression: 0.5, blockChance: 0.4, specialUse: 0.3 },
      hard: { reactionTime: 8, aggression: 0.7, blockChance: 0.6, specialUse: 0.5 }
    };

    this.settings = settings[difficulty] || settings.normal;
  }

  update(opponent) {
    if (this.fighter.isKO || !opponent || opponent.isKO) return;
    if (this.fighter.hitstun > 0) return;

    this.decisionTimer++;
    this.actionTimer--;

    // Only make decisions at reaction time intervals
    if (this.decisionTimer < this.settings.reactionTime) return;
    this.decisionTimer = 0;

    const f = this.fighter;
    const dist = Math.abs(f.x - opponent.x);
    const yDiff = f.y - opponent.y;
    const facingOpponent = (opponent.x > f.x && f.facing === 1) || (opponent.x < f.x && f.facing === -1);

    // Determine action based on situation
    if (this.shouldBlock(opponent, dist)) {
      this.doBlock();
    } else if (dist < 60 && facingOpponent) {
      this.doCloseRangeAction(opponent, dist);
    } else if (dist < 150) {
      this.doMidRangeAction(opponent, dist);
    } else {
      this.doApproach(opponent);
    }
  }

  shouldBlock(opponent, dist) {
    // Block if opponent is attacking and close
    if (dist < 80 && (opponent.state === 'punch' || opponent.state === 'kick' || opponent.state === 'special')) {
      return Math.random() < this.settings.blockChance;
    }
    return false;
  }

  doBlock() {
    const f = this.fighter;
    if (f.grounded) {
      f.state = 'block';
      f.stateTimer = 0;
      this.actionTimer = 20;
    }
  }

  doCloseRangeAction(opponent, dist) {
    const f = this.fighter;
    const canAct = f.state === 'idle' || f.state === 'walk' || f.state === 'jump' || f.state === 'fall';
    if (!canAct) return;

    const roll = Math.random();

    if (roll < 0.1 && f.jumpsLeft > 0) {
      // Jump away to create space
      f.vy = -f.jumpForce;
      f.vx = -f.facing * 3;
      f.jumpsLeft--;
      f.grounded = false;
      f.state = 'jump';
    } else if (roll < 0.1 + this.settings.specialUse && f.meter >= 30) {
      // Special attack
      f.startAttack('special');
      f.meter -= 30;
    } else if (roll < 0.6) {
      // Punch (fast, good for close range)
      f.startAttack('punch');
    } else {
      // Kick
      f.startAttack('kick');
    }

    this.actionTimer = 15;
  }

  doMidRangeAction(opponent, dist) {
    const f = this.fighter;
    const canAct = f.state === 'idle' || f.state === 'walk' || f.state === 'jump' || f.state === 'fall';
    if (!canAct) return;

    const roll = Math.random();

    if (roll < this.settings.aggression) {
      // Approach
      f.vx = f.facing * f.speed;
      if (f.grounded) f.state = 'walk';
    } else if (roll < this.settings.aggression + 0.15 && f.meter >= 30) {
      // Ranged special if we have one
      f.startAttack('special');
      f.meter -= 30;
    } else if (roll < this.settings.aggression + 0.3 && f.jumpsLeft > 0) {
      // Jump approach
      f.vy = -f.jumpForce;
      f.vx = f.facing * f.speed;
      f.jumpsLeft--;
      f.grounded = false;
      f.state = 'jump';
    } else {
      // Wait / idle
      f.vx = 0;
    }

    this.actionTimer = 10;
  }

  doApproach(opponent) {
    const f = this.fighter;
    const canAct = f.state === 'idle' || f.state === 'walk' || f.state === 'jump' || f.state === 'fall';
    if (!canAct) return;

    // Run toward opponent
    f.vx = f.facing * f.speed;
    if (f.grounded) f.state = 'walk';

    // Occasionally jump while approaching
    if (Math.random() < 0.1 && f.jumpsLeft > 0 && f.grounded) {
      f.vy = -f.jumpForce;
      f.jumpsLeft--;
      f.grounded = false;
      f.state = 'jump';
    }

    this.actionTimer = 10;
  }
}
