import { GAME_CONFIG, MAP_LAYOUTS } from '../config.js';
import { gameState, cols, rows } from '../state.js';

export class MapRenderer {
    constructor(ctx) {
        this.ctx = ctx;
        this.motes = Array.from({ length: 24 }, (_, i) => ({
            phase: i * 1.13,
            xSeed: ((i * 73 + 19) % 100) / 100,
            ySeed: ((i * 41 + 29) % 100) / 100,
            speed: 0.0004 + (i % 5) * 0.00012,
            radius: 1.6 + (i % 3) * 0.7
        }));

        this.birds = Array.from({ length: 4 }, (_, i) => ({
            yRatio: 0.18 + i * 0.21,
            speed: 0.042 + i * 0.011,
            offset: i * 160,
            flapSpeed: 0.014 + i * 0.002,
            scale: 0.85 + (i % 2) * 0.25
        }));

        this.moleHills = [];
    }

    getSpawnDistance(x, y) {
        const startNode = gameState.pathNodes && gameState.pathNodes[0];
        if (!startNode) return Infinity;
        return Math.hypot(x - startNode.x, y - startNode.y);
    }

    isNearSpawn(x, y) {
        return this.getSpawnDistance(x, y) < 1.5;
    }

    isCorruptedZone(x, y) {
        return this.getSpawnDistance(x, y) <= 2.6;
    }

