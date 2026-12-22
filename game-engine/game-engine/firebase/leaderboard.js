/**
 * Warrior Battle Ludo — Leaderboards & Tournaments (Firebase)
 * Manages Global & Friends rankings and real Tournament registration/brackets.
 * Never inserts fake or simulated users.
 */
(function (global) {
  class LudoLeaderboard {
    constructor(firebaseDb) {
      this.db = firebaseDb || null;
    }

    init(firebaseDb) {
      this.db = firebaseDb;
    }

    ensureDb() {
      if (!this.db) {
        throw new Error('Firebase database is not initialized.');
      }
    }

    // Update a real player's leaderboard entry after a match
    async recordMatchResult(player, won = false, xpEarned = 25) {
      this.ensureDb();
      if (!player || !player.uid) return { ok: false, error: 'Missing player UID.' };

      const ref = this.db.ref(`leaderboard/${player.uid}`);
      const snap = await ref.once('value');
      const prev = snap.exists() ? snap.val() : {
        uid: player.uid,
        name: player.name || 'Warrior',
        wins: 0,
        matches: 0,
        xp: 0,
        coins: player.coins || 0
      };

      const updated = {
        uid: player.uid,
        name: player.name || prev.name,
        wins: (prev.wins || 0) + (won ? 1 : 0),
        matches: (prev.matches || 0) + 1,
        xp: (prev.xp || 0) + xpEarned,
        coins: Number(player.coins ?? prev.coins ?? 0),
        updatedAt: Date.now()
      };

      await ref.set(updated);
      return { ok: true, entry: updated };
    }

    // Fetch top Global players sorted by wins (descending)
    async getGlobalLeaderboard(limit = 50) {
      this.ensureDb();
      const snap = await this.db
        .ref('leaderboard')
        .orderByChild('wins')
        .limitToLast(limit)
        .once('value');

      if (!snap.exists()) return [];
      const list = Object.values(snap.val());
      list.sort((a, b) => (b.wins - a.wins) || (b.xp - a.xp));
      return list.map((item, idx) => ({ ...item, rank: idx + 1 }));
    }

    // Fetch Friends Leaderboard using a list of friend UIDs (including self)
    async getFriendsLeaderboard(friendUids = []) {
      this.ensureDb();
      const uniqueIds = Array.from(new Set(friendUids.filter(Boolean)));
      if (uniqueIds.length === 0) return [];

      const entries = [];
      for (const uid of uniqueIds) {
        const snap = await this.db.ref(`leaderboard/${uid}`).once('value');
        if (snap.exists()) entries.push(snap.val());
      }

      entries.sort((a, b) => (b.wins - a.wins) || (b.xp - a.xp));
      return entries.map((item, idx) => ({ ...item, rank: idx + 1 }));
    }

    // Listen to open tournaments
    subscribeTournaments(callback) {
      this.ensureDb();
      const ref = this.db.ref('tournaments');
      const handler = snap => {
        const list = snap.exists() ? Object.values(snap.val()) : [];
        callback(list);
      };
      ref.on('value', handler);
      return () => ref.off('value', handler);
    }

    // Register current player for a tournament
    async registerForTournament(tournamentId, player) {
      this.ensureDb();
      if (!tournamentId || !player || !player.uid) {
        return { ok: false, error: 'Invalid tournament or player.' };
      }

      const tRef = this.db.ref(`tournaments/${tournamentId}`);
      const snap = await tRef.once('value');
      if (!snap.exists()) {
        return { ok: false, error: 'Tournament not found.' };
      }

      const data = snap.val();
      if (data.status !== 'open') {
        return { ok: false, error: 'Registration is closed.' };
      }

      const players = data.players || {};
      if (players[player.uid]) {
        return { ok: true, alreadyRegistered: true };
      }

      const maxPlayers = data.maxPlayers || 8;
      if (Object.keys(players).length >= maxPlayers) {
        return { ok: false, error: 'Tournament is full.' };
      }

      await this.db.ref(`tournaments/${tournamentId}/players/${player.uid}`).set({
        uid: player.uid,
        name: player.name || 'Warrior',
        joinedAt: Date.now()
      });

      return { ok: true };
    }
  }

  global.LudoLeaderboard = LudoLeaderboard;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { LudoLeaderboard };
  }
})(typeof window !== 'undefined' ? window : globalThis);
