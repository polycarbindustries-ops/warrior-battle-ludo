/**
 * Warrior Battle Ludo — Automated Engine & AI Unit Tests
 * Run with: node scripts/test_engine.js
 */
const assert = require('assert');
const { LudoEngine } = require('../game-engine/game-engine/ludoEngine.js');
const { LudoAI } = require('../game-engine/game-engine/ai.js');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`✅ PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`❌ FAIL: ${name}`);
    console.error('   ', err.message);
    process.exitCode = 1;
  }
}

// 1. Dice range check
test('Dice roll always returns 1 to 6', () => {
  const engine = new LudoEngine();
  for (let i = 0; i < 100; i++) {
    const val = engine.rollDice();
    assert.ok(val >= 1 && val <= 6, `Invalid dice value: ${val}`);
  }
});

// 2. Unlock token from base on 1 or 6
test('Token unlocks from base on roll 6 or 1', () => {
  const engine = new LudoEngine();
  assert.strictEqual(engine.getMovableTokens('red', 3).length, 0);
  assert.strictEqual(engine.getMovableTokens('red', 6).length, 4);
  assert.strictEqual(engine.getMovableTokens('red', 1).length, 4);
});

// 3. Token movement on main path
test('Token moves forward accurately', () => {
  const engine = new LudoEngine();
  engine.applyMove('red-0', 6); // pos -> 0
  const res = engine.applyMove('red-0', 3); // pos -> 3
  assert.strictEqual(res.valid, true);
  assert.strictEqual(res.toPos, 3);
});

// 4. Safe star tile prevents capture
test('Safe star tile protects enemy token', () => {
  const engine = new LudoEngine();
  const red = engine.tokens.find(t => t.id === 'red-0');
  const green = engine.tokens.find(t => t.id === 'green-0');
  red.pos = 7;   // 1 step before safe index 8
  green.pos = 47; // Wait: green starts at 13; (13+47)%52 = 8 (safe star)
  const res = engine.applyMove('red-0', 1); // lands on 8
  assert.strictEqual(res.captured.length, 0);
  assert.strictEqual(green.pos, 47);
});

// 5. Capture sends enemy back to base & grants bonus turn
test('Capture works on non-safe tile and gives bonus turn', () => {
  const engine = new LudoEngine();
  const red = engine.tokens.find(t => t.id === 'red-0');
  const green = engine.tokens.find(t => t.id === 'green-0');
  red.pos = 2;    // abs 2
  green.pos = 42; // (13 + 42) % 52 = 3 (non-safe)
  const res = engine.applyMove('red-0', 1); // lands on 3
  assert.deepStrictEqual(res.captured, ['green-0']);
  assert.strictEqual(res.bonusTurn, true);
  assert.strictEqual(green.pos, -1);
});

// 6. Exact home entry & Quick win detection
test('Quick mode wins when first token reaches home (56)', () => {
  const engine = new LudoEngine({ variant: 'quick' });
  const red = engine.tokens.find(t => t.id === 'red-0');
  red.pos = 54;
  assert.strictEqual(engine.getMovableTokens('red', 3).length, 0); // cannot overshoot
  const res = engine.applyMove('red-0', 2); // exact 56
  assert.strictEqual(res.reachedHome, true);
  assert.strictEqual(res.winner, 'red');
});

// 7. 4-level AI always returns a legal move
test('AI chooses valid moves across all 4 difficulties', () => {
  const engine = new LudoEngine();
  const levels = ['easy', 'medium', 'hard', 'expert'];
  for (const difficulty of levels) {
    const movable = engine.getMovableTokens('red', 6);
    const pick = LudoAI.chooseMove({
      color: 'red',
      movableTokens: movable,
      allTokens: engine.tokens,
      roll: 6,
      difficulty,
      variant: 'classic'
    });
    assert.ok(pick && movable.some(t => t.id === pick.id), `Invalid AI pick for ${difficulty}`);
  }
});

console.log(`\n🎉 Total Tests Passed: ${passed}`);
