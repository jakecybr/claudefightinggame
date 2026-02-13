// ==========================================
// Procedural Pixel Sprite Generator
// Generates unique pixel art characters from
// a text description by extracting keywords
// and mapping them to visual features.
// ==========================================

class SpriteGenerator {
  constructor() {
    this.spriteSize = 64; // Each sprite frame is 64x64
  }

  // Main entry: generate all sprite sheets for a character config
  generateAllSprites(config) {
    const sprites = {};
    sprites.idle = this.generateAnimation(config, 'idle', 4);
    sprites.walk = this.generateAnimation(config, 'walk', 6);
    sprites.jump = this.generateAnimation(config, 'jump', 2);
    sprites.fall = this.generateAnimation(config, 'fall', 2);
    sprites.punch = this.generateAnimation(config, 'punch', 4);
    sprites.kick = this.generateAnimation(config, 'kick', 4);
    sprites.special = this.generateAnimation(config, 'special', 6);
    sprites.hit = this.generateAnimation(config, 'hit', 3);
    sprites.block = this.generateAnimation(config, 'block', 2);
    sprites.ko = this.generateAnimation(config, 'ko', 4);
    return sprites;
  }

  // Generate an animation as array of canvas frames
  generateAnimation(config, animName, frameCount) {
    const frames = [];
    for (let i = 0; i < frameCount; i++) {
      const canvas = document.createElement('canvas');
      canvas.width = this.spriteSize;
      canvas.height = this.spriteSize;
      const ctx = canvas.getContext('2d');
      this.drawFrame(ctx, config, animName, i, frameCount);
      frames.push(canvas);
    }
    return frames;
  }

