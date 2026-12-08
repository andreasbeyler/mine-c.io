export function drawThreatIcons() {
    // 1. Zombie
    const cZombie = document.getElementById('iconZombie');
    if (cZombie) {
        const ctx = cZombie.getContext('2d');
        ctx.clearRect(0, 0, 32, 32);
        ctx.fillStyle = '#388E3C'; ctx.fillRect(10, 4, 12, 10);
        ctx.fillStyle = '#111111'; ctx.fillRect(11, 7, 3, 3); ctx.fillRect(18, 7, 3, 3);
        ctx.fillStyle = '#1B5E20'; ctx.fillRect(14, 11, 4, 2);
        ctx.fillStyle = '#1976D2'; ctx.fillRect(10, 14, 12, 10);
        ctx.fillStyle = '#388E3C'; ctx.fillRect(6, 14, 4, 8); ctx.fillRect(22, 14, 4, 8);
        ctx.fillStyle = '#283593'; ctx.fillRect(10, 24, 12, 6);
        ctx.fillStyle = '#424242'; ctx.fillRect(10, 28, 4, 2); ctx.fillRect(18, 28, 4, 2);
    }

    // 2. Pig
    const cPig = document.getElementById('iconPig');
    if (cPig) {
        const ctx = cPig.getContext('2d');
        ctx.clearRect(0, 0, 32, 32);
        ctx.fillStyle = '#D81B60'; ctx.fillRect(10, 22, 3, 4); ctx.fillRect(20, 22, 3, 4);
        ctx.fillStyle = '#F48FB1'; ctx.fillRect(6, 12, 16, 10);
        ctx.fillStyle = '#F06292'; ctx.fillRect(6, 22, 3, 5); ctx.fillRect(17, 22, 3, 5);
        ctx.fillStyle = '#F48FB1'; ctx.fillRect(20, 10, 8, 8);
        ctx.fillStyle = '#E91E63'; ctx.fillRect(28, 13, 3, 4);
        ctx.fillStyle = '#C2185B'; ctx.fillRect(29, 14, 2, 2);
        ctx.fillStyle = '#111111'; ctx.fillRect(24, 12, 2, 2);
        ctx.fillStyle = '#FFFFFF'; ctx.fillRect(23, 12, 1, 2);
    }

    // 3. Skeleton
    const cSkeleton = document.getElementById('iconSkeleton');
    if (cSkeleton) {
        const ctx = cSkeleton.getContext('2d');
        ctx.clearRect(0, 0, 32, 32);
        ctx.fillStyle = '#e0e0e0'; ctx.fillRect(9, 4, 14, 10);
        ctx.fillStyle = '#111111'; ctx.fillRect(11, 7, 3, 3); ctx.fillRect(18, 7, 3, 3);
        ctx.fillStyle = '#111111'; ctx.fillRect(14, 11, 4, 3);
        ctx.fillStyle = '#dcdcdc'; ctx.fillRect(12, 14, 8, 10);
        ctx.fillStyle = '#222222'; ctx.fillRect(12, 16, 8, 2); ctx.fillRect(12, 20, 8, 2);
        ctx.fillStyle = '#dcdcdc'; ctx.fillRect(7, 14, 4, 9); ctx.fillRect(21, 14, 4, 9);
        ctx.fillStyle = '#a9a9a9'; ctx.fillRect(12, 24, 3, 6); ctx.fillRect(17, 24, 3, 6);
    }

    // 4. Creeper
    const cCreeper = document.getElementById('iconCreeper');
    if (cCreeper) {
        const ctx = cCreeper.getContext('2d');
        ctx.clearRect(0, 0, 32, 32);
        ctx.fillStyle = '#388e3c'; ctx.fillRect(8, 3, 16, 10);
        ctx.fillStyle = '#000000'; ctx.fillRect(10, 6, 3, 3); ctx.fillRect(19, 6, 3, 3);
        ctx.fillStyle = '#000000'; ctx.fillRect(14, 9, 4, 4); ctx.fillRect(11, 12, 3, 3); ctx.fillRect(18, 12, 3, 3);
        ctx.fillStyle = '#2e7d32'; ctx.fillRect(8, 13, 16, 11);
        ctx.fillStyle = '#1b5e20'; ctx.fillRect(10, 24, 12, 5);
    }

    // 5. Spider
    const cSpider = document.getElementById('iconSpider');
    if (cSpider) {
        const ctx = cSpider.getContext('2d');
        ctx.clearRect(0, 0, 32, 32);
        ctx.fillStyle = '#212121'; ctx.fillRect(6, 12, 20, 10);
        ctx.fillStyle = '#111111'; ctx.fillRect(10, 9, 12, 7);
        ctx.fillStyle = '#ff0000'; ctx.fillRect(12, 11, 2, 2); ctx.fillRect(18, 11, 2, 2);
        ctx.fillStyle = '#1a1a1a'; ctx.fillRect(4, 14, 24, 2); ctx.fillRect(4, 19, 24, 2);
    }

    // 6. Iron Golem
    const cGolem = document.getElementById('iconGolem');
    if (cGolem) {
        const ctx = cGolem.getContext('2d');
        ctx.clearRect(0, 0, 32, 32);
        ctx.fillStyle = '#9e9e9e'; ctx.fillRect(5, 5, 22, 22);
        ctx.fillStyle = '#757575'; ctx.fillRect(8, 8, 16, 16);
        ctx.fillStyle = '#d32f2f'; ctx.fillRect(15, 15, 3, 3);
        ctx.fillStyle = '#212121'; ctx.fillRect(10, 10, 3, 3); ctx.fillRect(19, 10, 3, 3);
    }

    // 7. Shield Tank
    const cShielded = document.getElementById('iconShielded');
    if (cShielded) {
        const ctx = cShielded.getContext('2d');
        ctx.clearRect(0, 0, 32, 32);
        ctx.fillStyle = '#263238'; ctx.fillRect(10, 10, 12, 12);
        ctx.fillStyle = '#455a64'; ctx.fillRect(12, 12, 8, 8);
        ctx.fillStyle = '#000000'; ctx.fillRect(13, 13, 6, 3);
        ctx.fillStyle = '#00ffff'; ctx.fillRect(14, 14, 4, 1);
        ctx.fillStyle = '#795548'; ctx.fillRect(23, 14, 2, 4);
        ctx.fillStyle = '#00ffff'; ctx.fillRect(22, 5, 3, 9);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(23, 5, 1, 9);
        ctx.fillStyle = '#37474f'; ctx.fillRect(4, 11, 6, 8);
        ctx.fillStyle = '#00ffff'; ctx.fillRect(6, 13, 2, 4);
        ctx.fillStyle = '#00ffff'; ctx.fillRect(5, 14, 4, 2);
    }

    // 8. Wither Boss
    const cBoss = document.getElementById('iconBoss');
    if (cBoss) {
        const ctx = cBoss.getContext('2d');
        ctx.clearRect(0, 0, 32, 32);
        ctx.fillStyle = '#111111'; ctx.fillRect(4, 10, 24, 18);
        ctx.fillStyle = '#555555'; ctx.fillRect(6, 12, 20, 14);
        ctx.fillStyle = '#333333'; ctx.fillRect(3, 5, 8, 8); ctx.fillRect(12, 3, 8, 9); ctx.fillRect(21, 5, 8, 8);
        ctx.fillStyle = '#ffcc00'; ctx.fillRect(4, 7, 5, 3); ctx.fillRect(23, 7, 5, 3);
        ctx.fillStyle = '#ff1744'; ctx.fillRect(5, 8, 2, 2); ctx.fillRect(15, 5, 3, 3); ctx.fillRect(23, 8, 2, 2);
    }
}