    generateVegetation() {
        this.moleHills = [];
        const freeGrassTiles = [];

        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                if (gameState.grid[y][x] === 0) {
                    if (this.isNearSpawn(x, y)) continue;

                    const corrupted = this.isCorruptedZone(x, y);
                    const rand = Math.random();

                    if (corrupted) {
                        if (rand < 0.28) {
                            gameState.grid[y][x] = 2; // Kahler / verdorbener Baum
                        } else if (rand < 0.42) {
                            gameState.grid[y][x] = 3; // Verdorrter Busch
                        }
                    } else {
                        if (rand < 0.09) {
                            gameState.grid[y][x] = 2; // Baum
                        } else if (rand < 0.19) {
                            gameState.grid[y][x] = 3; // Busch
                        } else if (rand < 0.31) {
                            gameState.grid[y][x] = 4; // Blumenbüschel
                        } else {
                            freeGrassTiles.push({ x, y });
                        }
                    }
                }
            }
        }

        const hillCount = Math.min(3, freeGrassTiles.length);
        for (let i = 0; i < hillCount; i++) {
            const idx = Math.floor(Math.random() * freeGrassTiles.length);
            const tile = freeGrassTiles.splice(idx, 1)[0];
            // Grid bleibt auf 0, damit das Feld normal bebaubar ist
            this.moleHills.push({
                x: tile.x,
                y: tile.y,
                cycleOffset: i * 3700 + Math.random() * 2000,
                cycleDuration: 7500 + i * 1400
            });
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

    drawMeadowBackground() {
        const ctx = this.ctx;
        const { width, height, headerHeight, tileSize } = GAME_CONFIG;
        const playHeight = height - headerHeight;

        const bgGrad = ctx.createLinearGradient(0, headerHeight, width, height);
        bgGrad.addColorStop(0, '#4ca34f');
        bgGrad.addColorStop(0.5, '#3b8a3f');
        bgGrad.addColorStop(1, '#2b6e32');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, headerHeight, width, playHeight);

        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                const px = x * tileSize;
                const py = y * tileSize + headerHeight;
                const seed = x * 37 + y * 91;

                if (gameState.grid[y][x] !== 1) {
                    if ((x + y) % 2 === 0) {
                        ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
                        ctx.fillRect(px, py, tileSize, tileSize);
                    }

                    // Feine Grashalme (ohne runde Flecken-Kacheln)
                    ctx.strokeStyle = 'rgba(185, 245, 150, 0.16)';
                    ctx.lineWidth = 1.3;
                    const gx = px + 8 + (seed % 20);
                    const gy = py + 12 + ((seed * 3) % 18);
                    ctx.beginPath();
                    ctx.moveTo(gx, gy + 5);
                    ctx.lineTo(gx - 2, gy);
                    ctx.moveTo(gx + 3, gy + 5);
                    ctx.lineTo(gx + 5, gy + 1);
                    ctx.stroke();

                    if (seed % 17 === 0) {
                        ctx.fillStyle = 'rgba(210, 220, 210, 0.18)';
                        ctx.beginPath();
                        ctx.ellipse(px + 11, py + 30, 2.5, 1.5, 0.2, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            }
        }
    }

    drawSmoothPath() {
        const ctx = this.ctx;
        const { tileSize, headerHeight } = GAME_CONFIG;
        if (!gameState.pathNodes || gameState.pathNodes.length === 0) return;

        // Deterministischer Pseudo-Zufallszahlengenerator (0..1) für organische, unregelmäßige Verteilung
        const rand01 = (n) => {
            const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
            return x - Math.floor(x);
        };

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const buildPath = () => {
            ctx.beginPath();
            gameState.pathNodes.forEach((node, idx) => {
                const cx = node.x * tileSize + tileSize / 2;
                const cy = node.y * tileSize + headerHeight + tileSize / 2;
                if (idx === 0) ctx.moveTo(cx, cy);
                else ctx.lineTo(cx, cy);
            });
        };

        // 1. Weicher dunkler Wald-/Moos-Saum außen
        buildPath();
        ctx.strokeStyle = 'rgba(22, 36, 16, 0.56)';
        ctx.lineWidth = tileSize + 9;
        ctx.stroke();

        // 2. Festgetretener dunkler Erdrand
        buildPath();
        ctx.strokeStyle = '#543e2b';
        ctx.lineWidth = tileSize - 1;
        ctx.stroke();

        // 3. Hauptpfad in warmem Erd-/Lehmton
        const pathGrad = ctx.createLinearGradient(0, headerHeight, GAME_CONFIG.width, GAME_CONFIG.height);
        pathGrad.addColorStop(0, '#9d7a53');
        pathGrad.addColorStop(0.5, '#896743');
        pathGrad.addColorStop(1, '#745435');
        buildPath();
        ctx.strokeStyle = pathGrad;
        ctx.lineWidth = tileSize - 7;
        ctx.stroke();

        // 4. Leicht gewellte, unregelmäßige Laufspur statt starrer Mittellinie
        buildPath();
        ctx.strokeStyle = 'rgba(216, 184, 140, 0.18)';
        ctx.lineWidth = tileSize * 0.32;
        ctx.stroke();

        // 5. Organische & zufällig wirkende Details entlang der Segmente
        const leafPalette = ['#c77c30', '#b55924', '#d69f3e', '#6c8f3b', '#8d5b2c'];

        for (let i = 1; i < gameState.pathNodes.length; i++) {
            const prev = gameState.pathNodes[i - 1];
            const curr = gameState.pathNodes[i];
            const x1 = prev.x * tileSize + tileSize / 2;
            const y1 = prev.y * tileSize + headerHeight + tileSize / 2;
            const x2 = curr.x * tileSize + tileSize / 2;
            const y2 = curr.y * tileSize + headerHeight + tileSize / 2;
            const segLen = Math.hypot(x2 - x1, y2 - y1);
            if (segLen < 4) continue;

            const dirX = (x2 - x1) / segLen;
            const dirY = (y2 - y1) / segLen;
            const perpX = -dirY;
            const perpY = dirX;

            // Unregelmäßige Erd- und Moosflecken (auch leicht am Rand)
            const patchCount = Math.max(4, Math.floor(segLen / 16));
            for (let p = 0; p < patchCount; p++) {
                const baseSeed = i * 911 + p * 73;
                const along = (rand01(baseSeed + 1) * 0.88 + 0.06) * segLen;
                const latNorm = rand01(baseSeed + 2) * 2 - 1; // -1..1
                const latDist = latNorm * ((tileSize - 4) * 0.48);

                const px = x1 + dirX * along + perpX * latDist;
                const py = y1 + dirY * along + perpY * latDist;
                const rx = 4 + rand01(baseSeed + 3) * 6.5;
                const ry = 2.2 + rand01(baseSeed + 4) * 3.2;
                const rot = rand01(baseSeed + 5) * Math.PI * 2;

                const isEdgeMoss = Math.abs(latNorm) > 0.65 && rand01(baseSeed + 6) > 0.35;
                ctx.fillStyle = isEdgeMoss
                    ? `rgba(52, 84, 34, ${0.18 + rand01(baseSeed + 7) * 0.14})`
                    : `rgba(88, 58, 34, ${0.16 + rand01(baseSeed + 8) * 0.15})`;

                ctx.beginPath();
                ctx.ellipse(px, py, rx, ry, rot, 0, Math.PI * 2);
                ctx.fill();
            }

            // Zufällig verteilte Kiesel, Laubblätter und Äste (mit natürlichen Lücken & Gruppen)
            const propCount = Math.max(6, Math.floor(segLen / 9));
            for (let k = 0; k < propCount; k++) {
                const seed = i * 1777 + k * 139;
                const rType = rand01(seed + 1);
                if (rType < 0.24) continue; // Natürliche Lücken, damit der Pfad nicht überladen wirkt

                const along = (rand01(seed + 2) * 0.92 + 0.04) * segLen;
                const latNorm = rand01(seed + 3) * 2 - 1;
                const latDist = latNorm * ((tileSize - 11) * 0.46);

                const px = x1 + dirX * along + perpX * latDist;
                const py = y1 + dirY * along + perpY * latDist;
                const angle = rand01(seed + 4) * Math.PI * 2;

                if (rType < 0.58) {
                    // Kieselstein mit variierender Form und Schattierung
                    const radX = 1.5 + rand01(seed + 5) * 2.2;
                    const radY = 1.0 + rand01(seed + 6) * 1.2;
                    const lightStone = rand01(seed + 7) > 0.48;

                    const g = ctx.createRadialGradient(px - radX * 0.3, py - radY * 0.3, 0.3, px, py, radX + 1);
                    if (lightStone) {
                        g.addColorStop(0, '#ebe3ce');
                        g.addColorStop(1, '#857c6e');
                    } else {
                        g.addColorStop(0, '#9a9389');
                        g.addColorStop(1, '#443d36');
                    }

                    ctx.fillStyle = g;
                    ctx.beginPath();
                    ctx.ellipse(px, py, radX, radY, angle, 0, Math.PI * 2);
                    ctx.fill();
                } else if (rType < 0.84) {
                    // Laubblatt mit zufälliger Farbe, Größe und leichtem Knick
                    const color = leafPalette[Math.floor(rand01(seed + 8) * leafPalette.length)];
                    const len = 2.2 + rand01(seed + 9) * 2.0;
                    const wid = 1.1 + rand01(seed + 10) * 1.0;

                    ctx.save();
                    ctx.translate(px, py);
                    ctx.rotate(angle);

                    ctx.fillStyle = color;
                    ctx.beginPath();
                    ctx.ellipse(0, 0, len, wid, 0, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.strokeStyle = 'rgba(48, 28, 12, 0.45)';
                    ctx.lineWidth = 0.6;
                    ctx.beginPath();
                    ctx.moveTo(-len * 0.75, 0);
                    ctx.lineTo(len * 0.75, 0);
                    ctx.stroke();

                    ctx.restore();
                } else {
                    // Kleiner Ast / Zweig mit variierender Länge, Biegung und Abzweigung
                    const len = 4.5 + rand01(seed + 11) * 5.5;
                    const curve = (rand01(seed + 12) * 2 - 1) * 2.2;
                    const branchAt = 0.35 + rand01(seed + 13) * 0.35;
                    const branchLen = 2.0 + rand01(seed + 14) * 2.8;
                    const branchSide = rand01(seed + 15) > 0.5 ? 1 : -1;

                    ctx.save();
                    ctx.translate(px, py);
                    ctx.rotate(angle);

                    ctx.strokeStyle = rand01(seed + 16) > 0.5 ? '#4a2e19' : '#3b2414';
                    ctx.lineWidth = 1.1 + rand01(seed + 17) * 0.65;

                    ctx.beginPath();
                    ctx.moveTo(-len * 0.5, 0);
                    ctx.quadraticCurveTo(0, curve, len * 0.5, 0);
                    ctx.stroke();

                    if (rand01(seed + 18) > 0.25) {
                        const bx = -len * 0.5 + len * branchAt;
                        const by = curve * (1 - Math.abs(branchAt - 0.5) * 1.5);
                        ctx.lineWidth = 0.9;
                        ctx.beginPath();
                        ctx.moveTo(bx, by);
                        ctx.lineTo(bx + branchLen * 0.6, by + branchSide * branchLen);
                        ctx.stroke();
                    }

                    ctx.restore();
                }
            }
        }

        ctx.restore();
    }

    drawSmallFire(ctx, x, y, now, phase) {
        const flicker = Math.sin(now * 0.016 + phase) * 1.6;
        const sway = Math.cos(now * 0.011 + phase) * 2.0;

        ctx.save();

        const glow = ctx.createRadialGradient(x, y - 2, 1, x, y - 2, 15 + flicker);
        glow.addColorStop(0, 'rgba(255, 160, 40, 0.46)');
        glow.addColorStop(0.6, 'rgba(255, 70, 20, 0.18)');
        glow.addColorStop(1, 'rgba(255, 70, 20, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y - 2, 15 + flicker, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#3b2418';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x - 4, y + 1);
        ctx.lineTo(x + 4, y - 1);
        ctx.moveTo(x - 3, y - 1);
        ctx.lineTo(x + 4, y + 1);
        ctx.stroke();

        ctx.fillStyle = '#ff6d00';
        ctx.beginPath();
        ctx.moveTo(x - 4.8, y);
        ctx.quadraticCurveTo(x - 4.2, y - 7.5 - flicker * 0.5, x + sway, y - 12 - flicker);
        ctx.quadraticCurveTo(x + 4.8, y - 7.5 - flicker * 0.5, x + 4.8, y);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffd54f';
        ctx.beginPath();
        ctx.moveTo(x - 2.3, y);
        ctx.quadraticCurveTo(x - 1.5, y - 5.5, x + sway * 0.6, y - 8.2 - flicker * 0.5);
        ctx.quadraticCurveTo(x + 2.3, y - 5.5, x + 2.3, y);
        ctx.closePath();
        ctx.fill();

        // Aufsteigender kleiner Funke
        const sparkT = ((now * 0.0018 + phase) % 1);
        const sparkY = y - 10 - sparkT * 10;
        const sparkX = x + sway * 0.5 + Math.sin(now * 0.01 + phase) * 2.5;
        ctx.fillStyle = `rgba(255, 210, 90, ${1 - sparkT})`;
        ctx.beginPath();
        ctx.arc(sparkX, sparkY, 1.3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    drawGraveCross(ctx, x, y, tilt = 0.08) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(tilt);

        // Bodenschatten
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(1, 2, 5.5, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Kreuz aus verwittertem Stein/Holz
        ctx.fillStyle = '#5c5855';
        ctx.beginPath();
        ctx.roundRect(-1.8, -11, 3.6, 13, 1);
        ctx.roundRect(-5, -8, 10, 3.2, 1);
        ctx.fill();

        // Helle Kante oben links
        ctx.fillStyle = 'rgba(210, 205, 200, 0.28)';
        ctx.fillRect(-1.5, -10.5, 1.2, 11.5);
        ctx.fillRect(-4.5, -7.7, 9, 1);

        ctx.restore();
    }

    drawMiniSkull(ctx, x, y) {
        ctx.save();
        ctx.translate(x, y);

        // Bodenschatten
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(0.5, 2.5, 5, 2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Schädel-Kopf & Kiefer
        ctx.fillStyle = '#cfc7b8';
        ctx.beginPath();
        ctx.arc(0, -3.5, 4.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#b8afa0';
        ctx.beginPath();
        ctx.roundRect(-2.6, -0.5, 5.2, 2.6, 1);
        ctx.fill();

        // Dunkle Augenhöhlen
        ctx.fillStyle = '#1b1619';
        ctx.beginPath();
        ctx.arc(-1.6, -3.5, 1.25, 0, Math.PI * 2);
        ctx.arc(1.6, -3.5, 1.25, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    drawCorruptionBlend(now = Date.now()) {
        const ctx = this.ctx;
        const { tileSize, headerHeight } = GAME_CONFIG;
        const startNode = gameState.pathNodes && gameState.pathNodes[0];
        if (!startNode) return;

        const cx = startNode.x * tileSize + tileSize / 2;
        const cy = startNode.y * tileSize + headerHeight + tileSize / 2 + 8;
        const breathe = Math.sin(now * 0.002) * 5;

        ctx.save();

        ctx.translate(cx, cy);
        ctx.scale(1.45, 1.15);

        const radius = tileSize * 4.2 + breathe;
        const grad = ctx.createRadialGradient(0, 0, tileSize * 0.25, 0, 0, radius);
        grad.addColorStop(0, 'rgba(18, 12, 16, 0.78)');
        grad.addColorStop(0.28, 'rgba(28, 20, 22, 0.58)');
        grad.addColorStop(0.55, 'rgba(46, 36, 24, 0.34)');
        grad.addColorStop(0.82, 'rgba(54, 48, 26, 0.14)');
        grad.addColorStop(1, 'rgba(54, 48, 26, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        const wind = Math.sin(now * 0.0022) * 1.2;
        ctx.save();
        ctx.lineCap = 'round';

        for (let i = 0; i < 28; i++) {
            const angle = (i * 2.39996 + 0.7) % (Math.PI * 2);
            const normDist = 0.16 + ((i * 17) % 10) * 0.082;
            const bx = cx + Math.cos(angle) * normDist * tileSize * 4.1;
            const by = cy + Math.sin(angle) * normDist * tileSize * 3.3;

            if (by < headerHeight + 4) continue;

            const fade = Math.max(0, 1 - normDist * 0.92);
            if (fade <= 0.06) continue;

            const lean = Math.cos(angle) * 4.5 + wind * 0.6;
            const h = 6 + (i % 4) * 1.5;

            ctx.lineWidth = 1.2 + fade * 0.6;
            ctx.strokeStyle = i % 2 === 0
                ? `rgba(155, 124, 56, ${0.8 * fade})`
                : `rgba(105, 78, 36, ${0.76 * fade})`;

            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.quadraticCurveTo(bx + lean * 0.4, by - h * 0.5, bx + lean, by - h);
            ctx.stroke();
        }

        ctx.restore();

        // Mehr kleine Feuer, Kreuze und Schädel rund um den Berg
        const candidateOffsets = [
            { dx: -1.4, dy: 0.7, kind: 'fire', phase: 0.2 },
            { dx: -2.2, dy: 1.5, kind: 'cross', tilt: -0.14 },
            { dx: -1.6, dy: 2.2, kind: 'fire', phase: 1.3 },
            { dx: -0.9, dy: 1.6, kind: 'skull' },
            { dx: 1.3, dy: 0.7, kind: 'fire', phase: 2.1 },
            { dx: 2.1, dy: 1.3, kind: 'fire', phase: 3.4 },
            { dx: 2.4, dy: 2.0, kind: 'cross', tilt: 0.16 },
            { dx: 1.2, dy: 2.2, kind: 'skull' },
            { dx: 0.9, dy: 1.5, kind: 'fire', phase: 4.5 }
        ];

        for (const item of candidateOffsets) {
            const gx = Math.round(startNode.x + item.dx);
            const gy = Math.round(startNode.y + item.dy);
            if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) continue;
            if (gameState.grid[gy][gx] === 1) continue;

            const px = (startNode.x + item.dx) * tileSize + tileSize / 2;
            const py = (startNode.y + item.dy) * tileSize + headerHeight + tileSize / 2 + 4;
            if (py < headerHeight + 12) continue;

            if (item.kind === 'fire') {
                this.drawSmallFire(ctx, px, py, now, item.phase);
            } else if (item.kind === 'cross') {
                this.drawGraveCross(ctx, px, py, item.tilt);
            } else if (item.kind === 'skull') {
                this.drawMiniSkull(ctx, px, py);
            }
        }
    }

    drawDeadTree(px, py, sway = 0) {
        const ctx = this.ctx;
        const cx = px + 20;
        const topX = cx + sway * 0.7;

        // Düsterer Schatten
        ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
        ctx.beginPath();
        ctx.ellipse(cx + 2, py + 35, 12, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Dunkler, verdorrter Stamm & kahle Äste ohne Blätter
        ctx.strokeStyle = '#2c221e';
        ctx.lineCap = 'round';

        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(cx, py + 35);
        ctx.quadraticCurveTo(cx - 1, py + 24, topX, py + 14);
        ctx.stroke();

        ctx.lineWidth = 2.6;
        // Linker Ast
        ctx.beginPath();
        ctx.moveTo(cx, py + 23);
        ctx.lineTo(topX - 9, py + 15);
        ctx.lineTo(topX - 13, py + 10);
        // Rechter Ast
        ctx.moveTo(cx, py + 21);
        ctx.lineTo(topX + 9, py + 13);
        ctx.lineTo(topX + 12, py + 8);
        // Obere Gabelung
        ctx.moveTo(topX, py + 15);
        ctx.lineTo(topX - 4, py + 6);
        ctx.moveTo(topX, py + 14);
        ctx.lineTo(topX + 5, py + 7);
        ctx.stroke();
    }

    drawTree(px, py, sway = 0, x = 0, y = 0) {
        if (this.isCorruptedZone(x, y)) {
            this.drawDeadTree(px, py, sway);
            return;
        }

        const ctx = this.ctx;
        const cx = px + 20;
        const isPine = (x * 7 + y * 13) % 3 === 0;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.beginPath();
        ctx.ellipse(cx + 2, py + 35, 14, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        const trunkGrad = ctx.createLinearGradient(px + 15, py + 20, px + 25, py + 35);
        trunkGrad.addColorStop(0, '#795548');
        trunkGrad.addColorStop(1, '#3e2723');
        ctx.fillStyle = trunkGrad;
        ctx.beginPath();
        ctx.roundRect(cx - 3.5, py + 21, 7, 14, 2);
        ctx.fill();

        const kx = cx + sway;

        if (isPine) {
            const tiers = [
                { yTop: py + 15, w: 15, h: 12, c1: '#43a047', c2: '#1b5e20' },
                { yTop: py + 9, w: 12, h: 11, c1: '#66bb6a', c2: '#2e7d32' },
                { yTop: py + 3, w: 9, h: 10, c1: '#81c784', c2: '#388e3c' }
            ];
            for (const t of tiers) {
                const g = ctx.createLinearGradient(kx, t.yTop, kx, t.yTop + t.h);
                g.addColorStop(0, t.c1);
                g.addColorStop(1, t.c2);
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.moveTo(kx, t.yTop);
                ctx.lineTo(kx + t.w, t.yTop + t.h);
                ctx.lineTo(kx - t.w, t.yTop + t.h);
                ctx.closePath();
                ctx.fill();
            }
        } else {
            const ky = py + 14;
            const g1 = ctx.createRadialGradient(kx - 4, ky - 6, 2, kx, ky, 17);
            g1.addColorStop(0, '#81c784');
            g1.addColorStop(0.6, '#388e3c');
            g1.addColorStop(1, '#1b5e20');

            ctx.fillStyle = g1;
            ctx.beginPath();
            ctx.arc(kx - 6, ky + 3, 9.5, 0, Math.PI * 2);
            ctx.arc(kx + 6, ky + 3, 9.5, 0, Math.PI * 2);
            ctx.arc(kx, ky - 2, 12.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = 'rgba(200, 250, 190, 0.28)';
            ctx.beginPath();
            ctx.arc(kx - 4, ky - 6, 5.5, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    drawBush(px, py, sway = 0, x = 0, y = 0) {
        if (this.isCorruptedZone(x, y)) {
            this.drawDeadBush(px, py, sway);
            return;
        }

        const ctx = this.ctx;
        const cx = px + 20 + sway * 0.4;
        const cy = py + 25;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.beginPath();
        ctx.ellipse(cx + 1, py + 34, 15, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();

        const bushGrad = ctx.createRadialGradient(cx - 4, cy - 6, 2, cx, cy, 15);
        bushGrad.addColorStop(0, '#76d275');
        bushGrad.addColorStop(0.65, '#2e7d32');
        bushGrad.addColorStop(1, '#1b5e20');

        ctx.fillStyle = bushGrad;
        ctx.beginPath();
        ctx.arc(cx - 7, cy + 2, 8.5, 0, Math.PI * 2);
        ctx.arc(cx + 7, cy + 2, 8.5, 0, Math.PI * 2);
        ctx.arc(cx - 3, cy - 3, 9, 0, Math.PI * 2);
        ctx.arc(cx + 4, cy - 2, 8.5, 0, Math.PI * 2);
        ctx.fill();

        const berries = [
            { dx: -6, dy: 1, c: '#ff7043' },
            { dx: 5, dy: -2, c: '#ffca28' },
            { dx: 1, dy: 4, c: '#ec407a' }
        ];
        for (const b of berries) {
            ctx.fillStyle = b.c;
            ctx.beginPath();
            ctx.arc(cx + b.dx, cy + b.dy, 2.3, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    drawDeadBush(px, py, sway = 0) {
        const ctx = this.ctx;
        const cx = px + 20 + sway * 0.35;
        const baseY = py + 33;

        // Düsterer Bodenschatten
        ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
        ctx.beginPath();
        ctx.ellipse(cx + 1, py + 34, 13, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Verästeltes, blattloses Strauchwerk / Dornengestrüpp
        ctx.strokeStyle = '#362720';
        ctx.lineCap = 'round';

        const branches = [
            { x1: cx, y1: baseY, mx: cx - 3, my: baseY - 6, x2: cx - 11, y2: baseY - 12, w: 2.2 },
            { x1: cx - 7, y1: baseY - 9, mx: cx - 10, my: baseY - 13, x2: cx - 14, y2: baseY - 15, w: 1.5 },
            { x1: cx, y1: baseY, mx: cx + 3, my: baseY - 6, x2: cx + 11, y2: baseY - 11, w: 2.2 },
            { x1: cx + 7, y1: baseY - 8, mx: cx + 10, my: baseY - 12, x2: cx + 14, y2: baseY - 14, w: 1.5 },
            { x1: cx, y1: baseY - 2, mx: cx - 1, my: baseY - 9, x2: cx - 4, y2: baseY - 16, w: 2.0 },
            { x1: cx, y1: baseY - 3, mx: cx + 2, my: baseY - 10, x2: cx + 5, y2: baseY - 15, w: 1.8 },
            { x1: cx - 5, y1: baseY - 5, mx: cx - 8, my: baseY - 6, x2: cx - 12, y2: baseY - 4, w: 1.5 },
            { x1: cx + 5, y1: baseY - 5, mx: cx + 8, my: baseY - 6, x2: cx + 12, y2: baseY - 4, w: 1.5 }
        ];

        for (const b of branches) {
            ctx.lineWidth = b.w;
            ctx.beginPath();
            ctx.moveTo(b.x1, b.y1);
            ctx.quadraticCurveTo(b.mx, b.my, b.x2, b.y2);
            ctx.stroke();
        }
    }

    drawSingleFlower(ctx, baseX, baseY, tipX, tipY, petalColor) {
        ctx.strokeStyle = '#66bb6a';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(baseX, baseY);
        ctx.quadraticCurveTo(baseX, (baseY + tipY) / 2, tipX, tipY);
        ctx.stroke();

        ctx.fillStyle = petalColor;
        for (let i = 0; i < 5; i++) {
            const a = (i * Math.PI * 2) / 5;
            ctx.beginPath();
            ctx.arc(tipX + Math.cos(a) * 3.6, tipY + Math.sin(a) * 3.6, 2.5, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.fillStyle = '#fff176';
        ctx.beginPath();
        ctx.arc(tipX, tipY, 2, 0, Math.PI * 2);
        ctx.fill();
    }

    drawFlower(px, py, sway = 0, x = 0, y = 0, now = Date.now()) {
        const ctx = this.ctx;
        const s = sway * 0.75;
        const alt = (x + y) % 2 === 0;
        const color1 = alt ? '#ff5c8d' : '#ff9e40';
        const color2 = alt ? '#ffd166' : '#f48fb1';

        this.drawSingleFlower(ctx, px + 16, py + 33, px + 15 + s, py + 21, color1);
        this.drawSingleFlower(ctx, px + 25, py + 33, px + 26 + s * 0.8, py + 24, color2);

        if ((x * 11 + y * 19) % 3 === 0) {
            const angle = now * 0.0045 + x + y;
            const bx = px + 20 + Math.cos(angle) * 10;
            const by = py + 15 + Math.sin(angle * 1.6) * 6;
            const wingFlap = Math.sin(now * 0.05) * 2.5;

            ctx.save();
            ctx.translate(bx, by);

            ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
            ctx.beginPath();
            ctx.ellipse(-1, -3.5 - wingFlap * 0.4, 2.5, 1.5, -0.3, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#ffd54f';
            ctx.beginPath();
            ctx.ellipse(0, 0, 3.6, 2.4, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#263238';
            ctx.fillRect(-1, -2.1, 1.3, 4.2);
            ctx.fillRect(1.2, -1.8, 1.2, 3.6);

            ctx.restore();
        }
    }

    drawMoleHill(px, py, hillData, now) {
        const ctx = this.ctx;
        const cx = px + 20;
        const baseY = py + 31;

        const t = ((now + hillData.cycleOffset) % hillData.cycleDuration) / hillData.cycleDuration;
        let peek = 0;
        if (t > 0.55 && t < 0.88) {
            const local = (t - 0.55) / 0.33;
            peek = Math.sin(local * Math.PI);
        }

        // Bodenschatten des Maulwurfshügels
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.beginPath();
        ctx.ellipse(cx + 1, baseY + 1.5, 14.5, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Hinterer Teil des Erdhügels
        const hillBackGrad = ctx.createLinearGradient(cx - 13, baseY - 7, cx + 13, baseY + 2);
        hillBackGrad.addColorStop(0, '#795548');
        hillBackGrad.addColorStop(0.6, '#54382e');
        hillBackGrad.addColorStop(1, '#36221b');

        ctx.fillStyle = hillBackGrad;
        ctx.beginPath();
        ctx.ellipse(cx, baseY + 0.5, 13.5, 6.2, 0, Math.PI, Math.PI * 2);
        ctx.fill();

        // Dunkles Loch oben im Hügel
        ctx.fillStyle = '#1b100c';
        ctx.beginPath();
        ctx.ellipse(cx, baseY - 4.2, 5.2, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();

        if (peek > 0.04) {
            const headY = baseY - 2.5 - peek * 7.5;
            const tilt = Math.sin(now * 0.012 + hillData.cycleOffset) * 0.08;

            ctx.save();
            ctx.beginPath();
            ctx.rect(px - 2, py - 4, GAME_CONFIG.tileSize + 4, baseY - 3.5 - (py - 4));
            ctx.clip();

            ctx.translate(cx, headY);
            ctx.rotate(tilt);

            // Samtiger Maulwurfskopf mit leichtem Fell-Verlauf
            const furGrad = ctx.createRadialGradient(-2, -3, 1, 0, 0, 7.5);
            furGrad.addColorStop(0, '#6d4c41');
            furGrad.addColorStop(0.65, '#3e2723');
            furGrad.addColorStop(1, '#231411');

            ctx.fillStyle = furGrad;
            ctx.beginPath();
            ctx.ellipse(0, 0, 6.6, 5.8, 0, 0, Math.PI * 2);
            ctx.fill();

            // Feiner Lichtschimmer oben auf dem Fell
            ctx.strokeStyle = 'rgba(188, 155, 135, 0.25)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(0, -0.5, 5.2, Math.PI * 1.15, Math.PI * 1.85);
            ctx.stroke();

            // Kleine Grabe-Pfötchen links & rechts an der Seite
            ctx.fillStyle = '#4e342e';
            ctx.beginPath();
            ctx.ellipse(-6.2, 2.5, 2.5, 1.5, -0.35, 0, Math.PI * 2);
            ctx.ellipse(6.2, 2.5, 2.5, 1.5, 0.35, 0, Math.PI * 2);
            ctx.fill();

            // Kleine Augen mit Glanzpunkt
            ctx.fillStyle = '#0d0807';
            ctx.beginPath();
            ctx.arc(-2.4, -1.2, 1.25, 0, Math.PI * 2);
            ctx.arc(2.4, -1.2, 1.25, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
            ctx.beginPath();
            ctx.arc(-2.7, -1.6, 0.45, 0, Math.PI * 2);
            ctx.arc(2.1, -1.6, 0.45, 0, Math.PI * 2);
            ctx.fill();

            // Kleine Schnauze / Nase
            ctx.fillStyle = '#e58a8a';
            ctx.beginPath();
            ctx.ellipse(0, 1.2, 1.8, 1.2, 0, 0, Math.PI * 2);
            ctx.fill();

            // Zarte Schnurrhaare
            ctx.strokeStyle = 'rgba(220, 200, 185, 0.45)';
            ctx.lineWidth = 0.75;
            ctx.beginPath();
            ctx.moveTo(-3.2, 1.0); ctx.lineTo(-6.8, 0.2);
            ctx.moveTo(-3.2, 1.8); ctx.lineTo(-6.5, 2.0);
            ctx.moveTo(3.2, 1.0); ctx.lineTo(6.8, 0.2);
            ctx.moveTo(3.2, 1.8); ctx.lineTo(6.5, 2.0);
            ctx.stroke();

            ctx.restore();
        }

        // Vorderer Teil des Erdhügels, damit der Maulwurf wirklich aus dem Loch herauskommt
        const hillFrontGrad = ctx.createLinearGradient(cx - 13, baseY - 3, cx + 13, baseY + 3);
        hillFrontGrad.addColorStop(0, '#8d6e63');
        hillFrontGrad.addColorStop(0.55, '#5d4037');
        hillFrontGrad.addColorStop(1, '#3b251e');

        ctx.fillStyle = hillFrontGrad;
        ctx.beginPath();
        ctx.ellipse(cx, baseY + 0.5, 13.5, 5.2, 0, 0, Math.PI);
        ctx.fill();

        // Kleine Erdklümpchen am Hügelrand
        ctx.fillStyle = '#4e342e';
        ctx.beginPath();
        ctx.arc(cx - 9.5, baseY + 1.5, 1.5, 0, Math.PI * 2);
        ctx.arc(cx + 8.5, baseY + 2.0, 1.3, 0, Math.PI * 2);
        ctx.arc(cx - 2.5, baseY + 2.5, 1.2, 0, Math.PI * 2);
        ctx.fill();
    }

    drawBirds(now) {
        const ctx = this.ctx;
        const { width, height, headerHeight } = GAME_CONFIG;
        const playHeight = height - headerHeight;

        for (const b of this.birds) {
            const travelSpan = width + 80;
            const x = ((now * b.speed + b.offset) % travelSpan) - 40;
            const baseY = headerHeight + playHeight * b.yRatio;
            const y = baseY + Math.sin(now * 0.0022 + b.offset) * 14;
            const wingY = Math.sin(now * b.flapSpeed + b.offset) * 4.5;

            ctx.save();
            ctx.translate(x, y);
            ctx.scale(b.scale, b.scale);

            ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-6, wingY);
            ctx.quadraticCurveTo(-3, -2, 0, 0);
            ctx.quadraticCurveTo(3, -2, 6, wingY);
            ctx.stroke();

            ctx.restore();
        }
    }

    drawSpawnCave(px, py) {
        const ctx = this.ctx;
        const { tileSize } = GAME_CONFIG;
        const cx = px + tileSize / 2;
        const cy = py + tileSize / 2;

        ctx.save();

        // Weicher Schatten am Fuß des Bergs und Übergang in den Weg
        const groundShadow = ctx.createRadialGradient(cx, cy + 13, 4, cx, cy + 13, 35);
        groundShadow.addColorStop(0, 'rgba(0, 0, 0, 0.52)');
        groundShadow.addColorStop(0.65, 'rgba(0, 0, 0, 0.25)');
        groundShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = groundShadow;
        ctx.beginPath();
        ctx.ellipse(cx + 1, cy + 13, 35, 13, 0, 0, Math.PI * 2);
        ctx.fill();

        // Felsmassiv mit zackigem Bergrücken
        const rockGrad = ctx.createLinearGradient(cx - 34, cy - 30, cx + 34, cy + 16);
        rockGrad.addColorStop(0, '#5a606e');
        rockGrad.addColorStop(0.55, '#343844');
        rockGrad.addColorStop(1, '#1b1d24');

        ctx.fillStyle = rockGrad;
        ctx.beginPath();
        ctx.moveTo(cx - 34, cy + 12);
        ctx.lineTo(cx - 28, cy - 7);
        ctx.lineTo(cx - 19, cy - 24);
        ctx.lineTo(cx - 10, cy - 15);
        ctx.lineTo(cx, cy - 30);
        ctx.lineTo(cx + 11, cy - 16);
        ctx.lineTo(cx + 21, cy - 23);
        ctx.lineTo(cx + 29, cy - 6);
        ctx.lineTo(cx + 35, cy + 12);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#14161c';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Kantigere, versetzte Felsbrocken links am Eingang mit klarer Kantenzeichnung
        const leftRockOuter = ctx.createLinearGradient(cx - 30, cy + 4, cx - 17, cy + 13);
        leftRockOuter.addColorStop(0, '#6b7282');
        leftRockOuter.addColorStop(1, '#363b47');
        ctx.fillStyle = leftRockOuter;
        ctx.beginPath();
        ctx.moveTo(cx - 30, cy + 12);
        ctx.lineTo(cx - 28, cy + 5);
        ctx.lineTo(cx - 21, cy + 4);
        ctx.lineTo(cx - 17, cy + 9);
        ctx.lineTo(cx - 19, cy + 13);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#12141a';
        ctx.lineWidth = 1.3;
        ctx.stroke();

        // Heller Lichtakzent oben-links am äußeren Stein
        ctx.strokeStyle = 'rgba(200, 210, 225, 0.38)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(cx - 27.5, cy + 5.5);
        ctx.lineTo(cx - 21.3, cy + 4.5);
        ctx.stroke();

        // Innerer linker Stein mit Kontrast zum äußeren Brocken
        const leftRockInner = ctx.createLinearGradient(cx - 22, cy + 8, cx - 13, cy + 14);
        leftRockInner.addColorStop(0, '#525866');
        leftRockInner.addColorStop(1, '#262932');
        ctx.fillStyle = leftRockInner;
        ctx.beginPath();
        ctx.moveTo(cx - 22, cy + 13);
        ctx.lineTo(cx - 18, cy + 8);
        ctx.lineTo(cx - 13, cy + 10);
        ctx.lineTo(cx - 14, cy + 14);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#12141a';
        ctx.lineWidth = 1.3;
        ctx.stroke();

        // Kantigere, versetzte Felsbrocken rechts am Eingang mit klarer Kantenzeichnung
        const rightRockOuter = ctx.createLinearGradient(cx + 18, cy + 4, cx + 31, cy + 13);
        rightRockOuter.addColorStop(0, '#5d6372');
        rightRockOuter.addColorStop(1, '#2d313c');
        ctx.fillStyle = rightRockOuter;
        ctx.beginPath();
        ctx.moveTo(cx + 18, cy + 9);
        ctx.lineTo(cx + 22, cy + 4);
        ctx.lineTo(cx + 29, cy + 5);
        ctx.lineTo(cx + 31, cy + 12);
        ctx.lineTo(cx + 20, cy + 13);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#12141a';
        ctx.lineWidth = 1.3;
        ctx.stroke();

        // Heller Lichtakzent oben am äußeren rechten Stein
        ctx.strokeStyle = 'rgba(200, 210, 225, 0.32)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(cx + 22.3, cy + 4.5);
        ctx.lineTo(cx + 28.5, cy + 5.5);
        ctx.stroke();

        // Innerer rechter Stein
        const rightRockInner = ctx.createLinearGradient(cx + 13, cy + 8, cx + 22, cy + 14);
        rightRockInner.addColorStop(0, '#494f5c');
        rightRockInner.addColorStop(1, '#22252e');
        ctx.fillStyle = rightRockInner;
        ctx.beginPath();
        ctx.moveTo(cx + 13, cy + 10);
        ctx.lineTo(cx + 18, cy + 8);
        ctx.lineTo(cx + 22, cy + 13);
        ctx.lineTo(cx + 14, cy + 14);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#12141a';
        ctx.lineWidth = 1.3;
        ctx.stroke();

        // Natürlicher, unregelmäßiger Höhleneingang mit weichem Auslauf in den Weg
        const caveGrad = ctx.createLinearGradient(cx, cy - 11, cx, cy + 16);
        caveGrad.addColorStop(0, '#040507');
        caveGrad.addColorStop(0.68, '#090b10');
        caveGrad.addColorStop(1, 'rgba(12, 14, 20, 0)');

        ctx.fillStyle = caveGrad;
        ctx.beginPath();
        ctx.moveTo(cx - 14, cy + 15);
        ctx.lineTo(cx - 15, cy + 1);
        ctx.lineTo(cx - 10, cy - 7);
        ctx.lineTo(cx - 3, cy - 10);
        ctx.lineTo(cx + 4, cy - 11);
        ctx.lineTo(cx + 11, cy - 6);
        ctx.lineTo(cx + 15, cy + 2);
        ctx.lineTo(cx + 14, cy + 15);
        ctx.closePath();
        ctx.fill();

        // Scharfe Fels-Überhangkante oben über dem Eingang
        ctx.strokeStyle = '#5a6172';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx - 15, cy + 1);
        ctx.lineTo(cx - 10, cy - 7);
        ctx.lineTo(cx - 3, cy - 10);
        ctx.lineTo(cx + 4, cy - 11);
        ctx.lineTo(cx + 11, cy - 6);
        ctx.lineTo(cx + 15, cy + 2);
        ctx.stroke();

        ctx.restore();
    }

    drawLightningBolt(ctx, x1, y1, x2, y2, seed, colorMain, colorGlow, alpha) {
        const midX = (x1 + x2) * 0.5 + Math.sin(seed * 13.7) * 5.5;
        const midY = (y1 + y2) * 0.5 + Math.cos(seed * 9.3) * 5.5;
        const q1X = (x1 + midX) * 0.5 + Math.cos(seed * 5.1) * 2.5;
        const q1Y = (y1 + midY) * 0.5 + Math.sin(seed * 7.7) * 2.5;

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Weicher Glüh-Strich
        ctx.strokeStyle = colorGlow;
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(q1X, q1Y);
        ctx.lineTo(midX, midY);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        // Scharfer Blitz-Kern
        ctx.strokeStyle = colorMain;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(q1X, q1Y);
        ctx.lineTo(midX, midY);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.restore();
    }

    drawStandingPortal(px, py, isActive) {
        const ctx = this.ctx;
        const { tileSize } = GAME_CONFIG;
        const cx = px + tileSize / 2;
        const cy = py + tileSize / 2 - 2;
        const now = Date.now();
        const pulse = 1 + Math.sin(now * 0.0065) * 0.09;

        // Zyklus für unregelmäßige Energie-Eruptionen & Blitze (alle ~2,4 Sekunden)
        const burstCycle = 2400;
        const burstPhase = (now % burstCycle) / burstCycle;
        const burstIndex = Math.floor(now / burstCycle);
        const isBursting = burstPhase < 0.24;
        const burstStrength = isBursting ? Math.sin((burstPhase / 0.24) * Math.PI) : 0;

        const glowColor = isActive ? 'rgba(14, 165, 233, 0.34)' : 'rgba(220, 38, 38, 0.38)';
        const deepColor = isActive ? '#0369a1' : '#7f1d1d';
        const midColor = isActive ? '#0284c7' : '#b91c1c';
        const brightSwirl = isActive ? 'rgba(125, 211, 252, 0.78)' : 'rgba(252, 165, 165, 0.78)';
        const softSwirl = isActive ? 'rgba(56, 189, 248, 0.45)' : 'rgba(248, 113, 113, 0.45)';
        const sparkColor = isActive ? '#e0f2fe' : '#fee2e2';
        const boltCore = isActive ? '#e0f7ff' : '#ffe4e6';
        const boltGlow = isActive ? 'rgba(56, 189, 248, 0.65)' : 'rgba(244, 63, 94, 0.65)';

        ctx.save();

        // 1. Weicher Übergang in die Umgebung (Moos-, Erd- und Lichtschleier)
        const envBlend = ctx.createRadialGradient(cx, cy + 8, 6, cx, cy + 8, 42);
        envBlend.addColorStop(0, 'rgba(34, 58, 32, 0.42)');
        envBlend.addColorStop(0.55, 'rgba(46, 92, 42, 0.16)');
        envBlend.addColorStop(1, 'rgba(46, 92, 42, 0)');
        ctx.fillStyle = envBlend;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 8, 44, 24, 0, 0, Math.PI * 2);
        ctx.fill();

        const auraRadius = (36 + burstStrength * 12) * pulse;
        const aura = ctx.createRadialGradient(cx, cy, 4, cx, cy, auraRadius);
        aura.addColorStop(0, isActive ? `rgba(56, 189, 248, ${0.34 + burstStrength * 0.25})` : glowColor);
        aura.addColorStop(0.65, isActive ? 'rgba(2, 132, 199, 0.1)' : 'rgba(185, 28, 28, 0.12)');
        aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(cx, cy, auraRadius, 0, Math.PI * 2);
        ctx.fill();

        // Bodenschatten unter dem alten Bauwerk
        ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
        ctx.beginPath();
        ctx.ellipse(cx + 1, cy + 18, 31, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // 2. Verwitterter Steinsockel
        const stoneBaseGrad = ctx.createLinearGradient(cx - 29, cy - 25, cx + 29, cy + 19);
        stoneBaseGrad.addColorStop(0, '#a8b0a5');
        stoneBaseGrad.addColorStop(0.55, '#828a80');
        stoneBaseGrad.addColorStop(1, '#586058');

        ctx.fillStyle = stoneBaseGrad;
        ctx.beginPath();
        ctx.roundRect(cx - 28, cy + 11, 56, 8, 4);
        ctx.fill();

        // 3. Ältere, leicht unregelmäßige Steinsäulen links & rechts
        ctx.fillStyle = stoneBaseGrad;
        ctx.beginPath();
        ctx.roundRect(cx - 25, cy - 16, 10, 28, [4, 2, 2, 4]);
        ctx.roundRect(cx + 15, cy - 16, 10, 28, [2, 4, 4, 2]);
        ctx.fill();

        ctx.fillStyle = '#9aa397';
        ctx.beginPath();
        ctx.roundRect(cx - 27, cy - 24, 54, 9, [5, 5, 2, 2]);
        ctx.fill();

        ctx.fillStyle = '#8b9488';
        ctx.beginPath();
        ctx.roundRect(cx - 24, cy - 27, 8, 4, 2);
        ctx.roundRect(cx - 4, cy - 29, 9, 6, 2);
        ctx.roundRect(cx + 16, cy - 26, 7, 3, 2);
        ctx.fill();

        // Verwitterungs-Risse und dunkle Kerben
        ctx.strokeStyle = 'rgba(42, 48, 42, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy - 24);
        ctx.lineTo(cx - 9, cy - 15);
        ctx.moveTo(cx + 11, cy - 24);
        ctx.lineTo(cx + 10, cy - 15);

        ctx.moveTo(cx - 25, cy - 7);
        ctx.lineTo(cx - 19, cy - 5);
        ctx.lineTo(cx - 15, cy - 6);
        ctx.moveTo(cx - 22, cy + 3);
        ctx.lineTo(cx - 15, cy + 4);

        ctx.moveTo(cx + 15, cy - 6);
        ctx.lineTo(cx + 21, cy - 4);
        ctx.lineTo(cx + 25, cy - 5);
        ctx.moveTo(cx + 15, cy + 3);
        ctx.lineTo(cx + 22, cy + 5);
        ctx.stroke();

        // Moos-Flecken auf den Steinen
        ctx.fillStyle = 'rgba(74, 128, 52, 0.52)';
        ctx.beginPath();
        ctx.ellipse(cx - 21, cy - 14, 4.5, 2.5, -0.2, 0, Math.PI * 2);
        ctx.ellipse(cx + 19, cy - 12, 4, 2.2, 0.3, 0, Math.PI * 2);
        ctx.ellipse(cx - 6, cy - 23, 5, 2, 0.1, 0, Math.PI * 2);
        ctx.ellipse(cx + 16, cy + 13, 6, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // 4. Magisches Portal-Fenster mit satter Tiefe & lebendiger Bewegung
        const winX = cx - 14;
        const winY = cy - 14;
        const winW = 28;
        const winH = 25;
        const centerY = cy - 1.5;

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(winX, winY, winW, winH, 6);
        ctx.clip();

        const portalGrad = ctx.createRadialGradient(cx, centerY, 1.5, cx, centerY, 17);
        portalGrad.addColorStop(0, isActive ? '#7dd3fc' : '#fca5a5');
        portalGrad.addColorStop(0.42, midColor);
        portalGrad.addColorStop(1, deepColor);
        ctx.fillStyle = portalGrad;
        ctx.fillRect(winX, winY, winW, winH);

        // Kurzer Aufblitz-Schub während einer Eruption
        if (burstStrength > 0.02) {
            ctx.fillStyle = isActive
                ? `rgba(186, 230, 253, ${0.32 * burstStrength})`
                : `rgba(254, 202, 202, ${0.32 * burstStrength})`;
            ctx.fillRect(winX, winY, winW, winH);
        }

        // Äußerer Wirbel
        ctx.save();
        ctx.translate(cx, centerY);
        ctx.rotate(now * 0.0045);
        ctx.lineCap = 'round';
        for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4;
            const rInner = 4.5 + (i % 2) * 2.5;
            const rOuter = 13.5 + Math.sin(now * 0.008 + i) * 1.5;
            ctx.strokeStyle = i % 2 === 0 ? brightSwirl : softSwirl;
            ctx.lineWidth = i % 2 === 0 ? 1.8 : 1.2;
            ctx.beginPath();
            ctx.arc(0, 0, (rInner + rOuter) * 0.5, a, a + 1.05);
            ctx.stroke();
        }
        ctx.restore();

        // Innerer Gegenwirbel
        ctx.save();
        ctx.translate(cx, centerY);
        ctx.rotate(-now * 0.0075);
        ctx.strokeStyle = sparkColor;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 4; i++) {
            const a = (i * Math.PI) / 2;
            ctx.beginPath();
            ctx.arc(0, 0, 5.5 * pulse, a, a + 0.9);
            ctx.stroke();
        }
        ctx.restore();

        // Schwebende magische Funken im Wirbel
        for (let s = 0; s < 7; s++) {
            const orbitAngle = now * (0.003 + (s % 3) * 0.0012) + s * 1.05;
            const orbitRadius = 3.5 + ((s * 3.1) % 8.5);
            const sx = cx + Math.cos(orbitAngle) * orbitRadius;
            const sy = centerY + Math.sin(orbitAngle * 1.25) * (orbitRadius * 0.85);
            const sparkAlpha = 0.35 + Math.sin(now * 0.012 + s * 1.7) * 0.35;

            ctx.fillStyle = sparkColor;
            ctx.globalAlpha = Math.max(0.1, Math.min(0.9, sparkAlpha));
            ctx.beginPath();
            ctx.arc(sx, sy, s % 2 === 0 ? 1.5 : 1.1, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;

        ctx.restore();

        // Gealterter Steinrahmen um das Portal-Fenster
        ctx.strokeStyle = '#5c665b';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(winX, winY, winW, winH, 6);
        ctx.stroke();

        // 5. Eruptionen / Funkenstöße aus dem Portalinneren
        const eruptionCount = 8;
        for (let e = 0; e < eruptionCount; e++) {
            const seed = burstIndex * 19 + e * 7.3;
            const progress = ((now * 0.0014 + e * 0.13 + (burstIndex % 5) * 0.07) % 1);
            const angle = -Math.PI * 0.85 + ((e / (eruptionCount - 1)) * Math.PI * 0.7) + Math.sin(seed) * 0.15;
            const dist = 6 + progress * (18 + (e % 3) * 5);
            const gravityDrop = progress * progress * 7;

            const ex = cx + Math.cos(angle) * dist;
            const ey = centerY + Math.sin(angle) * dist + gravityDrop;
            const alpha = (1 - progress) * (0.55 + burstStrength * 0.45);
            const radius = Math.max(0.8, (1 - progress * 0.6) * (e % 2 === 0 ? 2.1 : 1.5));

            ctx.fillStyle = boltCore;
            ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
            ctx.beginPath();
            ctx.arc(ex, ey, radius, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;

        // 6. Zufällige bläuliche Blitze aus dem Portalinneren
        if (isBursting) {
            const boltCount = 2 + ((burstIndex + Math.floor(burstPhase * 20)) % 2);
            for (let b = 0; b < boltCount; b++) {
                const seed = burstIndex * 31 + b * 17 + Math.floor(burstPhase * 12);
                const startAngle = -Math.PI * 0.9 + ((seed % 100) / 100) * Math.PI * 0.8;
                const boltLen = 13 + ((seed * 3) % 11);

                const x1 = cx + Math.cos(startAngle) * 7;
                const y1 = centerY + Math.sin(startAngle) * 6;
                const x2 = cx + Math.cos(startAngle) * (7 + boltLen);
                const y2 = centerY + Math.sin(startAngle) * (6 + boltLen);

                this.drawLightningBolt(ctx, x1, y1, x2, y2, seed, boltCore, boltGlow, burstStrength * 0.95);
            }
        }

        // 7. Kleine Grashalme am Fuß für weichen Übergang in die Wiese
        const wind = Math.sin(now * 0.0022) * 0.9;
        ctx.strokeStyle = 'rgba(145, 215, 115, 0.55)';
        ctx.lineWidth = 1.3;
        ctx.lineCap = 'round';
        const grassSpots = [
            { x: cx - 31, y: cy + 16, lean: -3 },
            { x: cx - 27, y: cy + 18, lean: -2 },
            { x: cx + 28, y: cy + 17, lean: 3 },
            { x: cx + 32, y: cy + 15, lean: 4 }
        ];
        for (const g of grassSpots) {
            ctx.beginPath();
            ctx.moveTo(g.x, g.y);
            ctx.quadraticCurveTo(g.x + g.lean * 0.4, g.y - 4, g.x + g.lean + wind * 0.5, g.y - 7);
            ctx.stroke();
        }

        ctx.restore();
    }

    drawAtmosphere(now) {
        const ctx = this.ctx;
        const { width, height, headerHeight } = GAME_CONFIG;
        const playHeight = height - headerHeight;

        for (const m of this.motes) {
            const x = ((m.xSeed * width) + Math.sin(now * m.speed + m.phase) * 24 + width) % width;
            const y = headerHeight + ((m.ySeed * playHeight) + Math.cos(now * m.speed * 0.85 + m.phase) * 24 + playHeight) % playHeight;
            const alpha = 0.2 + Math.sin(now * 0.0035 + m.phase) * 0.12;

            ctx.fillStyle = `rgba(235, 255, 205, ${Math.max(0.05, alpha)})`;
            ctx.beginPath();
            ctx.arc(x, y, m.radius, 0, Math.PI * 2);
            ctx.fill();
        }

        const vig = ctx.createRadialGradient(
            width / 2,
            headerHeight + playHeight / 2,
            Math.min(width, playHeight) * 0.35,
            width / 2,
            headerHeight + playHeight / 2,
            Math.max(width, playHeight) * 0.78
        );
        vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vig.addColorStop(1, 'rgba(0, 0, 0, 0.22)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, headerHeight, width, playHeight);
    }

    drawMap() {
        const { tileSize, headerHeight } = GAME_CONFIG;
        const now = Date.now();
        const sway = Math.sin(now * 0.0024) * 1.4;

        this.drawMeadowBackground();
        this.drawSmoothPath();
        this.drawCorruptionBlend(now);

        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                if (gameState.grid[y][x] === 1) continue;
                const px = x * tileSize;
                const py = y * tileSize + headerHeight;

                if (gameState.grid[y][x] === 2) this.drawTree(px, py, sway, x, y);
                else if (gameState.grid[y][x] === 3) this.drawBush(px, py, sway, x, y);
                else if (gameState.grid[y][x] === 4) this.drawFlower(px, py, sway, x, y, now);
            }
        }

        // Maulwurfshügel ausblenden, falls ein Turm auf das Feld gebaut wurde
        if (Array.isArray(gameState.towers)) {
            this.moleHills = this.moleHills.filter(
                hill => !gameState.towers.some(t => t.x === hill.x && t.y === hill.y)
            );
        }

        for (const hill of this.moleHills) {
            this.drawMoleHill(
                hill.x * tileSize,
                hill.y * tileSize + headerHeight,
                hill,
                now
            );
        }

        const startNode = gameState.pathNodes[0];
        const endNode = gameState.pathNodes[gameState.pathNodes.length - 1];

        this.drawSpawnCave(startNode.x * tileSize, startNode.y * tileSize + headerHeight);
        this.drawStandingPortal(
            endNode.x * tileSize,
            endNode.y * tileSize + headerHeight,
            gameState.portalStatus === 'ON'
        );

        this.drawAtmosphere(now);
        this.drawBirds(now);
    }
}