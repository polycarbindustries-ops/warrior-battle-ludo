/**
 * Warrior Battle Ludo — Module 2: Daily Bonus, Lucky Spin & Free Rewards
 * Persistent localStorage tracking with anti-repeat claim checks.
 */
(function (global) {
  const STORE_KEY = 'wbl_module2_rewards_v1';

  const DAILY_REWARDS = [
    { day: 1, coins: 100, gems: 0, label: '100 🪙' },
    { day: 2, coins: 200, gems: 0, label: '200 🪙' },
    { day: 3, coins: 300, gems: 5, label: '300 🪙 + 5 💎' },
    { day: 4, coins: 400, gems: 0, label: '400 🪙' },
    { day: 5, coins: 500, gems: 10, label: '500 🪙 + 10 💎' },
    { day: 6, coins: 750, gems: 0, label: '750 🪙' },
    { day: 7, coins: 1000, gems: 25, label: '1000 🪙 + 25 💎' }
  ];

  const SPIN_REWARDS = [
    { label: '+100 Coins', coins: 100, gems: 0 },
    { label: '+250 Coins', coins: 250, gems: 0 },
    { label: '+10 Diamonds', coins: 0, gems: 10 },
    { label: '+500 Coins', coins: 500, gems: 0 },
    { label: '+25 Diamonds', coins: 0, gems: 25 },
    { label: '+150 Coins', coins: 150, gems: 0 }
  ];

  const DEFAULT_DATA = {
    streak: 0,
    lastDailyDate: '',
    lastSpinDate: '',
    spinsUsedToday: 0,
    maxDailySpins: 3,
    freeClaims: {
      welcome: false,
      first_spin: false,
      check_profile: false
    },
    history: []
  };

  function todayStr() {
    return new Date().toISOString().slice(0, 10);
  }

  function loadData() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (saved) {
        return {
          ...DEFAULT_DATA,
          ...saved,
          freeClaims: { ...DEFAULT_DATA.freeClaims, ...(saved.freeClaims || {}) }
        };
      }
    } catch (e) {}
    localStorage.setItem(STORE_KEY, JSON.stringify(DEFAULT_DATA));
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  }

  function saveData(data) {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
  }

  function addReward(coins, gems, note, addCurrencyFn) {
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

    const d = loadData();
    d.history.unshift({
      id: Date.now(),
      note,
      coins,
      gems,
      date: new Date().toLocaleDateString('en-IN')
    });
    d.history = d.history.slice(0, 20);
    saveData(d);
  }

  function openDailyBonusModal(openModal, showToast, addCurrencyFn) {
    const d = loadData();
    const today = todayStr();
    const alreadyClaimed = d.lastDailyDate === today;
    const nextDay = alreadyClaimed ? Math.max(1, d.streak) : (d.streak % 7) + 1;

    openModal('🎁 Daily Bonus Calendar', `
      <div class="wbl-row">
        <span>Current Login Streak</span>
        <strong style="color:#fde047;">🔥 Day ${d.streak} / 7</strong>
      </div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:10px 0;">
        ${DAILY_REWARDS.map(r => {
          const done = alreadyClaimed ? r.day <= d.streak : r.day < nextDay;
          const active = !alreadyClaimed && r.day === nextDay;
          return `
            <div style="padding:8px;border-radius:10px;border:1.5px solid ${active ? '#fde047' : 'rgba(251,191,36,0.3)'};background:${done ? 'rgba(22,163,74,0.28)' : 'rgba(8,18,38,0.85)'};text-align:center;">
              <div style="font-size:10px;color:#93c5fd;font-weight:700;">DAY ${r.day}</div>
              <div style="font-size:11px;font-weight:800;color:${done ? '#4ade80' : '#fef08a'};">${done ? '✅ Claimed' : r.label}</div>
            </div>
          `;
        }).join('')}
      </div>
      <button class="wbl-action-btn ${alreadyClaimed ? '' : 'green'}" id="m2-claim-daily" ${alreadyClaimed ? 'disabled style="opacity:0.6;cursor:not-allowed;"' : ''}>
        ${alreadyClaimed ? '✅ Aaj Ka Reward Claimed' : `🎁 CLAIM DAY ${nextDay} REWARD`}
      </button>
    `);

    const btn = document.getElementById('m2-claim-daily');
    if (btn && !alreadyClaimed) {
      btn.onclick = () => {
        const cur = loadData();
        if (cur.lastDailyDate === todayStr()) return showToast('Already claimed today!');
        const reward = DAILY_REWARDS[(cur.streak % 7)];
        cur.streak = (cur.streak % 7) + 1;
        cur.lastDailyDate = todayStr();
        saveData(cur);
        addReward(reward.coins, reward.gems, `Daily Bonus (Day ${cur.streak})`, addCurrencyFn);
        showToast(`Claimed ${reward.label}!`);
        openDailyBonusModal(openModal, showToast, addCurrencyFn);
      };
    }
  }

  function openLuckySpinModal(openModal, showToast, addCurrencyFn) {
    const d = loadData();
    const today = todayStr();
    if (d.lastSpinDate !== today) {
      d.lastSpinDate = today;
      d.spinsUsedToday = 0;
      saveData(d);
    }
    const left = Math.max(0, d.maxDailySpins - d.spinsUsedToday);

    openModal('🎡 Lucky Spin', `
      <div class="wbl-row">
        <span>Spins Left Today</span>
        <strong style="color:#fde047;">${left} / ${d.maxDailySpins}</strong>
      </div>
      <div class="wbl-spin-wheel" id="m2-wheel">🎲</div>
      <p id="m2-spin-msg" style="text-align:center;font-weight:700;color:#fde68a;margin:6px 0;">
        ${left > 0 ? 'Spin karke Coins ya Diamonds jeetein!' : 'Aaj ke saare spins khatam! Kal wapis aayein.'}
      </p>
      <button class="wbl-action-btn" id="m2-do-spin" ${left === 0 ? 'disabled style="opacity:0.6;cursor:not-allowed;"' : ''}>
        ${left > 0 ? '🎯 SPIN NOW' : '⏳ Come Back Tomorrow'}
      </button>
    `);

    const btn = document.getElementById('m2-do-spin');
    let spinning = false;
    if (btn && left > 0) {
      btn.onclick = () => {
        if (spinning) return;
        spinning = true;
        const cur = loadData();
        if (cur.spinsUsedToday >= cur.maxDailySpins) {
          spinning = false;
          return showToast('Daily spin limit reached!');
        }
        const pick = SPIN_REWARDS[Math.floor(Math.random() * SPIN_REWARDS.length)];
        const wheel = document.getElementById('m2-wheel');
        if (wheel) wheel.style.transform = `rotate(${1080 + Math.floor(Math.random() * 360)}deg)`;
        setTimeout(() => {
          cur.spinsUsedToday += 1;
          cur.lastSpinDate = todayStr();
          cur.freeClaims.first_spin = cur.freeClaims.first_spin || false;
          saveData(cur);
          addReward(pick.coins, pick.gems, `Lucky Spin (${pick.label})`, addCurrencyFn);
          const msgEl = document.getElementById('m2-spin-msg');
          if (msgEl) msgEl.textContent = `🎉 You won ${pick.label}!`;
          showToast(`Won ${pick.label}!`);
          spinning = false;
          setTimeout(() => openLuckySpinModal(openModal, showToast, addCurrencyFn), 900);
        }, 2200);
      };
    }
  }

  function openFreeRewardsModal(openModal, showToast, addCurrencyFn) {
    const d = loadData();
    const missions = [
      { key: 'welcome', title: 'Welcome Warrior Chest', desc: 'First-time login bonus', coins: 200, gems: 5 },
      { key: 'first_spin', title: 'Lucky Spin Starter', desc: 'Try Lucky Spin once', coins: 150, gems: 0 },
      { key: 'check_profile', title: 'Profile Explorer', desc: 'Claim free explorer gift', coins: 100, gems: 10 }
    ];

    openModal('✨ Free Rewards & Missions', `
      ${missions.map(m => {
        const claimed = !!d.freeClaims[m.key];
        return `
          <div class="wbl-row">
            <span>
              <strong>${m.title}</strong><br/>
              <small style="color:#93c5fd;">${m.desc} • ${m.coins} 🪙 ${m.gems ? '+ ' + m.gems + ' 💎' : ''}</small>
            </span>
            <button class="wbl-icon-btn" data-m2-free="${m.key}" ${claimed ? 'disabled style="opacity:0.55;"' : 'style="background:#16a34a;"'}>
              ${claimed ? '✅ Done' : 'Claim'}
            </button>
          </div>
        `;
      }).join('')}
      <div style="margin-top:10px;font-size:11px;font-weight:800;color:#fde68a;">RECENT REWARDS</div>
      ${d.history.slice(0, 4).map(h => `
        <div class="wbl-row" style="padding:7px 10px;font-size:11px;">
          <span>${h.note}</span>
          <strong style="color:#4ade80;">${h.coins ? '+' + h.coins + ' 🪙 ' : ''}${h.gems ? '+' + h.gems + ' 💎' : ''}</strong>
        </div>
      `).join('') || '<p style="font-size:11px;color:#94a3b8;">Abhi koi reward history nahi hai.</p>'}
    `);

    document.querySelectorAll('[data-m2-free]').forEach(btn => {
      btn.onclick = () => {
        const key = btn.getAttribute('data-m2-free');
        const cur = loadData();
        if (cur.freeClaims[key]) return showToast('Already claimed!');
        const m = missions.find(x => x.key === key);
        if (!m) return;
        cur.freeClaims[key] = true;
        saveData(cur);
        addReward(m.coins, m.gems, m.title, addCurrencyFn);
        showToast(`Claimed ${m.title}!`);
        openFreeRewardsModal(openModal, showToast, addCurrencyFn);
      };
    });
  }

  global.WarriorModule2 = {
    loadData,
    saveData,
    openDailyBonusModal,
    openLuckySpinModal,
    openFreeRewardsModal
  };
})(typeof window !== 'undefined' ? window : globalThis);
