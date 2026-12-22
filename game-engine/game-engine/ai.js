/**
 * Warrior Battle Ludo — 4-Level Computer AI Engine
 * Difficulties: 'easy' | 'medium' | 'hard' | 'expert'
 */
(function (global) {
  function getConstants() {
    if (global.LudoConstants) return global.LudoConstants;
    return {
      START_INDEX: { red: 0, green: 13, yellow: 26, blue: 39 },
      SAFE_INDICES: new Set([0, 8, 13, 21, 26, 34, 39, 47]),
      BOOST_INDICES: new Set([4, 17, 30, 43])
    };
  }

  function absIndex(color, pos, START_INDEX) {
    if (pos < 0 || pos > 50) return -1;
    return (START_INDEX[color] + pos) % 52;
  }

  // Check if any opponent can capture us on their next roll (1..6)
  function isInDanger(tokenPos, color, allTokens, START_INDEX, SAFE_INDICES) {
    if (tokenPos < 0 || tokenPos > 50) return false;
    const myAbs = absIndex(color, tokenPos, START_INDEX);
    if (SAFE_INDICES.has(myAbs)) return false;

    for (const enemy of allTokens) {
      if (enemy.color === color || enemy.pos < 0 || enemy.pos > 50) continue;
      const eAbs = absIndex(enemy.color, enemy.pos, START_INDEX);
      const dist = (myAbs - eAbs + 52) % 52;
      if (dist >= 1 && dist <= 6) return true;
    }
    return false;
  }

  function chooseMove(options) {
    const {
      color,
      movableTokens,
      allTokens,
      roll,
      difficulty = 'hard',
      variant = 'classic'
    } = options;

    if (!movableTokens || movableTokens.length === 0) return null;
    if (movableTokens.length === 1) return movableTokens[0];

    const { START_INDEX, SAFE_INDICES, BOOST_INDICES } = getConstants();

    // EASY: Mostly random
    if (difficulty === 'easy' && Math.random() < 0.7) {
      return movableTokens[Math.floor(Math.random() * movableTokens.length)];
    }

    // MEDIUM: Occasional random
    if (difficulty === 'medium' && Math.random() < 0.3) {
      return movableTokens[Math.floor(Math.random() * movableTokens.length)];
    }

    let bestToken = movableTokens[0];
    let bestScore = -99999;

    const activeCount = allTokens.filter(t => t.color === color && t.pos >= 0 && t.pos < 56).length;

    for (const t of movableTokens) {
      let score = 0;
      const targetPos = t.pos === -1 ? 0 : t.pos + roll;

      // Opening new warrior from base
      if (t.pos === -1) {
        score += (activeCount < 2) ? 65 : 30;
      }

      // Exact Home finish
      if (targetPos === 56) {
        score += (variant === 'quick') ? 500 : 180;
      } else if (targetPos >= 51) {
        // Inside safe home lane
        score += 55 + (targetPos - 50) * 12;
      } else {
        const targetAbs = absIndex(color, targetPos, START_INDEX);
        const targetIsSafe = SAFE_INDICES.has(targetAbs);

        if (targetIsSafe) score += 45;
        if (BOOST_INDICES.has(targetAbs) && !t.usedBoost) score += 32;

        // Capture opportunity
        if (!targetIsSafe) {
          const canCapture = allTokens.some(
            e => e.color !== color && e.pos >= 0 && e.pos <= 50 &&
                 absIndex(e.color, e.pos, START_INDEX) === targetAbs
          );
          if (canCapture) {
            score += (variant === 'kill1') ? 600 : 140;
          }
        }

        // Friendly token stacking (defense)
        const allyOnTarget = allTokens.some(
          a => a.id !== t.id && a.color === color && a.pos >= 0 && a.pos <= 50 &&
               absIndex(color, a.pos, START_INDEX) === targetAbs
        );
        if (allyOnTarget) score += 40;

        // Progress preference
        score += targetPos * 0.35;

        // EXPERT: Threat avoidance & escape bonus
        if (difficulty === 'expert') {
          const currentlyDangerous = isInDanger(t.pos, color, allTokens, START_INDEX, SAFE_INDICES);
          const targetDangerous = isInDanger(targetPos, color, allTokens, START_INDEX, SAFE_INDICES);

          if (currentlyDangerous && !targetDangerous) score += 85; // Escape danger!
          if (!currentlyDangerous && targetDangerous) score -= 70; // Avoid walking into a trap
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestToken = t;
      }
    }

    return bestToken;
  }

  const LudoAI = { chooseMove };
  global.LudoAI = LudoAI;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { LudoAI };
  }
})(typeof window !== 'undefined' ? window : globalThis);
