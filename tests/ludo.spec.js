const { test, expect } = require('@playwright/test');
const path = require('path');

test.describe('Warrior Battle Ludo — Automated QA Suite', () => {
  test('Loads lobby, starts match, rolls dice & checks for duplicate warriors / errors', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    const fileUrl = 'file://' + path.resolve(__dirname, '../index.html');
    await page.goto(fileUrl, { waitUntil: 'domcontentloaded' });

    // Verify lobby loads
    await expect(page.locator('#homeScreen')).toBeVisible();

    // Open VS Computer setup & start match
    await page.locator('.mode-card').first().click();
    await page.locator('#setupModal button.primary-btn').click();
    await expect(page.locator('#gameShell')).toBeVisible();

    // Verify exactly 4 player cards exist
    await expect(page.locator('.player-card')).toHaveCount(4);

    // Roll dice
    await page.locator('#diceStage').click();
    await page.waitForTimeout(500);

    // Verify no duplicate token IDs in DOM
    const tokenIds = await page.locator('#tokensLayer .token').evaluateAll((els) =>
      els.map((e) => e.dataset.id)
    );
    const uniqueIds = new Set(tokenIds);
    expect(uniqueIds.size).toBe(tokenIds.length);

    // Verify WarriorAudio background pause API exists
    const hasAudioPause = await page.evaluate(() =>
      Boolean(window.WarriorAudio && typeof window.WarriorAudio.pauseMusic === 'function')
    );
    expect(hasAudioPause).toBe(true);

    // Save screenshot artifact
    await page.screenshot({ path: 'test-results/ludo-match.png', fullPage: true });

    // Fail test if unexpected JS runtime errors occurred
    expect(errors).toEqual([]);
  });
});
