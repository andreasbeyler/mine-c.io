import { GAME_CONFIG } from '../config.js';
import { gameState } from '../state.js';
import { soundFX } from '../audio/SoundFX.js';
import { drawThreatIcons, drawTowerIcons } from './Icons.js';

export class UIManager {
    constructor(supabaseService, callbacks) {
        this.supabaseService = supabaseService;
        this.callbacks = callbacks;
        this.isRecoveringPassword = window.location.hash.includes('type=recovery') ||
                                    window.location.search.includes('type=recovery');

        this.elements = {
            startScreen: document.getElementById('startScreen'),
            gameWrapper: document.getElementById('gameWrapper'),
            playBtn: document.getElementById('playBtn'),

            authSection: document.getElementById('authSection'),
            resetPasswordSection: document.getElementById('resetPasswordSection'),
            userStatusRow: document.getElementById('userStatusRow'),
            loggedInUsername: document.getElementById('loggedInUsername'),
            authUsername: document.getElementById('authUsername'),
            authEmail: document.getElementById('authEmail'),
            authPassword: document.getElementById('authPassword'),
            loginBtn: document.getElementById('loginBtn'),
            registerBtn: document.getElementById('registerBtn'),
            forgotPasswordBtn: document.getElementById('forgotPasswordBtn'),
            logoutBtn: document.getElementById('logoutBtn'),
            authMsg: document.getElementById('authMsg'),

            newPasswordInput: document.getElementById('newPasswordInput'),
            saveNewPasswordBtn: document.getElementById('saveNewPasswordBtn'),
            resetMsg: document.getElementById('resetMsg'),

            newScoreSection: document.getElementById('newScoreSection'),
            loggedInScoreContainer: document.getElementById('loggedInScoreContainer'),
            guestScoreContainer: document.getElementById('guestScoreContainer'),
            nsKilled: document.getElementById('nsKilled'),
            nsWave: document.getElementById('nsWave'),
            saveScoreBtn: document.getElementById('saveScoreBtn'),
            skipScoreBtn: document.getElementById('skipScoreBtn'),
            guestCloseBtn: document.getElementById('guestCloseBtn'),
            leaderboardList: document.getElementById('leaderboardList'),

            privacyModal: document.getElementById('privacyModal'),
            openPrivacyBtn: document.getElementById('openPrivacyBtn'),
            closePrivacyBtn: document.getElementById('closePrivacyBtn'),

            startWaveBtn: document.getElementById('startWaveBtn'),
            selectBasicBtn: document.getElementById('selectBasicBtn'),
            selectSlowBtn: document.getElementById('selectSlowBtn'),
            selectLaserBtn: document.getElementById('selectLaserBtn'),
            selectFireBtn: document.getElementById('selectFireBtn'),
            speedBtn: document.getElementById('speedBtn'),
            soundBtn: document.getElementById('soundBtn'),

            upgradePanel: document.getElementById('upgradePanel'),
            upgradeTitle: document.getElementById('upgradeTitle'),
            upgradeStats: document.getElementById('upgradeStats'),
            upgradeBtn: document.getElementById('upgradeBtn'),
            sellBtn: document.getElementById('sellBtn'),

            gameOverOverlay: document.getElementById('gameOverOverlay'),
            gameOverStats: document.getElementById('gameOverStats'),
            retryBtn: document.getElementById('retryBtn'),
            exitBtn: document.getElementById('exitBtn')
        };

        this.bindEvents();
        drawThreatIcons();
        drawTowerIcons();
    }

