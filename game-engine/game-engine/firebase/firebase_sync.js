/**
 * Warrior Battle Ludo - Firebase Realtime Database Sync Adapter
 * Handles Lobby creation, Room updates, move synchronization, and connection management.
 */

import { initializeApp } from "firebase/app";
import { getDatabase, ref, set, onValue, update, push, onDisconnect } from "firebase/database";

class FirebaseSyncAdapter {
  constructor(firebaseConfig) {
    this.app = initializeApp(firebaseConfig);
    this.db = getDatabase(this.app);
    this.roomRef = null;
    this.playerId = null;
    this.playerTeam = null;
    this.roomId = null;
    this.onStateChangeCallback = null;
  }

  async createRoom(hostPlayerName, chosenTeam) {
    this.playerId = "usr_" + Math.random().toString(36).substring(2, 9);
    this.playerTeam = chosenTeam;

    const roomsListRef = ref(this.db, "rooms");
    const newRoomRef = push(roomsListRef);
    this.roomId = newRoomRef.key;
    this.roomRef = newRoomRef;

    const initialRoomData = {
      roomId: this.roomId,
      hostId: this.playerId,
      status: "WAITING", // WAITING, PLAYING, FINISHED
      currentTurn: "red",
      diceValue: 0,
      turnHasRolled: false,
      players: {
        [chosenTeam]: {
          id: this.playerId,
          name: hostPlayerName,
          team: chosenTeam,
          isHost: true,
          connected: true
        }
      },
      lastAction: {
        type: "ROOM_CREATED",
        timestamp: Date.now()
      }
    };

    await set(this.roomRef, initialRoomData);

    const playerStatusRef = ref(this.db, `rooms/${this.roomId}/players/${chosenTeam}/connected`);
    onDisconnect(playerStatusRef).set(false);

    return this.roomId;
  }

  async joinRoom(roomId, playerName, chosenTeam) {
    this.roomId = roomId;
    this.playerId = "usr_" + Math.random().toString(36).substring(2, 9);
    this.playerTeam = chosenTeam;
    this.roomRef = ref(this.db, `rooms/${roomId}`);

    const playerUpdate = {};
    playerUpdate[`players/${chosenTeam}`] = {
      id: this.playerId,
      name: playerName,
      team: chosenTeam,
      isHost: false,
      connected: true
    };
    playerUpdate[`lastAction`] = {
      type: "PLAYER_JOINED",
      player: playerName,
      team: chosenTeam,
      timestamp: Date.now()
    };

    await update(this.roomRef, playerUpdate);

    const playerStatusRef = ref(this.db, `rooms/${this.roomId}/players/${chosenTeam}/connected`);
    onDisconnect(playerStatusRef).set(false);
  }

  listenToRoom(onStateChange) {
    if (!this.roomRef) return;
    this.onStateChangeCallback = onStateChange;

    onValue(this.roomRef, (snapshot) => {
      const data = snapshot.val();
      if (data && this.onStateChangeCallback) {
        this.onStateChangeCallback(data);
      }
    });
  }

  async syncTurnAction(actionData) {
    if (!this.roomRef) return;

    const updates = {
      diceValue: actionData.diceValue || 0,
      currentTurn: actionData.currentTurn,
      turnHasRolled: actionData.turnHasRolled,
      tokens: actionData.tokens,
      powerUps: actionData.powerUps,
      lastAction: {
        ...actionData.action,
        timestamp: Date.now()
      }
    };

    await update(this.roomRef, updates);
  }

  async leaveRoom() {
    if (this.roomRef && this.playerTeam) {
      const disconnectUpdate = {};
      disconnectUpdate[`players/${this.playerTeam}/connected`] = false;
      await update(this.roomRef, disconnectUpdate);
      this.roomRef = null;
    }
  }
}

export { FirebaseSyncAdapter };
