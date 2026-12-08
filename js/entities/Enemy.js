import { GAME_CONFIG } from '../config.js';
import { gameState } from '../state.js';

export class Enemy {
    constructor(startX, startY, type, forcedNodeIndex = 1) {
        const { tileSize, headerHeight } = GAME_CONFIG;
        const wave = gameState.wave;

        this.x = startX * tileSize + tileSize / 2;
        this.y = startY * tileSize + headerHeight + tileSize / 2;
        this.type = type;
        this.targetIndex = forcedNodeIndex;
        this.reachedEnd = false;
        this.currentSlow = 0;
        this.speedBoost = 0;
        this.isLasered = false;
        this.animTimer = Math.random() * 100;
	this.moveAngle = Math.PI / 2; // Startet typischerweise nach unten
        this.facing = 'down'; // 'left' | 'right' | 'up' | 'down'

        if (type === 'boss') {
            this.name = 'Wither Boss';
            this.baseSpeed = 0.375;
            const bm = 1 + ((wave - 10) / 10) * 0.6;
            this.maxHp = Math.round(5700 * Math.max(1, bm));
            this.size = 42;
            this.reward = 250;
            this.laserResistance = 0.5;
        } else if (type === 'shielded') {
            this.name = 'Shield Tank';
            this.baseSpeed = 0.85 + (wave * 0.02);
            this.maxHp = 120 + (wave * 20);
            this.size = 30;
            this.reward = 18;
            this.laserResistance = 0.92; // vorher 0.8 -> jetzt 92% Laser-Resistenz
        } else if (type === 'minicreeper') {
            this.name = 'Mini Creeper';
            this.baseSpeed = 2.4 + (wave * 0.08);
            this.maxHp = 10 + Math.round(wave * 2);
            this.size = 16;
            this.reward = 3;
            this.laserResistance = 0;
        } else if (type === 'golem') {
            this.name = 'Iron Golem';
            this.baseSpeed = 0.6 + (wave * 0.015);
            this.maxHp = 150 + (wave * 50); // vorher 90 + (wave * 35) -> deutlich zäher
            this.size = 32;
            this.reward = 15;
            this.laserResistance = 0.2;
        } else if (type === 'skeleton') {
            this.name = 'Skeleton';
            this.baseSpeed = 0.9 + (wave * 0.035);
            this.maxHp = 50 + (wave * 18);
            this.size = 26;
            this.reward = 10;
            this.laserResistance = 0;
        } else if (type === 'creeper') {
            this.name = 'Creeper';
            this.baseSpeed = 0.825 + (wave * 0.03);
            this.maxHp = (75 * 0.6) + (wave * 22);
            this.size = 28;
            this.reward = 14;
            this.laserResistance = 0;
        } else if (type === 'spider') {
            this.name = 'Spider';
            this.baseSpeed = 1.8 + (wave * 0.06);
            this.maxHp = 18 + (wave * 6);
            this.size = 24;
            this.reward = 6;
            this.laserResistance = 0;
        } else if (type === 'pig') {
            this.name = 'Pig';
            this.baseSpeed = 1.5 + (wave * 0.045);
            this.maxHp = 12 + (wave * 7);
            this.size = 22;
            this.reward = 5;
            this.laserResistance = 0;
        } else {
            this.name = 'Zombie';
            this.baseSpeed = 0.975 + (wave * 0.035);
            this.maxHp = 25 + (wave * 14);
            this.size = 26;
            this.reward = 7;
            this.laserResistance = 0;
        }

        this.hp = this.maxHp;
    }

    update() {
        const { tileSize, headerHeight } = GAME_CONFIG;
        const netSpeed = (this.baseSpeed * (1 + this.speedBoost)) * (1 - this.currentSlow);

        this.animTimer += netSpeed;
        const targetNode = gameState.pathNodes[this.targetIndex];
        if (!targetNode) {
            this.reachedEnd = true;
            return;
        }

        const tx = targetNode.x * tileSize + tileSize / 2;
        const ty = targetNode.y * tileSize + headerHeight + tileSize / 2;
        const dx = tx - this.x;
        const dy = ty - this.y;
        const dist = Math.hypot(dx, dy);

        if (dist > 0.0001) {
            this.moveAngle = Math.atan2(dy, dx);
            if (Math.abs(dx) >= Math.abs(dy)) {
                this.facing = dx >= 0 ? 'right' : 'left';
            } else {
                this.facing = dy >= 0 ? 'down' : 'up';
            }
        }

        if (dist <= netSpeed) {
            this.x = tx;
            this.y = ty;
            this.targetIndex++;
            if (this.targetIndex >= gameState.pathNodes.length) {
                this.reachedEnd = true;
            }
        } else {
            this.x += (dx / dist) * netSpeed;
            this.y += (dy / dist) * netSpeed;
        }
    }

