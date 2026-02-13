// ==========================================
// Stage / Background rendering
// ==========================================

class Stage {
  constructor() {
    this.groundY = 420;
    this.platformColor = '#3a3a5c';
    this.platformEdge = '#5a5a8c';
    this.bgColor1 = '#0a0a1a';
    this.bgColor2 = '#1a1a3a';
    this.stars = [];
    this.buildings = [];
    this.generateBackground();
  }

  generateBackground() {
    // Stars
    for (let i = 0; i < 60; i++) {
      this.stars.push({
        x: Math.random() * 960,
        y: Math.random() * 300,
        size: Math.random() * 2 + 1,
        twinkle: Math.random() * Math.PI * 2
      });
    }
    // City buildings in background
    for (let i = 0; i < 20; i++) {
      const w = randInt(30, 70);
      this.buildings.push({
        x: i * 55 - 20,
        w: w,
        h: randInt(60, 180),
        color: `hsl(${randInt(220, 260)}, ${randInt(15, 30)}%, ${randInt(8, 16)}%)`,
        windows: Math.random() > 0.3
      });
    }
  }

  draw(ctx, time) {
    // Sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, 540);
    grad.addColorStop(0, this.bgColor1);
    grad.addColorStop(1, this.bgColor2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 960, 540);

    // Stars
    for (const s of this.stars) {
      const alpha = 0.4 + Math.sin(time * 0.03 + s.twinkle) * 0.3;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
    }
    ctx.globalAlpha = 1;

    // Buildings
    for (const b of this.buildings) {
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, this.groundY - b.h, b.w, b.h);
      // Windows
      if (b.windows) {
        for (let wy = this.groundY - b.h + 8; wy < this.groundY - 10; wy += 14) {
          for (let wx = b.x + 5; wx < b.x + b.w - 5; wx += 10) {
            if (Math.random() > 0.3) {
              ctx.fillStyle = Math.random() > 0.5 ? '#ffee88' : '#334';
              ctx.globalAlpha = Math.random() > 0.7 ? 0.9 : 0.4;
              ctx.fillRect(wx, wy, 5, 7);
            }
          }
        }
      }
    }
    ctx.globalAlpha = 1;

    // Main platform
    ctx.fillStyle = this.platformColor;
    ctx.fillRect(80, this.groundY, 800, 20);
    // Platform top edge highlight
    ctx.fillStyle = this.platformEdge;
    ctx.fillRect(80, this.groundY, 800, 3);
    // Platform sides
    ctx.fillStyle = darken(this.platformColor, 0.3);
    ctx.fillRect(80, this.groundY + 20, 800, 100);

    // Side platforms
    ctx.fillStyle = this.platformColor;
    ctx.fillRect(120, 310, 180, 12);
    ctx.fillStyle = this.platformEdge;
    ctx.fillRect(120, 310, 180, 3);

    ctx.fillStyle = this.platformColor;
    ctx.fillRect(660, 310, 180, 12);
    ctx.fillStyle = this.platformEdge;
    ctx.fillRect(660, 310, 180, 3);

    // Center platform
    ctx.fillStyle = this.platformColor;
    ctx.fillRect(370, 250, 220, 12);
    ctx.fillStyle = this.platformEdge;
    ctx.fillRect(370, 250, 220, 3);
  }

  getPlatforms() {
    return [
      { x: 80, y: 420, w: 800, h: 20 },
      { x: 120, y: 310, w: 180, h: 12 },
      { x: 660, y: 310, w: 180, h: 12 },
      { x: 370, y: 250, w: 220, h: 12 }
    ];
  }
}