  // Draw a single animation frame
  drawFrame(ctx, config, anim, frame, totalFrames) {
    const t = frame / Math.max(totalFrames - 1, 1); // normalized time 0-1
    const s = this.spriteSize;
    const cx = s / 2; // center x
    const baseY = s - 4; // ground line

    // Body proportions from config
    const bodyW = config.bodyWidth || 12;
    const bodyH = config.bodyHeight || 16;
    const headSize = config.headSize || 12;
    const legLen = config.legLength || 10;
    const armLen = config.armLength || 10;

    // Animation offsets
    let bodyOffY = 0;
    let legPhase = 0;
    let armAngleL = 0, armAngleR = 0;
    let headOff = 0;
    let lean = 0;
    let squash = 1;

    switch (anim) {
      case 'idle':
        bodyOffY = Math.sin(frame * 1.2) * 2;
        armAngleL = Math.sin(frame * 0.8) * 0.1;
        armAngleR = -Math.sin(frame * 0.8) * 0.1;
        break;

      case 'walk':
        legPhase = Math.sin(t * Math.PI * 2) * 0.6;
        bodyOffY = Math.abs(Math.sin(t * Math.PI * 2)) * -2;
        armAngleL = -legPhase * 0.5;
        armAngleR = legPhase * 0.5;
        break;

      case 'jump':
        bodyOffY = -6 - t * 4;
        armAngleL = -0.8 - t * 0.3;
        armAngleR = -0.8 - t * 0.3;
        squash = 1 + t * 0.1;
        break;

      case 'fall':
        bodyOffY = -4 + t * 2;
        armAngleL = 0.6;
        armAngleR = 0.6;
        break;

      case 'punch':
        const punchT = t < 0.5 ? t * 2 : 2 - t * 2;
        armAngleR = -1.2 * punchT;
        lean = punchT * 3;
        bodyOffY = -punchT * 2;
        break;

      case 'kick':
        const kickT = t < 0.5 ? t * 2 : 2 - t * 2;
        legPhase = kickT * 1.2;
        lean = kickT * 2;
        bodyOffY = -kickT * 3;
        break;

      case 'special':
        bodyOffY = Math.sin(t * Math.PI) * -6;
        armAngleL = -1.5 * Math.sin(t * Math.PI);
        armAngleR = -1.5 * Math.sin(t * Math.PI);
        squash = 1 + Math.sin(t * Math.PI) * 0.15;
        break;

      case 'hit':
        lean = -3 * (1 - t);
        bodyOffY = -(1 - t) * 2;
        armAngleL = 0.5 * (1 - t);
        armAngleR = 0.5 * (1 - t);
        break;

      case 'block':
        armAngleL = -0.8;
        armAngleR = -0.8;
        bodyOffY = -1;
        squash = 0.95;
        break;

      case 'ko':
        const koT = Math.min(t * 1.5, 1);
        lean = -8 * koT;
        bodyOffY = koT * 10;
        armAngleL = 1.2 * koT;
        armAngleR = 1.2 * koT;
        break;
    }

    // Calculate body positions
    const bodyX = cx + lean;
    const bodyY = baseY - legLen - bodyH + bodyOffY;

    ctx.save();
    ctx.translate(cx, 0);
    ctx.scale(squash, 2 - squash); // squash and stretch
    ctx.translate(-cx, 0);

    // === LEGS ===
    const legSpread = 4;
    const lLegX = bodyX - legSpread;
    const rLegX = bodyX + legSpread;
    const legTopY = baseY - legLen;

    // Left leg
    this.drawLimb(ctx, lLegX, bodyY + bodyH, lLegX + Math.sin(legPhase) * 6, baseY,
      config.legColor || config.bodyColor, 4);
    // Right leg
    this.drawLimb(ctx, rLegX, bodyY + bodyH, rLegX - Math.sin(legPhase) * 6, baseY,
      config.legColor || config.bodyColor, 4);

    // Feet
    const footColor = config.shoeColor || darken(config.bodyColor, 0.3);
    ctx.fillStyle = footColor;
    ctx.fillRect(Math.round(lLegX + Math.sin(legPhase) * 6 - 3), baseY - 3, 6, 3);
    ctx.fillRect(Math.round(rLegX - Math.sin(legPhase) * 6 - 3), baseY - 3, 6, 3);

    // === BODY / TORSO ===
    this.drawBody(ctx, bodyX, bodyY, bodyW, bodyH, config);

    // === ARMS ===
    const shoulderY = bodyY + 3;
    const lArmEndX = bodyX - bodyW / 2 - Math.sin(armAngleL) * armLen;
    const lArmEndY = shoulderY + Math.cos(armAngleL) * armLen;
    const rArmEndX = bodyX + bodyW / 2 + Math.sin(armAngleR) * armLen;
    const rArmEndY = shoulderY + Math.cos(armAngleR) * armLen;

    const armColor = config.armColor || config.skinColor || config.bodyColor;
    this.drawLimb(ctx, bodyX - bodyW / 2, shoulderY, lArmEndX, lArmEndY, armColor, 3);
    this.drawLimb(ctx, bodyX + bodyW / 2, shoulderY, rArmEndX, rArmEndY, armColor, 3);

    // Hands / fists
    const handColor = config.skinColor || lighten(config.bodyColor, 0.2);
    if (anim === 'punch' && t > 0.2 && t < 0.7) {
      // Bigger fist during punch
      ctx.fillStyle = handColor;
      ctx.fillRect(Math.round(rArmEndX - 3), Math.round(rArmEndY - 3), 7, 7);
      // Punch glow
      ctx.fillStyle = config.effectColor || '#ffaa00';
      ctx.globalAlpha = 0.6;
      ctx.fillRect(Math.round(rArmEndX - 5), Math.round(rArmEndY - 5), 10, 10);
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = handColor;
      ctx.fillRect(Math.round(lArmEndX - 2), Math.round(lArmEndY - 2), 4, 4);
      ctx.fillRect(Math.round(rArmEndX - 2), Math.round(rArmEndY - 2), 4, 4);
    }

    // Kick glow
    if (anim === 'kick' && t > 0.2 && t < 0.7) {
      ctx.fillStyle = config.effectColor || '#ffaa00';
      ctx.globalAlpha = 0.5;
      const kickFootX = rLegX - Math.sin(legPhase) * 6;
      ctx.fillRect(Math.round(kickFootX - 5), baseY - 7, 10, 7);
      ctx.globalAlpha = 1;
    }

    // === HEAD ===
    const headX = bodyX;
    const headY = bodyY - headSize / 2 + headOff;
    this.drawHead(ctx, headX, headY, headSize, config, anim, t);

    // === ACCESSORIES ===
    this.drawAccessories(ctx, config, bodyX, bodyY, headX, headY, headSize, bodyW, bodyH, anim, t);

    // === SPECIAL ATTACK EFFECT ===
    if (anim === 'special') {
      this.drawSpecialEffect(ctx, config, bodyX, bodyY, t, frame);
    }

    ctx.restore();
  }

