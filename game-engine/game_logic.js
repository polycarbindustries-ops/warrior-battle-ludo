/**
 * Warrior Battle Ludo - Core Game Logic Engine
 * Handles full 15x15 board state, step-by-step movement, power-ups, and battle actions.
 */

const BOARD_TOTAL_TILES = 52;
const HOME_STRETCH_TILES = 6; // 5 steps + center shrine
const SAFE_TILES = [1, 9, 14, 22, 27, 35, 40, 48]; // Star / Safe positions on outer track

const START_TILES = {
  red: 1,      // Hammer Titan
  green: 14,   // Blade Master
  yellow: 27,  // Fire Mage
  blue: 40     // Frost Knight
};

class GameEngine {
  constructor(config = {}) {
    this.state = {
      gameId: config.gameId || null,
      mode: config.mode || 'offline', // 'offline' | 'pass_and_play' | 'online'
      status: 'LOBBY', // LOBBY, PLAYING, GAME_OVER
      currentTurn: 'red', // red, green, yellow, blue
      diceValue: 0,
      consecutiveSixes: 0,
      turnHasRolled: false,
      winners: [],
      players: {
        red: { id: 'p1', name: 'Hammer Titan', type: 'human', score: 0 },
        green: { id: 'p2', name: 'Blade Master', type: 'bot', score: 0 },
        yellow: { id: 'p3', name: 'Fire Mage', type: 'bot', score: 0 },
        blue: { id: 'p4', name: 'Frost Knight', type: 'bot', score: 0 }
      },
      tokens: {
        red: this.initTokens('red'),
        green: this.initTokens('green'),
        yellow: this.initTokens('yellow'),
        blue: this.initTokens('blue')
      },
      powerUps: [
        { tileId: 5, type: 'DASH_BOOST', active: true },
        { tileId: 18, type: 'PORTAL_SWAP', active: true },
        { tileId: 31, type: 'ENERGY_SHIELD', active: true },
        { tileId: 44, type: 'DOUBLE_ROLL', active: true }
      ]
    };
  }

  initTokens(team) {
    return Array.from({ length: 4 }, (_, i) => ({
      id: `${team}_${i}`,
      team: team,
      index: i,
      state: 'BASE', // 'BASE' | 'TRACK' | 'HOME_STRETCH' | 'VICTORY'
      position: 0,   // Relative distance traveled (0 to 57)
      tileId: -1,    // Absolute board tile id
      shieldTurns: 0 // Remaining turns for Energy Shield
    }));
  }

  rollDice() {
    if (this.state.turnHasRolled) return null;

    const value = Math.floor(Math.random() * 6) + 1;
    this.state.diceValue = value;
    this.state.turnHasRolled = true;

    if (value === 6) {
      this.state.consecutiveSixes++;
      if (this.state.consecutiveSixes === 3) {
        this.state.diceValue = 0;
        this.state.consecutiveSixes = 0;
        this.nextTurn();
        return { value: 6, penalized: true };
      }
    } else {
      this.state.consecutiveSixes = 0;
    }

    return { value, penalized: false };
  }

  getMovableTokens(team, diceVal) {
    const tokens = this.state.tokens[team];
    const movable = [];

    tokens.forEach(token => {
      if (token.state === 'BASE' && diceVal === 6) {
        movable.push(token);
      } else if (token.state === 'TRACK' || token.state === 'HOME_STRETCH') {
        const nextPos = token.position + diceVal;
        if (nextPos <= 57) {
          movable.push(token);
        }
      }
    });

    return movable;
  }

  moveToken(token, steps, onStepCallback, onActionCallback) {
    let currentStep = 0;
    const team = token.team;

    const walkInterval = setInterval(() => {
      if (currentStep < steps) {
        currentStep++;
        token.position++;

        if (token.state === 'BASE') {
          token.state = 'TRACK';
          token.position = 1;
          token.tileId = START_TILES[team];
        } else {
          token.tileId = this.calculateTileId(team, token.position);
          if (token.position > 51) {
            token.state = 'HOME_STRETCH';
          }
          if (token.position === 57) {
            token.state = 'VICTORY';
          }
        }

        if (onStepCallback) onStepCallback(token, currentStep);
      } else {
        clearInterval(walkInterval);
        this.evaluateEndingPosition(token, onActionCallback);
      }
    }, 280);
  }

