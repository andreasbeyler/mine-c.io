import { GAME_CONFIG } from '../config.js';
import { gameState } from '../state.js';
import { soundFX } from '../audio/SoundFX.js';
import { Projectile } from './Projectile.js';
import { SmokeParticle } from './Particles.js';

export class Tower {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.level = 1;
        this.attackCooldown = 0;
        this.currentLaserTarget = null;
        this.laserDurationOnTarget = 0;
        this.currentAimTarget = null;
        this.rotationAngle = 0;
        this.recoilTimer = 0;
        this.slowCrystalAngle = 0;
        this.hasSlowTarget = false;

        if (type === 'fire') {
            this.baseRange = GAME_CONFIG.towerRanges.fire;
            this.baseDamage = 65;
            this.cooldownMax = 100;
            this.cost = GAME_CONFIG.towerCosts.fire;
        } else if (type === 'laser') {
            this.baseRange = GAME_CONFIG.towerRanges.laser;
            this.baseMinDamage = 0.225;
            this.baseMaxDamage = 1.5;
            this.baseDamage = 0.225;
            this.cost = GAME_CONFIG.towerCosts.laser;
        } else if (type === 'slow') {
            this.baseRange = GAME_CONFIG.towerRanges.slow;
            this.baseDamage = 2;
            this.cooldownMax = 50;
            this.cost = GAME_CONFIG.towerCosts.slow;
        } else {
            this.baseRange = GAME_CONFIG.towerRanges.basic;
            this.baseDamage = 18;
            this.cooldownMax = 44;
            this.cost = GAME_CONFIG.towerCosts.basic;
        }

