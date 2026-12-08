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
                if (this.type === 'fire') soundFX.fire();
                else soundFX.shoot();

                gameState.projectiles.push(new Projectile(cx, cy, targetForAiming, this.damage, pType));
                this.attackCooldown = this.cooldownMax;
                this.recoilTimer = 8;
                const angle = Math.atan2(targetForAiming.y - cy, targetForAiming.x - cx);
                gameState.smokeParticles.push(new SmokeParticle(cx, cy, angle));
            }
        }
    }

    draw(ctx) {
        const { tileSize, headerHeight } = GAME_CONFIG;
        const px = this.x * tileSize;
        const py = this.y * tileSize + headerHeight;
        const cx = px + tileSize / 2;
        const cy = py + tileSize / 2;

        if (this.type === 'slow') {
            if (gameState.selectedTower === this) {
                ctx.save();
                ctx.beginPath();
                ctx.arc(cx, cy, this.range, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(144, 202, 249, 0.2)';
                ctx.fill();
                ctx.lineWidth = 1.5;
                ctx.strokeStyle = 'rgba(144, 202, 249, 0.8)';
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
                ctx.strokeStyle = 'rgba(144, 202, 249, 0.8)';
                ctx.stroke();
                ctx.restore();
            }
        }

        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 4;

        const recoilOffset = this.recoilTimer > 0 ? -3 : 0;

        if (this.type === 'fire') {
            ctx.fillStyle = '#212121';
            ctx.fillRect(px + 4, py + 4, tileSize - 8, tileSize - 8);
            ctx.shadowColor = 'transparent';
            ctx.fillStyle = '#d84315';
            ctx.fillRect(px + 8, py + 8, tileSize - 16, tileSize - 16);
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(this.rotationAngle);
            ctx.fillStyle = '#ff5722';
            ctx.fillRect(-6 + recoilOffset, -6, 16, 12);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(2 + recoilOffset, -8, 6, 4);
            if (this.recoilTimer > 4) {
                ctx.fillStyle = '#ffeb3b';
                ctx.fillRect(8, -4, 8, 8);
            }
            ctx.restore();
            const flameBob = Math.sin(Date.now() * 0.015) * 2;
            ctx.fillStyle = '#ffeb3b';
            ctx.beginPath();
            ctx.arc(cx, py + 12 + flameBob, 4, 0, Math.PI * 2);
            ctx.fill();
        } else if (this.type === 'laser') {
            ctx.fillStyle = '#006064';
            ctx.fillRect(px + 4, py + 4, tileSize - 8, tileSize - 8);
            ctx.shadowColor = 'transparent';
            ctx.fillStyle = '#00bcd4';
            ctx.fillRect(px + 8, py + 8, tileSize - 16, tileSize - 16);
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(this.rotationAngle);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-8, -4, 16, 8);
            ctx.fillStyle = '#ff1744';
            ctx.fillRect(-2, -8, 6, 3);
            ctx.restore();
            const coreGlow = 0.5 + Math.sin(Date.now() * 0.01) * 0.5;
            ctx.fillStyle = `rgba(0, 255, 255, ${coreGlow})`;
            ctx.fillRect(cx - 3, cy - 3, 6, 6);
        } else if (this.type === 'slow') {
            ctx.fillStyle = '#1565c0';
            ctx.fillRect(px + 4, py + 4, tileSize - 8, tileSize - 8);
            ctx.shadowColor = 'transparent';
            ctx.fillStyle = '#42a5f5';
            ctx.fillRect(px + 8, py + 8, tileSize - 16, tileSize - 16);
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(this.slowCrystalAngle);
            ctx.fillStyle = '#90caf9';
            ctx.beginPath();
            ctx.moveTo(0, -10);
            ctx.lineTo(8, 0);
            ctx.lineTo(0, 10);
            ctx.lineTo(-8, 0);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-2, -2, 4, 4);
            ctx.restore();
        } else {
            ctx.fillStyle = '#555555';
            ctx.fillRect(px + 4, py + 4, tileSize - 8, tileSize - 8);
            ctx.shadowColor = 'transparent';
            ctx.fillStyle = '#777777';
            ctx.fillRect(px + 8, py + 8, tileSize - 16, tileSize - 16);
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(this.rotationAngle);
            ctx.fillStyle = '#333333';
            ctx.fillRect(-2 + recoilOffset, -4, 18, 8);
            ctx.fillStyle = '#00ff00';
            ctx.fillRect(2 + recoilOffset, -8, 6, 4);
            if (this.recoilTimer > 4) {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(14, -3, 6, 6);
            }
            ctx.restore();
        }
        ctx.restore();

        ctx.fillStyle = '#ffcc00';
        for (let i = 0; i < this.level; i++) {
            ctx.fillRect(px + tileSize - 8 - (i * 5), py + 6, 3, 3);
        }
    }

    drawLaserBeam(ctx) {
        if (this.type === 'laser' && this.currentLaserTarget && this.currentLaserTarget.hp > 0) {
            const { tileSize, headerHeight } = GAME_CONFIG;
            const px = this.x * tileSize;
            const py = this.y * tileSize + headerHeight;
            const cx = px + tileSize / 2;
            const cy = py + tileSize / 2;

            ctx.save();
            const intensity = Math.min(1, this.damage / this.maxDamage);
            ctx.strokeStyle = `rgba(0, 255, 255, ${0.5 + intensity * 0.4})`;
            ctx.lineWidth = 2 + intensity * 1.5;
            ctx.shadowColor = '#00ffff';
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(this.currentLaserTarget.x, this.currentLaserTarget.y);
            ctx.stroke();

            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1;
            ctx.shadowBlur = 3;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(this.currentLaserTarget.x, this.currentLaserTarget.y);
            ctx.stroke();
            ctx.restore();
        }
    }
}