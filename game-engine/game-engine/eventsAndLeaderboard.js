/**
 * Warrior Battle Ludo — Module 4: Events, Missions & Leaderboard
 * Includes: Daily/Weekly/Special Events, Countdown Timer, Mission Claims,
 * and Global/Friends/Weekly/Monthly Leaderboard backed by localStorage & Firebase-ready hooks.
 */
(function (global) {
  const STORE_KEY = 'wbl_module4_events_v1';

  const EVENTS = [
    { id: 'daily_login', cat: 'daily', title: 'Daily Arena Check-in', desc: 'Aaj game open karne ka bonus claim karein', rewardCoins: 150, rewardGems: 0, progress: 1, target: 1, icon: '📅' },
    { id: 'daily_play', cat: 'daily', title: 'Play 1 Match Today', desc: 'VS Computer ya Pass & Play mein 1 match khelein', rewardCoins: 200, rewardGems: 5, progress: 0, target: 1, icon: '🎲' },
    { id: 'weekly_win', cat: 'weekly', title: 'Weekly Warrior Challenge', desc: 'Is hafte 3 matches jeetein', rewardCoins: 800, rewardGems: 20, progress: 0, target: 3, icon: '🏆' },
    { id: 'special_3d', cat: 'special', title: '3D Warrior Launch Event', desc: 'Naye 3D warriors & golden crown special gift', rewardCoins: 500, rewardGems: 15, progress: 1, target: 1, icon: '👑' }
  ];

  const DEFAULT_DATA = {
    claimed: [],
    lastReset: new Date().toISOString().slice(0, 10)
  };

  function loadData() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (saved && Array.isArray(saved.claimed)) return saved;
    } catch (e) {}
    localStorage.setItem(STORE_KEY, JSON.stringify(DEFAULT_DATA));
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  }

  function saveData(data) {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
  }

  function getMidnightCountdown() {
    const now = new Date();
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    const diff = Math.max(0, end - now);
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    return `${h}h ${m}m left`;
  }

  function getPlayerProfile() {
    if (global.WarriorModule1 && typeof global.WarriorModule1.loadData === 'function') {
      return global.WarriorModule1.loadData();
    }
    return { username: localStorage.getItem('wbl_player_name') || 'Player 1', level: 1, stats: { matches: 0, wins: 0 } };
  }

  function getCoins() {
    if (global.LudoEconomy) return new global.LudoEconomy().getSnapshot().coins;
    try {
      return JSON.parse(localStorage.getItem('wbl_local_econ') || '{"coins":2700}').coins || 2700;
    } catch (e) {
      return 2700;
    }
  }

  function grantReward(coins, gems, note, addCurrencyFn) {
    if (typeof addCurrencyFn === 'function') {
      addCurrencyFn(coins, gems);
    } else {
      const key = 'wbl_local_econ';
      const raw = JSON.parse(localStorage.getItem(key) || '{"coins":2700,"gems":150,"level":1}');
      raw.coins = (raw.coins || 0) + coins;
      raw.gems = (raw.gems || 0) + gems;
      localStorage.setItem(key, JSON.stringify(raw));
    }
    if (global.WarriorModule1 && typeof global.WarriorModule1.logTransaction === 'function') {
      if (coins > 0) global.WarriorModule1.logTransaction('coins', coins, note);
      if (gems > 0) global.WarriorModule1.logTransaction('gems', gems, note);
    }
  }

  function openEventsModal(openModal, showToast, addCurrencyFn, activeTab = 'all') {
    const d = loadData();
    const list = activeTab === 'all' ? EVENTS : EVENTS.filter(e => e.cat === activeTab);
    const tabs = [
      { id: 'all', label: 'All' },
      { id: 'daily', label: 'Daily' },
      { id: 'weekly', label: 'Weekly' },
      { id: 'special', label: 'Special' }
    ];

    openModal('🎉 Events & Missions', `
      <div class="wbl-row" style="font-size:12px;">
        <span>Daily Reset Timer</span>
        <strong style="color:#fde047;">⏳ ${getMidnightCountdown()}</strong>
      </div>
      <div style="display:flex;gap:5px;margin-bottom:10px;">
        ${tabs.map(t => `
          <button class="wbl-icon-btn" data-m4-tab="${t.id}" style="font-size:10px;${activeTab === t.id ? 'border-color:#fde047;color:#fde047;' : ''}">
            ${t.label}
          </button>
        `).join('')}
      </div>
      ${list.map(ev => {
        const isClaimed = d.claimed.includes(ev.id);
        const ready = ev.progress >= ev.target && !isClaimed;
        return `
          <div class="wbl-row" style="gap:8px;">
            <span style="font-size:20px;">${ev.icon}</span>
            <span style="flex:1;">
              <strong>${ev.title}</strong><br/>
              <small style="color:#93c5fd;">${ev.desc}</small><br/>
              <small style="color:#fde68a;">Reward: ${ev.rewardCoins} 🪙 ${ev.rewardGems ? '+ ' + ev.rewardGems + ' 💎' : ''}</small>
            </span>
            <button class="wbl-icon-btn" data-m4-claim="${ev.id}" ${ready ? 'style="background:#16a34a;font-size:11px;"' : 'disabled style="opacity:0.55;font-size:11px;"'}>
              ${isClaimed ? '✅ Claimed' : ready ? 'Claim' : `${ev.progress}/${ev.target}`}
            </button>
          </div>
        `;
      }).join('')}
    `);

    document.querySelectorAll('[data-m4-tab]').forEach(btn => {
      btn.onclick = () => openEventsModal(openModal, showToast, addCurrencyFn, btn.getAttribute('data-m4-tab'));
    });

    document.querySelectorAll('[data-m4-claim]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-m4-claim');
        const ev = EVENTS.find(x => x.id === id);
        if (!ev) return;
        const cur = loadData();
        if (cur.claimed.includes(id)) return showToast('Already claimed!');
        cur.claimed.push(id);
        saveData(cur);
        grantReward(ev.rewardCoins, ev.rewardGems, `Event: ${ev.title}`, addCurrencyFn);
        showToast(`Claimed ${ev.rewardCoins} Coins${ev.rewardGems ? ' + ' + ev.rewardGems + ' Gems' : ''}!`);
        openEventsModal(openModal, showToast, addCurrencyFn, activeTab);
      };
    });
  }

  function openLeaderboardModal(openModal, activeScope = 'global') {
    const p = getPlayerProfile();
    const coins = getCoins();
    const winPct = p.stats && p.stats.matches > 0 ? Math.round((p.stats.wins / p.stats.matches) * 100) : 0;

    const tabs = [
      { id: 'global', label: 'Global' },
      { id: 'friends', label: 'Friends' },
      { id: 'weekly', label: 'Weekly' },
      { id: 'monthly', label: 'Monthly' }
    ];

    openModal('📊 Leaderboard', `
      <div style="display:flex;gap:5px;margin-bottom:10px;">
        ${tabs.map(t => `
          <button class="wbl-icon-btn" data-m4-lb="${t.id}" style="font-size:10px;${activeScope === t.id ? 'border-color:#fde047;color:#fde047;' : ''}">
            ${t.label}
          </button>
        `).join('')}
      </div>
      <div class="wbl-row" style="border-color:#fde047;background:rgba(251,191,36,0.12);">
        <span>
          <strong style="color:#fde047;">#1 ${p.username} (You)</strong><br/>
          <small style="color:#93c5fd;">LVL ${p.level || 1} • Wins: ${p.stats?.wins || 0} (${winPct}%)</small>
        </span>
        <strong style="color:#fde047;">${coins} 🪙</strong>
      </div>
      <div style="font-size:11px;color:#93c5fd;margin-top:8px;line-height:1.4;">
        <strong>Scope:</strong> ${activeScope.toUpperCase()}<br/>
        Real multi-player rankings tabhi update hongi jab <strong>Firebase Realtime Database</strong> credentials connect kiye jayenge. Koi fake players list nahi dikhai ja rahi hai.
      </div>
    `);

    document.querySelectorAll('[data-m4-lb]').forEach(btn => {
      btn.onclick = () => openLeaderboardModal(openModal, btn.getAttribute('data-m4-lb'));
    });
  }

  global.WarriorModule4 = {
    loadData,
    saveData,
    openEventsModal,
    openLeaderboardModal
  };
})(typeof window !== 'undefined' ? window : globalThis);
