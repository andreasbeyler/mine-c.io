import { GAME_CONFIG } from '../config.js';
import { gameState, cols, rows } from '../state.js';
import { soundFX } from '../audio/SoundFX.js';
import { SupabaseService } from '../services/supabaseService.js';
import { UIManager } from '../ui/UIManager.js';
import { MapRenderer } from '../map/MapRenderer.js';
import { Tower } from '../entities/Tower.js';
import { Enemy } from '../entities/Enemy.js';
import { FloatingText, spawnGibs } from '../entities/Particles.js';
import { WaveBanner } from '../entities/WaveBanner.js';

class GameEngine {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.canvas.width = GAME_CONFIG.width;
        this.canvas.height = GAME_CONFIG.height;

        this.supabaseService = new SupabaseService();
        this.mapRenderer = new MapRenderer(this.ctx);

        this.ui = new UIManager(this.supabaseService, {
            onStartGame: () => this.startGame(),
            onStartWave: () => this.startNextWave(),
            onSellTower: (tower) => this.sellTower(tower),
            onRetry: () => this.retryGame(),
            onExit: () => this.exitToMenu()
        });

        this.bindCanvasEvents();
        this.init();
    }

    async init() {
        await this.ui.initAuth();
        this.gameLoop = this.gameLoop.bind(this);
        requestAnimationFrame(this.gameLoop);
    }

    startGame() {
        soundFX.initAudio();
        soundFX.click();
        this.resetGameState();
        gameState.gameStarted = true;
        this.ui.showGameScreen();
    }

    retryGame() {
        soundFX.click();
        this.resetGameState();
        gameState.gameStarted = true;
        this.ui.showGameScreen();
    }

    exitToMenu() {
        soundFX.click();
        gameState.gameStarted = false;
        this.ui.showStartScreen(gameState.gameOver);
    }

    resetGameState() {
        gameState.wave = 0;
        gameState.coins = GAME_CONFIG.initialCoins;
        gameState.killed = 0;
        gameState.killsThisWave = 0;
        gameState.portalStatus = 'ON';
        gameState.gameOver = false;
        gameState.waveInProgress = false;
        gameState.enemiesToSpawn = 0;
        gameState.spawnTimer = 0;
        gameState.bossWarningTimer = 0;
        gameState.bossSpawnTimer = 0;
        gameState.bossesRemainingToSpawn = 0;

        gameState.enemies = [];
        gameState.towers = [];
        gameState.projectiles = [];
        gameState.smokeParticles = [];
        gameState.explosions = [];
        gameState.gibs = [];
        gameState.floatingTexts = [];
        gameState.waveBanners = [];
        gameState.selectedTower = null;

        this.mapRenderer.generateMap();
    }

    startNextWave() {
        if (gameState.waveInProgress || gameState.gameOver) return;
        soundFX.click();
        gameState.wave++;
        gameState.killsThisWave = 0;
        gameState.waveInProgress = true;
        gameState.spawnTimer = 0;

        const isBossWave = gameState.wave % 10 === 0;
        if (isBossWave) {
            gameState.bossWarningTimer = 180;
            gameState.bossesRemainingToSpawn = Math.floor(gameState.wave / 10);
            gameState.bossSpawnTimer = 60;
            gameState.enemiesToSpawn = 10 + gameState.wave * 2;
        } else {
            gameState.enemiesToSpawn = 8 + gameState.wave * 3;
        }

        gameState.spawnInterval = Math.max(22, 70 - gameState.wave * 2);
        this.ui.updateButtons();
    }

    spawnEnemyForWave() {
        const startNode = gameState.pathNodes[0];
        const w = gameState.wave;
        const r = Math.random();
        let type = 'zombie';

        if (w === 1) {
            type = r < 0.7 ? 'zombie' : 'pig';
        } else if (w === 2) {
            type = r < 0.5 ? 'zombie' : (r < 0.8 ? 'pig' : 'spider');
        } else if (w <= 4) {
            if (r < 0.35) type = 'zombie';
            else if (r < 0.6) type = 'pig';
            else if (r < 0.8) type = 'spider';
            else type = 'skeleton';
        } else if (w <= 7) {
            if (r < 0.25) type = 'zombie';
            else if (r < 0.45) type = 'spider';
            else if (r < 0.7) type = 'skeleton';
            else if (r < 0.9) type = 'creeper';
            else type = 'golem';
        } else {
            if (r < 0.2) type = 'zombie';
            else if (r < 0.35) type = 'spider';
            else if (r < 0.55) type = 'skeleton';
            else if (r < 0.75) type = 'creeper';
            else if (r < 0.9) type = 'golem';
            else type = 'shielded';
        }

        gameState.enemies.push(new Enemy(startNode.x, startNode.y, type));
    }

    sellTower(tower) {
        tower.sell();
        gameState.grid[tower.y][tower.x] = 0;
        gameState.towers = gameState.towers.filter(t => t !== tower);
        gameState.selectedTower = null;
        this.ui.updateUpgradePanel();
        this.ui.updateButtons();
    }

    getGridPosFromEvent(e) {
        const rect = this.canvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;

        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;

        const canvasX = (clientX - rect.left) * scaleX;
        const canvasY = (clientY - rect.top) * scaleY;

        const gx = Math.floor(canvasX / GAME_CONFIG.tileSize);
        const gy = Math.floor((canvasY - GAME_CONFIG.headerHeight) / GAME_CONFIG.tileSize);
        return { gx, gy, canvasY };
    }

    bindCanvasEvents() {
        const handleStart = (e) => {
            if (!gameState.gameStarted || gameState.gameOver) return;
            const { gx, gy, canvasY } = this.getGridPosFromEvent(e);
            if (canvasY < GAME_CONFIG.headerHeight || gx < 0 || gx >= cols || gy < 0 || gy >= rows) return;

            const existingTower = gameState.towers.find(t => t.x === gx && t.y === gy);
            if (existingTower) {
                soundFX.click();
                gameState.selectedTower = existingTower;
                this.ui.updateUpgradePanel();
                this.ui.updateButtons();
                return;
            }

            gameState.isDragging = true;
            gameState.dragGridX = gx;
            gameState.dragGridY = gy;
        };

        const handleMove = (e) => {
            if (!gameState.isDragging) return;
            if (e.cancelable) e.preventDefault();
            const { gx, gy } = this.getGridPosFromEvent(e);
            gameState.dragGridX = gx;
            gameState.dragGridY = gy;
        };

        const handleEnd = () => {
            if (!gameState.isDragging) return;
            gameState.isDragging = false;

            const gx = gameState.dragGridX;
            const gy = gameState.dragGridY;

            if (gx >= 0 && gx < cols && gy >= 0 && gy < rows) {
                const tileVal = gameState.grid[gy][gx];
                const cost = GAME_CONFIG.towerCosts[gameState.selectedTowerType];

                if ((tileVal === 0 || tileVal === 2 || tileVal === 3 || tileVal === 4) && gameState.coins >= cost) {
                    soundFX.place();
                    gameState.coins -= cost;
                    gameState.grid[gy][gx] = 5;
                    const newTower = new Tower(gx, gy, gameState.selectedTowerType);
                    gameState.towers.push(newTower);
                    gameState.selectedTower = newTower;
                    this.ui.updateUpgradePanel();
                    this.ui.updateButtons();
                } else if (gameState.selectedTower) {
                    gameState.selectedTower = null;
                    this.ui.updateUpgradePanel();
                }
            }
            gameState.dragGridX = -1;
            gameState.dragGridY = -1;
        };

        this.canvas.addEventListener('mousedown', handleStart);
        this.canvas.addEventListener('mousemove', handleMove);
        window.addEventListener('mouseup', handleEnd);

        this.canvas.addEventListener('touchstart', handleStart, { passive: false });
        this.canvas.addEventListener('touchmove', handleMove, { passive: false });
        window.addEventListener('touchend', handleEnd);
    }

    updateSimulationStep() {
        if (gameState.gameOver) return;

        if (gameState.bossWarningTimer > 0) {
            gameState.bossWarningTimer--;
        }

        // Gegner spawnen
        if (gameState.waveInProgress) {
            if (gameState.bossesRemainingToSpawn > 0) {
                gameState.bossSpawnTimer--;
                if (gameState.bossSpawnTimer <= 0) {
                    const startNode = gameState.pathNodes[0];
                    gameState.enemies.push(new Enemy(startNode.x, startNode.y, 'boss'));
                    gameState.bossesRemainingToSpawn--;
                    gameState.bossSpawnTimer = 180;
                }
            }

            if (gameState.enemiesToSpawn > 0) {
                gameState.spawnTimer++;
                if (gameState.spawnTimer >= gameState.spawnInterval) {
                    this.spawnEnemyForWave();
                    gameState.enemiesToSpawn--;
                    gameState.spawnTimer = 0;
                }
            } else if (gameState.enemies.length === 0 && gameState.bossesRemainingToSpawn === 0) {
                gameState.waveInProgress = false;
                soundFX.waveComplete();
                const waveBonus = 20 + gameState.wave * 5;
                gameState.coins += waveBonus;
                gameState.waveBanners.push(new WaveBanner(gameState.wave, gameState.killsThisWave));
                this.ui.updateButtons();
                if (gameState.selectedTower) this.ui.updateUpgradePanel();
            }
        }

        // Slow & Golem-Rage Buffs zurücksetzen und neu berechnen
        for (const enemy of gameState.enemies) {
            enemy.currentSlow = 0;
            enemy.speedBoost = 0;
        }

        for (const enemy of gameState.enemies) {
            if (enemy.type === 'golem' && enemy.hp <= enemy.maxHp * 0.5) {
                for (const other of gameState.enemies) {
                    if (other !== enemy && Math.hypot(other.x - enemy.x, other.y - enemy.y) <= 100) {
                        other.speedBoost = Math.max(other.speedBoost, 0.30);
                    }
                }
            }
        }

        // Türme aktualisieren
        for (const tower of gameState.towers) {
            tower.update();
        }

        // Projektile aktualisieren
        for (let i = gameState.projectiles.length - 1; i >= 0; i--) {
            const p = gameState.projectiles[i];
            p.update();
            if (!p.active) {
                gameState.projectiles.splice(i, 1);
            }
        }

        // Gegner aktualisieren & Treffer/Tod prüfen
        for (let i = gameState.enemies.length - 1; i >= 0; i--) {
            const enemy = gameState.enemies[i];
            enemy.update();

            if (enemy.hp <= 0) {
                soundFX.pop();
                gameState.coins += enemy.reward;
                gameState.killed++;
                gameState.killsThisWave++;
                spawnGibs(gameState.gibs, enemy.x, enemy.y, enemy.type);
                gameState.floatingTexts.push(new FloatingText(enemy.x, enemy.y - 12, `+$${enemy.reward}`, '#00ff00'));

                // Creeper spawnt 2 schnelle Mini-Creeper beim Tod
                if (enemy.type === 'creeper') {
                    const gx = Math.floor(enemy.x / GAME_CONFIG.tileSize);
                    const gy = Math.floor((enemy.y - GAME_CONFIG.headerHeight) / GAME_CONFIG.tileSize);
                    for (let m = 0; m < 2; m++) {
                        const mini = new Enemy(gx, gy, 'minicreeper', enemy.targetIndex);
                        mini.x = enemy.x + (m === 0 ? -8 : 8);
                        mini.y = enemy.y + (m === 0 ? -6 : 6);
                        gameState.enemies.push(mini);
                    }
                }

                gameState.enemies.splice(i, 1);
                this.ui.updateButtons();
                if (gameState.selectedTower) this.ui.updateUpgradePanel();
                continue;
            }

            if (enemy.reachedEnd) {
                gameState.portalStatus = 'DESTROYED';
                gameState.gameOver = true;
                gameState.pendingScore = gameState.killed;
                gameState.pendingWave = gameState.wave;
                soundFX.gameover();
                this.ui.updateButtons();
                this.ui.showGameOverOverlay();
                return;
            }
        }

        // Partikel & Banner aktualisieren
        for (let i = gameState.smokeParticles.length - 1; i >= 0; i--) {
            gameState.smokeParticles[i].update();
            if (gameState.smokeParticles[i].alpha <= 0) gameState.smokeParticles.splice(i, 1);
        }
        for (let i = gameState.explosions.length - 1; i >= 0; i--) {
            gameState.explosions[i].update();
            if (gameState.explosions[i].alpha <= 0) gameState.explosions.splice(i, 1);
        }
        for (let i = gameState.gibs.length - 1; i >= 0; i--) {
            gameState.gibs[i].update();
            if (gameState.gibs[i].alpha <= 0) gameState.gibs.splice(i, 1);
        }
        for (let i = gameState.floatingTexts.length - 1; i >= 0; i--) {
            gameState.floatingTexts[i].update();
            if (gameState.floatingTexts[i].alpha <= 0) gameState.floatingTexts.splice(i, 1);
        }
        for (let i = gameState.waveBanners.length - 1; i >= 0; i--) {
            gameState.waveBanners[i].update();
            if (gameState.waveBanners[i].timer >= gameState.waveBanners[i].duration) {
                gameState.waveBanners.splice(i, 1);
            }
        }
    }

    drawHUD() {
        const ctx = this.ctx;
        const { width, headerHeight } = GAME_CONFIG;

        ctx.fillStyle = '#121212';
        ctx.fillRect(0, 0, width, headerHeight);
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, headerHeight);
        ctx.lineTo(width, headerHeight);
        ctx.stroke();

        ctx.font = 'bold 14px monospace';
        ctx.textBaseline = 'middle';

        ctx.textAlign = 'left';
        ctx.fillStyle = '#00ff00';
        ctx.fillText(`$${gameState.coins}`, 12, headerHeight / 2);

        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffcc00';
        ctx.fillText(`WAVE ${gameState.wave}`, width / 2 - 35, headerHeight / 2);

        ctx.fillStyle = '#cccccc';
        ctx.fillText(`KILLS: ${gameState.killed}`, width / 2 + 65, headerHeight / 2);

        ctx.textAlign = 'right';
        ctx.fillStyle = gameState.portalStatus === 'ON' ? '#00ffff' : '#ff3333';
        ctx.fillText(`PORTAL: ${gameState.portalStatus}`, width - 12, headerHeight / 2);
    }

    drawPlacementPreview() {
        if (!gameState.isDragging) return;
        const gx = gameState.dragGridX;
        const gy = gameState.dragGridY;
        if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) return;

        const { tileSize, headerHeight, towerRanges, towerCosts, towerPreviewColors } = GAME_CONFIG;
        const px = gx * tileSize;
        const py = gy * tileSize + headerHeight;
        const cx = px + tileSize / 2;
        const cy = py + tileSize / 2;

        const tileVal = gameState.grid[gy][gx];
        const cost = towerCosts[gameState.selectedTowerType];
        const canPlace = (tileVal === 0 || tileVal === 2 || tileVal === 3 || tileVal === 4) && gameState.coins >= cost;
        const range = towerRanges[gameState.selectedTowerType];

        const ctx = this.ctx;
        ctx.save();

        // Reichweiten-Kreis
        ctx.beginPath();
        ctx.arc(cx, cy, range, 0, Math.PI * 2);
        ctx.fillStyle = canPlace ? towerPreviewColors[gameState.selectedTowerType] : 'rgba(255, 0, 0, 0.2)';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = canPlace ? 'rgba(0, 255, 0, 0.7)' : 'rgba(255, 0, 0, 0.7)';
        ctx.stroke();

        // Kachel-Markierung
        ctx.fillStyle = canPlace ? 'rgba(0, 255, 0, 0.35)' : 'rgba(255, 0, 0, 0.35)';
        ctx.fillRect(px + 2, py + 2, tileSize - 4, tileSize - 4);
        ctx.strokeStyle = canPlace ? '#00ff00' : '#ff0000';
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 2, py + 2, tileSize - 4, tileSize - 4);

        ctx.restore();
    }

    drawSelectedTowerRange() {
        const tower = gameState.selectedTower;
        if (!tower || tower.type === 'slow') return;

        const { tileSize, headerHeight, towerSelectionColors } = GAME_CONFIG;
        const cx = tower.x * tileSize + tileSize / 2;
        const cy = tower.y * tileSize + headerHeight + tileSize / 2;

        const ctx = this.ctx;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, tower.range, 0, Math.PI * 2);
        ctx.fillStyle = towerSelectionColors[tower.type] || 'rgba(255, 255, 255, 0.15)';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.stroke();
        ctx.restore();
    }

    drawBossWarning() {
        if (gameState.bossWarningTimer <= 0) return;
        const ctx = this.ctx;
        const alpha = 0.5 + Math.sin(Date.now() * 0.02) * 0.5;
        ctx.save();
        ctx.fillStyle = `rgba(255, 0, 0, ${alpha * 0.25})`;
        ctx.fillRect(0, GAME_CONFIG.headerHeight, GAME_CONFIG.width, 44);
        ctx.font = 'bold 18px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = `rgba(255, 60, 60, ${alpha})`;
        ctx.fillText('⚠ WARNING: WITHER BOSS INCOMING ⚠', GAME_CONFIG.width / 2, GAME_CONFIG.headerHeight + 22);
        ctx.restore();
    }

    render() {
        if (!gameState.gameStarted) return;

        const ctx = this.ctx;
        ctx.clearRect(0, 0, GAME_CONFIG.width, GAME_CONFIG.height);

        this.mapRenderer.drawMap();
        this.drawSelectedTowerRange();

        for (const tower of gameState.towers) {
            tower.draw(ctx);
        }

        for (const gib of gameState.gibs) {
            gib.draw(ctx);
        }

        for (const enemy of gameState.enemies) {
            enemy.draw(ctx);
        }

        for (const tower of gameState.towers) {
            tower.drawLaserBeam(ctx);
        }

        for (const proj of gameState.projectiles) {
            proj.draw(ctx);
        }

        for (const smoke of gameState.smokeParticles) {
            smoke.draw(ctx);
        }

        for (const exp of gameState.explosions) {
            exp.draw(ctx);
        }

        for (const ft of gameState.floatingTexts) {
            ft.draw(ctx);
        }

        this.drawPlacementPreview();
        this.drawBossWarning();

        for (const banner of gameState.waveBanners) {
            banner.draw(ctx);
        }

        this.drawHUD();
    }

    gameLoop() {
        if (gameState.gameStarted && !gameState.gameOver) {
            const steps = gameState.gameSpeed >= 2 ? 3 : (gameState.gameSpeed >= 1.5 ? 2 : 1);
            for (let s = 0; s < steps; s++) {
                this.updateSimulationStep();
            }
            this.render();
        }
        requestAnimationFrame(this.gameLoop);
    }
}

window.addEventListener('DOMContentLoaded', () => {
    new GameEngine();
});