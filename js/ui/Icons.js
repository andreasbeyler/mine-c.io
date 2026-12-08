import { Enemy } from '../entities/Enemy.js';

function drawEnemyOnIconCanvas(canvas, type, options = {}) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    // Subtiler Hintergrund für besseren Kontrast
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

export function drawTowerIcons() {
    // 1. Basic Tower
    const cBasic = document.getElementById('btnIconBasic');
    if (cBasic) {
        const ctx = cBasic.getContext('2d');
        ctx.clearRect(0, 0, 20, 20);
        const baseGrad = ctx.createLinearGradient(2, 2, 18, 18);
        baseGrad.addColorStop(0, '#78909c');
        baseGrad.addColorStop(1, '#37474f');
        ctx.fillStyle = baseGrad;
        ctx.beginPath();
        ctx.roundRect(2, 2, 16, 16, 4);
        ctx.fill();

        ctx.fillStyle = '#263238';
        ctx.beginPath();
        ctx.roundRect(9, 8, 9, 4, 1.5);
        ctx.fill();

        ctx.fillStyle = '#00e676';
        ctx.beginPath();
        ctx.arc(11, 6.5, 1.5, 0, Math.PI * 2);
        ctx.fill();
    }

    // 2. Slow Tower
    const cSlow = document.getElementById('btnIconSlow');
    if (cSlow) {
        const ctx = cSlow.getContext('2d');
        ctx.clearRect(0, 0, 20, 20);
        const slowGrad = ctx.createLinearGradient(2, 2, 18, 18);
        slowGrad.addColorStop(0, '#42a5f5');
        slowGrad.addColorStop(1, '#0d47a1');
        ctx.fillStyle = slowGrad;
        ctx.beginPath();
        ctx.roundRect(2, 2, 16, 16, 4);
        ctx.fill();

        ctx.fillStyle = '#e3f2fd';
        ctx.beginPath();
        ctx.moveTo(10, 4.5);
        ctx.lineTo(15.5, 10);
        ctx.lineTo(10, 15.5);
        ctx.lineTo(4.5, 10);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#0288d1';
        ctx.beginPath();
        ctx.arc(10, 10, 2.2, 0, Math.PI * 2);
        ctx.fill();
    }

    // 3. Laser Tower
    const cLaser = document.getElementById('btnIconLaser');
    if (cLaser) {
        const ctx = cLaser.getContext('2d');
        ctx.clearRect(0, 0, 20, 20);
        const laserGrad = ctx.createLinearGradient(2, 2, 18, 18);
        laserGrad.addColorStop(0, '#00acc1');
        laserGrad.addColorStop(1, '#004d40');
        ctx.fillStyle = laserGrad;
        ctx.beginPath();
        ctx.roundRect(2, 2, 16, 16, 4);
        ctx.fill();

        ctx.fillStyle = '#e0f7fa';
        ctx.beginPath();
        ctx.roundRect(7, 8, 9, 4, 1.5);
        ctx.fill();

        ctx.fillStyle = '#00e5ff';
        ctx.beginPath();
        ctx.arc(10, 10, 2.3, 0, Math.PI * 2);
        ctx.fill();
    }

    // 4. Fire Tower
    const cFire = document.getElementById('btnIconFire');
    if (cFire) {
        const ctx = cFire.getContext('2d');
        ctx.clearRect(0, 0, 20, 20);
        const fireGrad = ctx.createLinearGradient(2, 2, 18, 18);
        fireGrad.addColorStop(0, '#ff7043');
        fireGrad.addColorStop(1, '#212121');
        ctx.fillStyle = fireGrad;
        ctx.beginPath();
        ctx.roundRect(2, 2, 16, 16, 4);
        ctx.fill();

        ctx.fillStyle = '#ffab00';
        ctx.beginPath();
        ctx.moveTo(10, 4.5);
        ctx.quadraticCurveTo(15, 10, 12.5, 15);
        ctx.quadraticCurveTo(10, 13, 7.5, 15);
        ctx.quadraticCurveTo(5, 10, 10, 4.5);
        ctx.fill();
    }
}