    drawGroundShadow(ctx) {
        const rx = Math.max(8, this.size * 0.42);
        const ry = Math.max(4, this.size * 0.16);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
        ctx.beginPath();
        ctx.ellipse(0, this.size * 0.34, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawShielded(ctx, stride, now) {
        const pulseAlpha = 0.55 + Math.sin(now * 0.005) * 0.3;

        // Beine mit Schrittbewegung
        ctx.fillStyle = '#182226';
        ctx.beginPath();
        ctx.roundRect(-6, 6 + stride * 1.5, 4, 5, 1.5);
        ctx.roundRect(2, 6 - stride * 1.5, 4, 5, 1.5);
        ctx.fill();

        // Gepanzerter Rumpf
        const bodyGrad = ctx.createLinearGradient(-9, -9, 9, 9);
        bodyGrad.addColorStop(0, '#546e7a');
        bodyGrad.addColorStop(1, '#263238');
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.roundRect(-8.5, -8.5, 17, 17, 4);
        ctx.fill();

        // Visier mit leuchtendem Cyan-Streifen
        ctx.fillStyle = '#0d1317';
        ctx.beginPath();
        ctx.roundRect(-5.5, -4, 11, 4.5, 2);
        ctx.fill();

        ctx.fillStyle = '#00e5ff';
        ctx.beginPath();
        ctx.roundRect(-4, -2.6, 8, 1.8, 1);
        ctx.fill();

        // Energieklinge rechts
        ctx.fillStyle = '#37474f';
        ctx.beginPath();
        ctx.roundRect(7, -2.5, 5, 4, 1.5);
        ctx.fill();

        const bladeGrad = ctx.createLinearGradient(11, -15, 11, -1);
        bladeGrad.addColorStop(0, '#e0f7fa');
        bladeGrad.addColorStop(1, `rgba(0, 229, 255, ${pulseAlpha})`);
        ctx.fillStyle = bladeGrad;
        ctx.beginPath();
        ctx.moveTo(9, -15);
        ctx.lineTo(13, -12);
        ctx.lineTo(12, -2);
        ctx.lineTo(9, -2);
        ctx.closePath();
        ctx.fill();

        // Energieschild links
        const shieldGrad = ctx.createLinearGradient(-15, -7, -7, 6);
        shieldGrad.addColorStop(0, '#455a64');
        shieldGrad.addColorStop(1, '#263238');
        ctx.fillStyle = shieldGrad;
        ctx.beginPath();
        ctx.roundRect(-15, -7, 8, 12, 3);
        ctx.fill();

        ctx.strokeStyle = `rgba(0, 229, 255, ${Math.min(1, pulseAlpha + 0.2)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-11, -4);
        ctx.lineTo(-11, 2);
        ctx.moveTo(-13.5, -1);
        ctx.lineTo(-8.5, -1);
        ctx.stroke();
    }

    drawPig(ctx, stride) {
        if (this.facing === 'left') {
            ctx.save();
            ctx.scale(-1, 1);
            this.drawPigSide(ctx, stride);
            ctx.restore();
            return;
        }

        if (this.facing === 'right') {
            this.drawPigSide(ctx, stride);
            return;
        }

        if (this.facing === 'down') {
            this.drawPigDown(ctx, stride);
            return;
        }

        // this.facing === 'up'
        this.drawPigUp(ctx, stride);
    }

    drawPigSide(ctx, stride) {
        // Beine mit Schrittbewegung
        ctx.fillStyle = '#c2185b';
        ctx.beginPath();
        ctx.roundRect(-9, 5 + stride * 1.8, 3.5, 5, 1.5);
        ctx.roundRect(2, 5 - stride * 1.8, 3.5, 5, 1.5);
        ctx.fill();

        // Runder, weicher Körper
        const bodyGrad = ctx.createLinearGradient(-10, -5, 6, 7);
        bodyGrad.addColorStop(0, '#f8bbd0');
        bodyGrad.addColorStop(0.6, '#f48fb1');
        bodyGrad.addColorStop(1, '#ec407a');
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.roundRect(-10.5, -5, 17, 11.5, 5.5);
        ctx.fill();

        // Kopf
        ctx.fillStyle = '#f48fb1';
        ctx.beginPath();
        ctx.roundRect(3.5, -7.5, 9.5, 9.5, 4);
        ctx.fill();

        // Rüssel
        ctx.fillStyle = '#e91e63';
        ctx.beginPath();
        ctx.roundRect(11.5, -4, 4, 4.5, 1.8);
        ctx.fill();

        ctx.fillStyle = '#880e4f';
        ctx.beginPath();
        ctx.arc(14, -2.5, 0.8, 0, Math.PI * 2);
        ctx.arc(14, -0.8, 0.8, 0, Math.PI * 2);
        ctx.fill();

        // Auge
        ctx.fillStyle = '#111111';
        ctx.beginPath();
        ctx.arc(8.5, -4.5, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(8, -5, 0.6, 0, Math.PI * 2);
        ctx.fill();
    }

    drawPigDown(ctx, stride) {
        // Vier Beinchen nach unten
        ctx.fillStyle = '#c2185b';
        ctx.beginPath();
        ctx.roundRect(-8.5, 5 + stride * 1.5, 3.5, 5, 1.5);
        ctx.roundRect(-3.5, 5 - stride * 1.5, 3.5, 5, 1.5);
        ctx.roundRect(0.5, 5 + stride * 1.5, 3.5, 5, 1.5);
        ctx.roundRect(5, 5 - stride * 1.5, 3.5, 5, 1.5);
        ctx.fill();

        // Körper
        const bodyGrad = ctx.createLinearGradient(-9, -7, 9, 7);
        bodyGrad.addColorStop(0, '#f8bbd0');
        bodyGrad.addColorStop(1, '#ec407a');
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.roundRect(-9.5, -6.5, 19, 13, 6);
        ctx.fill();

        // Kopf unten/vorn
        ctx.fillStyle = '#f48fb1';
        ctx.beginPath();
        ctx.roundRect(-6.5, -2.5, 13, 9.5, 4.5);
        ctx.fill();

        // Augen nach vorn/unten
        ctx.fillStyle = '#111111';
        ctx.beginPath();
        ctx.arc(-3.5, 0.2, 1.4, 0, Math.PI * 2);
        ctx.arc(3.5, 0.2, 1.4, 0, Math.PI * 2);
        ctx.fill();

        // Rüssel nach unten gerichtet
        ctx.fillStyle = '#e91e63';
        ctx.beginPath();
        ctx.roundRect(-3, 2, 6, 4.2, 2);
        ctx.fill();

        ctx.fillStyle = '#880e4f';
        ctx.beginPath();
        ctx.arc(-1.3, 4.2, 0.75, 0, Math.PI * 2);
        ctx.arc(1.3, 4.2, 0.75, 0, Math.PI * 2);
        ctx.fill();
    }

    drawPigUp(ctx, stride) {
        // Beinchen
        ctx.fillStyle = '#c2185b';
        ctx.beginPath();
        ctx.roundRect(-8.5, 5 + stride * 1.5, 3.5, 5, 1.5);
        ctx.roundRect(-3.5, 5 - stride * 1.5, 3.5, 5, 1.5);
        ctx.roundRect(0.5, 5 + stride * 1.5, 3.5, 5, 1.5);
        ctx.roundRect(5, 5 - stride * 1.5, 3.5, 5, 1.5);
        ctx.fill();

        // Körper vorn
        const bodyGrad = ctx.createLinearGradient(-9, -2, 9, 8);
        bodyGrad.addColorStop(0, '#f48fb1');
        bodyGrad.addColorStop(1, '#ec407a');
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.roundRect(-9.5, -2, 19, 10, 5);
        ctx.fill();

        // Kopf oben (von hinten/oben gesehen)
        ctx.fillStyle = '#f8bbd0';
        ctx.beginPath();
        ctx.roundRect(-6.5, -8.5, 13, 8, 4);
        ctx.fill();

        // Kleine Ohren oben
        ctx.fillStyle = '#e91e63';
        ctx.beginPath();
        ctx.roundRect(-6.5, -10, 3.5, 2.5, 1);
        ctx.roundRect(3, -10, 3.5, 2.5, 1);
        ctx.fill();
    }

    drawSkeleton(ctx, stride) {
        // Beine
        ctx.strokeStyle = '#bdbdbd';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-3, 7);
        ctx.lineTo(-3.5, 14 + stride * 1.6);
        ctx.moveTo(3, 7);
        ctx.lineTo(3.5, 14 - stride * 1.6);
        ctx.stroke();

        // Rippen-Torso
        ctx.fillStyle = '#e0e0e0';
        ctx.beginPath();
        ctx.roundRect(-4.5, -6, 9, 13.5, 3);
        ctx.fill();

        ctx.strokeStyle = '#424242';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-3.5, -3); ctx.lineTo(3.5, -3);
        ctx.moveTo(-3.5, 0.5); ctx.lineTo(3.5, 0.5);
        ctx.moveTo(-3.5, 4); ctx.lineTo(3.5, 4);
        ctx.stroke();

        // Arme
        ctx.strokeStyle = '#eeeeee';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-5.5, -5);
        ctx.lineTo(-8, 4 - stride);
        ctx.moveTo(5.5, -5);
        ctx.lineTo(8, 4 + stride);
        ctx.stroke();

        // Schädel
        const headGrad = ctx.createRadialGradient(-2, -15, 1, 0, -13, 8);
        headGrad.addColorStop(0, '#ffffff');
        headGrad.addColorStop(1, '#bdbdbd');
        ctx.fillStyle = headGrad;
        ctx.beginPath();
        ctx.roundRect(-7.5, -19, 15, 12.5, 5);
        ctx.fill();

        // Augenhöhlen & Nase
        ctx.fillStyle = '#161616';
        ctx.beginPath();
        ctx.arc(-3.5, -13.5, 2, 0, Math.PI * 2);
        ctx.arc(3.5, -13.5, 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(0, -11.5);
        ctx.lineTo(-1.5, -8.5);
        ctx.lineTo(1.5, -8.5);
        ctx.closePath();
        ctx.fill();
    }

    drawCreeperBody(ctx, scale = 1, stride = 0) {
        ctx.save();
        ctx.scale(scale, scale);

        // Füße
        ctx.fillStyle = '#1b5e20';
        ctx.beginPath();
        ctx.roundRect(-9, 7 + stride * 1.2, 7, 5, 2);
        ctx.roundRect(2, 7 - stride * 1.2, 7, 5, 2);
        ctx.fill();

        // Rumpf
        const bodyGrad = ctx.createLinearGradient(-10, -8, 10, 8);
        bodyGrad.addColorStop(0, '#4caf50');
        bodyGrad.addColorStop(1, '#2e7d32');
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.roundRect(-10, -8, 20, 15.5, 3.5);
        ctx.fill();

        // Kopf
        const headGrad = ctx.createLinearGradient(-10, -20, 10, -8);
        headGrad.addColorStop(0, '#66bb6a');
        headGrad.addColorStop(1, '#388e3c');
        ctx.fillStyle = headGrad;
        ctx.beginPath();
        ctx.roundRect(-10, -20, 20, 12, 3.5);
        ctx.fill();

        // Typisches Creeper-Gesicht
        ctx.fillStyle = '#0d160e';
        ctx.fillRect(-7, -16.5, 3.5, 3.5);
        ctx.fillRect(3.5, -16.5, 3.5, 3.5);
        ctx.beginPath();
        ctx.moveTo(-2, -13);
        ctx.lineTo(2, -13);
        ctx.lineTo(2.5, -10.5);
        ctx.lineTo(5, -10.5);
        ctx.lineTo(5, -7.5);
        ctx.lineTo(2.5, -7.5);
        ctx.lineTo(2.5, -9.5);
        ctx.lineTo(-2.5, -9.5);
        ctx.lineTo(-2.5, -7.5);
        ctx.lineTo(-5, -7.5);
        ctx.lineTo(-5, -10.5);
        ctx.lineTo(-2.5, -10.5);
        ctx.lineTo(-2, -13);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    }

    drawSpider(ctx, stride) {
        // 6 bewegliche Beine
        ctx.strokeStyle = '#1a1a1a';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        for (let i = -1; i <= 1; i++) {
            const legOffset = i * 4;
            const swing = stride * (i % 2 === 0 ? 2.2 : -2.2);
            ctx.beginPath();
            ctx.moveTo(-6, legOffset);
            ctx.lineTo(-14, legOffset - 3 + swing);
            ctx.lineTo(-17, legOffset + 3 + swing);

            ctx.moveTo(6, legOffset);
            ctx.lineTo(14, legOffset - 3 - swing);
            ctx.lineTo(17, legOffset + 3 - swing);
            ctx.stroke();
        }

        // Hinterleib
        const abdomenGrad = ctx.createRadialGradient(-2, -2, 2, 0, 1, 12);
        abdomenGrad.addColorStop(0, '#424242');
        abdomenGrad.addColorStop(1, '#181818');
        ctx.fillStyle = abdomenGrad;
        ctx.beginPath();
        ctx.ellipse(0, 1, 10.5, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Kopf & rote Spinnenaugen
        ctx.fillStyle = '#111111';
        ctx.beginPath();
        ctx.ellipse(0, -6.5, 6.5, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ff1744';
        ctx.beginPath();
        ctx.arc(-3, -7, 1.6, 0, Math.PI * 2);
        ctx.arc(3, -7, 1.6, 0, Math.PI * 2);
        ctx.fill();
    }

    drawGolem(ctx, stride, isRaging) {
        // Schwere, kurze Beinsäulen
        ctx.fillStyle = isRaging ? '#7f1d1d' : '#4b5563';
        ctx.beginPath();
        ctx.roundRect(-11, 7 + stride * 1.1, 7.5, 7, 2);
        ctx.roundRect(3.5, 7 - stride * 1.1, 7.5, 7, 2);
        ctx.fill();

        // Massiger, breiter Golem-Rumpf (keine runde Pinguin-Form)
        const torsoGrad = ctx.createLinearGradient(-16, -14, 16, 12);
        if (isRaging) {
            torsoGrad.addColorStop(0, '#ef4444');
            torsoGrad.addColorStop(0.55, '#b91c1c');
            torsoGrad.addColorStop(1, '#7f1d1d');
        } else {
            torsoGrad.addColorStop(0, '#9ca3af');
            torsoGrad.addColorStop(0.55, '#6b7280');
            torsoGrad.addColorStop(1, '#374151');
        }
        ctx.fillStyle = torsoGrad;
        ctx.beginPath();
        ctx.roundRect(-15.5, -13, 31, 22, [8, 8, 4, 4]);
        ctx.fill();

        // Steinplatten-Fugen & Brust-Struktur
        ctx.strokeStyle = isRaging ? 'rgba(69, 10, 10, 0.55)' : 'rgba(31, 41, 55, 0.5)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-12, -2);
        ctx.lineTo(12, -2);
        ctx.moveTo(0, -10);
        ctx.lineTo(0, 8);
        ctx.stroke();

        // Kleiner Moos-/Eisensplitter-Akzent auf der Schulter (außerhalb Rage)
        if (!isRaging) {
            ctx.fillStyle = 'rgba(75, 130, 62, 0.55)';
            ctx.beginPath();
            ctx.ellipse(-10, -9, 4.5, 2.2, -0.25, 0, Math.PI * 2);
            ctx.fill();
        }

        // Lange, schwere Golem-Arme mit Fäusten an den Seiten
        const armColor = isRaging ? '#dc2626' : '#525c68';
        const fistColor = isRaging ? '#f87171' : '#7b8794';

        // Linker Arm
        ctx.fillStyle = armColor;
        ctx.beginPath();
        ctx.roundRect(-21, -11 - stride * 1.3, 6.5, 20, [4, 2, 2, 4]);
        ctx.fill();
        ctx.fillStyle = fistColor;
        ctx.beginPath();
        ctx.roundRect(-21.5, 6 - stride * 1.3, 7.5, 6, 2.5);
        ctx.fill();

        // Rechter Arm
        ctx.fillStyle = armColor;
        ctx.beginPath();
        ctx.roundRect(14.5, -11 + stride * 1.3, 6.5, 20, [2, 4, 4, 2]);
        ctx.fill();
        ctx.fillStyle = fistColor;
        ctx.beginPath();
        ctx.roundRect(14, 6 + stride * 1.3, 7.5, 6, 2.5);
        ctx.fill();

        // Kompakter, grimmiger Golem-Kopf zwischen den Schultern
        ctx.fillStyle = isRaging ? '#dc2626' : '#808a96';
        ctx.beginPath();
        ctx.roundRect(-8.5, -16.5, 17, 9, [4, 4, 2, 2]);
        ctx.fill();

        // Dunkle Augenschlitze + grimmige Brauen (kein Pinguin-Schnabel)
        ctx.fillStyle = '#111827';
        ctx.fillRect(-6.2, -13.2, 4.5, 2.6);
        ctx.fillRect(1.7, -13.2, 4.5, 2.6);

        // Glühende Pupillen
        ctx.fillStyle = isRaging ? '#fde047' : '#ef4444';
        ctx.fillRect(-5, -12.6, 2.2, 1.5);
        ctx.fillRect(2.8, -12.6, 2.2, 1.5);

        // Grimmige Brauenlinie über den Augen
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-6.8, -14.8);
        ctx.lineTo(-1.5, -13.4);
        ctx.moveTo(6.8, -14.8);
        ctx.lineTo(1.5, -13.4);
        ctx.stroke();

        // Vertikale Stein-Nase in der Mitte
        ctx.fillStyle = isRaging ? '#fca5a5' : '#4b5563';
        ctx.beginPath();
        ctx.roundRect(-2, -12.5, 4, 5.5, 1.5);
        ctx.fill();
    }

    drawBoss(ctx, now) {
        const headBob = Math.sin(now * 0.015) * 4;

        // Rippen-/Schattenkörper
        const bodyGrad = ctx.createLinearGradient(-17, -13, 17, 13);
        bodyGrad.addColorStop(0, '#424242');
        bodyGrad.addColorStop(1, '#121212');
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.roundRect(-17, -12, 34, 24, 7);
        ctx.fill();

        // Dunkler Schweif/Wirbel unten
        ctx.fillStyle = '#1c1c1c';
        ctx.beginPath();
        ctx.moveTo(-9, 11);
        ctx.lineTo(0, 20 + Math.sin(now * 0.01) * 2);
        ctx.lineTo(9, 11);
        ctx.closePath();
        ctx.fill();

        // Drei Wither-Köpfe (links, mitte, rechts)
        const heads = [
            { x: -14, y: -20 + headBob * 0.85, r: 6.5 },
            { x: 0, y: -24 + headBob, r: 8 },
            { x: 14, y: -20 - headBob * 0.85, r: 6.5 }
        ];

        for (const h of heads) {
            const hGrad = ctx.createRadialGradient(h.x - 2, h.y - 2, 1, h.x, h.y, h.r + 2);
            hGrad.addColorStop(0, '#4a4a4a');
            hGrad.addColorStop(1, '#171717');
            ctx.fillStyle = hGrad;
            ctx.beginPath();
            ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
            ctx.fill();

            // Glühende Augen
            ctx.fillStyle = '#ff1744';
            ctx.beginPath();
            ctx.arc(h.x - h.r * 0.35, h.y - 1, 1.7, 0, Math.PI * 2);
            ctx.arc(h.x + h.r * 0.35, h.y - 1, 1.7, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    drawZombie(ctx, stride) {
        // Beine
        ctx.fillStyle = '#1e2b58';
        ctx.beginPath();
        ctx.roundRect(-5.5, 6 + stride * 1.5, 4.5, 6, 1.5);
        ctx.roundRect(1, 6 - stride * 1.5, 4.5, 6, 1.5);
        ctx.fill();

        // Blaues Shirt
        const shirtGrad = ctx.createLinearGradient(-6, -6, 6, 7);
        shirtGrad.addColorStop(0, '#29b6f6');
        shirtGrad.addColorStop(1, '#1565c0');
        ctx.fillStyle = shirtGrad;
        ctx.beginPath();
        ctx.roundRect(-6.5, -6, 13, 12.5, 3);
        ctx.fill();

        // Vorgestreckte Zombie-Arme
        ctx.fillStyle = '#43a047';
        ctx.beginPath();
        ctx.roundRect(-11, -5 - stride * 0.8, 5, 4, 1.5);
        ctx.roundRect(6, -5 + stride * 0.8, 5, 4, 1.5);
        ctx.fill();

        // Kopf
        const headGrad = ctx.createLinearGradient(-6, -18, 6, -6);
        headGrad.addColorStop(0, '#66bb6a');
        headGrad.addColorStop(1, '#2e7d32');
        ctx.fillStyle = headGrad;
        ctx.beginPath();
        ctx.roundRect(-6.5, -18.5, 13, 12.5, 3.5);
        ctx.fill();

        // Augen & Mund
        ctx.fillStyle = '#111111';
        ctx.fillRect(-4.5, -14.5, 3, 2.5);
        ctx.fillRect(1.5, -14.5, 3, 2.5);
        ctx.fillStyle = '#1b5e20';
        ctx.fillRect(-2.5, -10.5, 5, 2);
    }

    draw(ctx) {
        const now = Date.now();
        const isGolemRaging = (this.type === 'golem' && this.hp <= this.maxHp * 0.5);
        const stride = Math.sin(this.animTimer * 0.45);
        const bounce = Math.sin(this.animTimer * 0.35) * 3;

        ctx.save();
        ctx.translate(this.x, this.y);

        // Bodenschatten bleibt stabil auf dem Weg
        this.drawGroundShadow(ctx);

        // Körper wippt im Laufrhythmus
        ctx.save();
        ctx.translate(0, bounce);

        if (this.type === 'shielded') {
            this.drawShielded(ctx, stride, now);
        } else if (this.type === 'pig') {
            this.drawPig(ctx, stride);
        } else if (this.type === 'skeleton') {
            this.drawSkeleton(ctx, stride);
        } else if (this.type === 'creeper') {
            this.drawCreeperBody(ctx, 1, stride);
        } else if (this.type === 'minicreeper') {
            this.drawCreeperBody(ctx, 0.62, stride);
        } else if (this.type === 'spider') {
            this.drawSpider(ctx, stride);
        } else if (this.type === 'golem') {
            this.drawGolem(ctx, stride, isGolemRaging);
        } else if (this.type === 'boss') {
            this.drawBoss(ctx, now);
        } else {
            this.drawZombie(ctx, stride);
        }

        // Dezenter Eis-Schimmer bei Slow-Effekt
        if (this.currentSlow > 0) {
            ctx.fillStyle = 'rgba(125, 211, 252, 0.24)';
            ctx.beginPath();
            ctx.arc(0, -2, this.size * 0.48, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
        ctx.restore();

        // Wut-Aura & Buff-Radius des Iron Golem
        if (isGolemRaging) {
            ctx.save();
            const buffRadius = 100;
            const auraPulse = buffRadius + Math.sin(now * 0.015) * 4;

            ctx.fillStyle = 'rgba(255, 0, 0, 0.09)';
            ctx.beginPath();
            ctx.arc(this.x, this.y, auraPulse, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = 'rgba(255, 60, 60, 0.65)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(this.x, this.y, auraPulse, 0, Math.PI * 2);
            ctx.stroke();

            ctx.restore();
        }

        // Laser-Trefferpunkt
        if (this.isLasered) {
            ctx.save();
            const pulse = 5 + Math.sin(now * 0.03) * 2;
            const glow = ctx.createRadialGradient(this.x, this.y, 1, this.x, this.y, pulse + 5);
            glow.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
            glow.addColorStop(0.5, 'rgba(0, 229, 255, 0.65)');
            glow.addColorStop(1, 'rgba(0, 229, 255, 0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(this.x, this.y, pulse + 5, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
            this.isLasered = false;
        }

        // Lebensbalken über dem Gegner
        const hpPercent = Math.max(0, this.hp / this.maxHp);
        const barWidth = this.type === 'boss' ? 48 : 24;
        const barHeight = this.type === 'boss' ? 6 : 4.5;
        const barX = this.x - barWidth / 2;
        const barY = this.y - (this.size / 2 + 12);

        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.beginPath();
        ctx.roundRect(barX, barY, barWidth, barHeight, 2);
        ctx.fill();

        if (hpPercent > 0) {
            ctx.fillStyle = this.type === 'boss'
                ? '#e040fb'
                : (this.type === 'shielded' ? '#00e5ff' : '#22c55e');
            ctx.beginPath();
            ctx.roundRect(barX, barY, barWidth * hpPercent, barHeight, 2);
            ctx.fill();
        }
        ctx.restore();
    }
}