    bindEvents() {
        const el = this.elements;

        // Auth Events
        el.loginBtn.addEventListener('click', () => this.handleLogin());
        el.registerBtn.addEventListener('click', () => this.handleRegister());
        el.forgotPasswordBtn.addEventListener('click', () => this.handleForgotPassword());
        el.saveNewPasswordBtn.addEventListener('click', () => this.handleSaveNewPassword());
        el.logoutBtn.addEventListener('click', () => this.handleLogout());

        // Start & Score Events
        el.playBtn.addEventListener('click', () => this.callbacks.onStartGame());
        el.saveScoreBtn.addEventListener('click', () => this.handleSaveScore());
        el.skipScoreBtn.addEventListener('click', () => this.hideScoreSection());
        el.guestCloseBtn.addEventListener('click', () => this.hideScoreSection());

        // Privacy Modal
        el.openPrivacyBtn.addEventListener('click', () => {
            el.privacyModal.style.display = 'flex';
        });
        el.closePrivacyBtn.addEventListener('click', () => {
            el.privacyModal.style.display = 'none';
        });
        el.privacyModal.addEventListener('click', (e) => {
            if (e.target === el.privacyModal) {
                el.privacyModal.style.display = 'none';
            }
        });

        // Tower Selection
        el.selectBasicBtn.addEventListener('click', () => this.selectTowerType('basic'));
        el.selectSlowBtn.addEventListener('click', () => this.selectTowerType('slow'));
        el.selectLaserBtn.addEventListener('click', () => this.selectTowerType('laser'));
        el.selectFireBtn.addEventListener('click', () => this.selectTowerType('fire'));

        // Game Controls
        el.startWaveBtn.addEventListener('click', () => this.callbacks.onStartWave());
        el.speedBtn.addEventListener('click', () => this.toggleSpeed());
        el.soundBtn.addEventListener('click', () => this.toggleSound());

        // Tower Upgrade / Sell
        el.upgradeBtn.addEventListener('click', () => {
            if (gameState.selectedTower) {
                gameState.selectedTower.upgrade(() => {
                    this.updateUpgradePanel();
                    this.updateButtons();
                });
            }
        });

        el.sellBtn.addEventListener('click', () => {
            if (gameState.selectedTower) {
                this.callbacks.onSellTower(gameState.selectedTower);
            }
        });

        // Game Over Controls
        el.retryBtn.addEventListener('click', () => this.callbacks.onRetry());
        el.exitBtn.addEventListener('click', () => this.callbacks.onExit());
    }

    async initAuth() {
        if (this.isRecoveringPassword) {
            this.showResetPassword();
        }

        this.supabaseService.onAuthStateChange(async (event, session) => {
            if (event === 'PASSWORD_RECOVERY') {
                this.isRecoveringPassword = true;
                this.showResetPassword();
                return;
            }
            if (this.isRecoveringPassword) {
                if (session && session.user) {
                    gameState.currentUser = session.user;
                    gameState.currentUsername = await this.supabaseService.fetchUserProfile(session.user.id);
                }
                return;
            }
            await this.applySession(session);
        });

        const session = await this.supabaseService.getSession();
        if (this.isRecoveringPassword) {
            if (session && session.user) {
                gameState.currentUser = session.user;
                gameState.currentUsername = await this.supabaseService.fetchUserProfile(session.user.id);
            }
            this.showResetPassword();
        } else {
            await this.applySession(session);
        }

        await this.refreshLeaderboard();
    }

    async applySession(session) {
        const el = this.elements;
        if (session && session.user) {
            gameState.currentUser = session.user;
            gameState.currentUsername = await this.supabaseService.fetchUserProfile(session.user.id);
            el.authSection.style.display = 'none';
            el.resetPasswordSection.style.display = 'none';
            el.userStatusRow.style.display = 'flex';
            el.loggedInUsername.innerText = `👤 ${gameState.currentUsername}`;
        } else {
            gameState.currentUser = null;
            gameState.currentUsername = 'Anonymous';
            el.authSection.style.display = 'flex';
            el.resetPasswordSection.style.display = 'none';
            el.userStatusRow.style.display = 'none';
        }
    }

    showResetPassword() {
        const el = this.elements;
        el.authSection.style.display = 'none';
        el.userStatusRow.style.display = 'none';
        el.resetPasswordSection.style.display = 'flex';
    }

    async handleLogin() {
        const el = this.elements;
        const email = el.authEmail.value.trim();
        const password = el.authPassword.value.trim();
        if (!email || !password) {
            el.authMsg.style.color = '#ff5555';
            el.authMsg.innerText = 'Bitte E-Mail & Passwort eingeben.';
            return;
        }
        el.authMsg.style.color = '#aaaaaa';
        el.authMsg.innerText = 'Logge ein...';
        const { error } = await this.supabaseService.signIn(email, password);
        if (error) {
            el.authMsg.style.color = '#ff5555';
            el.authMsg.innerText = error.message;
        } else {
            el.authMsg.innerText = '';
            el.authPassword.value = '';
        }
    }

