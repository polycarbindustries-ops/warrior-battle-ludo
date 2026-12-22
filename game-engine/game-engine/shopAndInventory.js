/**
 * Warrior Battle Ludo — Module 3: Shop & Inventory System
 * Includes: Warrior Skins, Dice Skins, Board Themes, Coin Packs,
 * Rarity Badges, Currency Validation, Purchase History & Equip State.
 */
(function (global) {
  const STORE_KEY = 'wbl_module3_shop_v1';

  const CATALOG = [
    { id: 'warrior_classic', cat: 'warrior', name: 'Classic 3D Warriors', rarity: 'Common', currency: 'coins', price: 0, icon: '🛡️', desc: 'Red, Green, Yellow & Blue 3D knights' },
    { id: 'warrior_neon', cat: 'warrior', name: 'Neon Cyber Warriors', rarity: 'Epic', currency: 'coins', price: 1200, icon: '⚡', desc: 'Glowing cyber armor edition' },
    { id: 'warrior_royal', cat: 'warrior', name: 'Royal Gold Warriors', rarity: 'Legendary', currency: 'gems', price: 80, icon: '👑', desc: 'Golden champion armor set' },

    { id: 'dice_classic', cat: 'dice', name: '3D White Dice', rarity: 'Common', currency: 'coins', price: 0, icon: '🎲', desc: 'Standard glossy 3D dice' },
    { id: 'dice_gold', cat: 'dice', name: 'Royal Gold Dice', rarity: 'Rare', currency: 'coins', price: 500, icon: '✨', desc: 'Metallic gold finish dice' },
    { id: 'dice_fire', cat: 'dice', name: 'Inferno Fire Dice', rarity: 'Epic', currency: 'gems', price: 45, icon: '🔥', desc: 'Flaming dice roll trail' },

    { id: 'board_classic', cat: 'board', name: 'Classic Arena Board', rarity: 'Common', currency: 'coins', price: 0, icon: '🟦', desc: 'Deep blue Warrior Ludo board' },
    { id: 'board_neon', cat: 'board', name: 'Neon Night Arena', rarity: 'Rare', currency: 'coins', price: 800, icon: '🌃', desc: 'Dark neon glow theme' },
    { id: 'board_royal', cat: 'board', name: 'Royal Palace Marble', rarity: 'Legendary', currency: 'gems', price: 60, icon: '🏛️', desc: 'Golden marble royal board' },

    { id: 'pack_coins_1k', cat: 'pack', name: '1,000 Coins Pack', rarity: 'Bundle', currency: 'gems', price: 50, giveCoins: 1000, icon: '🪙', desc: 'Instant 1,000 coins add karein' },
    { id: 'pack_coins_3k', cat: 'pack', name: '3,000 Coins Pack', rarity: 'Bundle', currency: 'gems', price: 120, giveCoins: 3000, icon: '💰', desc: 'Best value mega coin pack' }
  ];

  const RARITY_COLOR = {
    Common: '#94a3b8',
    Rare: '#38bdf8',
    Epic: '#c084fc',
    Legendary: '#fbbf24',
    Bundle: '#4ade80'
  };

  const DEFAULT_DATA = {
    owned: ['warrior_classic', 'dice_classic', 'board_classic'],
    equipped: {
      warrior: 'warrior_classic',
      dice: 'dice_classic',
      board: 'board_classic'
    },
    history: []
  };

  function loadData() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (saved && Array.isArray(saved.owned)) {
        return {
          ...DEFAULT_DATA,
          ...saved,
          equipped: { ...DEFAULT_DATA.equipped, ...(saved.equipped || {}) }
        };
      }
    } catch (e) {}
    localStorage.setItem(STORE_KEY, JSON.stringify(DEFAULT_DATA));
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  }

  function saveData(data) {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
  }

  function getBalance() {
    if (global.LudoEconomy) return new global.LudoEconomy().getSnapshot();
    try {
      return JSON.parse(localStorage.getItem('wbl_local_econ') || '{"coins":2700,"gems":150,"level":1}');
    } catch (e) {
      return { coins: 2700, gems: 150, level: 1 };
    }
  }

  function applyCurrencyDelta(coins, gems, note, addCurrencyFn) {
    if (typeof addCurrencyFn === 'function') {
      addCurrencyFn(coins, gems);
    } else {
      const key = 'wbl_local_econ';
      const raw = JSON.parse(localStorage.getItem(key) || '{"coins":2700,"gems":150,"level":1}');
      raw.coins = Math.max(0, (raw.coins || 0) + coins);
      raw.gems = Math.max(0, (raw.gems || 0) + gems);
      localStorage.setItem(key, JSON.stringify(raw));
    }
    if (global.WarriorModule1 && typeof global.WarriorModule1.logTransaction === 'function') {
      if (coins !== 0) global.WarriorModule1.logTransaction('coins', coins, note);
      if (gems !== 0) global.WarriorModule1.logTransaction('gems', gems, note);
    }
  }

  function openShopModal(openModal, showToast, addCurrencyFn, activeCat = 'all') {
    const d = loadData();
    const bal = getBalance();
    const items = activeCat === 'all' ? CATALOG : CATALOG.filter(i => i.cat === activeCat);

    const tabs = [
      { id: 'all', label: 'All' },
      { id: 'warrior', label: 'Warriors' },
      { id: 'dice', label: 'Dice' },
      { id: 'board', label: 'Boards' },
      { id: 'pack', label: 'Coins' }
    ];

    openModal('🛒 Warrior Shop', `
      <div class="wbl-row" style="font-size:12px;">
        <span>🪙 <strong>${bal.coins}</strong></span>
        <span>💎 <strong>${bal.gems}</strong></span>
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:10px;">
        ${tabs.map(t => `
          <button class="wbl-icon-btn" data-m3-tab="${t.id}" style="font-size:10px;${activeCat === t.id ? 'border-color:#fde047;color:#fde047;' : ''}">
            ${t.label}
          </button>
        `).join('')}
      </div>
      ${items.map(item => {
        const isOwned = d.owned.includes(item.id);
        const isEq = d.equipped[item.cat] === item.id;
        const priceTxt = item.currency === 'gems' ? `${item.price} 💎` : `${item.price} 🪙`;
        return `
          <div class="wbl-row" style="gap:8px;">
            <span style="font-size:22px;">${item.icon}</span>
            <span style="flex:1;">
              <strong>${item.name}</strong>
              <small style="margin-left:5px;color:${RARITY_COLOR[item.rarity]};font-weight:700;">${item.rarity}</small><br/>
              <small style="color:#93c5fd;">${item.desc}</small>
            </span>
            ${
              item.cat === 'pack'
                ? `<button class="wbl-icon-btn" data-m3-buy="${item.id}" style="background:#16a34a;font-size:11px;">${priceTxt}</button>`
                : isEq
                  ? `<span style="color:#4ade80;font-size:11px;font-weight:800;">✅ Equipped</span>`
                  : isOwned
                    ? `<button class="wbl-icon-btn" data-m3-equip="${item.id}" style="background:#2563eb;font-size:11px;">Equip</button>`
                    : `<button class="wbl-icon-btn" data-m3-buy="${item.id}" style="background:#d97706;font-size:11px;">${priceTxt}</button>`
            }
          </div>
        `;
      }).join('')}
    `);

    document.querySelectorAll('[data-m3-tab]').forEach(btn => {
      btn.onclick = () => openShopModal(openModal, showToast, addCurrencyFn, btn.getAttribute('data-m3-tab'));
    });

    document.querySelectorAll('[data-m3-equip]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-m3-equip');
        const item = CATALOG.find(x => x.id === id);
        if (!item) return;
        const cur = loadData();
        cur.equipped[item.cat] = id;
        saveData(cur);
        showToast(`${item.name} equipped!`);
        openShopModal(openModal, showToast, addCurrencyFn, activeCat);
      };
    });

    document.querySelectorAll('[data-m3-buy]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-m3-buy');
        const item = CATALOG.find(x => x.id === id);
        if (!item) return;
        const curBal = getBalance();
        const have = item.currency === 'gems' ? curBal.gems : curBal.coins;
        if (have < item.price) return showToast(`Insufficient ${item.currency === 'gems' ? 'Diamonds' : 'Coins'}!`);

        if (item.cat === 'pack') {
          applyCurrencyDelta(item.giveCoins || 0, -item.price, `Shop: ${item.name}`, addCurrencyFn);
          showToast(`+${item.giveCoins} Coins added!`);
        } else {
          applyCurrencyDelta(
            item.currency === 'coins' ? -item.price : 0,
            item.currency === 'gems' ? -item.price : 0,
            `Shop: ${item.name}`,
            addCurrencyFn
          );
          const cur = loadData();
          if (!cur.owned.includes(item.id)) cur.owned.push(item.id);
          cur.equipped[item.cat] = item.id;
          cur.history.unshift({ id: Date.now(), name: item.name, price: item.price, currency: item.currency, date: new Date().toLocaleDateString('en-IN') });
          saveData(cur);
          showToast(`${item.name} purchased & equipped!`);
        }
        openShopModal(openModal, showToast, addCurrencyFn, activeCat);
      };
    });
  }

  function openInventoryModal(openModal, showToast) {
    const d = loadData();
    const ownedItems = CATALOG.filter(i => i.cat !== 'pack' && d.owned.includes(i.id));

    openModal('🎒 My Inventory', `
      <div class="wbl-row" style="font-size:12px;">
        <span>Owned Items</span>
        <strong style="color:#fde047;">${ownedItems.length} / ${CATALOG.filter(i => i.cat !== 'pack').length}</strong>
      </div>
      ${ownedItems.map(item => {
        const isEq = d.equipped[item.cat] === item.id;
        return `
          <div class="wbl-row" style="gap:8px;">
            <span style="font-size:22px;">${item.icon}</span>
            <span style="flex:1;">
              <strong>${item.name}</strong>
              <small style="margin-left:5px;color:${RARITY_COLOR[item.rarity]};font-weight:700;">${item.rarity}</small><br/>
              <small style="color:#93c5fd;">${item.cat.toUpperCase()} • ${item.desc}</small>
            </span>
            ${
              isEq
                ? `<span style="color:#4ade80;font-size:11px;font-weight:800;">✅ Active</span>`
                : `<button class="wbl-icon-btn" data-m3-inv-eq="${item.id}" style="background:#2563eb;font-size:11px;">Equip</button>`
            }
          </div>
        `;
      }).join('')}
      ${d.history.length ? `
        <div style="margin-top:10px;font-size:11px;font-weight:800;color:#fde68a;">PURCHASE HISTORY</div>
        ${d.history.slice(0, 4).map(h => `
          <div class="wbl-row" style="font-size:11px;padding:7px 10px;">
            <span>${h.name} (${h.date})</span>
            <strong>${h.price} ${h.currency === 'gems' ? '💎' : '🪙'}</strong>
          </div>
        `).join('')}
      ` : ''}
    `);

    document.querySelectorAll('[data-m3-inv-eq]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-m3-inv-eq');
        const item = CATALOG.find(x => x.id === id);
        if (!item) return;
        const cur = loadData();
        cur.equipped[item.cat] = id;
        saveData(cur);
        showToast(`${item.name} equipped!`);
        openInventoryModal(openModal, showToast);
      };
    });
  }

  global.WarriorModule3 = {
    CATALOG,
    loadData,
    saveData,
    openShopModal,
    openInventoryModal
  };
})(typeof window !== 'undefined' ? window : globalThis);
