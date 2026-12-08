import { GAME_CONFIG } from './config.js';

export const cols = GAME_CONFIG.width / GAME_CONFIG.tileSize;
export const rows = (GAME_CONFIG.height - GAME_CONFIG.headerHeight) / GAME_CONFIG.tileSize;

export const gameState = {
    currentUser: null,
    currentUsername: 'Anonymous',

    gameStarted: false,
    selectedTowerType: 'basic',
    leaderboardData: [],
    pendingScore: 0,
    pendingWave: 0,
    soundEnabled: true,

    pathNodes: [],
    grid: Array.from({ length: rows }, () => Array(cols).fill(0)),

    enemies: [],
    towers: [],
    projectiles: [],
    smokeParticles: [],
    explosions: [],
    gibs: [],
    floatingTexts: [],
    waveBanners: [],

    wave: 0,
    coins: GAME_CONFIG.initialCoins,
    killed: 0,
    killsThisWave: 0,
    portalStatus: 'ON',
    gameOver: false,

    enemiesToSpawn: 0,
    spawnTimer: 0,
    spawnInterval: 70,
    waveInProgress: false,
    gameSpeed: 0.75,

    bossWarningTimer: 0,
    bossSpawnTimer: 0,
    bossesRemainingToSpawn: 0,

    selectedTower: null,
    isDragging: false,
    dragGridX: -1,
    dragGridY: -1
};