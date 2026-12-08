import { GAME_CONFIG } from '../config.js';
import { Enemy } from '../entities/Enemy.js';
import { Tower } from '../entities/Tower.js';

function drawEnemyOnIconCanvas(canvas, type, options = {}) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, 6);
    ctx.fill();

    const enemy = new Enemy(0, 0, type);
    enemy.facing = options.facing || 'right';

    const scale = options.scale || (w / 44);
    const offsetX = w / 2 + (options.offsetX || 0);
    const offsetY = h / 2 + (options.offsetY || 3);

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    enemy.drawGroundShadow(ctx);

    const stride = 0.25;
    if (type === 'shielded') {
        enemy.drawShielded(ctx, stride, 1000);
    } else if (type === 'pig') {
        enemy.drawPig(ctx, stride);
    } else if (type === 'skeleton') {
        enemy.drawSkeleton(ctx, stride);
    } else if (type === 'creeper') {
        enemy.drawCreeperBody(ctx, 1, stride);
    } else if (type === 'spider') {
        enemy.drawSpider(ctx, stride);
    } else if (type === 'golem') {
        enemy.drawGolem(ctx, stride, false);
    } else if (type === 'boss') {
        enemy.drawBoss(ctx, 1000);
    } else {
        enemy.drawZombie(ctx, stride);
    }

    ctx.restore();
}

export function drawThreatIcons() {
    drawEnemyOnIconCanvas(document.getElementById('iconZombie'), 'zombie', { scale: 0.72, offsetY: 4 });
    drawEnemyOnIconCanvas(document.getElementById('iconPig'), 'pig', { scale: 0.82, offsetY: 3, facing: 'right' });
    drawEnemyOnIconCanvas(document.getElementById('iconSkeleton'), 'skeleton', { scale: 0.72, offsetY: 4 });
    drawEnemyOnIconCanvas(document.getElementById('iconCreeper'), 'creeper', { scale: 0.72, offsetY: 4 });
    drawEnemyOnIconCanvas(document.getElementById('iconSpider'), 'spider', { scale: 0.75, offsetY: 3 });
    drawEnemyOnIconCanvas(document.getElementById('iconGolem'), 'golem', { scale: 0.68, offsetY: 4 });
    drawEnemyOnIconCanvas(document.getElementById('iconShielded'), 'shielded', { scale: 0.72, offsetY: 4 });
    drawEnemyOnIconCanvas(document.getElementById('iconBoss'), 'boss', { scale: 0.56, offsetY: 6 });
}

function drawTowerOnButtonCanvas(canvas, type, options = {}) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const { tileSize, headerHeight } = GAME_CONFIG;

    ctx.clearRect(0, 0, w, h);

    const tower = new Tower(0, 0, type);
    tower.rotationAngle = options.rotationAngle ?? -0.45;
    tower.slowCrystalAngle = options.slowCrystalAngle ?? 0.6;

    // Zentrum des Turms auf dem Spielfeld (leicht nach oben versetzt für hohe Türme wie Slow)
    const cx = tileSize / 2;
    const cy = headerHeight + tileSize / 2 + (options.shiftY ?? 0);
    const scale = options.scale ?? 0.85;

    ctx.save();
    ctx.translate(w / 2, h / 2 + (options.offsetY ?? 1));
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cy);

    tower.draw(ctx);

    ctx.restore();
}

export function drawTowerIcons() {
    drawTowerOnButtonCanvas(document.getElementById('btnIconBasic'), 'basic', {
        scale: 1.08,
        offsetY: 1,
        rotationAngle: -0.45
    });

    drawTowerOnButtonCanvas(document.getElementById('btnIconSlow'), 'slow', {
        scale: 0.90,
        shiftY: -4.5,
        offsetY: 2.5,
        slowCrystalAngle: 0.55
    });

    drawTowerOnButtonCanvas(document.getElementById('btnIconLaser'), 'laser', {
        scale: 1.08,
        offsetY: 1,
        rotationAngle: -0.35
    });

    drawTowerOnButtonCanvas(document.getElementById('btnIconFire'), 'fire', {
        scale: 1.08,
        offsetY: 1,
        rotationAngle: -0.35
    });
}