    async handleRegister() {
        const el = this.elements;
        const username = el.authUsername.value.trim();
        const email = el.authEmail.value.trim();
        const password = el.authPassword.value.trim();
        if (!username || !email || !password) {
            el.authMsg.style.color = '#ff5555';
            el.authMsg.innerText = 'Bitte Benutzername, E-Mail & Passwort eingeben.';
            return;
        }
        el.authMsg.style.color = '#aaaaaa';
        el.authMsg.innerText = 'Registriere...';
        const { data, error } = await this.supabaseService.signUp(username, email, password);
        if (error) {
            el.authMsg.style.color = '#ff5555';
            el.authMsg.innerText = error.message;
        } else if (data && !data.session) {
            el.authMsg.style.color = '#00ff00';
            el.authMsg.innerText = 'Registrierung fast fertig! Bitte E-Mail-Postfach prüfen und Link bestätigen.';
            el.authPassword.value = '';
        } else {
            el.authMsg.style.color = '#00ff00';
            el.authMsg.innerText = 'Registrierung erfolgreich! Du bist eingeloggt.';
            el.authPassword.value = '';
        }
    }

    async handleForgotPassword() {
        const el = this.elements;
        const email = el.authEmail.value.trim();
        if (!email) {
            el.authMsg.style.color = '#ff5555';
            el.authMsg.innerText = 'Bitte zuerst oben deine E-Mail-Adresse eingeben.';
            return;
        }
        el.authMsg.style.color = '#aaaaaa';
        el.authMsg.innerText = 'Sende Reset-Link...';
        const { error } = await this.supabaseService.resetPasswordForEmail(email);
        if (error) {
            el.authMsg.style.color = '#ff5555';
            el.authMsg.innerText = error.message;
        } else {
            el.authMsg.style.color = '#00ff00';
            el.authMsg.innerText = 'Reset-Link gesendet! Bitte E-Mail-Postfach prüfen.';
        }
    }

    async handleSaveNewPassword() {
        const el = this.elements;
        const newPw = el.newPasswordInput.value.trim();
        if (newPw.length < 6) {
            el.resetMsg.style.color = '#ff5555';
            el.resetMsg.innerText = 'Passwort muss mindestens 6 Zeichen haben.';
            return;
        }
        el.resetMsg.style.color = '#aaaaaa';
        el.resetMsg.innerText = 'Speichere...';
        const { error } = await this.supabaseService.updatePassword(newPw);
        if (error) {
            el.resetMsg.style.color = '#ff5555';
            el.resetMsg.innerText = error.message;
        } else {
            el.resetMsg.style.color = '#00ff00';
            el.resetMsg.innerText = 'Passwort erfolgreich geändert!';
            el.newPasswordInput.value = '';
            this.isRecoveringPassword = false;
            window.history.replaceState({}, document.title, window.location.pathname);

            const session = await this.supabaseService.getSession();
            setTimeout(async () => {
                el.resetMsg.innerText = '';
                await this.applySession(session);
            }, 1200);
        }
    }

    async handleLogout() {
        this.isRecoveringPassword = false;
        await this.supabaseService.signOut();
    }

    async refreshLeaderboard() {
        const list = this.elements.leaderboardList;
        list.innerHTML = '<div style="color:#666; font-size:13px;">Lade Leaderboard...</div>';
        const data = await this.supabaseService.fetchLeaderboard();
        list.innerHTML = '';

        if (!data || data.length === 0) {
            list.innerHTML = '<div style="color:#666; font-size:13px;">Noch keine Einträge vorhanden.</div>';
            return;
        }

        data.forEach((entry, index) => {
            const row = document.createElement('div');
            row.className = 'leaderboard-row';
            const displayName = entry.name || 'Player';
            row.innerHTML = `<span class="rank-name">${index + 1}. ${this.escapeHtml(displayName)}</span><span class="score">${entry.score} Kills (W${entry.wave})</span>`;
            list.appendChild(row);
        });
    }

    escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    async handleSaveScore() {
        const el = this.elements;
        el.saveScoreBtn.disabled = true;
        el.saveScoreBtn.innerText = 'SAVING...';
        try {
            await this.supabaseService.saveScore(gameState.pendingWave, gameState.pendingScore);
            await this.refreshLeaderboard();
            this.hideScoreSection();
        } catch (err) {
            alert('Fehler beim Speichern: ' + err.message);
        } finally {
            el.saveScoreBtn.disabled = false;
            el.saveScoreBtn.innerText = 'SAVE SCORE';
        }
    }

    hideScoreSection() {
        this.elements.newScoreSection.style.display = 'none';
    }

