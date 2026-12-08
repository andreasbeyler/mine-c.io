import { GAME_CONFIG, MAP_LAYOUTS } from '../config.js';
import { gameState, cols, rows } from '../state.js';

export class MapRenderer {
    constructor(ctx) {
        this.ctx = ctx;
    }

    generateVegetation() {
        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                if (gameState.grid[y][x] === 0) {
                    const rand = Math.random();
                    if (rand < 0.10) {
                        gameState.grid[y][x] = 2;
                    } else if (rand < 0.25) {
                        gameState.grid[y][x] = 3;
                    } else if (rand < 0.45) {
                        gameState.grid[y][x] = 4;
                    }
                }
            }
        }
    }

    generateMap() {
        const randomMapIndex = Math.floor(Math.random() * MAP_LAYOUTS.length);
        const newNodes = MAP_LAYOUTS[randomMapIndex];

        gameState.pathNodes.length = 0;
        gameState.pathNodes.push(...newNodes);

        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                gameState.grid[y][x] = 0;
            }
        }

        let current = gameState.pathNodes[0];
        gameState.grid[current.y][current.x] = 1;
        for (let i = 1; i < gameState.pathNodes.length; i++) {
            const next = gameState.pathNodes[i];
            if (current.y === next.y) {
                const step = current.x < next.x ? 1 : -1;
                for (let x = current.x; x !== next.x; x += step) gameState.grid[current.y][x] = 1;
            } else if (current.x === next.x) {
                const step = current.y < next.y ? 1 : -1;
                for (let y = current.y; y !== next.y; y += step) gameState.grid[y][current.x] = 1;
            }
            gameState.grid[next.y][next.x] = 1;
            current = next;
        }

        this.generateVegetation();
    }

    drawTree(px, py) {
        const ctx = this.ctx;
        ctx.fillStyle = '#4E342E'; ctx.fillRect(px + 16, py + 22, 8, 14);
        ctx.fillStyle = '#3E2723'; ctx.fillRect(px + 16, py + 22, 3, 14);

        ctx.fillStyle = '#1B5E20';
        ctx.fillRect(px + 6, py + 6, 28, 16);
        ctx.fillRect(px + 10, py + 2, 20, 22);

        ctx.fillStyle = '#2E7D32';
        ctx.fillRect(px + 8, py + 8, 24, 12);
        ctx.fillRect(px + 12, py + 4, 16, 18);

        ctx.fillStyle = '#43A047';
        ctx.fillRect(px + 10, py + 6, 8, 4);
        ctx.fillRect(px + 14, py + 4, 4, 2);
        ctx.fillRect(px + 24, py + 10, 4, 4);
    }

    drawBush(px, py) {
        const ctx = this.ctx;
        ctx.fillStyle = '#1B5E20';
        ctx.fillRect(px + 8, py + 14, 24, 20);
        ctx.fillRect(px + 4, py + 20, 32, 12);
        ctx.fillRect(px + 12, py + 12, 16, 4);

        ctx.fillStyle = '#2E7D32';
        ctx.fillRect(px + 10, py + 16, 20, 16);
        ctx.fillRect(px + 6, py + 22, 28, 8);
        ctx.fillRect(px + 14, py + 14, 12, 4);

        ctx.fillStyle = '#43A047';
        ctx.fillRect(px + 14, py + 14, 6, 2);
        ctx.fillRect(px + 10, py + 18, 4, 4);
        ctx.fillRect(px + 24, py + 22, 6, 2);
        ctx.fillRect(px + 8, py + 24, 2, 2);

        ctx.fillStyle = '#6A1B9A';
        ctx.fillRect(px + 10, py + 24, 4, 4);
        ctx.fillRect(px + 24, py + 16, 4, 4);
        ctx.fillRect(px + 18, py + 26, 4, 4);

        ctx.fillStyle = '#E040FB';
        ctx.fillRect(px + 10, py + 24, 2, 2);
        ctx.fillRect(px + 24, py + 16, 2, 2);
        ctx.fillRect(px + 18, py + 26, 2, 2);
    }

    drawFlower(px, py) {
        const ctx = this.ctx;
        ctx.fillStyle = '#2E7D32';
        ctx.fillRect(px + 19, py + 22, 2, 12);
        ctx.fillStyle = '#4CAF50';
        ctx.fillRect(px + 19, py + 18, 2, 6);

        ctx.fillStyle = '#388E3C';
        ctx.fillRect(px + 15, py + 26, 4, 2);
        ctx.fillRect(px + 21, py + 28, 4, 2);

        ctx.fillStyle = '#4CAF50';
        ctx.fillRect(px + 13, py + 24, 2, 2);
        ctx.fillRect(px + 15, py + 24, 2, 2);
        ctx.fillRect(px + 25, py + 26, 2, 2);

        ctx.fillStyle = '#AD1457';
        ctx.fillRect(px + 14, py + 14, 12, 10);
        ctx.fillRect(px + 16, py + 24, 8, 2);

        ctx.fillStyle = '#D81B60';
        ctx.fillRect(px + 14, py + 12, 12, 10);
        ctx.fillRect(px + 12, py + 14, 16, 6);

        ctx.fillStyle = '#F48FB1';
        ctx.fillRect(px + 14, py + 12, 4, 2);
        ctx.fillRect(px + 22, py + 12, 4, 2);
        ctx.fillRect(px + 12, py + 14, 2, 4);

        ctx.fillStyle = '#F57F17';
        ctx.fillRect(px + 18, py + 16, 4, 4);

        ctx.fillStyle = '#FFEE58';
        ctx.fillRect(px + 18, py + 16, 4, 2);
        ctx.fillRect(px + 18, py + 18, 2, 2);
    }

    drawGrass(px, py, x, y) {
        const ctx = this.ctx;
        const { tileSize } = GAME_CONFIG;
        ctx.fillStyle = (x + y) % 2 === 0 ? '#3E8E41' : '#367C39';
        ctx.fillRect(px, py, tileSize, tileSize);

        const seed = x * 13 + y * 31;
        const numBlades = (seed % 2) + 1;
        ctx.fillStyle = (x + y) % 2 === 0 ? '#2E6930' : '#275B28';
        for (let i = 0; i < numBlades; i++) {
            const bx = px + ((seed * (i + 1) * 7) % (tileSize - 8)) + 4;
            const by = py + ((seed * (i + 2) * 11) % (tileSize - 8)) + 4;
            ctx.fillRect(bx, by, 2, 6);
        }
    }

    drawStonePath(px, py) {
        const ctx = this.ctx;
        const { tileSize } = GAME_CONFIG;
        ctx.fillStyle = '#424242'; ctx.fillRect(px, py, tileSize, tileSize);
        ctx.fillStyle = '#2a2a2a'; ctx.fillRect(px, py, tileSize, 2); ctx.fillRect(px, py, 2, tileSize);

        ctx.fillStyle = '#757575'; ctx.fillRect(px + 2, py + 2, tileSize - 4, tileSize - 4);
        ctx.fillStyle = '#9E9E9E'; ctx.fillRect(px + 4, py + 4, 14, 14); ctx.fillRect(px + 22, py + 4, 14, 14); ctx.fillRect(px + 4, py + 22, 14, 14); ctx.fillRect(px + 22, py + 22, 14, 14);
        ctx.fillStyle = '#616161'; ctx.fillRect(px + 6, py + 6, 10, 10); ctx.fillRect(px + 24, py + 6, 10, 10); ctx.fillRect(px + 6, py + 24, 10, 10); ctx.fillRect(px + 24, py + 24, 10, 10);
    }

    drawBlackHole(px, py) {
        const ctx = this.ctx;
        const { tileSize } = GAME_CONFIG;
        ctx.fillStyle = '#222222'; ctx.fillRect(px, py, tileSize, tileSize);
        ctx.fillStyle = '#111111'; ctx.fillRect(px + 4, py + 4, tileSize - 8, tileSize - 8);
        ctx.fillStyle = '#050505'; ctx.fillRect(px + 8, py + 8, tileSize - 16, tileSize - 16);
        ctx.fillStyle = '#000000'; ctx.fillRect(px + 12, py + 12, tileSize - 24, tileSize - 24);
        const time = Date.now() * 0.003;
        const alphaOuter = 0.2 + Math.sin(time) * 0.2;
        const alphaInner = 0.4 + Math.sin(time + 1) * 0.3;
        ctx.fillStyle = `rgba(138, 43, 226, ${Math.max(0, alphaOuter)})`; ctx.fillRect(px + 10, py + 10, tileSize - 20, tileSize - 20);
        ctx.fillStyle = `rgba(186, 85, 211, ${Math.max(0, alphaInner)})`; ctx.fillRect(px + 14, py + 14, tileSize - 28, tileSize - 28);
    }

    drawStandingPortal(px, py, colorOuter, colorInner, colorCore) {
        const ctx = this.ctx;
        this.drawStonePath(px, py);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)'; ctx.fillRect(px + 4, py + 10, 32, 28);
        ctx.fillStyle = '#1a1a1a'; ctx.fillRect(px + 4, py + 4, 8, 32); ctx.fillStyle = '#3a3a3a'; ctx.fillRect(px + 4, py + 4, 8, 6);
        ctx.fillStyle = '#1a1a1a'; ctx.fillRect(px + 28, py + 4, 8, 32); ctx.fillStyle = '#3a3a3a'; ctx.fillRect(px + 28, py + 4, 8, 6);
        ctx.fillStyle = '#111111'; ctx.fillRect(px + 12, py + 4, 16, 6); ctx.fillStyle = '#2b2b2b'; ctx.fillRect(px + 12, py + 4, 16, 2);
        ctx.fillStyle = colorOuter; ctx.fillRect(px + 12, py + 10, 16, 26);
        ctx.fillStyle = colorInner; ctx.fillRect(px + 14, py + 14, 12, 22);
        ctx.fillStyle = colorCore; ctx.fillRect(px + 18, py + 18, 4, 18);
    }

    drawMap() {
        const { tileSize, headerHeight } = GAME_CONFIG;
        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                const px = x * tileSize;
                const py = y * tileSize + headerHeight;
                if (gameState.grid[y][x] === 1) {
                    this.drawStonePath(px, py);
                } else {
                    this.drawGrass(px, py, x, y);
                    if (gameState.grid[y][x] === 2) this.drawTree(px, py);
                    else if (gameState.grid[y][x] === 3) this.drawBush(px, py);
                    else if (gameState.grid[y][x] === 4) this.drawFlower(px, py);
                }
            }
        }

        const startNode = gameState.pathNodes[0];
        const endNode = gameState.pathNodes[gameState.pathNodes.length - 1];

        this.drawBlackHole(startNode.x * tileSize, startNode.y * tileSize + headerHeight);

        const portalColor = gameState.portalStatus === 'ON' ? 'rgba(0, 153, 204, 0.8)' : 'rgba(204, 0, 0, 0.8)';
        const portalInner = gameState.portalStatus === 'ON' ? 'rgba(0, 255, 255, 0.9)' : 'rgba(255, 51, 51, 0.9)';
        const portalCore = gameState.portalStatus === 'ON' ? '#e6ffff' : '#ffcccc';
        this.drawStandingPortal(endNode.x * tileSize, endNode.y * tileSize + headerHeight, portalColor, portalInner, portalCore);
    }
}