export function drawTowerIcons() {
    // 1. Basic Tower
    const cBasic = document.getElementById('btnIconBasic');
    if (cBasic) {
        const ctx = cBasic.getContext('2d');
        ctx.clearRect(0, 0, 20, 20);
        ctx.fillStyle = '#555555'; ctx.fillRect(2, 2, 16, 16);
        ctx.fillStyle = '#777777'; ctx.fillRect(4, 4, 12, 12);
        ctx.fillStyle = '#333333'; ctx.fillRect(8, 8, 10, 4);
        ctx.fillStyle = '#00ff00'; ctx.fillRect(10, 6, 3, 2);
    }

    // 2. Slow Tower
    const cSlow = document.getElementById('btnIconSlow');
    if (cSlow) {
        const ctx = cSlow.getContext('2d');
        ctx.clearRect(0, 0, 20, 20);
        ctx.fillStyle = '#1565c0'; ctx.fillRect(2, 2, 16, 16);
        ctx.fillStyle = '#42a5f5'; ctx.fillRect(4, 4, 12, 12);
        ctx.fillStyle = '#90caf9';
        ctx.beginPath(); ctx.moveTo(10, 5); ctx.lineTo(15, 10); ctx.lineTo(10, 15); ctx.lineTo(5, 10); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.fillRect(9, 9, 2, 2);
    }

    // 3. Laser Tower
    const cLaser = document.getElementById('btnIconLaser');
    if (cLaser) {
        const ctx = cLaser.getContext('2d');
        ctx.clearRect(0, 0, 20, 20);
        ctx.fillStyle = '#006064'; ctx.fillRect(2, 2, 16, 16);
        ctx.fillStyle = '#00bcd4'; ctx.fillRect(4, 4, 12, 12);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(7, 8, 8, 4);
        ctx.fillStyle = '#00ffff'; ctx.fillRect(9, 9, 2, 2);
    }

    // 4. Fire Tower
    const cFire = document.getElementById('btnIconFire');
    if (cFire) {
        const ctx = cFire.getContext('2d');
        ctx.clearRect(0, 0, 20, 20);
        ctx.fillStyle = '#212121'; ctx.fillRect(2, 2, 16, 16);
        ctx.fillStyle = '#d84315'; ctx.fillRect(4, 4, 12, 12);
        ctx.fillStyle = '#ff5722'; ctx.fillRect(7, 7, 8, 6);
        ctx.fillStyle = '#ffeb3b'; ctx.fillRect(10, 6, 3, 2);
    }
}