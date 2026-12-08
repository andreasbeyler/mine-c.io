import { soundFX } from '../audio/SoundFX.js';

export class FloatingText {
    constructor(x, y, text, color) {
        this.x = x + (Math.random() - 0.5) * 16;
        this.y = y - 10;
        this.text = text;
        this.color = color;
        this.alpha = 1.0;
        this.vy = -1.2;
    }

    update() {
        this.y += this.vy;
        this.alpha -= 0.03;
    }

    draw(ctx) {
        if (this.alpha <= 0) return;
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.alpha);
        ctx.font = 'bold 12px monospace';
        ctx.fillStyle = this.color;
        ctx.shadowColor = '#000000';
        ctx.shadowBlur = 4;
        ctx.fillText(this.text, this.x, this.y);
        ctx.restore();
    }
}

export class SmokeParticle {
    constructor(x, y, angle) {
        this.x = x;
        this.y = y;
        this.size = 3;
        this.maxSize = 10 + Math.random() * 5;
        this.alpha = 0.65;
        this.vx = Math.cos(angle) * (1.2 + Math.random() * 0.8) + (Math.random() - 0.5) * 0.4;
        this.vy = Math.sin(angle) * (1.2 + Math.random() * 0.8) + (Math.random() - 0.5) * 0.4;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.size += 0.35;
        this.alpha -= 0.035;
    }

    draw(ctx) {
        if (this.alpha <= 0) return;
        ctx.save();
        ctx.fillStyle = `rgba(170, 170, 170, ${this.alpha})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

export class FireSmokeParticle {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.size = 3 + Math.random() * 3;
        this.alpha = 0.5;
        this.vx = (Math.random() - 0.5) * 0.6;
        this.vy = (Math.random() - 0.5) * 0.6;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.size += 0.2;
        this.alpha -= 0.04;
    }

    draw(ctx) {
        if (this.alpha <= 0) return;
        ctx.save();
        ctx.fillStyle = `rgba(120, 120, 120, ${this.alpha})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

export class GibParticle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.size = 3 + Math.random() * 5;
        const angle = Math.random() * Math.PI * 2;
        const speed = 2 + Math.random() * 4;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.alpha = 1.0;
        this.decay = 0.025 + Math.random() * 0.035;
        this.gravity = 0.15;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += this.gravity;
        this.alpha -= this.decay;
    }

    draw(ctx) {
        if (this.alpha <= 0) return;
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.alpha);
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x - this.size / 2, this.y - this.size / 2, this.size, this.size);
        ctx.restore();
    }
}

export function spawnGibs(gibsArray, x, y, enemyType) {
    let primaryColor = '#2e7d32';
    if (enemyType === 'pig') primaryColor = '#f48fb1';
    else if (enemyType === 'skeleton') primaryColor = '#dcdcdc';
    else if (enemyType === 'spider') primaryColor = '#212121';
    else if (enemyType === 'creeper' || enemyType === 'minicreeper') primaryColor = '#388e3c';
    else if (enemyType === 'golem') primaryColor = '#9e9e9e';
    else if (enemyType === 'boss') primaryColor = '#d500f9';
    else if (enemyType === 'shielded') primaryColor = '#00ffff';

    const count = enemyType === 'boss' ? 28 : (enemyType === 'minicreeper' ? 6 : 12);
    for (let i = 0; i < count; i++) {
        gibsArray.push(new GibParticle(x, y, primaryColor));
    }
}

export class Explosion {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.radius = 5;
        this.maxRadius = 24;
        this.alpha = 0.8;
        soundFX.explosion();
    }

    update() {
        this.radius += 1.5;
        this.alpha -= 0.08;
    }

    draw(ctx) {
        if (this.alpha <= 0) return;
        ctx.save();
        ctx.fillStyle = `rgba(255, 100, 0, ${this.alpha})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(255, 255, 0, ${this.alpha})`;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
    }
}