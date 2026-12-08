import { GAME_CONFIG } from '../config.js';
import { gameState } from '../state.js';

export class WaveBanner {
    constructor(waveNum, killsCount) {
        this.waveNum = waveNum;
        this.killsCount = killsCount;
        this.x = GAME_CONFIG.width / 2;
        this.y = GAME_CONFIG.height / 2 - 50;
        this.alpha = 0;
        this.scale = 0.2;
        this.timer = 0;
        this.duration = 300;
    }

    update() {
        this.timer += 1 / gameState.gameSpeed;

        if (this.timer < 25) {
            const progress = this.timer / 25;
            this.scale = 1 + Math.sin(progress * Math.PI * 1.5) * 0.2 * (1 - progress);
            this.alpha = Math.min(1, progress * 1.5);
        } else if (this.timer > this.duration - 25) {
            const fadeProgress = (this.timer - (this.duration - 25)) / 25;
            this.alpha = Math.max(0, 1 - fadeProgress);
            this.scale = 1 - fadeProgress * 0.1;
        } else {
            this.alpha = 1.0;
            this.scale = 1.0;
            this.y -= 0.12;
        }
    }

    draw(ctx) {
        if (this.alpha <= 0) return;
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.alpha);
        ctx.translate(this.x, this.y);
        ctx.scale(this.scale, this.scale);

        ctx.shadowColor = '#FFD700';
        ctx.shadowBlur = 15;

        ctx.fillStyle = 'rgba(15, 15, 20, 0.92)';
        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 3;
        ctx.fillRect(-190, -40, 380, 80);
        ctx.strokeRect(-190, -40, 380, 80);

        ctx.strokeStyle = 'rgba(255, 215, 0, 0.3)';
        ctx.lineWidth = 1;
        ctx.strokeRect(-184, -34, 368, 68);

        ctx.font = 'bold 18px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FFD700';
        ctx.fillText(`★ WAVE ${this.waveNum} COMPLETED ★`, 0, -12);

        ctx.font = '13px monospace';
        ctx.fillStyle = '#E0E0E0';
        ctx.fillText(`${this.killsCount} enemies successfully eliminated`, 0, 14);

        ctx.restore();
    }
}