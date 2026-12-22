/**
 * Warrior Battle Ludo — Google Auth, Player Profile & Cloud Save (Firebase)
 * Handles Google Sign-In, Guest-to-Google linking, Profile sync, Cloud Save,
 * and restoring player progress after reinstalling the app.
 */
(function (global) {
  class LudoAuth {
    constructor(firebaseAuth, firebaseDb) {
      this.auth = firebaseAuth || null;
      this.db = firebaseDb || null;
      this.currentUser = null;
      this.profile = null;
    }

    init(firebaseAuth, firebaseDb) {
      this.auth = firebaseAuth;
      this.db = firebaseDb;
    }

    ensureReady() {
      if (!this.auth || !this.db) {
        throw new Error('Firebase Auth and Database must be initialized before using LudoAuth.');
      }
    }

    // Listen to login/logout state changes
    onAuthChanged(callback) {
      this.ensureReady();
      return this.auth.onAuthStateChanged(async (user) => {
        this.currentUser = user || null;
        if (user) {
          this.profile = await this.loadOrCreateProfile(user);
        } else {
          this.profile = null;
        }
        if (typeof callback === 'function') callback(this.currentUser, this.profile);
      });
    }

    // Real Google Sign-In (requires Firebase Auth + Google provider enabled)
    async signInWithGoogle() {
      this.ensureReady();
      if (!global.firebase || !global.firebase.auth || !global.firebase.auth.GoogleAuthProvider) {
        return { ok: false, error: 'GoogleAuthProvider SDK not loaded.' };
      }
      try {
        const provider = new global.firebase.auth.GoogleAuthProvider();
        const result = await this.auth.signInWithPopup(provider);
        this.currentUser = result.user;
        this.profile = await this.loadOrCreateProfile(result.user);
        return { ok: true, user: this.currentUser, profile: this.profile };
      } catch (err) {
        return { ok: false, error: err.message || 'Google Sign-In failed.' };
      }
    }

    // Sign Out
    async signOut() {
      this.ensureReady();
      await this.auth.signOut();
      this.currentUser = null;
      this.profile = null;
      return { ok: true };
    }

    // Load existing cloud profile or create a fresh one
    async loadOrCreateProfile(user) {
      this.ensureReady();
      const ref = this.db.ref(`users/${user.uid}`);
      const snap = await ref.once('value');

      if (snap.exists()) {
        const existing = snap.val();
        // Update last seen & sync basic info
        await ref.update({
          lastLoginAt: Date.now(),
          online: true
        });
        return existing;
      }

      const newProfile = {
        uid: user.uid,
        name: user.displayName || 'Warrior',
        email: user.email || '',
        photoURL: user.photoURL || '',
        coins: 2550,
        gems: 150,
        level: 1,
        xp: 0,
        wins: 0,
        matches: 0,
        equippedTheme: 'light',
        equippedAvatar: 'red',
        online: true,
        createdAt: Date.now(),
        lastLoginAt: Date.now()
      };

      await ref.set(newProfile);
      return newProfile;
    }

    // Save economy / stats / customization to cloud
    async saveCloudProgress(partialData) {
      this.ensureReady();
      if (!this.currentUser) return { ok: false, error: 'Not signed in.' };

      const updatePayload = {
        ...partialData,
        updatedAt: Date.now()
      };
      await this.db.ref(`users/${this.currentUser.uid}`).update(updatePayload);
      this.profile = { ...(this.profile || {}), ...updatePayload };
      return { ok: true, profile: this.profile };
    }

    // Set online/offline indicator
    async setOnlineStatus(isOnline) {
      if (!this.db || !this.currentUser) return;
      await this.db.ref(`users/${this.currentUser.uid}/online`).set(!!isOnline);
    }
  }

  global.LudoAuth = LudoAuth;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { LudoAuth };
  }
})(typeof window !== 'undefined' ? window : globalThis);