  calculateTileId(team, position) {
    if (position <= 51) {
      const start = START_TILES[team];
      return ((start - 1 + (position - 1)) % BOARD_TOTAL_TILES) + 1;
    } else if (position <= 56) {
      return `home_${team}_${position - 51}`;
    } else {
      return `victory_${team}`;
    }
  }

  evaluateEndingPosition(token, onActionCallback) {
    const finalTile = token.tileId;

    const powerUp = this.state.powerUps.find(p => p.tileId === finalTile && p.active);
    if (powerUp) {
      this.executePowerUp(token, powerUp, onActionCallback);
      return;
    }

    if (!SAFE_TILES.includes(finalTile) && !finalTile.toString().startsWith('home')) {
      for (const enemyTeam in this.state.tokens) {
        if (enemyTeam === token.team) continue;

        const enemies = this.state.tokens[enemyTeam];
        const victim = enemies.find(t => t.tileId === finalTile && t.state === 'TRACK');

        if (victim) {
          if (victim.shieldTurns > 0) {
            onActionCallback({ type: 'SHIELD_DEFENSE', attacker: token, defender: victim });
          } else {
            victim.state = 'BASE';
            victim.position = 0;
            victim.tileId = -1;
            victim.shieldTurns = 0;

            onActionCallback({
              type: 'COMBAT_KILL',
              attacker: token,
              victim: victim,
              finisherType: this.getFinisherType(token.team)
            });
            return;
          }
        }
      }
    }

    if (token.state === 'VICTORY') {
      onActionCallback({ type: 'TOKEN_VICTORY', token });
      const teamTokens = this.state.tokens[token.team];
      if (teamTokens.every(t => t.state === 'VICTORY')) {
        this.state.status = 'GAME_OVER';
        this.state.winners.push(token.team);
        onActionCallback({ type: 'TEAM_VICTORY', team: token.team });
        return;
      }
    }

    if (this.state.diceValue !== 6) {
      this.nextTurn();
    } else {
      this.state.turnHasRolled = false;
    }
    onActionCallback({ type: 'TURN_END' });
  }

  getFinisherType(team) {
    const finishers = {
      red: 'TITAN_SLAM',
      green: 'CROSS_SLASH',
      yellow: 'INFERNO_BLAST',
      blue: 'FREEZE_SHATTER'
    };
    return finishers[team];
  }

  executePowerUp(token, powerUp, onActionCallback) {
    powerUp.active = false;
    setTimeout(() => { powerUp.active = true; }, 45000);

    switch (powerUp.type) {
      case 'DASH_BOOST':
        onActionCallback({ type: 'POWER_DASH_BOOST', token, extraSteps: 3 });
        this.moveToken(token, 3, null, onActionCallback);
        break;

      case 'PORTAL_SWAP':
        const validTargets = [];
        for (const team in this.state.tokens) {
          if (team !== token.team) {
            this.state.tokens[team].forEach(enemy => {
              if (enemy.state === 'TRACK') validTargets.push(enemy);
            });
          }
        }

        if (validTargets.length > 0) {
          const target = validTargets[Math.floor(Math.random() * validTargets.length)];
          const tempTile = token.tileId;
          const tempPos = token.position;

          token.tileId = target.tileId;
          token.position = target.position;
          target.tileId = tempTile;
          target.position = tempPos;

          onActionCallback({ type: 'POWER_PORTAL_SWAP', attacker: token, target: target });
        }
        this.nextTurn();
        break;

      case 'ENERGY_SHIELD':
        token.shieldTurns = 2;
        onActionCallback({ type: 'POWER_ENERGY_SHIELD', token });
        this.nextTurn();
        break;

      case 'DOUBLE_ROLL':
        this.state.turnHasRolled = false;
        onActionCallback({ type: 'POWER_DOUBLE_ROLL', token });
        break;
    }
  }

  nextTurn() {
    const order = ['red', 'green', 'yellow', 'blue'];
    let idx = (order.indexOf(this.state.currentTurn) + 1) % 4;
    this.state.currentTurn = order[idx];
    this.state.turnHasRolled = false;
  }
}

export { GameEngine };
