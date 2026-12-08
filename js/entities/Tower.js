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

    drawGroundRing(ctx, cx, cy, rx = 15, ry = 5.5, tierGlowColor = null) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 12, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        if (tierGlowColor) {
            ctx.save();
            ctx.strokeStyle = tierGlowColor;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.ellipse(cx, cy + 12, rx + 1.5, ry + 0.8, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
    }

    drawCannonTurret(ctx, cx, cy, recoilOffset, now = Date.now()) {
        const isLvl2 = this.level >= 2;
        const isLvl3 = this.level >= 3;
        const metalTrim = isLvl3 ? '#f0be3c' : (isLvl2 ? '#d6dee6' : '#607d8b');
        const metalHighlight = isLvl3 ? '#ffe082' : (isLvl2 ? '#f5f8fa' : '#78909c');

        this.drawGroundRing(ctx, cx, cy + 1, 15.5, 5.8);

        // 1. Konischer Burgturm-Sockel aus behauenem Stein
        const towerGrad = ctx.createLinearGradient(cx - 13, cy - 6, cx + 13, cy + 12);
        towerGrad.addColorStop(0, isLvl3 ? '#7a756c' : (isLvl2 ? '#808a94' : '#656d75'));
        towerGrad.addColorStop(0.55, isLvl3 ? '#4a4640' : '#454c54');
        towerGrad.addColorStop(1, '#23272c');
        ctx.fillStyle = towerGrad;
        ctx.beginPath();
        ctx.moveTo(cx - 13.5, cy + 11.5);
        ctx.lineTo(cx - 10.5, cy - 4);
        ctx.lineTo(cx + 10.5, cy - 4);
        ctx.lineTo(cx + 13.5, cy + 11.5);
        ctx.closePath();
        ctx.fill();

        // Feine Stein-Mauerwerksfugen
        ctx.strokeStyle = 'rgba(20, 23, 28, 0.52)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - 11.8, cy + 3.5);
        ctx.lineTo(cx + 11.8, cy + 3.5);
        ctx.moveTo(cx - 4, cy - 4);
        ctx.lineTo(cx - 4, cy + 3.5);
        ctx.moveTo(cx + 4, cy + 3.5);
        ctx.lineTo(cx + 4, cy + 11.5);
        ctx.stroke();

        // Metallband um den Turmschaft (Stufe 2 Silber, Stufe 3 Gold)
        if (isLvl2) {
            ctx.fillStyle = metalTrim;
            ctx.fillRect(cx - 11.6, cy + 2.5, 23.2, 2.0);
            ctx.fillStyle = metalHighlight;
            ctx.fillRect(cx - 11.4, cy + 2.5, 22.8, 0.7);
        }

        // Kleiner Stapel Kanonenkugeln weiter links außen, damit das Rohr frei schwenkt
        ctx.fillStyle = '#191c21';
        ctx.beginPath();
        ctx.arc(cx - 14.5, cy + 10.5, 2.0, 0, Math.PI * 2);
        ctx.arc(cx - 11.3, cy + 10.8, 2.0, 0, Math.PI * 2);
        ctx.arc(cx - 12.9, cy + 8.0, 1.9, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = isLvl3 ? 'rgba(255, 224, 130, 0.35)' : 'rgba(255, 255, 255, 0.24)';
        ctx.beginPath();
        ctx.arc(cx - 13.4, cy + 7.5, 0.7, 0, Math.PI * 2);
        ctx.fill();

        // 2. Obere Wehrmauer-Plattform mit Zinnen
        ctx.fillStyle = isLvl3 ? '#665e52' : (isLvl2 ? '#636d78' : '#505760');
        ctx.beginPath();
        ctx.roundRect(cx - 13, cy - 7.5, 26, 4.5, 1.5);
        ctx.fill();

        // Zinnen-Kranz vorne (mit Silber-/Gold-Akzent auf Lvl 2/3)
        ctx.fillStyle = isLvl3 ? '#d89e28' : (isLvl2 ? '#a2b0be' : '#656d75');
        ctx.fillRect(cx - 12.5, cy - 9.5, 4.2, 2.5);
        ctx.fillRect(cx - 2.1, cy - 9.5, 4.2, 2.5);
        ctx.fillRect(cx + 8.3, cy - 9.5, 4.2, 2.5);

        // Feine Lichtkante oben auf den Zinnen ab Lvl 2
        if (isLvl2) {
            ctx.fillStyle = metalHighlight;
            ctx.fillRect(cx - 12.5, cy - 9.5, 4.2, 0.8);
            ctx.fillRect(cx - 2.1, cy - 9.5, 4.2, 0.8);
            ctx.fillRect(cx + 8.3, cy - 9.5, 4.2, 0.8);
        }

        // Dunkles Plattform-Innere
        ctx.fillStyle = '#202429';
        ctx.beginPath();
        ctx.ellipse(cx, cy - 6.5, 9.5, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // 3. Drehbares, klassisches Kanonenrohr
        ctx.save();
        ctx.translate(cx, cy - 7);
        ctx.rotate(this.rotationAngle);

        // Runder Drehzapfen in der Mitte
        ctx.fillStyle = isLvl3 ? '#463d2d' : '#2d3238';
        ctx.beginPath();
        ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
        ctx.fill();

        // Leicht bauchiges, klassisches Fantasy-Kanonenrohr
        const barrelGrad = ctx.createLinearGradient(0, -3.5, 14, 3.5);
        barrelGrad.addColorStop(0, '#4c535c');
        barrelGrad.addColorStop(0.5, '#2b3036');
        barrelGrad.addColorStop(1, '#16191c');
        ctx.fillStyle = barrelGrad;
        ctx.beginPath();
        ctx.moveTo(-2 + recoilOffset, -3.4);
        ctx.lineTo(13.5 + recoilOffset, -2.3);
        ctx.lineTo(13.5 + recoilOffset, 2.3);
        ctx.lineTo(-2 + recoilOffset, 3.4);
        ctx.closePath();
        ctx.fill();

        // Helle Glanzlinie oben auf dem Rohr
        ctx.fillStyle = isLvl3 ? 'rgba(255, 224, 130, 0.32)' : 'rgba(255, 255, 255, 0.24)';
        ctx.fillRect(0 + recoilOffset, -2.1, 12.5, 0.9);

        // Zier- und Verstärkungsringe am Rohr
        ctx.fillStyle = metalTrim;
        ctx.fillRect(12.2 + recoilOffset, -2.8, 2.2, 5.6); // Mündungsring
        if (isLvl2) {
            ctx.fillRect(5 + recoilOffset, -3.1, 1.5, 6.2); // Mittelring
        }

        // Dezente, warme Glut an der Mündung auf Lvl 3
        if (isLvl3) {
            const emberPulse = 0.82 + Math.sin(now * 0.01) * 0.18;
            ctx.fillStyle = `rgba(255, 130, 20, ${emberPulse})`;
            ctx.beginPath();
            ctx.arc(14.3 + recoilOffset, 0, 1.5, 0, Math.PI * 2);
            ctx.fill();
        }

        // Rauchwolke direkt nach dem Schuss
        if (this.recoilTimer > 0) {
            const smokeAlpha = Math.min(0.8, (this.recoilTimer / 8) * 0.8);
            const smokeRadius = 3.2 + (1 - this.recoilTimer / 8) * 4.5;
            const puffX = 16 + (1 - this.recoilTimer / 8) * 5 + Math.sin(now * 0.02) * 1.2;

            ctx.fillStyle = isLvl3
                ? `rgba(255, 232, 175, ${smokeAlpha * 0.85})`
                : `rgba(235, 240, 245, ${smokeAlpha})`;
            ctx.beginPath();
            ctx.arc(puffX + recoilOffset, 0, smokeRadius, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }

    drawMageTower(ctx, cx, cy, angle, bob, now) {
        const isLvl2 = this.level >= 2;
        const isLvl3 = this.level >= 3;
        const hornColor = isLvl3 ? '#ffd54f' : (isLvl2 ? '#b0bec5' : '#575046');
        const auraColor = isLvl3 ? 'rgba(125, 211, 252, 0.35)' : null;

        this.drawGroundRing(ctx, cx, cy + 1, 14.5, 5.5, auraColor);

        const beamPulse = (isLvl3 ? 0.65 : (isLvl2 ? 0.52 : 0.45)) + Math.sin(now * 0.008) * 0.2;
        const beamGrad = ctx.createLinearGradient(cx, cy - 26 + bob, cx, cy - 6);
        beamGrad.addColorStop(0, `rgba(125, 211, 252, ${beamPulse})`);
        beamGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = beamGrad;
        ctx.fillRect(cx - (isLvl3 ? 2.8 : 2.2), cy - 26 + bob, isLvl3 ? 5.6 : 4.4, 18);

        const stoneGrad = ctx.createLinearGradient(cx - 11, cy - 12, cx + 11, cy + 12);
        stoneGrad.addColorStop(0, isLvl2 ? '#6d655a' : '#5c554c');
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

        ctx.fillStyle = isLvl3 ? '#b8860b' : (isLvl2 ? '#9c7840' : '#8d6e3f');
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

        ctx.fillStyle = isLvl3 ? '#ffd54f' : (isLvl2 ? '#90a4ae' : '#686157');
        ctx.fillRect(cx - 11, cy - 15.5, 4, 2.5);
        ctx.fillRect(cx - 2, cy - 15.5, 4, 2.5);
        ctx.fillRect(cx + 7, cy - 15.5, 4, 2.5);

        ctx.strokeStyle = hornColor;
        ctx.lineWidth = isLvl3 ? 4 : 3.6;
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

        const glowRadius = isLvl3 ? 12.5 : (isLvl2 ? 10.8 : 9.5);
        const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, glowRadius);
        glow.addColorStop(0, 'rgba(224, 242, 254, 0.98)');
        glow.addColorStop(0.55, `rgba(56, 189, 248, ${isLvl3 ? 0.65 : 0.45})`);
        glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        const spinWidth = Math.max(2, Math.abs(Math.cos(angle)) * (isLvl3 ? 6.5 : 5.8));
        const height = isLvl3 ? 8 : 7.2;
        const gemGrad = ctx.createLinearGradient(-spinWidth, -height, spinWidth, height);
        gemGrad.addColorStop(0, '#ffffff');
        gemGrad.addColorStop(0.5, isLvl3 ? '#bae6fd' : '#7dd3fc');
        gemGrad.addColorStop(1, isLvl3 ? '#0369a1' : '#0284c7');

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
        const isLvl2 = this.level >= 2;
        const isLvl3 = this.level >= 3;

        this.drawGroundRing(ctx, cx, cy + 1, 14.5, 5.5);

        const isFiring = !!(this.currentLaserTarget && this.currentLaserTarget.hp > 0);
        const chargeBoost = isFiring
            ? Math.min(1, this.damage / Math.max(0.01, this.maxDamage))
            : 0.25 + Math.sin(now * 0.008) * 0.15;

        // Senkrechter Energiestrahl oben aus der Turmspitze
        const beamWidth = isLvl3 ? 5.4 : (isLvl2 ? 4.8 : 4.2);
        const beamAlphaBoost = isLvl3 ? 0.15 : (isLvl2 ? 0.06 : 0);
        const upBeamGrad = ctx.createLinearGradient(cx, cy - 28, cx, cy - 11);
        upBeamGrad.addColorStop(0, `rgba(255, 82, 82, ${Math.min(1, 0.48 + chargeBoost * 0.45 + beamAlphaBoost)})`);
        upBeamGrad.addColorStop(1, 'rgba(255, 61, 0, 0)');
        ctx.fillStyle = upBeamGrad;
        ctx.fillRect(cx - beamWidth / 2, cy - 28, beamWidth, 17);

        // Kompakter dunkler Sockel (ohne störenden Außenrahmen)
        const baseGrad = ctx.createLinearGradient(cx - 12, cy + 3, cx + 12, cy + 12);
        baseGrad.addColorStop(0, '#6d4c41');
        baseGrad.addColorStop(1, '#26191b');
        ctx.fillStyle = baseGrad;
        ctx.beginPath();
        ctx.roundRect(cx - 12, cy + 3, 24, 9, [2, 2, 4, 4]);
        ctx.fill();

        // Energie-Kammer unten im Sockel
        ctx.fillStyle = isLvl3 ? '#ff3d00' : '#d84315';
        ctx.fillRect(cx - 2.6, cy + 4.5, 5.2, 6);
        ctx.fillStyle = isLvl3 ? '#fff59d' : (isLvl2 ? '#ffeb3b' : '#ffcc80');
        ctx.fillRect(cx - (isLvl2 ? 1.3 : 1), cy + 5.5, isLvl2 ? 2.6 : 2, 4);

        // Schlanker Obelisk-Schaft ohne bunte Kontur
        const shaftGrad = ctx.createLinearGradient(cx - 9, cy - 9, cx + 9, cy + 3);
        shaftGrad.addColorStop(0, '#795548');
        shaftGrad.addColorStop(0.55, '#4e342e');
        shaftGrad.addColorStop(1, '#241719');
        ctx.fillStyle = shaftGrad;
        ctx.beginPath();
        ctx.moveTo(cx - 9.5, cy + 3);
        ctx.lineTo(cx - 7, cy - 9);
        ctx.lineTo(cx + 7, cy - 9);
        ctx.lineTo(cx + 9.5, cy + 3);
        ctx.closePath();
        ctx.fill();

        // Vertikaler Energieriss in der Mitte
        const slitGlow = (isLvl3 ? 0.95 : (isLvl2 ? 0.85 : 0.75)) + Math.sin(now * 0.014) * 0.05;
        ctx.fillStyle = `rgba(255, 61, 0, ${Math.min(1, slitGlow)})`;
        ctx.fillRect(cx - (isLvl2 ? 1.8 : 1.5), cy - 8, isLvl2 ? 3.6 : 3, 10);
        ctx.fillStyle = isLvl3 ? '#ffffff' : '#fff3e0';
        ctx.fillRect(cx - (isLvl2 ? 0.8 : 0.6), cy - 7, isLvl2 ? 1.6 : 1.2, 8);

        // Seitliche Emitter-Köpfe (dezent, ab Lvl 2 silberner Akzent, ab Lvl 3 warmes Gold)
        ctx.fillStyle = isLvl3 ? '#c78a2e' : (isLvl2 ? '#90a4ae' : '#455a64');
        ctx.fillRect(cx - 11.2, cy - 5.8, 2.5, 3.2);
        ctx.fillRect(cx + 8.7, cy - 5.8, 2.5, 3.2);

        ctx.fillStyle = isLvl3 ? '#ffeb3b' : '#ff5252';
        ctx.fillRect(cx - 11.7, cy - 5.1, 1.2, 1.8);
        ctx.fillRect(cx + 10.5, cy - 5.1, 1.2, 1.8);

        // Fokus-Kopf oben auf der Spitze
        ctx.fillStyle = isLvl3 ? '#d4943a' : (isLvl2 ? '#90a4ae' : '#455a64');
        ctx.beginPath();
        ctx.roundRect(cx - 5, cy - 12.2, 10, 3.4, 1.5);
        ctx.fill();

        ctx.fillStyle = isFiring ? '#ffeb3b' : (isLvl3 ? '#ffca28' : (isLvl2 ? '#ff7043' : '#ff5252'));
        ctx.beginPath();
        ctx.arc(cx, cy - 10.8, 1.6 + chargeBoost * 0.45 + (isLvl3 ? 0.35 : (isLvl2 ? 0.15 : 0)), 0, Math.PI * 2);
        ctx.fill();
    }

    drawArcherTower(ctx, cx, cy, recoilOffset, now) {
        const isLvl2 = this.level >= 2;
        const isLvl3 = this.level >= 3;
        const trimColor = isLvl3 ? '#e5b842' : (isLvl2 ? '#cfd8dc' : '#a1887f');

        this.drawGroundRing(ctx, cx, cy + 1, 15.5, 5.8);

        ctx.fillStyle = isLvl3 ? '#6d5d4b' : '#546e7a';
        ctx.fillRect(cx - 11.5, cy + 8.5, 4.5, 3.5);
        ctx.fillRect(cx + 7, cy + 8.5, 4.5, 3.5);

        ctx.strokeStyle = isLvl2 ? '#a1887f' : '#8d6e63';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy + 9);
        ctx.lineTo(cx + 8, cy + 3.5);
        ctx.lineTo(cx - 8, cy - 2);
        ctx.stroke();

        ctx.fillStyle = '#4e342e';
        ctx.fillRect(cx - 7.5, cy - 3, 2.5, 11.5);
        ctx.fillRect(cx + 5, cy - 3, 2.5, 11.5);

        ctx.fillStyle = isLvl2 ? '#795548' : '#6d4c41';
        ctx.fillRect(cx - 10.5, cy - 3, 3, 12);
        ctx.fillRect(cx + 7.5, cy - 3, 3, 12);

        ctx.fillStyle = '#795548';
        ctx.fillRect(cx - 10.5, cy + 2.5, 21, 2);

        ctx.fillStyle = isLvl3 ? '#8d6e63' : '#795548';
        ctx.beginPath();
        ctx.roundRect(cx - 14.5, cy - 4.5, 29, 2.8, 1);
        ctx.fill();

        ctx.strokeStyle = trimColor;
        ctx.lineWidth = isLvl3 ? 1.4 : 1.2;
        ctx.beginPath();
        ctx.moveTo(cx - 14, cy - 7.2);
        ctx.lineTo(cx + 14, cy - 7.2);
        ctx.stroke();

        ctx.fillStyle = '#6d4c41';
        for (let gx = -13.5; gx <= 13.5; gx += 4.5) {
            ctx.fillRect(cx + gx - 0.6, cy - 7.2, 1.2, 3);
        }

        const cabinGlow = (isLvl3 ? 0.92 : 0.85) + Math.sin(now * 0.01) * 0.12;
        ctx.fillStyle = `rgba(255, 224, 130, ${cabinGlow})`;
        ctx.fillRect(cx - 9.5, cy - 12.5, 19, 8);

        ctx.fillStyle = '#6d4c41';
        ctx.fillRect(cx - 10.5, cy - 13, 2.2, 8.5);
        ctx.fillRect(cx + 8.3, cy - 13, 2.2, 8.5);
        ctx.fillRect(cx - 3.5, cy - 13, 1.5, 8.5);
        ctx.fillRect(cx + 2, cy - 13, 1.5, 8.5);

        // Unteres Dach bleibt Schiefer/Stein
        ctx.fillStyle = isLvl3 ? '#4e5d64' : '#546e7a';
        ctx.beginPath();
        ctx.moveTo(cx - 13.5, cy - 12.5);
        ctx.lineTo(cx + 13.5, cy - 12.5);
        ctx.lineTo(cx + 10.5, cy - 15.2);
        ctx.lineTo(cx - 10.5, cy - 15.2);
        ctx.closePath();
        ctx.fill();

        // Oberes Dach auf Lvl 3 in warmem Bronze/Gold, auf Lvl 2 heller Schiefer
        ctx.fillStyle = isLvl3 ? '#d49b35' : (isLvl2 ? '#90a4ae' : '#78909c');
        ctx.beginPath();
        ctx.moveTo(cx - 9.5, cy - 15.2);
        ctx.lineTo(cx + 9.5, cy - 15.2);
        ctx.lineTo(cx + 6.5, cy - 17.5);
        ctx.lineTo(cx - 6.5, cy - 17.5);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = isLvl3 ? '#d49b35' : '#455a64';
        ctx.fillRect(cx + 3.5, cy - 19.5, 2.2, 2.5);
        ctx.fillRect(cx - 4.5, cy - 20.5, 1, 3.5);

        ctx.save();
        ctx.translate(cx, cy - 7.5);
        ctx.rotate(this.rotationAngle);

        ctx.fillStyle = isLvl3 ? '#d49b35' : '#4e342e';
        ctx.fillRect(-3 + recoilOffset, -1.1, 11.5, 2.2);

        ctx.strokeStyle = isLvl3 ? '#fff8e1' : '#efebe9';
        ctx.lineWidth = isLvl3 ? 1.8 : 1.6;
        ctx.lineCap = 'round';

        ctx.beginPath();
        ctx.moveTo(4 + recoilOffset, -1);
        ctx.quadraticCurveTo(6.5 + recoilOffset, -4.5, 2 + recoilOffset, -6.5);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(4 + recoilOffset, 1);
        ctx.quadraticCurveTo(6.5 + recoilOffset, 4.5, 2 + recoilOffset, 6.5);
        ctx.stroke();

        const stringPull = this.recoilTimer <= 3 ? 0.5 : 2.5;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(2 + recoilOffset, -6.5);
        ctx.lineTo(stringPull + recoilOffset, 0);
        ctx.lineTo(2 + recoilOffset, 6.5);
        ctx.stroke();

        if (this.recoilTimer <= 3) {
            ctx.fillStyle = '#a1887f';
            ctx.fillRect(1, -0.7, 10, 1.4);

            ctx.fillStyle = isLvl3 ? '#ff1744' : '#ff5722';
            ctx.beginPath();
            ctx.arc(11.5, 0, isLvl3 ? 2.6 : 2.3, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#ffeb3b';
            ctx.beginPath();
            ctx.arc(11.8, 0, isLvl3 ? 1.4 : 1.2, 0, Math.PI * 2);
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
            this.drawCannonTurret(ctx, cx, cy, recoilOffset, now);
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