  drawLimb(ctx, x1, y1, x2, y2, color, thickness) {
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.lineCap = 'square';
    ctx.beginPath();
    ctx.moveTo(Math.round(x1), Math.round(y1));
    ctx.lineTo(Math.round(x2), Math.round(y2));
    ctx.stroke();
    // Outline
    ctx.strokeStyle = darken(color, 0.4);
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  drawBody(ctx, x, y, w, h, config) {
    const bx = Math.round(x - w / 2);
    const by = Math.round(y);
    // Main body
    ctx.fillStyle = config.bodyColor;
    ctx.fillRect(bx, by, w, h);
    // Body detail / pattern
    if (config.bodyPattern === 'stripe') {
      ctx.fillStyle = config.accentColor;
      ctx.fillRect(bx + 2, by + 4, w - 4, 3);
      ctx.fillRect(bx + 2, by + 10, w - 4, 3);
    } else if (config.bodyPattern === 'vest') {
      ctx.fillStyle = config.accentColor;
      ctx.fillRect(bx, by, 3, h);
      ctx.fillRect(bx + w - 3, by, 3, h);
    } else if (config.bodyPattern === 'armor') {
      ctx.fillStyle = lighten(config.bodyColor, 0.15);
      ctx.fillRect(bx + 2, by + 2, w - 4, h / 2 - 2);
      ctx.fillStyle = config.accentColor;
      ctx.fillRect(bx + w / 2 - 2, by + 1, 4, 4);
    } else if (config.bodyPattern === 'robe') {
      ctx.fillStyle = config.accentColor;
      ctx.fillRect(bx + w / 2 - 1, by, 2, h);
      ctx.fillStyle = lighten(config.bodyColor, 0.1);
      ctx.fillRect(bx, by + h - 4, w, 4);
    }
    // Outline
    ctx.strokeStyle = darken(config.bodyColor, 0.35);
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, w, h);
  }