        this.totalSpent = this.cost;
        this.updateStats();
    }

    updateStats() {
        const multiplier = 1 + (this.level - 1) * 0.3;
        const rangeMultiplier = 1 + (this.level - 1) * 0.15;

        if (this.type === 'laser') {
            this.minDamage = +(this.baseMinDamage * multiplier).toFixed(2);
            this.maxDamage = +(this.baseMaxDamage * multiplier).toFixed(2);
            this.damage = this.minDamage;
        } else {
            this.damage = +(this.baseDamage * multiplier).toFixed(1);
        }

        this.range = Math.round(this.baseRange * rangeMultiplier);

        if (this.type === 'slow') {
            const slowPercentages = [0.30, 0.40, 0.50];
            this.slowEffect = slowPercentages[this.level - 1] || 0.50;
        }

        if (this.type === 'fire') {
            this.upgradeCost = this.level === 1 ? 150 : (this.level === 2 ? 200 : 0);
        } else if (this.type === 'laser') {
            this.upgradeCost = this.level === 1 ? 130 : (this.level === 2 ? 170 : 0);
        } else if (this.type === 'slow') {
            this.upgradeCost = this.level === 1 ? 90 : (this.level === 2 ? 120 : 0);
        } else {
            this.upgradeCost = this.level === 1 ? 75 : (this.level === 2 ? 100 : 0);
        }
    }

    upgrade(onUpdated) {
        if (this.level < 3 && gameState.coins >= this.upgradeCost) {
            soundFX.coin();
            gameState.coins -= this.upgradeCost;
            this.totalSpent += this.upgradeCost;
            this.level++;
            this.updateStats();
            if (onUpdated) onUpdated();
        }
    }

    sell() {
        soundFX.coin();
        const refund = Math.round(this.totalSpent * 0.5);
        gameState.coins += refund;
    }

    update() {
        const { tileSize, headerHeight } = GAME_CONFIG;
        if (this.recoilTimer > 0) this.recoilTimer--;

        const cx = this.x * tileSize + tileSize / 2;
        const cy = this.y * tileSize + headerHeight + tileSize / 2;

        let targetForAiming = null;
        let minDistForAim = Infinity;
        for (const enemy of gameState.enemies) {
            const dist = Math.hypot(enemy.x - cx, enemy.y - cy);
            if (dist <= this.range && dist < minDistForAim) {
                minDistForAim = dist;
                targetForAiming = enemy;
            }
        }

        if (targetForAiming && this.type !== 'slow') {
            this.currentAimTarget = targetForAiming;
            const targetAngle = Math.atan2(targetForAiming.y - cy, targetForAiming.x - cx);
            let angleDiff = targetAngle - this.rotationAngle;
            while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
            while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
            this.rotationAngle += angleDiff * 0.2;
        }

        if (this.type === 'laser') {
            let newLaserTarget = null;
            let strongestEnemy = null;
            let maxHpFound = -1;

            for (const enemy of gameState.enemies) {
                const dist = Math.hypot(enemy.x - cx, enemy.y - cy);
                if (dist <= this.range && enemy.maxHp > maxHpFound) {
                    maxHpFound = enemy.maxHp;
                    strongestEnemy = enemy;
                }
            }
            newLaserTarget = strongestEnemy;

            if (this.currentLaserTarget && this.currentLaserTarget === newLaserTarget && this.currentLaserTarget.hp > 0) {
                this.laserDurationOnTarget++;
                const rampProgress = Math.min(1, this.laserDurationOnTarget / 120);
                this.damage = +(this.minDamage + (this.maxDamage - this.minDamage) * rampProgress).toFixed(2);
            } else {
                this.currentLaserTarget = newLaserTarget;
                this.laserDurationOnTarget = 0;
                this.damage = this.minDamage;
            }

            if (this.currentLaserTarget) {
                const dist = Math.hypot(this.currentLaserTarget.x - cx, this.currentLaserTarget.y - cy);
                if (this.currentLaserTarget.hp <= 0 || dist > this.range) {
                    this.currentLaserTarget = null;
                    this.damage = this.minDamage;
                } else {
                    const laserMultiplier = (this.currentLaserTarget.type === 'skeleton' || this.currentLaserTarget.type === 'creeper') ? 1.6 : 1.0;
                    let dmgDealt = this.damage * laserMultiplier;

                    if (this.currentLaserTarget.laserResistance > 0) {
                        dmgDealt *= (1 - this.currentLaserTarget.laserResistance);
                    }

                    if (this.currentLaserTarget.type === 'boss') {
                        dmgDealt *= 0.6;
                    }

                    this.currentLaserTarget.hp -= dmgDealt;
                    this.currentLaserTarget.isLasered = true;
                    this.currentAimTarget = this.currentLaserTarget;
                    soundFX.laser();
                }
            }
        } else if (this.type === 'slow') {
            if (this.attackCooldown > 0) this.attackCooldown--;

            let foundTarget = false;
            for (const enemy of gameState.enemies) {
                const dist = Math.hypot(enemy.x - cx, enemy.y - cy);
                if (dist <= this.range) {
                    if (this.slowEffect > enemy.currentSlow) {
                        enemy.currentSlow = this.slowEffect;
                    }
                    foundTarget = true;
                }
            }

            this.hasSlowTarget = foundTarget;
            if (this.hasSlowTarget) {
                this.slowCrystalAngle += 0.04 * gameState.gameSpeed;
            }

            if (this.attackCooldown === 0 && targetForAiming) {
                soundFX.slow();
                gameState.projectiles.push(new Projectile(cx, cy, targetForAiming, this.damage, 'slow'));
                this.attackCooldown = this.cooldownMax;
                this.recoilTimer = 6;
            }
        } else {
            if (this.attackCooldown > 0) this.attackCooldown--;
            if (this.attackCooldown === 0 && targetForAiming) {
                const pType = (this.type === 'fire') ? 'fire' : 'normal';
                const spawnY = (this.type === 'fire') ? cy - 7.5 : cy;

                if (this.type === 'fire') {
                    soundFX.fire();
                } else {
                    soundFX.shoot();
                    const angle = Math.atan2(targetForAiming.y - cy, targetForAiming.x - cx);
                    gameState.smokeParticles.push(new SmokeParticle(cx, cy, angle));
                }

                gameState.projectiles.push(new Projectile(cx, spawnY, targetForAiming, this.damage, pType));
                this.attackCooldown = this.cooldownMax;
                this.recoilTimer = 8;
            }
        }
    }

    drawGroundRing(ctx, cx, cy, rx = 15, ry = 5.5) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 12, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawCannonTurret(ctx, cx, cy, recoilOffset) {
        this.drawGroundRing(ctx, cx, cy + 1, 16, 6);

        const baseGrad = ctx.createLinearGradient(cx - 14, cy + 2, cx + 14, cy + 12);
        baseGrad.addColorStop(0, '#9e9e9e');
        baseGrad.addColorStop(0.5, '#616161');
        baseGrad.addColorStop(1, '#37474f');
        ctx.fillStyle = baseGrad;
        ctx.beginPath();
        ctx.roundRect(cx - 14.5, cy + 2, 29, 10.5, [2, 2, 5, 5]);
        ctx.fill();

        ctx.strokeStyle = 'rgba(30, 35, 40, 0.65)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy + 2.5); ctx.lineTo(cx - 8, cy + 12);
        ctx.moveTo(cx, cy + 2.5); ctx.lineTo(cx, cy + 12);
        ctx.moveTo(cx + 8, cy + 2.5); ctx.lineTo(cx + 8, cy + 12);
        ctx.stroke();

        ctx.fillStyle = '#263238';
        ctx.beginPath();
        ctx.roundRect(cx - 15, cy - 0.5, 30, 3.5, 1.5);
        ctx.fill();

        const domeGrad = ctx.createRadialGradient(cx - 4, cy - 9, 2, cx, cy - 2, 15);
        domeGrad.addColorStop(0, '#cfd8dc');
        domeGrad.addColorStop(0.55, '#78909c');
        domeGrad.addColorStop(1, '#455a64');
        ctx.fillStyle = domeGrad;
        ctx.beginPath();
        ctx.arc(cx, cy - 0.5, 13.5, Math.PI, 0, false);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(38, 50, 56, 0.55)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(cx, cy - 0.5, 13.3, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();

        ctx.fillStyle = '#c62828';
        ctx.beginPath();
        ctx.roundRect(cx - 5, cy - 8.5, 4, 4.5, 1);
        ctx.fill();
        ctx.fillStyle = '#ef5350';
        ctx.fillRect(cx - 4.3, cy - 7.8, 1.6, 1.6);

        ctx.save();
        ctx.translate(cx, cy - 6.5);
        ctx.rotate(this.rotationAngle);

        ctx.fillStyle = '#263238';
        ctx.beginPath();
        ctx.roundRect(-2, -3, 6, 6, 2);
        ctx.fill();

        ctx.fillStyle = '#1c2428';
        ctx.beginPath();
        ctx.roundRect(2 + recoilOffset, -2, 15.5, 4, 1.5);
        ctx.fill();

        ctx.fillStyle = '#607d8b';
        ctx.fillRect(3 + recoilOffset, -1.5, 13, 1);

        if (this.recoilTimer > 3) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.beginPath();
            ctx.arc(19, -1.5, 4.2, 0, Math.PI * 2);
            ctx.arc(22, 0.5, 3.4, 0, Math.PI * 2);
            ctx.arc(18.5, 2, 3.2, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#ffeb3b';
            ctx.beginPath();
            ctx.arc(17.5, 0, 2.3, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    drawMageTower(ctx, cx, cy, angle, bob, now) {
        this.drawGroundRing(ctx, cx, cy + 1, 14.5, 5.5);

        const beamPulse = 0.45 + Math.sin(now * 0.008) * 0.2;
        const beamGrad = ctx.createLinearGradient(cx, cy - 26 + bob, cx, cy - 6);
        beamGrad.addColorStop(0, `rgba(125, 211, 252, ${beamPulse})`);
        beamGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = beamGrad;
        ctx.fillRect(cx - 2.2, cy - 26 + bob, 4.4, 18);

        const stoneGrad = ctx.createLinearGradient(cx - 11, cy - 12, cx + 11, cy + 12);
        stoneGrad.addColorStop(0, '#5c554c');
        stoneGrad.addColorStop(0.5, '#46413a');
        stoneGrad.addColorStop(1, '#2c2925');
        ctx.fillStyle = stoneGrad;
        ctx.beginPath();
        ctx.moveTo(cx - 12, cy + 12);
        ctx.lineTo(cx - 9, cy - 10);
        ctx.lineTo(cx + 9, cy - 10);
        ctx.lineTo(cx + 12, cy + 12);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#8d6e3f';
        ctx.beginPath();
        ctx.roundRect(cx - 7.5, cy - 2, 15, 6.5, 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(25, 23, 20, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx - 9.5, cy - 5); ctx.lineTo(cx + 9.5, cy - 5);
        ctx.moveTo(cx - 11, cy + 6); ctx.lineTo(cx + 11, cy + 6);
        ctx.stroke();

        ctx.fillStyle = '#4caf50';
        ctx.beginPath();
        ctx.roundRect(cx - 12.5, cy - 3, 4.2, 11, 2);
        ctx.fill();

        ctx.beginPath();
        ctx.roundRect(cx + 8.3, cy - 1, 4.2, 10, 2);
        ctx.fill();

        ctx.fillStyle = '#2e7d32';
        ctx.beginPath();
        ctx.arc(cx - 10.5, cy + 1, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx - 10, cy + 5.5, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx + 10.2, cy + 2.5, 2.3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#3e3a34';
        ctx.beginPath();
        ctx.roundRect(cx - 11.5, cy - 13.5, 23, 4.5, 2);
        ctx.fill();

        ctx.fillStyle = '#686157';
        ctx.fillRect(cx - 11, cy - 15.5, 4, 2.5);
        ctx.fillRect(cx - 2, cy - 15.5, 4, 2.5);
        ctx.fillRect(cx + 7, cy - 15.5, 4, 2.5);

        ctx.strokeStyle = '#575046';
        ctx.lineWidth = 3.6;
        ctx.lineCap = 'round';

        ctx.beginPath();
        ctx.moveTo(cx - 9.5, cy - 15);
        ctx.quadraticCurveTo(cx - 13, cy - 23, cx - 5.5, cy - 26);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(cx + 9.5, cy - 15);
        ctx.quadraticCurveTo(cx + 13, cy - 23, cx + 5.5, cy - 26);
        ctx.stroke();

        ctx.save();
        ctx.translate(cx, cy - 19.5 + bob);

        const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 9.5);
        glow.addColorStop(0, 'rgba(224, 242, 254, 0.95)');
        glow.addColorStop(0.55, 'rgba(56, 189, 248, 0.45)');
        glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
        ctx.fill();

        const spinWidth = Math.max(2, Math.abs(Math.cos(angle)) * 5.8);
        const height = 7.2;
        const gemGrad = ctx.createLinearGradient(-spinWidth, -height, spinWidth, height);
        gemGrad.addColorStop(0, '#ffffff');
        gemGrad.addColorStop(0.5, '#7dd3fc');
        gemGrad.addColorStop(1, '#0284c7');

        ctx.fillStyle = gemGrad;
        ctx.beginPath();
        ctx.moveTo(0, -height);
        ctx.lineTo(spinWidth, 0);
        ctx.lineTo(0, height);
        ctx.lineTo(-spinWidth, 0);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    }

    drawLaserTower(ctx, cx, cy, now) {
        this.drawGroundRing(ctx, cx, cy + 1, 14.5, 5.5);

        const isFiring = !!(this.currentLaserTarget && this.currentLaserTarget.hp > 0);
        const chargeBoost = isFiring
            ? Math.min(1, this.damage / Math.max(0.01, this.maxDamage))
            : 0.25 + Math.sin(now * 0.008) * 0.15;

        const upBeamGrad = ctx.createLinearGradient(cx, cy - 28, cx, cy - 11);
        upBeamGrad.addColorStop(0, `rgba(255, 82, 82, ${0.5 + chargeBoost * 0.45})`);
        upBeamGrad.addColorStop(1, 'rgba(255, 61, 0, 0)');
        ctx.fillStyle = upBeamGrad;
        ctx.fillRect(cx - 2.2, cy - 28, 4.4, 17);

        const baseGrad = ctx.createLinearGradient(cx - 12, cy + 3, cx + 12, cy + 12);
        baseGrad.addColorStop(0, '#795548');
        baseGrad.addColorStop(1, '#2b1e20');
        ctx.fillStyle = baseGrad;
        ctx.beginPath();
        ctx.roundRect(cx - 12, cy + 3, 24, 9, [2, 2, 4, 4]);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 138, 101, 0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - 11.5, cy + 3.5, 23, 8);

        ctx.fillStyle = '#ff3d00';
        ctx.fillRect(cx - 2.5, cy + 4.5, 5, 6);
        ctx.fillStyle = '#ffeb3b';
        ctx.fillRect(cx - 1, cy + 5.5, 2, 4);

        const shaftGrad = ctx.createLinearGradient(cx - 9, cy - 9, cx + 9, cy + 3);
        shaftGrad.addColorStop(0, '#8d6e63');
        shaftGrad.addColorStop(0.55, '#4e342e');
        shaftGrad.addColorStop(1, '#261a1c');
        ctx.fillStyle = shaftGrad;
        ctx.beginPath();
        ctx.moveTo(cx - 9.5, cy + 3);
        ctx.lineTo(cx - 7, cy - 9);
        ctx.lineTo(cx + 7, cy - 9);
        ctx.lineTo(cx + 9.5, cy + 3);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 171, 145, 0.3)';
        ctx.lineWidth = 1;
        ctx.stroke();

        const slitGlow = 0.75 + Math.sin(now * 0.014) * 0.25;
        ctx.fillStyle = `rgba(255, 61, 0, ${slitGlow})`;
        ctx.fillRect(cx - 1.6, cy - 8, 3.2, 10);
        ctx.fillStyle = '#fff3e0';
        ctx.fillRect(cx - 0.6, cy - 7, 1.2, 8);

        ctx.fillStyle = '#455a64';
        ctx.fillRect(cx - 11.5, cy - 6, 2.8, 3.5);
        ctx.fillRect(cx + 8.7, cy - 6, 2.8, 3.5);
        ctx.fillStyle = '#ff5252';
        ctx.fillRect(cx - 12, cy - 5.2, 1.4, 2);
        ctx.fillRect(cx + 10.6, cy - 5.2, 1.4, 2);

        ctx.fillStyle = '#455a64';
        ctx.beginPath();
        ctx.roundRect(cx - 5, cy - 12.2, 10, 3.4, 1.5);
        ctx.fill();

        ctx.fillStyle = isFiring ? '#ffeb3b' : '#ff5252';
        ctx.beginPath();
        ctx.arc(cx, cy - 10.8, 1.6 + chargeBoost * 0.45, 0, Math.PI * 2);
        ctx.fill();
    }

    drawArcherTower(ctx, cx, cy, recoilOffset, now) {
        this.drawGroundRing(ctx, cx, cy + 1, 15.5, 5.8);

        // Steinsockel unter den Holzpfosten
        ctx.fillStyle = '#546e7a';
        ctx.fillRect(cx - 11.5, cy + 8.5, 4.5, 3.5);
        ctx.fillRect(cx + 7, cy + 8.5, 4.5, 3.5);

        // Zickzack-Holztreppe & Querstreben zwischen den Pfosten
        ctx.strokeStyle = '#8d6e63';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy + 9);
        ctx.lineTo(cx + 8, cy + 3.5);
        ctx.lineTo(cx - 8, cy - 2);
        ctx.stroke();

        // Vier tragende Holzpfosten mit etwas wärmerem Holzton für besseren Kontrast auf Grün
        ctx.fillStyle = '#4e342e';
        ctx.fillRect(cx - 7.5, cy - 3, 2.5, 11.5);
        ctx.fillRect(cx + 5, cy - 3, 2.5, 11.5);

        ctx.fillStyle = '#6d4c41';
        ctx.fillRect(cx - 10.5, cy - 3, 3, 12);
        ctx.fillRect(cx + 7.5, cy - 3, 3, 12);

        // Mittlere Querstrebe
        ctx.fillStyle = '#795548';
        ctx.fillRect(cx - 10.5, cy + 2.5, 21, 2);

        // Umlaufender Balkon / Plattform mit Geländer
        ctx.fillStyle = '#795548';
        ctx.beginPath();
        ctx.roundRect(cx - 14.5, cy - 4.5, 29, 2.8, 1);
        ctx.fill();

        // Geländerpfosten & Handlauf
        ctx.strokeStyle = '#a1887f';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx - 14, cy - 7.2);
        ctx.lineTo(cx + 14, cy - 7.2);
        ctx.stroke();

        ctx.fillStyle = '#6d4c41';
        for (let gx = -13.5; gx <= 13.5; gx += 4.5) {
            ctx.fillRect(cx + gx - 0.6, cy - 7.2, 1.2, 3);
        }

        // Beleuchtete Aussichtskabine oben
        const cabinGlow = 0.85 + Math.sin(now * 0.01) * 0.15;
        ctx.fillStyle = `rgba(255, 224, 130, ${cabinGlow})`;
        ctx.fillRect(cx - 9.5, cy - 12.5, 19, 8);

        // Holzrahmen & Fensterstreben der Kabine
        ctx.fillStyle = '#6d4c41';
        ctx.fillRect(cx - 10.5, cy - 13, 2.2, 8.5);
        ctx.fillRect(cx + 8.3, cy - 13, 2.2, 8.5);
        ctx.fillRect(cx - 3.5, cy - 13, 1.5, 8.5);
        ctx.fillRect(cx + 2, cy - 13, 1.5, 8.5);

        // Gestuftes graues Schieferdach
        ctx.fillStyle = '#546e7a';
        ctx.beginPath();
        ctx.moveTo(cx - 13.5, cy - 12.5);
        ctx.lineTo(cx + 13.5, cy - 12.5);
        ctx.lineTo(cx + 10.5, cy - 15.2);
        ctx.lineTo(cx - 10.5, cy - 15.2);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#78909c';
        ctx.beginPath();
        ctx.moveTo(cx - 9.5, cy - 15.2);
        ctx.lineTo(cx + 9.5, cy - 15.2);
        ctx.lineTo(cx + 6.5, cy - 17.5);
        ctx.lineTo(cx - 6.5, cy - 17.5);
        ctx.closePath();
        ctx.fill();

        // Kleiner Schornstein & Antenne auf dem Dach
        ctx.fillStyle = '#455a64';
        ctx.fillRect(cx + 3.5, cy - 19.5, 2.2, 2.5);
        ctx.fillRect(cx - 4.5, cy - 20.5, 1, 3.5);

        // Drehbarer Bogen / Balliste auf Höhe der Aussichtsplattform
        ctx.save();
        ctx.translate(cx, cy - 7.5);
        ctx.rotate(this.rotationAngle);

        // Holzschaft / Führung
        ctx.fillStyle = '#4e342e';
        ctx.fillRect(-3 + recoilOffset, -1.1, 11.5, 2.2);

        // Filigrane geschwungene Bogenarme (oberer und unterer Wurfarm)
        ctx.strokeStyle = '#efebe9';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';

        ctx.beginPath();
        ctx.moveTo(4 + recoilOffset, -1);
        ctx.quadraticCurveTo(6.5 + recoilOffset, -4.5, 2 + recoilOffset, -6.5);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(4 + recoilOffset, 1);
        ctx.quadraticCurveTo(6.5 + recoilOffset, 4.5, 2 + recoilOffset, 6.5);
        ctx.stroke();

        // Feine Sehne zwischen den Wurfarm-Spitzen
        const stringPull = this.recoilTimer <= 3 ? 0.5 : 2.5;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(2 + recoilOffset, -6.5);
        ctx.lineTo(stringPull + recoilOffset, 0);
        ctx.lineTo(2 + recoilOffset, 6.5);
        ctx.stroke();

        // Feuerpfeil auf der Sehne (solange nicht gerade abgeschossen)
        if (this.recoilTimer <= 3) {
            ctx.fillStyle = '#a1887f';
            ctx.fillRect(1, -0.7, 10, 1.4);

            ctx.fillStyle = '#ff5722';
            ctx.beginPath();
            ctx.arc(11.5, 0, 2.3, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#ffeb3b';
            ctx.beginPath();
            ctx.arc(11.8, 0, 1.2, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }

    draw(ctx) {
        const { tileSize, headerHeight } = GAME_CONFIG;
        const px = this.x * tileSize;
        const py = this.y * tileSize + headerHeight;
        const cx = px + tileSize / 2;
        const cy = py + tileSize / 2;
        const now = Date.now();

        if (this.type === 'slow') {
            if (gameState.selectedTower === this) {
                ctx.save();
                ctx.beginPath();
                ctx.arc(cx, cy, this.range, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(144, 202, 249, 0.2)';
                ctx.fill();
                ctx.lineWidth = 1.6;
                ctx.strokeStyle = 'rgba(144, 202, 249, 0.85)';
                ctx.stroke();
                ctx.restore();
            } else if (this.hasSlowTarget) {
                ctx.save();
                ctx.beginPath();
                ctx.arc(cx, cy, this.range, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(144, 202, 249, 0.1)';
                ctx.fill();

                const headAngle = this.slowCrystalAngle;
                ctx.beginPath();
                ctx.arc(cx, cy, this.range, headAngle - Math.PI, headAngle);
                ctx.lineWidth = 2.5;
                ctx.strokeStyle = 'rgba(144, 202, 249, 0.85)';
                ctx.stroke();
                ctx.restore();
            }
        }

        const recoilOffset = this.recoilTimer > 0 ? -3 : 0;

        if (this.type === 'fire') {
            this.drawArcherTower(ctx, cx, cy, recoilOffset, now);
        } else if (this.type === 'laser') {
            this.drawLaserTower(ctx, cx, cy, now);
        } else if (this.type === 'slow') {
            const diamondBob = Math.sin(now * 0.005) * 1.5;
            const diamondSpin = this.hasSlowTarget ? this.slowCrystalAngle * 1.6 : now * 0.003;
            this.drawMageTower(ctx, cx, cy, diamondSpin, diamondBob, now);
        } else {
            this.drawCannonTurret(ctx, cx, cy, recoilOffset);
        }

        // Level-Punkte oben rechts (nur ab Level 2 anzeigen, damit Button-Icons sauber bleiben)
        if (this.level > 1) {
            ctx.fillStyle = '#ffcc00';
            for (let i = 0; i < this.level; i++) {
                ctx.beginPath();
                ctx.arc(px + tileSize - 6 - (i * 5.2), py + 6.5, 1.8, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    drawLaserBeam(ctx) {
        if (this.type === 'laser' && this.currentLaserTarget && this.currentLaserTarget.hp > 0) {
            const { tileSize, headerHeight } = GAME_CONFIG;
            const px = this.x * tileSize;
            const py = this.y * tileSize + headerHeight;
            const cx = px + tileSize / 2;
            const cy = py + tileSize / 2;
            const tipY = cy - 11;

            ctx.save();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            const intensity = Math.min(1, this.damage / this.maxDamage);
            ctx.strokeStyle = `rgba(255, 61, 0, ${0.5 + intensity * 0.4})`;
            ctx.lineWidth = 2 + intensity * 1.5;
            ctx.shadowColor = '#ff8a80';
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.moveTo(cx, tipY);
            ctx.lineTo(this.currentLaserTarget.x, this.currentLaserTarget.y);
            ctx.stroke();

            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1;
            ctx.shadowBlur = 3;
            ctx.beginPath();
            ctx.moveTo(cx, tipY);
            ctx.lineTo(this.currentLaserTarget.x, this.currentLaserTarget.y);
            ctx.stroke();

            ctx.fillStyle = '#ffeb3b';
            ctx.beginPath();
            ctx.arc(cx, tipY, 1.8 + intensity * 0.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }
}