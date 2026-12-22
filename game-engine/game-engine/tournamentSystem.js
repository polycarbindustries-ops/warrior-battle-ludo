/**
 * Warrior Battle Ludo — Module 6: Tournament / Arena System
 * Includes: Tournament Lobby, Registration, Entry Requirements,
 * Brackets, Schedule, Match History & Firebase-ready status (no fake live events).
 */
(function (global) {
  const STORE_KEY = 'wbl_module6_tournaments_v1';

  const TOURNAMENTS = [
    {
      id: 'cup_daily_warrior',
      title: 'Daily Warrior Cup',
      mode: '4-Player Knockout',
      entryFee: 0,
      entryCurrency: 'coins',
      prize: '5,000 🪙',
      schedule: 'Daily • 8:00 PM IST',
      minLevel: 1,
      status: 'Registration Open (Local Bracket)'
    },
    {
      id: 'cup_royal_crown',
      title: 'Royal Crown League',
      mode: '2-Player Duel',
      entryFee: 200,
      entryCurrency: 'coins',
      prize: '200 💎',
      schedule: 'Weekly • Sunday 7:00 PM IST',
      minLevel: 1,
      status: 'Registration Open (Local Bracket)'
    },
    {
      id: 'cup_pro_arena',
      title: 'Grand Master Arena',
      mode: '4-Player Pro',
      entryFee: 50,
      entryCurrency: 'gems',
      prize: '1,000 💎',
      schedule: 'Live Event (Firebase Required)',
      minLevel: 2,
      status: 'Upcoming — Backend Pending'
    }
  ];

  const DEFAULT_DATA = {
    registered: [], // array of tournament ids
    history: []     // { id, title, result, date }
  };

  function loadData() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (saved && Array.isArray(saved.registered)) return { ...DEFAULT_DATA, ...saved };
    } catch (e) {}
    localStorage.setItem(STORE_KEY, JSON.stringify(DEFAULT_DATA));
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  }

  function saveData(data) {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
  }

  function isFirebaseReady() {
    return !!(global.firebase && global.firebase.apps && global.firebase.apps.length > 0 && global.firebase.database);
  }

  function getBalance() {
    if (global.LudoEconomy) return new global.LudoEconomy().getSnapshot();
    try {
      return JSON.parse(localStorage.getItem('wbl_local_econ') || '{"coins":2700,"gems":150,"level":1}');
    } catch (e) {
      return { coins: 2700, gems: 150, level: 1 };
    }
  }

  function getPlayerName() {
    if (global.WarriorModule1 && typeof global.WarriorModule1.loadData === 'function') {
      return global.WarriorModule1.loadData().username || 'Player 1';
    }
    return localStorage.getItem('wbl_player_name') || 'Player 1';
  }

  function deductEntry(currency, amount, note, addCurrencyFn) {
    if (amount <= 0) return;
    if (typeof addCurrencyFn === 'function') {
      addCurrencyFn(currency === 'coins' ? -amount : 0, currency === 'gems' ? -amount : 0);
    } else {
      const key = 'wbl_local_econ';
      const raw = JSON.parse(localStorage.getItem(key) || '{"coins":2700,"gems":150,"level":1}');
      raw.coins = Math.max(0, (raw.coins || 0) - (currency === 'coins' ? amount : 0));
      raw.gems = Math.max(0, (raw.gems || 0) - (currency === 'gems' ? amount : 0));
      localStorage.setItem(key, JSON.stringify(raw));
    }
    if (global.WarriorModule1 && typeof global.WarriorModule1.logTransaction === 'function') {
      global.WarriorModule1.logTransaction(currency, -amount, note);
    }
  }

  function openTournamentModal(openModal, showToast, addCurrencyFn, enterBoard) {
    const d = loadData();
    const bal = getBalance();
    const fbLive = isFirebaseReady();
    const me = getPlayerName();

    openModal('🏆 Battle Arena Tournaments', `
      <div class="wbl-row" style="font-size:11px;">
        <span>Arena Backend</span>
        <strong style="color:${fbLive ? '#4ade80' : '#fbbf24'};">${fbLive ? '● Live Sync' : '○ Local Mode (Firebase Needed)'}</strong>
      </div>
      ${TOURNAMENTS.map(t => {
        const isReg = d.registered.includes(t.id);
        const entryTxt = t.entryFee === 0 ? 'FREE' : `${t.entryFee} ${t.entryCurrency === 'gems' ? '💎' : '🪙'}`;
        return `
          <div class="wbl-row" style="flex-direction:column;align-items:flex-start;gap:6px;">
            <div style="display:flex;justify-content:space-between;width:100%;">
              <strong style="color:#fde047;">${t.title}</strong>
              <span style="font-size:11px;color:#4ade80;font-weight:800;">Prize: ${t.prize}</span>
            </div>
            <div style="font-size:11px;color:#93c5fd;">
              ${t.mode} • Entry: <strong>${entryTxt}</strong> • ${t.schedule}<br/>
              Status: ${t.status}
            </div>
            <div style="display:flex;gap:6px;width:100%;">
              ${
                isReg
                  ? `<button class="wbl-icon-btn" data-m6-bracket="${t.id}" style="flex:1;background:#2563eb;font-size:11px;">📊 View Bracket</button>
                     <button class="wbl-icon-btn" data-m6-play="${t.id}" style="flex:1;background:#16a34a;font-size:11px;">▶ Practice</button>`
                  : `<button class="wbl-icon-btn" data-m6-reg="${t.id}" style="flex:1;background:#d97706;font-size:11px;">✅ Register (${entryTxt})</button>`
              }
            </div>
          </div>
        `;
      }).join('')}
      ${d.history.length ? `
        <div style="margin-top:10px;font-size:11px;font-weight:800;color:#fde68a;">TOURNAMENT HISTORY</div>
        ${d.history.slice(0, 4).map(h => `
          <div class="wbl-row" style="font-size:11px;padding:7px 10px;">
            <span>${h.title} (${h.date})</span>
            <strong style="color:#fde047;">${h.result}</strong>
          </div>
        `).join('')}
      ` : ''}
    `);

    document.querySelectorAll('[data-m6-reg]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-m6-reg');
        const t = TOURNAMENTS.find(x => x.id === id);
        if (!t) return;
        if (t.entryFee > 0) {
          const curBal = getBalance();
          const have = t.entryCurrency === 'gems' ? curBal.gems : curBal.coins;
          if (have < t.entryFee) return showToast(`Insufficient ${t.entryCurrency === 'gems' ? 'Diamonds' : 'Coins'}!`);
          deductEntry(t.entryCurrency, t.entryFee, `Tournament: ${t.title}`, addCurrencyFn);
        }
        const cur = loadData();
        if (!cur.registered.includes(id)) cur.registered.push(id);
        cur.history.unshift({ id: Date.now(), title: t.title, result: 'Registered', date: new Date().toLocaleDateString('en-IN') });
        saveData(cur);
        showToast(`Registered for ${t.title}!`);
        openTournamentModal(openModal, showToast, addCurrencyFn, enterBoard);
      };
    });

    document.querySelectorAll('[data-m6-bracket]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-m6-bracket');
        const t = TOURNAMENTS.find(x => x.id === id);
        if (!t) return;
        openModal(`📊 ${t.title} Bracket`, `
          <div class="wbl-row"><span>Semi-Final 1</span><strong style="color:#fde047;">${me} vs TBD</strong></div>
          <div class="wbl-row"><span>Semi-Final 2</span><strong style="color:#94a3b8;">TBD vs TBD</strong></div>
          <div class="wbl-row"><span>Grand Final</span><strong style="color:#4ade80;">Winner SF1 vs Winner SF2</strong></div>
          <p style="font-size:11px;color:#93c5fd;">Live opponents Firebase Realtime Database connect hone ke baad automatically fill honge.</p>
          <button class="wbl-action-btn blue" id="m6-back-list">← Back to Tournaments</button>
        `);
        document.getElementById('m6-back-list').onclick = () => openTournamentModal(openModal, showToast, addCurrencyFn, enterBoard);
      };
    });

    document.querySelectorAll('[data-m6-play]').forEach(btn => {
      btn.onclick = () => {
        if (enterBoard) enterBoard();
      };
    });
  }

  global.WarriorModule6 = {
    TOURNAMENTS,
    loadData,
    saveData,
    openTournamentModal
  };
})(typeof window !== 'undefined' ? window : globalThis);