  drawHead(ctx, x, y, size, config, anim, t) {
    const hx = Math.round(x - size / 2);
    const hy = Math.round(y - size / 2);

    // Head shape
    if (config.headShape === 'round') {
      ctx.fillStyle = config.skinColor || config.bodyColor;
      ctx.beginPath();
      ctx.arc(Math.round(x), Math.round(y), size / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = darken(config.skinColor || config.bodyColor, 0.3);
      ctx.lineWidth = 1;
      ctx.stroke();
    } else {
      ctx.fillStyle = config.skinColor || config.bodyColor;
      ctx.fillRect(hx, hy, size, size);
      ctx.strokeStyle = darken(config.skinColor || config.bodyColor, 0.3);
      ctx.lineWidth = 1;
      ctx.strokeRect(hx, hy, size, size);
    }

    // Eyes
    const eyeY = Math.round(y - 1);
    const eyeSpacing = Math.round(size * 0.22);
    const eyeColor = config.eyeColor || '#ffffff';

    if (anim === 'hit') {
      // X eyes when hit
      ctx.strokeStyle = eyeColor;
      ctx.lineWidth = 1;
      for (const side of [-1, 1]) {
        const ex = Math.round(x + side * eyeSpacing);
        ctx.beginPath();
        ctx.moveTo(ex - 2, eyeY - 2);
        ctx.lineTo(ex + 2, eyeY + 2);
        ctx.moveTo(ex + 2, eyeY - 2);
        ctx.lineTo(ex - 2, eyeY + 2);
        ctx.stroke();
      }
    } else if (anim === 'ko') {
      // Spiral eyes when KO
      ctx.fillStyle = eyeColor;
      ctx.fillRect(Math.round(x - eyeSpacing - 1), eyeY - 1, 2, 2);
      ctx.fillRect(Math.round(x + eyeSpacing - 1), eyeY - 1, 2, 2);
    } else {
      // Normal eyes
      ctx.fillStyle = eyeColor;
      ctx.fillRect(Math.round(x - eyeSpacing - 1), eyeY - 1, 3, 3);
      ctx.fillRect(Math.round(x + eyeSpacing - 1), eyeY - 1, 3, 3);
      // Pupils
      ctx.fillStyle = config.pupilColor || '#000000';
      ctx.fillRect(Math.round(x - eyeSpacing), eyeY, 2, 2);
      ctx.fillRect(Math.round(x + eyeSpacing), eyeY, 2, 2);
    }

    // Mouth
    if (anim === 'special' || anim === 'punch') {
      ctx.fillStyle = '#440000';
      ctx.fillRect(Math.round(x - 2), Math.round(y + size * 0.2), 4, 3);
    } else if (anim === 'hit' || anim === 'ko') {
      ctx.fillStyle = '#440000';
      ctx.fillRect(Math.round(x - 3), Math.round(y + size * 0.2), 6, 2);
    }

    // Hair/helmet
    this.drawHair(ctx, x, y, size, config);
  }

  drawHair(ctx, x, y, size, config) {
    const hairColor = config.hairColor || config.accentColor;
    const hx = Math.round(x - size / 2);
    const hy = Math.round(y - size / 2);

    switch (config.hairStyle) {
      case 'spiky':
        ctx.fillStyle = hairColor;
        for (let i = 0; i < 5; i++) {
          const sx = hx + i * (size / 4) - 1;
          ctx.fillRect(Math.round(sx), hy - 5 - (i % 2) * 3, 3, 5 + (i % 2) * 3);
        }
        break;
      case 'long':
        ctx.fillStyle = hairColor;
        ctx.fillRect(hx - 1, hy - 2, size + 2, 4);
        ctx.fillRect(hx - 2, hy, 3, size + 4);
        ctx.fillRect(hx + size - 1, hy, 3, size + 4);
        break;
      case 'helmet':
        ctx.fillStyle = hairColor;
        ctx.fillRect(hx - 1, hy - 3, size + 2, size / 2 + 3);
        ctx.fillStyle = lighten(hairColor, 0.2);
        ctx.fillRect(hx + 1, hy - 1, size - 2, 2);
        break;
      case 'hood':
        ctx.fillStyle = hairColor;
        ctx.fillRect(hx - 2, hy - 3, size + 4, size / 2 + 3);
        ctx.fillRect(hx - 3, hy + 2, 3, size / 2);
        ctx.fillRect(hx + size, hy + 2, 3, size / 2);
        break;
      case 'mohawk':
        ctx.fillStyle = hairColor;
        ctx.fillRect(Math.round(x - 2), hy - 7, 4, 7);
        ctx.fillRect(Math.round(x - 1), hy - 9, 2, 2);
        break;
      case 'crown':
        ctx.fillStyle = '#ffcc00';
        ctx.fillRect(hx + 1, hy - 5, size - 2, 5);
        ctx.fillRect(hx + 1, hy - 8, 2, 3);
        ctx.fillRect(hx + size / 2 - 1, hy - 8, 2, 3);
        ctx.fillRect(hx + size - 3, hy - 8, 2, 3);
        break;
      case 'horns':
        ctx.fillStyle = hairColor;
        ctx.fillRect(hx - 2, hy - 6, 3, 6);
        ctx.fillRect(hx + size - 1, hy - 6, 3, 6);
        ctx.fillRect(hx - 3, hy - 8, 2, 3);
        ctx.fillRect(hx + size, hy - 8, 2, 3);
        break;
      default: // short
        ctx.fillStyle = hairColor;
        ctx.fillRect(hx, hy - 2, size, 4);
        break;
    }
  }

  drawAccessories(ctx, config, bodyX, bodyY, headX, headY, headSize, bodyW, bodyH, anim, t) {
    // Wings
    if (config.hasWings) {
      const wingColor = config.wingColor || config.accentColor;
      const wingSpread = anim === 'jump' || anim === 'special' ? 12 : 8;
      const wingFlap = Math.sin(t * Math.PI * 2) * 3;
      ctx.fillStyle = wingColor;
      // Left wing
      ctx.fillRect(Math.round(bodyX - bodyW / 2 - wingSpread), Math.round(bodyY + 2 + wingFlap), wingSpread, 8);
      ctx.fillRect(Math.round(bodyX - bodyW / 2 - wingSpread + 2), Math.round(bodyY - 1 + wingFlap), wingSpread - 4, 4);
      // Right wing
      ctx.fillRect(Math.round(bodyX + bodyW / 2), Math.round(bodyY + 2 - wingFlap), wingSpread, 8);
      ctx.fillRect(Math.round(bodyX + bodyW / 2 + 2), Math.round(bodyY - 1 - wingFlap), wingSpread - 4, 4);
    }

    // Tail
    if (config.hasTail) {
      const tailColor = config.tailColor || config.bodyColor;
      ctx.strokeStyle = tailColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(Math.round(bodyX), Math.round(bodyY + bodyH));
      const tailWag = Math.sin(t * Math.PI * 2) * 4;
      ctx.quadraticCurveTo(
        Math.round(bodyX - 10 + tailWag), Math.round(bodyY + bodyH + 5),
        Math.round(bodyX - 15 + tailWag), Math.round(bodyY + bodyH - 2)
      );
      ctx.stroke();
    }

    // Weapon
    if (config.weapon) {
      this.drawWeapon(ctx, config, bodyX, bodyY, bodyW, anim, t);
    }

    // Shield
    if (config.hasShield && (anim === 'block' || anim === 'idle')) {
      ctx.fillStyle = config.shieldColor || '#888888';
      ctx.fillRect(Math.round(bodyX - bodyW / 2 - 6), Math.round(bodyY + 2), 5, 12);
      ctx.fillStyle = lighten(config.shieldColor || '#888888', 0.2);
      ctx.fillRect(Math.round(bodyX - bodyW / 2 - 5), Math.round(bodyY + 5), 3, 3);
    }

    // Aura (for magical characters)
    if (config.hasAura && (anim === 'idle' || anim === 'special')) {
      ctx.globalAlpha = 0.2 + Math.sin(t * Math.PI * 2) * 0.1;
      ctx.fillStyle = config.effectColor;
      ctx.beginPath();
      ctx.arc(Math.round(bodyX), Math.round(bodyY + bodyH / 2), bodyH * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Cape
    if (config.hasCape) {
      const capeColor = config.capeColor || config.accentColor;
      const capeWave = Math.sin(t * Math.PI * 2) * 2;
      ctx.fillStyle = capeColor;
      ctx.beginPath();
      ctx.moveTo(Math.round(bodyX - bodyW / 2 + 1), Math.round(bodyY));
      ctx.lineTo(Math.round(bodyX + bodyW / 2 - 1), Math.round(bodyY));
      ctx.lineTo(Math.round(bodyX + bodyW / 2 + 2 + capeWave), Math.round(bodyY + bodyH + 6));
      ctx.lineTo(Math.round(bodyX - bodyW / 2 - 2 + capeWave), Math.round(bodyY + bodyH + 6));
      ctx.fill();
    }
  }

  drawWeapon(ctx, config, bodyX, bodyY, bodyW, anim, t) {
    const weaponColor = config.weaponColor || '#cccccc';

    switch (config.weapon) {
      case 'sword':
        ctx.fillStyle = weaponColor;
        if (anim === 'punch' || anim === 'special') {
          // Swing
          const angle = t * Math.PI * 0.8;
          ctx.save();
          ctx.translate(Math.round(bodyX + bodyW / 2), Math.round(bodyY + 3));
          ctx.rotate(-angle);
          ctx.fillRect(0, -1, 18, 3);
          ctx.fillStyle = lighten(weaponColor, 0.3);
          ctx.fillRect(0, -1, 18, 1);
          ctx.fillStyle = '#8B4513';
          ctx.fillRect(-4, -2, 4, 5);
          ctx.restore();
        } else {
          ctx.fillRect(Math.round(bodyX + bodyW / 2 + 2), Math.round(bodyY - 4), 3, 16);
          ctx.fillStyle = '#8B4513';
          ctx.fillRect(Math.round(bodyX + bodyW / 2 + 1), Math.round(bodyY + 10), 5, 3);
        }
        break;

      case 'staff':
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(Math.round(bodyX + bodyW / 2 + 3), Math.round(bodyY - 10), 2, 28);
        ctx.fillStyle = config.effectColor || '#aa00ff';
        ctx.fillRect(Math.round(bodyX + bodyW / 2 + 1), Math.round(bodyY - 12), 6, 4);
        if (anim === 'special') {
          ctx.globalAlpha = 0.5 + Math.sin(t * Math.PI * 4) * 0.3;
          ctx.fillStyle = config.effectColor || '#aa00ff';
          ctx.beginPath();
          ctx.arc(Math.round(bodyX + bodyW / 2 + 4), Math.round(bodyY - 10), 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        break;

      case 'axe':
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(Math.round(bodyX + bodyW / 2 + 3), Math.round(bodyY - 4), 2, 18);
        ctx.fillStyle = weaponColor;
        ctx.fillRect(Math.round(bodyX + bodyW / 2 + 1), Math.round(bodyY - 6), 8, 6);
        break;

      case 'claws':
        ctx.fillStyle = weaponColor;
        for (let i = 0; i < 3; i++) {
          ctx.fillRect(Math.round(bodyX + bodyW / 2 + 2), Math.round(bodyY + i * 3), 6, 1);
        }
        break;
    }
  }

  drawSpecialEffect(ctx, config, bodyX, bodyY, t, frame) {
    const effectColor = config.effectColor || '#ffaa00';
    const effectType = config.specialType || 'energy';

    switch (effectType) {
      case 'fire':
        for (let i = 0; i < 5; i++) {
          ctx.globalAlpha = 0.5 + Math.random() * 0.3;
          ctx.fillStyle = i % 2 === 0 ? effectColor : lighten(effectColor, 0.3);
          ctx.fillRect(
            Math.round(bodyX + bodyW / 2 + 8 + i * 4),
            Math.round(bodyY + 4 + Math.sin(frame + i) * 4 - t * 8),
            4, 4
          );
        }
        ctx.globalAlpha = 1;
        break;

      case 'ice':
        for (let i = 0; i < 6; i++) {
          ctx.globalAlpha = 0.4 + Math.random() * 0.4;
          ctx.fillStyle = effectColor;
          const angle = (Math.PI * 2 / 6) * i + frame * 0.5;
          const dist = 15 + Math.sin(t * Math.PI) * 8;
          ctx.fillRect(
            Math.round(bodyX + Math.cos(angle) * dist),
            Math.round(bodyY + 8 + Math.sin(angle) * dist),
            3, 3
          );
        }
        ctx.globalAlpha = 1;
        break;

      case 'lightning':
        ctx.strokeStyle = effectColor;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        let lx = bodyX;
        let ly = bodyY - 10;
        ctx.moveTo(lx, ly);
        for (let i = 0; i < 5; i++) {
          lx += randInt(-6, 12);
          ly += 6;
          ctx.lineTo(lx, ly);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
        break;

      case 'dark':
        ctx.globalAlpha = 0.3 + Math.sin(t * Math.PI) * 0.2;
        ctx.fillStyle = effectColor;
        ctx.beginPath();
        ctx.arc(bodyX, bodyY + 8, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        break;

      default: // energy
        ctx.globalAlpha = 0.4;
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = i % 2 === 0 ? effectColor : '#ffffff';
          const orbitAngle = t * Math.PI * 2 + (i / 4) * Math.PI * 2;
          ctx.fillRect(
            Math.round(bodyX + Math.cos(orbitAngle) * 14),
            Math.round(bodyY + 8 + Math.sin(orbitAngle) * 10),
            3, 3
          );
        }
        ctx.globalAlpha = 1;
        break;
    }
  }
}