    showStartScreen(showGameOverStats = false) {
        const el = this.elements;
        el.gameWrapper.style.display = 'none';
        el.gameOverOverlay.style.display = 'none';
        el.startScreen.style.display = 'flex';

        if (showGameOverStats) {
            el.nsKilled.innerText = gameState.pendingScore;
            el.nsWave.innerText = gameState.pendingWave;
            el.newScoreSection.style.display = 'flex';
            if (gameState.currentUser) {
                el.loggedInScoreContainer.style.display = 'flex';
                el.guestScoreContainer.style.display = 'none';
            } else {
                el.loggedInScoreContainer.style.display = 'none';
                el.guestScoreContainer.style.display = 'block';
            }
        } else {
            el.newScoreSection.style.display = 'none';
        }
    }

    showGameScreen() {
        const el = this.elements;
        el.startScreen.style.display = 'none';
        el.gameOverOverlay.style.display = 'none';
        el.gameWrapper.style.display = 'flex';
        this.selectTowerType('basic');
        this.updateUpgradePanel();
        this.updateButtons();
    }

    showGameOverOverlay() {
        const el = this.elements;
        el.gameOverStats.innerText = `Killed: ${gameState.killed} | Wave: ${gameState.wave}`;
        el.gameOverOverlay.style.display = 'flex';
    }

    selectTowerType(type) {
        soundFX.click();
        gameState.selectedTowerType = type;
        gameState.selectedTower = null;
        this.updateUpgradePanel();

        const el = this.elements;
        el.selectBasicBtn.classList.toggle('selected', type === 'basic');
        el.selectSlowBtn.classList.toggle('selected', type === 'slow');
        el.selectLaserBtn.classList.toggle('selected', type === 'laser');
        el.selectFireBtn.classList.toggle('selected', type === 'fire');
    }

    toggleSpeed() {
        soundFX.click();
        if (gameState.gameSpeed < 1) {
            gameState.gameSpeed = 1.5;
            this.elements.speedBtn.innerText = '2x';
        } else if (gameState.gameSpeed < 2) {
            gameState.gameSpeed = 2.25;
            this.elements.speedBtn.innerText = '3x';
        } else {
            gameState.gameSpeed = 0.75;
            this.elements.speedBtn.innerText = '1x';
        }
    }

    toggleSound() {
        gameState.soundEnabled = !gameState.soundEnabled;
        this.elements.soundBtn.innerHTML = gameState.soundEnabled ? '🔊<br>ON' : '🔇<br>OFF';
        if (gameState.soundEnabled) soundFX.click();
    }

    updateButtons() {
        const el = this.elements;
        const { towerCosts } = GAME_CONFIG;

        el.selectBasicBtn.disabled = gameState.coins < towerCosts.basic;
        el.selectSlowBtn.disabled = gameState.coins < towerCosts.slow;
        el.selectLaserBtn.disabled = gameState.coins < towerCosts.laser;
        el.selectFireBtn.disabled = gameState.coins < towerCosts.fire;

        el.startWaveBtn.disabled = gameState.waveInProgress || gameState.gameOver;
        if (!gameState.waveInProgress) {
            el.startWaveBtn.innerText = `Start Wave ${gameState.wave + 1}`;
        } else {
            el.startWaveBtn.innerText = `Wave ${gameState.wave} Active...`;
        }
    }

    updateUpgradePanel() {
        const el = this.elements;
        const tower = gameState.selectedTower;

        if (!tower) {
            el.upgradePanel.style.display = 'none';
            return;
        }

        el.upgradePanel.style.display = 'flex';
        const names = {
            basic: 'Cannon Tower',
            slow: 'Mage Tower',
            laser: 'Laser Tower',
            fire: 'Archer Tower'
        };

        el.upgradeTitle.innerText = `${names[tower.type]} (Lvl ${tower.level})`;

        if (tower.type === 'laser') {
            el.upgradeStats.innerText = `Dmg: ${tower.minDamage}-${tower.maxDamage}/t | Rng: ${tower.range}`;
        } else if (tower.type === 'slow') {
            el.upgradeStats.innerText = `Slow: ${Math.round(tower.slowEffect * 100)}% | Rng: ${tower.range}`;
        } else {
            el.upgradeStats.innerText = `Dmg: ${tower.damage} | Rng: ${tower.range}`;
        }

        const refund = Math.round(tower.totalSpent * 0.5);
        el.sellBtn.innerHTML = `SELL<br>$${refund}`;

        if (tower.level >= 3) {
            el.upgradeBtn.innerHTML = 'MAX<br>LVL';
            el.upgradeBtn.disabled = true;
        } else {
            el.upgradeBtn.innerHTML = `UPGRADE<br>$${tower.upgradeCost}`;
            el.upgradeBtn.disabled = gameState.coins < tower.upgradeCost;
        }
    }
}