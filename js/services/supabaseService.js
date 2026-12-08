import { SUPABASE_CONFIG } from '../config.js';
import { gameState } from '../state.js';

export class SupabaseService {
    constructor() {
        this.client = window.supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey);
    }

    async fetchUserProfile(userId) {
        const { data, error } = await this.client
            .from('profiles')
            .select('username')
            .eq('id', userId)
            .single();

        if (!error && data) {
            return data.username;
        }
        return 'Player';
    }

    async getSession() {
        const { data: { session } } = await this.client.auth.getSession();
        return session;
    }

    onAuthStateChange(callback) {
        return this.client.auth.onAuthStateChange(callback);
    }

    async updatePassword(newPassword) {
        return await this.client.auth.updateUser({ password: newPassword });
    }

    async signIn(email, password) {
        return await this.client.auth.signInWithPassword({ email, password });
    }

    async signUp(username, email, password) {
        return await this.client.auth.signUp({
            email,
            password,
            options: {
                data: { username }
            }
        });
    }

    async resetPasswordForEmail(email) {
        return await this.client.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin
        });
    }

    async signOut() {
        return await this.client.auth.signOut();
    }

    async fetchLeaderboard() {
        const { data, error } = await this.client
            .from('leaderboard')
            .select('*')
            .order('score', { ascending: false })
            .order('wave', { ascending: false })
            .limit(10);

        if (!error && data) {
            gameState.leaderboardData = data;
        }
        return gameState.leaderboardData;
    }

    async saveScore(wave, score) {
        if (!gameState.currentUser) return;

        const { data: existingEntry, error: fetchError } = await this.client
            .from('leaderboard')
            .select('score, wave')
            .eq('id', gameState.currentUser.id)
            .maybeSingle();

        if (fetchError) throw fetchError;

        let isNewHighscore = true;
        if (existingEntry) {
            if (wave < existingEntry.wave || (wave === existingEntry.wave && score <= existingEntry.score)) {
                isNewHighscore = false;
            }
        }

        if (isNewHighscore) {
            if (existingEntry) {
                const { data: updateData, error: updateError } = await this.client
                    .from('leaderboard')
                    .update({
                        name: gameState.currentUsername,
                        wave,
                        score,
                        updated_at: new Date().toISOString()
                    })
                    .eq('id', gameState.currentUser.id)
                    .select();

                if (updateError) throw updateError;
                if (!updateData || updateData.length === 0) {
                    throw new Error('Update blockiert!');
                }
            } else {
                const { error: insertError } = await this.client
                    .from('leaderboard')
                    .insert({
                        id: gameState.currentUser.id,
                        name: gameState.currentUsername,
                        wave,
                        score,
                        updated_at: new Date().toISOString()
                    });

                if (insertError) throw insertError;
            }
        }
    }
}