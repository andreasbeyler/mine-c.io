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
            this.laserResistance = 0.8;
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
            this.maxHp = 90 + (wave * 35);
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

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        const bounce = Math.sin(this.animTimer * 0.35) * 3;
        ctx.translate(0, bounce);

        ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
        ctx.shadowBlur = 6;
        ctx.shadowOffsetY = 4;

        const isGolemRaging = (this.type === 'golem' && this.hp <= this.maxHp * 0.5);

        if (this.type === 'shielded') {
            const time = Date.now() * 0.005;
            const pulseAlpha = 0.5 + Math.sin(time) * 0.3;

            ctx.shadowColor = 'transparent';
            ctx.fillStyle = '#111111';
            ctx.fillRect(-5, 7, 3, 4);
            ctx.fillRect(2, 7, 3, 4);

            ctx.fillStyle = '#263238'; ctx.fillRect(-7, -7, 14, 14);
            ctx.fillStyle = '#455a64'; ctx.fillRect(-5, -5, 10, 10);

            ctx.fillStyle = '#000000'; ctx.fillRect(-4, -3, 8, 3);
            ctx.fillStyle = '#00ffff'; ctx.fillRect(-3, -2, 6, 1);

            ctx.fillStyle = '#263238'; ctx.fillRect(5, -2, 5, 4);
            ctx.fillStyle = '#795548'; ctx.fillRect(9, -2, 2, 4);
            ctx.shadowColor = '#00ffff'; ctx.shadowBlur = 8;
            ctx.fillStyle = `rgba(0, 255, 255, ${pulseAlpha})`; ctx.fillRect(8, -14, 4, 12);
            ctx.fillStyle = '#ffffff'; ctx.fillRect(9, -14, 2, 12);
            ctx.shadowColor = 'transparent';

            ctx.fillStyle = '#263238'; ctx.fillRect(-10, -2, 5, 4);
            ctx.fillStyle = '#37474f';
            ctx.fillRect(-14, -6, 8, 10);
            ctx.fillRect(-12, 4, 4, 2);
            ctx.fillRect(-11, 6, 2, 2);

            ctx.shadowColor = '#00ffff'; ctx.shadowBlur = 5;
            const crossAlpha = Math.min(1, pulseAlpha + 0.2);
            ctx.fillStyle = `rgba(0, 255, 255, ${crossAlpha})`;
            ctx.fillRect(-11, -4, 2, 6);
            ctx.fillRect(-13, -2, 6, 2);
            ctx.shadowColor = 'transparent';
        } else if (this.type === 'pig') {
            ctx.shadowColor = 'transparent';
            ctx.fillStyle = '#D81B60';
            ctx.fillRect(-6, 6, 3, 4);
            ctx.fillRect(4, 6, 3, 4);
            ctx.fillStyle = '#F48FB1';
            ctx.fillRect(-10, -4, 16, 10);
            ctx.fillStyle = '#F06292';
            ctx.fillRect(-10, 6, 3, 5);
            ctx.fillRect(1, 6, 3, 5);
            ctx.fillStyle = '#F48FB1';
            ctx.fillRect(4, -6, 8, 8);
            ctx.fillStyle = '#E91E63';
            ctx.fillRect(12, -3, 3, 4);
            ctx.fillStyle = '#C2185B';
            ctx.fillRect(13, -2, 2, 2);
            ctx.fillStyle = '#111111';
            ctx.fillRect(8, -4, 2, 2);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(7, -4, 1, 2);
        } else if (this.type === 'skeleton') {
            ctx.fillStyle = '#e0e0e0'; ctx.fillRect(-7, -18, 14, 12);
            ctx.shadowColor = 'transparent';
            ctx.fillStyle = '#111111';
            ctx.fillRect(-5, -15, 3, 3);
            ctx.fillRect(2, -15, 3, 3);
            ctx.fillRect(-2, -11, 4, 3);
            ctx.fillStyle = '#dcdcdc'; ctx.fillRect(-4, -6, 8, 14);
            ctx.fillStyle = '#222222';
            ctx.fillRect(-4, -3, 8, 2);
            ctx.fillRect(-4, 1, 8, 2);
            ctx.fillRect(-4, 5, 8, 2);
            ctx.fillStyle = '#dcdcdc';
            ctx.fillRect(-9, -6, 4, 12);
            ctx.fillRect(5, -6, 4, 12);
            ctx.fillStyle = '#a9a9a9';
            ctx.fillRect(-4, 8, 3, 8);
            ctx.fillRect(1, 8, 3, 8);
        } else if (this.type === 'creeper') {
            ctx.fillStyle = '#2e7d32'; ctx.fillRect(-10, -8, 20, 16);
            ctx.shadowColor = 'transparent';
            ctx.fillStyle = '#388e3c'; ctx.fillRect(-10, -20, 20, 12);
            ctx.fillStyle = '#000000'; ctx.fillRect(-7, -16, 3, 3); ctx.fillStyle = '#000000'; ctx.fillRect(4, -16, 3, 3);
            ctx.fillStyle = '#000000'; ctx.fillRect(-2, -12, 4, 5); ctx.fillStyle = '#000000'; ctx.fillRect(-6, -7, 3, 4); ctx.fillStyle = '#000000'; ctx.fillRect(3, -7, 3, 4);
            ctx.fillStyle = '#1b5e20'; ctx.fillRect(-8, 8, 16, 6);
        } else if (this.type === 'minicreeper') {
            ctx.fillStyle = '#2e7d32'; ctx.fillRect(-6, -5, 12, 10);
            ctx.shadowColor = 'transparent';
            ctx.fillStyle = '#388e3c'; ctx.fillRect(-6, -12, 12, 8);
            ctx.fillStyle = '#000000'; ctx.fillRect(-4, -10, 2, 2); ctx.fillStyle = '#000000'; ctx.fillRect(2, -10, 2, 2);
            ctx.fillStyle = '#000000'; ctx.fillRect(-1, -7, 2, 3);
        } else if (this.type === 'spider') {
            ctx.fillStyle = '#212121'; ctx.fillRect(-10, -6, 20, 12);
            ctx.shadowColor = 'transparent';
            ctx.fillStyle = '#111111'; ctx.fillRect(-6, -10, 12, 8);
            ctx.fillStyle = '#ff0000'; ctx.fillRect(-4, -8, 2, 2); ctx.fillStyle = '#ff0000'; ctx.fillRect(2, -8, 2, 2);
            ctx.fillStyle = '#1a1a1a'; ctx.fillRect(-12, -4, 24, 2); ctx.fillRect(-12, 2, 24, 2);
        } else if (this.type === 'golem') {
            ctx.fillStyle = isGolemRaging ? '#d32f2f' : '#9e9e9e';
            ctx.fillRect(-14, -14, 28, 28);
            ctx.shadowColor = 'transparent';
            ctx.fillStyle = isGolemRaging ? '#ff5252' : '#757575';
            ctx.fillRect(-10, -10, 20, 20);
            ctx.fillStyle = isGolemRaging ? '#ffffff' : '#d32f2f'; ctx.fillRect(-2, -2, 4, 4);
            ctx.fillStyle = isGolemRaging ? '#ffeb3b' : '#212121'; ctx.fillRect(-8, -8, 4, 4); ctx.fillRect(4, -8, 4, 4);
        } else if (this.type === 'boss') {
            ctx.fillStyle = '#111111'; ctx.fillRect(-16, -12, 32, 24);
            ctx.shadowColor = 'transparent';
            ctx.fillStyle = '#555555'; ctx.fillRect(-14, -10, 28, 20);
            const headBob = Math.sin(Date.now() * 0.015) * 4;
            ctx.fillStyle = '#333333'; ctx.fillRect(-18, -24 + headBob, 10, 10); ctx.fillRect(-6, -28 + headBob, 12, 12); ctx.fillRect(8, -24 + headBob, 10, 10);
            ctx.fillStyle = '#ffcc00'; ctx.fillRect(-16, -22 + headBob, 6, 4); ctx.fillRect(10, -22 + headBob, 6, 4);
            ctx.fillStyle = '#ff1744'; ctx.fillRect(-15, -21 + headBob, 3, 3); ctx.fillStyle = '#ff1744'; ctx.fillRect(-3, -24 + headBob, 4, 4); ctx.fillStyle = '#ff1744'; ctx.fillRect(10, -21 + headBob, 3, 3);
        } else {
            ctx.fillStyle = '#388E3C'; ctx.fillRect(-6, -18, 12, 12);
            ctx.shadowColor = 'transparent';
            ctx.fillStyle = '#111111';
            ctx.fillRect(-5, -14, 3, 3);
            ctx.fillRect(2, -14, 3, 3);
            ctx.fillStyle = '#1B5E20';
            ctx.fillRect(-2, -10, 4, 2);
            ctx.fillStyle = '#1976D2';
            ctx.fillRect(-10, -6, 4, 4);
            ctx.fillRect(6, -6, 4, 4);
            ctx.fillStyle = '#388E3C';
            ctx.fillRect(-10, -2, 4, 6);
            ctx.fillRect(6, -2, 4, 6);
            ctx.fillStyle = '#1976D2'; ctx.fillRect(-6, -6, 12, 12);
            ctx.fillStyle = '#283593'; ctx.fillRect(-6, 6, 12, 6);
            ctx.fillStyle = '#424242';
            ctx.fillRect(-6, 10, 4, 2);
            ctx.fillRect(2, 10, 4, 2);
        }

        ctx.restore();

        if (isGolemRaging) {
            ctx.save();
            const buffRadius = 100;
            const auraPulse = buffRadius + Math.sin(Date.now() * 0.015) * 4;

            ctx.fillStyle = 'rgba(255, 0, 0, 0.1)';
            ctx.beginPath();
            ctx.arc(this.x, this.y, auraPulse, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = 'rgba(255, 0, 0, 0.6)';
            ctx.lineWidth = 2;
            ctx.shadowColor = '#ff0000';
            ctx.shadowBlur = 12;
            ctx.stroke();

            ctx.restore();
        }

        if (this.isLasered) {
            ctx.save();
            const pulse = 5 + Math.sin(Date.now() * 0.03) * 2;
            ctx.fillStyle = 'rgba(0, 255, 255, 0.65)';
            ctx.shadowColor = '#00ffff';
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(this.x, this.y, pulse, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#ffffff';
            ctx.shadowBlur = 4;
            ctx.beginPath();
            ctx.arc(this.x, this.y, 2.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
            this.isLasered = false;
        }

        const hpPercent = Math.max(0, this.hp / this.maxHp);
        const barWidth = this.type === 'boss' ? 48 : 24;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(this.x - barWidth / 2, this.y - (this.size / 2 + 10), barWidth, 5);
        ctx.fillStyle = this.type === 'boss' ? '#d500f9' : (this.type === 'shielded' ? '#00ffff' : '#00ff00');
        ctx.fillRect(this.x - barWidth / 2, this.y - (this.size / 2 + 10), barWidth * hpPercent, 5);
    }
}