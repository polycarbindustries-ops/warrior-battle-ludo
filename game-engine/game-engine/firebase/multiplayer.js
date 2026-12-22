/**
 * Warrior Battle Ludo — Firebase Online Multiplayer Manager
 * Handles private rooms, room codes, real-time dice & move sync, and disconnects.
 */
(function (global) {
  function generateRoomCode() {
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  class LudoMultiplayer {
    constructor(firebaseDb) {
      this.db = firebaseDb || null;
      this.roomCode = null;
      this.playerId = null;
      this.playerColor = null;
      this.unsubRoom = null;
    }

    setDatabase(firebaseDb) {
      this.db = firebaseDb;
    }

    ensureDb() {
      if (!this.db) {
        throw new Error('Firebase database is not initialized yet.');
      }
    }

    async createRoom(hostName, options = {}) {
      this.ensureDb();
      const roomCode = generateRoomCode();
      this.roomCode = roomCode;
      this.playerId = `p_${Date.now()}_${Math.floor(Math.random() * 999)}`;
      this.playerColor = 'red';

      const roomData = {
        code: roomCode,
        status: 'waiting', // 'waiting' | 'playing' | 'finished'
        variant: options.variant || 'classic',
        maxPlayers: options.playerCount === 2 ? 2 : 4,
        createdAt: Date.now(),
        turnColor: 'red',
        diceValue: 0,
        winner: null,
        players: {
          [this.playerId]: {
            id: this.playerId,
            name: hostName || 'Host',
            color: 'red',
            online: true,
            joinedAt: Date.now()
          }
        },
        lastMove: null
      };

      await this.db.ref(`rooms/${roomCode}`).set(roomData);
      return roomData;
    }

    async joinRoom(roomCode, playerName) {
      this.ensureDb();
      const snap = await this.db.ref(`rooms/${roomCode}`).once('value');
      if (!snap.exists()) {
        return { ok: false, error: 'Room not found.' };
      }

      const room = snap.val();
      const players = room.players || {};
      const takenColors = Object.values(players).map(p => p.color);
      const colorPool = room.maxPlayers === 2 ? ['red', 'yellow'] : ['red', 'green', 'yellow', 'blue'];
      const nextColor = colorPool.find(c => !takenColors.includes(c));

      if (!nextColor) {
        return { ok: false, error: 'Room is already full.' };
      }

      this.roomCode = roomCode;
      this.playerId = `p_${Date.now()}_${Math.floor(Math.random() * 999)}`;
      this.playerColor = nextColor;

      const playerData = {
        id: this.playerId,
        name: playerName || 'Player',
        color: nextColor,
        online: true,
        joinedAt: Date.now()
      };

      await this.db.ref(`rooms/${roomCode}/players/${this.playerId}`).set(playerData);

      // Auto-start when room is full
      if (Object.keys(players).length + 1 >= room.maxPlayers) {
        await this.db.ref(`rooms/${roomCode}/status`).set('playing');
      }

      return { ok: true, roomCode, color: nextColor, playerId: this.playerId };
    }

    subscribeRoom(roomCode, callback) {
      this.ensureDb();
      this.unsubscribe();
      const ref = this.db.ref(`rooms/${roomCode}`);
      const handler = snap => {
        if (snap.exists() && typeof callback === 'function') {
          callback(snap.val());
        }
      };
      ref.on('value', handler);
      this.unsubRoom = () => ref.off('value', handler);
    }

    async syncDiceRoll(value) {
      if (!this.db || !this.roomCode) return;
      await this.db.ref(`rooms/${this.roomCode}`).update({
        diceValue: value,
        lastDiceBy: this.playerColor,
        updatedAt: Date.now()
      });
    }

    async syncMove(movePayload, nextTurnColor, winner = null) {
      if (!this.db || !this.roomCode) return;
      const updateObj = {
        lastMove: {
          ...movePayload,
          by: this.playerColor,
          at: Date.now()
        },
        turnColor: nextTurnColor,
        diceValue: 0,
        updatedAt: Date.now()
      };
      if (winner) {
        updateObj.winner = winner;
        updateObj.status = 'finished';
      }
      await this.db.ref(`rooms/${this.roomCode}`).update(updateObj);
    }

    async setOnlineStatus(isOnline) {
      if (!this.db || !this.roomCode || !this.playerId) return;
      await this.db.ref(`rooms/${this.roomCode}/players/${this.playerId}/online`).set(!!isOnline);
    }

    unsubscribe() {
      if (typeof this.unsubRoom === 'function') {
        this.unsubRoom();
        this.unsubRoom = null;
      }
    }
  }

  global.LudoMultiplayer = LudoMultiplayer;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { LudoMultiplayer };
  }
})(typeof window !== 'undefined' ? window : globalThis);
