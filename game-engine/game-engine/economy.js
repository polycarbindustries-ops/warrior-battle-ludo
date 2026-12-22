/**
 * Warrior Battle Ludo — Economy, Rewards, XP/Levels & Themes/Inventory Manager
 * Handles Coins, Gems, Daily/Weekly Bonus, XP & Level-Up, Themes, and Token Skins.
 */
(function (global) {
  const DEFAULT_DATA = {
    coins: 2550,
    gems: 150,
    xp: 0,
    level: 1,
    streakDay: 0,
    lastDailyClaim: '',
    lastWeeklyClaim: '',
    equippedTheme: 'light',
    equippedSkin: 'original_warriors',
    unlockedThemes: ['light', 'dark'],
    unlockedSkins: ['original_warriors'],
    transactions: []
  };

  const SHOP_THEMES = [
    { id: 'light', name: 'Classic Light', priceCoins: 0, priceGems: 0 },
    { id: 'dark', name: 'Royal Dark', priceCoins: 0, priceGems: 0 },
    { id: 'nature', name: 'Mystic Forest', priceCoins: 1500, priceGems: 0 },
    { id: 'lava', name: 'Volcanic Arena', priceCoins: 0, priceGems: 80 }
  ];

  const DAILY_REWARDS = [150, 200, 250, 300, 400, 500, 800];

  class LudoEconomy {
    constructor(storageKey = 'wbl_economy_v1') {
      this.storageKey = storageKey;
      this.data = this.load();
    }

    load() {
      try {
        const raw = global.localStorage && global.localStorage.getItem(this.storageKey);
        if (raw) return { ...DEFAULT_DATA, ...JSON.parse(raw) };
      } catch (e) {}
      return { ...DEFAULT_DATA };
    }

    save() {
      try {
        if (global.localStorage) {
          global.localStorage.setItem(this.storageKey, JSON.stringify(this.data));
        }
      } catch (e) {}
      return this.getSnapshot();
    }

    getSnapshot() {
      return JSON.parse(JSON.stringify(this.data));
    }

    syncFromCloud(cloudProfile) {
      if (!cloudProfile) return;
      this.data.coins = Number(cloudProfile.coins ?? this.data.coins);
      this.data.gems = Number(cloudProfile.gems ?? this.data.gems);
      this.data.xp = Number(cloudProfile.xp ?? this.data.xp);
      this.data.level = Number(cloudProfile.level ?? this.data.level);
      if (cloudProfile.equippedTheme) this.data.equippedTheme = cloudProfile.equippedTheme;
      this.save();
    }

    logTransaction(type, amount, currency, note) {
      this.data.transactions.unshift({
        type, // 'earn' | 'spend'
        amount,
        currency, // 'coins' | 'gems'
        note: note || '',
        at: Date.now()
      });
      if (this.data.transactions.length > 50) this.data.transactions.pop();
    }

    addCoins(amount, note = 'Reward') {
      if (amount <= 0) return this.data.coins;
      this.data.coins += amount;
      this.logTransaction('earn', amount, 'coins', note);
      this.save();
      return this.data.coins;
    }

    spendCoins(amount, note = 'Purchase') {
      if (amount <= 0 || this.data.coins < amount) return { ok: false, error: 'Insufficient coins.' };
      this.data.coins -= amount;
      this.logTransaction('spend', amount, 'coins', note);
      this.save();
      return { ok: true, coins: this.data.coins };
    }

    addGems(amount, note = 'Gem Reward') {
      if (amount <= 0) return this.data.gems;
      this.data.gems += amount;
      this.logTransaction('earn', amount, 'gems', note);
      this.save();
      return this.data.gems;
    }

    spendGems(amount, note = 'Gem Purchase') {
      if (amount <= 0 || this.data.gems < amount) return { ok: false, error: 'Insufficient gems.' };
      this.data.gems -= amount;
      this.logTransaction('spend', amount, 'gems', note);
      this.save();
      return { ok: true, gems: this.data.gems };
    }

    addXP(points) {
      this.data.xp += Math.max(0, points);
      let leveledUp = false;
      while (this.data.xp >= this.data.level * 100) {
        this.data.xp -= this.data.level * 100;
        this.data.level++;
        leveledUp = true;
        this.addCoins(250, `Level ${this.data.level} Bonus`);
      }
      this.save();
      return { level: this.data.level, xp: this.data.xp, leveledUp };
    }

    claimDailyBonus() {
      const today = new Date().toDateString();
      if (this.data.lastDailyClaim === today) {
        return { ok: false, error: 'Already claimed today.' };
      }
      const reward = DAILY_REWARDS[this.data.streakDay % DAILY_REWARDS.length];
      this.data.lastDailyClaim = today;
      this.data.streakDay = (this.data.streakDay + 1) % 7;
      this.addCoins(reward, `Daily Bonus Day ${this.data.streakDay || 7}`);
      return { ok: true, reward, day: this.data.streakDay || 7 };
    }

    buyTheme(themeId) {
      const theme = SHOP_THEMES.find(t => t.id === themeId);
      if (!theme) return { ok: false, error: 'Theme not found.' };
      if (this.data.unlockedThemes.includes(themeId)) {
        this.data.equippedTheme = themeId;
        this.save();
        return { ok: true, alreadyOwned: true, themeId };
      }
      if (theme.priceCoins > 0) {
        const res = this.spendCoins(theme.priceCoins, `Buy Theme: ${theme.name}`);
        if (!res.ok) return res;
      }
      if (theme.priceGems > 0) {
        const res = this.spendGems(theme.priceGems, `Buy Theme: ${theme.name}`);
        if (!res.ok) return res;
      }
      this.data.unlockedThemes.push(themeId);
      this.data.equippedTheme = themeId;
      this.save();
      return { ok: true, themeId };
    }

    equipTheme(themeId) {
      if (!this.data.unlockedThemes.includes(themeId)) {
        return { ok: false, error: 'Theme locked.' };
      }
      this.data.equippedTheme = themeId;
      this.save();
      return { ok: true, themeId };
    }
  }

  global.LudoEconomy = LudoEconomy;
  global.LudoShopThemes = SHOP_THEMES;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { LudoEconomy, SHOP_THEMES };
  }
})(typeof window !== 'undefined' ? window : globalThis);
