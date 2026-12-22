/**
 * Warrior Battle Ludo — Reusable Core Game Engine
 * Shared by Local, VS Computer, Pass & Play, and Online Multiplayer.
 */
(function (global) {
  const COLORS = ['red', 'green', 'yellow', 'blue'];

  const MAIN_PATH = [
    [6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],
    [1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14],
    [8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],
    [13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[6,0]
  ];

  const START_INDEX = { red: 0, green: 13, yellow: 26, blue: 39 };

  const HOME_LANE = {
    red:    [[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]],
    green:  [[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]],
    yellow: [[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]],
    blue:   [[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]]
  };

  const SAFE_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
  const BOOST_INDICES = new Set([4, 17, 30, 43]);

  class LudoEngine {
    constructor(options = {}) {
      this.playerCount = options.playerCount === 2 ? 2 : 4;
      this.variant = options.variant || 'classic'; // 'classic' | 'kill1' | 'quick'
      this.reset();
    }

    reset() {
      this.activeOrder = this.playerCount === 2 ? [0, 2] : [0, 1, 2, 3];
      this.turnIdx = 0;
      this.diceValue = 0;
      this.bonusStreak = 0;
      this.winner = null;
      this.tokens = [];

      this.activeOrder.forEach(pIdx => {
        const color = COLORS[pIdx];
        for (let i = 0; i < 4; i++) {
          this.tokens.push({
            id: `${color}-${i}`,
            color,
            idx: i,
            pos: -1, // -1 = base, 0..50 = main path, 51..55 = home lane, 56 = finished
            usedBoost: false
          });
        }
      });
    }

    getCurrentPlayerIndex() {
      return this.activeOrder[this.turnIdx];
    }

    getCurrentColor() {
      return COLORS[this.getCurrentPlayerIndex()];
    }

    rollDice() {
      this.diceValue = Math.floor(Math.random() * 6) + 1;
      return this.diceValue;
    }

    getAbsolutePathIndex(token) {
      if (token.pos < 0 || token.pos > 50) return -1;
      return (START_INDEX[token.color] + token.pos) % 52;
    }

    isSafeToken(token) {
      const abs = this.getAbsolutePathIndex(token);
      return abs !== -1 && SAFE_INDICES.has(abs);
    }

    isBoostTile(token) {
      const abs = this.getAbsolutePathIndex(token);
      return abs !== -1 && BOOST_INDICES.has(abs) && !token.usedBoost;
    }

    getMovableTokens(color = this.getCurrentColor(), roll = this.diceValue) {
      if (!roll || this.winner) return [];
      return this.tokens.filter(t => {
        if (t.color !== color || t.pos === 56) return false;
        if (t.pos === -1) return roll === 6 || roll === 1;
        return t.pos + roll <= 56;
      });
    }

    applyMove(tokenId, roll = this.diceValue) {
      const token = this.tokens.find(t => t.id === tokenId);
      if (!token) return { valid: false };

      const legal = this.getMovableTokens(token.color, roll);
      if (!legal.some(t => t.id === tokenId)) return { valid: false };

      const result = {
        valid: true,
        tokenId,
        color: token.color,
        fromPos: token.pos,
        toPos: token.pos,
        boosted: false,
        captured: [],
        reachedHome: false,
        bonusTurn: roll === 6,
        winner: null
      };

      // Move token
      if (token.pos === -1) {
        token.pos = 0;
        token.usedBoost = false;
      } else {
        token.pos += roll;
      }

      // Check electric dash boost (+3 steps)
      if (this.isBoostTile(token)) {
        token.usedBoost = true;
        result.boosted = true;
        token.pos = Math.min(token.pos + 3, 55);
      }

      result.toPos = token.pos;

      // Check capture on non-safe main path tiles
      if (token.pos >= 0 && token.pos <= 50) {
        const myAbs = this.getAbsolutePathIndex(token);
        if (!SAFE_INDICES.has(myAbs)) {
          for (const other of this.tokens) {
            if (other.color !== token.color && other.pos >= 0 && other.pos <= 50) {
              if (this.getAbsolutePathIndex(other) === myAbs) {
                other.pos = -1;
                other.usedBoost = false;
                result.captured.push(other.id);
                result.bonusTurn = true;
              }
            }
          }
        }
      }

      // Check Home entry
      if (token.pos === 56) {
        result.reachedHome = true;
        result.bonusTurn = true;
      }

      // Check Win conditions
      if (this.variant === 'kill1' && result.captured.length > 0) {
        this.winner = token.color;
        result.winner = token.color;
      } else if (this.variant === 'quick' && result.reachedHome) {
        this.winner = token.color;
        result.winner = token.color;
      } else {
        const homeCount = this.tokens.filter(t => t.color === token.color && t.pos === 56).length;
        if (homeCount === 4) {
          this.winner = token.color;
          result.winner = token.color;
        }
      }

      return result;
    }

    advanceTurn(bonusTurn = false) {
      if (this.winner) return this.getCurrentColor();
      if (bonusTurn && this.bonusStreak < 2) {
        this.bonusStreak++;
      } else {
        this.bonusStreak = 0;
        this.turnIdx = (this.turnIdx + 1) % this.activeOrder.length;
      }
      this.diceValue = 0;
      return this.getCurrentColor();
    }

    getState() {
      return {
        playerCount: this.playerCount,
        variant: this.variant,
        activeOrder: [...this.activeOrder],
        turnIdx: this.turnIdx,
        currentColor: this.getCurrentColor(),
        diceValue: this.diceValue,
        bonusStreak: this.bonusStreak,
        winner: this.winner,
        tokens: this.tokens.map(t => ({ ...t }))
      };
    }

    loadState(state) {
      if (!state) return;
      this.playerCount = state.playerCount;
      this.variant = state.variant;
      this.activeOrder = [...state.activeOrder];
      this.turnIdx = state.turnIdx;
      this.diceValue = state.diceValue;
      this.bonusStreak = state.bonusStreak || 0;
      this.winner = state.winner || null;
      this.tokens = state.tokens.map(t => ({ ...t }));
    }
  }

  const LudoConstants = { COLORS, MAIN_PATH, START_INDEX, HOME_LANE, SAFE_INDICES, BOOST_INDICES };
  global.LudoEngine = LudoEngine;
  global.LudoConstants = LudoConstants;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { LudoEngine, LudoConstants };
  }
})(typeof window !== 'undefined' ? window : globalThis);
