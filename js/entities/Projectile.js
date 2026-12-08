import { gameState } from '../state.js';
import { Explosion, FireSmokeParticle, FloatingText } from './Particles.js';

export class Projectile {
    constructor(x, y, target, damage, type) {
        this.startX = x;
        this.startY = y;
        this.x = x;
        this.y = y;
        this.target = target;
        this.damage = damage;
        this.type = type;
        this.speed = (type === 'fire') ? 7.5 : 10;
        this.active = true;
        this.smokeTimer = 0;
    }

    update() {
        if (!this.target || this.target.hp <= 0) {
            this.active = false;
            return;
        }

        const tx = this.target.x;
        const ty = this.target.y;
        const dx = tx - this.x;
        const dy = ty - this.y;
        const dist = Math.hypot(dx, dy);

        if (this.type === 'fire') {
            this.smokeTimer++;
            if (this.smokeTimer % 2 === 0) {
                gameState.smokeParticles.push(new FireSmokeParticle(this.x, this.y));
            }
        }

        if (dist <= this.speed) {
            let finalDmg = this.damage;
            if (this.target.type === 'boss') {
                finalDmg *= 0.6;
            }

            this.target.hp -= finalDmg;
            gameState.floatingTexts.push(new FloatingText(this.target.x, this.target.y, `-${Math.round(finalDmg)}`, '#ff4444'));

            if (this.type === 'fire') {
                gameState.explosions.push(new Explosion(this.target.x, this.target.y));
            }
            this.active = false;
        } else {
            this.x += (dx / dist) * this.speed;
            this.y += (dy / dist) * this.speed;
        }
    }

    draw(ctx) {
        if (!this.target) return;

        if (this.type === 'slow') {
            ctx.fillStyle = '#90caf9';
            ctx.beginPath();
            ctx.arc(this.x, this.y, 5, 0, Math.PI * 2);
            ctx.fill();
        } else if (this.type === 'fire') {
            ctx.save();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            const dx = this.target.x - this.x;
            const dy = this.target.y - this.y;
            const angle = Math.atan2(dy, dx);
            ctx.translate(this.x, this.y);
            ctx.rotate(angle);

            // Befiederung hinten (rot/weiß)
            ctx.fillStyle = '#ff7043';
            ctx.beginPath();
            ctx.moveTo(-10, 0);
            ctx.lineTo(-14.5, -3.2);
            ctx.lineTo(-9.5, -1.2);
            ctx.closePath();
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(-10, 0);
            ctx.lineTo(-14.5, 3.2);
            ctx.lineTo(-9.5, 1.2);
            ctx.closePath();
            ctx.fill();

            // Hölzerner Pfeilschaft
            ctx.fillStyle = '#8d6e63';
            ctx.fillRect(-10.5, -1.1, 12.5, 2.2);

            // Brennende Feuer-Pfeilspitze vorne
            ctx.shadowColor = '#ff3d00';
            ctx.shadowBlur = 12;

            ctx.fillStyle = 'rgba(255, 87, 34, 0.55)';
            ctx.beginPath();
            ctx.arc(4.5, 0, 5.2, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#ff3d00';
            ctx.beginPath();
            ctx.moveTo(8.5, 0);
            ctx.lineTo(1.5, -3.6);
            ctx.lineTo(1.5, 3.6);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#ffeb3b';
            ctx.beginPath();
            ctx.moveTo(6.2, 0);
            ctx.lineTo(2.2, -1.8);
            ctx.lineTo(2.2, 1.8);
            ctx.closePath();
            ctx.fill();

            ctx.restore();
        } else {
            ctx.save();
            const dx = this.target.x - this.x;
            const dy = this.target.y - this.y;
            const angle = Math.atan2(dy, dx);
            ctx.strokeStyle = 'rgba(255, 204, 0, 0.4)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(this.x, this.y);
            ctx.lineTo(this.x - Math.cos(angle) * 12, this.y - Math.sin(angle) * 12);
            ctx.stroke();
            ctx.fillStyle = 'rgba(255, 150, 0, 0.6)';
            ctx.beginPath();
            ctx.arc(this.x, this.y, 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffcc00';
            ctx.beginPath();
            ctx.arc(this.x, this.y, 2.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(this.x, this.y, 1, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }
}