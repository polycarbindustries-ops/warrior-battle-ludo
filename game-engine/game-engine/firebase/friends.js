/**
 * Warrior Battle Ludo — Friends & Social System (Firebase)
 * Handles unique player IDs, friend requests, friends list, online presence,
 * room invitations, and basic block/report actions.
 */
(function (global) {
  class LudoFriends {
    constructor(firebaseDb) {
      this.db = firebaseDb || null;
      this.myUid = null;
      this.myName = 'Player';
    }

    init(firebaseDb, uid, name) {
      this.db = firebaseDb;
      this.myUid = uid;
      this.myName = name || 'Player';
    }

    ensureReady() {
      if (!this.db || !this.myUid) {
        throw new Error('Friends system requires Firebase DB and signed-in player UID.');
      }
    }

    // Send a friend request to another player UID
    async sendFriendRequest(targetUid) {
      this.ensureReady();
      if (!targetUid || targetUid === this.myUid) {
        return { ok: false, error: 'Invalid player ID.' };
      }

      const payload = {
        fromUid: this.myUid,
        fromName: this.myName,
        status: 'pending',
        createdAt: Date.now()
      };

      await this.db.ref(`friendRequests/${targetUid}/${this.myUid}`).set(payload);
      return { ok: true };
    }

    // Accept an incoming friend request
    async acceptFriendRequest(fromUid, fromName) {
      this.ensureReady();
      const now = Date.now();
      const updates = {};
      updates[`friends/${this.myUid}/${fromUid}`] = { uid: fromUid, name: fromName || 'Friend', addedAt: now };
      updates[`friends/${fromUid}/${this.myUid}`] = { uid: this.myUid, name: this.myName, addedAt: now };
      updates[`friendRequests/${this.myUid}/${fromUid}`] = null;

      await this.db.ref().update(updates);
      return { ok: true };
    }

    // Reject an incoming friend request
    async rejectFriendRequest(fromUid) {
      this.ensureReady();
      await this.db.ref(`friendRequests/${this.myUid}/${fromUid}`).remove();
      return { ok: true };
    }

    // Remove a friend
    async removeFriend(friendUid) {
      this.ensureReady();
      const updates = {};
      updates[`friends/${this.myUid}/${friendUid}`] = null;
      updates[`friends/${friendUid}/${this.myUid}`] = null;
      await this.db.ref().update(updates);
      return { ok: true };
    }

    // Send a private room invite to a friend
    async inviteFriendToRoom(friendUid, roomCode) {
      this.ensureReady();
      await this.db.ref(`invites/${friendUid}/${roomCode}`).set({
        roomCode,
        fromUid: this.myUid,
        fromName: this.myName,
        sentAt: Date.now()
      });
      return { ok: true };
    }

    // Block a player
    async blockPlayer(targetUid) {
      this.ensureReady();
      await this.db.ref(`blocked/${this.myUid}/${targetUid}`).set({ blockedAt: Date.now() });
      return { ok: true };
    }

    // Listen to incoming friend requests in real time
    subscribeRequests(callback) {
      this.ensureReady();
      const ref = this.db.ref(`friendRequests/${this.myUid}`);
      ref.on('value', snap => callback(snap.exists() ? Object.values(snap.val()) : []));
      return () => ref.off('value');
    }

    // Listen to friends list in real time
    subscribeFriends(callback) {
      this.ensureReady();
      const ref = this.db.ref(`friends/${this.myUid}`);
      ref.on('value', snap => callback(snap.exists() ? Object.values(snap.val()) : []));
      return () => ref.off('value');
    }
  }

  global.LudoFriends = LudoFriends;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { LudoFriends };
  }
})(typeof window !== 'undefined' ? window : globalThis);
