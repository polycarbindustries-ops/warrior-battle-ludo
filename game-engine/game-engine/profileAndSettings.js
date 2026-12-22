/**
 * Warrior Battle Ludo — Module 1: Profile, Wallet, Inbox & Complete Settings
 * Stores all user data persistently in localStorage.
 */
(function (global) {
  const STORE_KEY = 'wbl_module1_data_v1';

  const DEFAULT_DATA = {
    playerId: 'WBL-' + Math.floor(100000 + Math.random() * 900000),
    username: localStorage.getItem('wbl_player_name') || 'Player 1',
    level: 1,
    xp: 40,
    xpNext: 100,
    stats: { matches: 0, wins: 0, captures: 0, streak: 0 },
    achievements: [
      { id: 'first_win', title: 'First Victory', desc: 'Win 1 match', unlocked: false },
      { id: 'collector', title: 'Coin Collector', desc: 'Reach 3,000 coins', unlocked: false },
      { id: 'warrior', title: 'Battle Ready', desc: 'Open Warrior Ludo', unlocked: true }
    ],
    transactions: [
      { id: 1, type: 'credit', currency: 'coins', amount: 2550, note: 'Starting Bonus', date: 'Today' },
      { id: 2, type: 'credit', currency: 'gems', amount: 150, note: 'Welcome Gems', date: 'Today' }
    ],
    messages: [
      { id: 101, title: 'Welcome to Warrior Ludo!', body: 'Aapka account ready hai. Daily Bonus aur Lucky Spin zaroor check karein.', read: false, date: 'Today' },
      { id: 102, title: '3D Warriors Live', body: 'Naye 3D animated warriors aur royal golden crown add ho chuke hain.', read: false, date: 'Today' }
    ],
    settings: {
      sound: true,
      music: true,
      vibration: true,
      graphics: 'high',
      language: 'en',
      notifications: true,
      privacy: 'public'
    }
  };

  function loadData() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (saved && saved.playerId) return { ...DEFAULT_DATA, ...saved, settings: { ...DEFAULT_DATA.settings, ...(saved.settings || {}) } };
    } catch (e) {}
    localStorage.setItem(STORE_KEY, JSON.stringify(DEFAULT_DATA));
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  }

  function saveData(data) {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
    if (data.username) {
      localStorage.setItem('wbl_player_name', data.username);
      document.querySelectorAll('.wbl-name').forEach(el => { el.textContent = data.username; });
    }
  }

  function logTransaction(currency, amount, note) {
    const data = loadData();
    data.transactions.unshift({
      id: Date.now(),
      type: amount >= 0 ? 'credit' : 'debit',
      currency,
      amount: Math.abs(amount),
      note,
      date: new Date().toLocaleDateString('en-IN')
    });
    data.transactions = data.transactions.slice(0, 30);
    saveData(data);
  }

  function getEconSnapshot() {
    if (global.LudoEconomy) return new global.LudoEconomy().getSnapshot();
    try {
      return JSON.parse(localStorage.getItem('wbl_local_econ') || '{"coins":2700,"gems":150,"level":1}');
    } catch (e) {
      return { coins: 2700, gems: 150, level: 1 };
    }
  }

  function openProfileModal(openModal, showToast) {
    const d = loadData();
    const eco = getEconSnapshot();
    const winPct = d.stats.matches > 0 ? Math.round((d.stats.wins / d.stats.matches) * 100) : 0;
    const xpPct = Math.min(100, Math.round((d.xp / d.xpNext) * 100));

    openModal('👤 Player Profile', `
      <div class="wbl-row"><span><strong>${d.username}</strong></span><span style="color:#93c5fd;font-size:11px;">ID: ${d.playerId}</span></div>
      <div style="margin:8px 0;">
        <div style="display:flex;justify-content:space-between;font-size:11px;color:#fde68a;margin-bottom:3px;">
          <span>LVL ${d.level}</span><span>XP ${d.xp}/${d.xpNext}</span>
        </div>
        <div style="height:8px;background:#081226;border-radius:999px;overflow:hidden;border:1px solid #fbbf24;">
          <div style="width:${xpPct}%;height:100%;background:linear-gradient(90deg,#f59e0b,#fde047);"></div>
        </div>
      </div>
      <div class="wbl-row"><span>🪙 Coins: <strong>${eco.coins}</strong></span><span>💎 Diamonds: <strong>${eco.gems}</strong></span></div>
      <div class="wbl-row"><span>Matches: <strong>${d.stats.matches}</strong></span><span>Wins: <strong>${d.stats.wins} (${winPct}%)</strong></span></div>
      <label style="font-size:11px;color:#fde68a;">Username Update:</label>
      <input class="wbl-input" id="m1-name-input" value="${d.username}" maxlength="18"/>
      <button class="wbl-action-btn green" id="m1-save-name">💾 Save Profile</button>
      <div style="margin-top:12px;font-size:11px;font-weight:800;color:#fde68a;">ACHIEVEMENTS</div>
      ${d.achievements.map(a => `
        <div class="wbl-row" style="margin-top:5px;">
          <span>${a.unlocked ? '🏆' : '🔒'} <strong>${a.title}</strong><br/><small style="color:#93c5fd;">${a.desc}</small></span>
          <span style="font-size:11px;color:${a.unlocked ? '#4ade80' : '#94a3b8'};">${a.unlocked ? 'Unlocked' : 'Locked'}</span>
        </div>
      `).join('')}
    `);

    const btn = document.getElementById('m1-save-name');
    if (btn) btn.onclick = () => {
      const val = document.getElementById('m1-name-input').value.trim();
      if (!val) return showToast('Valid username daalein');
      d.username = val;
      saveData(d);
      showToast('Profile saved!');
      openProfileModal(openModal, showToast);
    };
  }

  function openWalletModal(currency, openModal) {
    const d = loadData();
    const eco = getEconSnapshot();
    const isGems = currency === 'gems';
    const balance = isGems ? eco.gems : eco.coins;
    const list = d.transactions.filter(t => t.currency === currency);

    openModal(isGems ? '💎 Diamond Wallet' : '🪙 Coin Wallet', `
      <div class="wbl-row" style="font-size:15px;">
        <span>Current Balance</span>
        <strong style="color:#fde047;">${isGems ? '💎' : '🪙'} ${balance}</strong>
      </div>
      <div style="font-size:11px;color:#93c5fd;margin-bottom:8px;">
        ${isGems ? 'Tournaments, Lucky Spin aur Shop packs se Diamonds kamayein.' : 'Matches, Daily Bonus, Lucky Spin aur Free Rewards se Coins kamayein.'}
      </div>
      <div style="font-size:11px;font-weight:800;color:#fde68a;margin-bottom:5px;">TRANSACTION HISTORY</div>
      ${list.length ? list.map(t => `
        <div class="wbl-row">
          <span>${t.note}<br/><small style="color:#94a3b8;">${t.date}</small></span>
          <strong style="color:${t.type === 'credit' ? '#4ade80' : '#f87171'};">${t.type === 'credit' ? '+' : '-'}${t.amount}</strong>
        </div>
      `).join('') : '<p style="color:#94a3b8;font-size:12px;">Abhi koi transaction nahi hai.</p>'}
    `);
  }

  function openInboxModal(openModal, showToast) {
    const d = loadData();
    openModal('✉️ Messages & Inbox', `
      ${d.messages.map(m => `
        <div class="wbl-row" style="flex-direction:column;align-items:flex-start;gap:4px;">
          <div style="display:flex;justify-content:space-between;width:100%;">
            <strong style="color:${m.read ? '#cbd5e1' : '#fde047'};">${m.read ? '📭' : '📩'} ${m.title}</strong>
            <small style="color:#94a3b8;">${m.date}</small>
          </div>
          <div style="font-size:12px;color:#e2e8f0;">${m.body}</div>
          ${m.read ? '' : `<button class="wbl-icon-btn" data-read-msg="${m.id}" style="margin-top:4px;font-size:11px;">Mark as Read</button>`}
        </div>
      `).join('')}
    `);

    document.querySelectorAll('[data-read-msg]').forEach(btn => {
      btn.onclick = () => {
        const id = Number(btn.getAttribute('data-read-msg'));
        const msg = d.messages.find(x => x.id === id);
        if (msg) msg.read = true;
        saveData(d);
        showToast('Marked as read');
        openInboxModal(openModal, showToast);
      };
    });
  }

  function openSettingsModal(openModal, showToast, enterBoard) {
    const d = loadData();
    const s = d.settings;

    openModal('⚙️ Settings', `
      <div class="wbl-row"><span>Sound Effects</span><button class="wbl-icon-btn" id="m1-sfx">${s.sound ? '🔊 ON' : '🔇 OFF'}</button></div>
      <div class="wbl-row"><span>Music / BGM</span><button class="wbl-icon-btn" id="m1-bgm">${s.music ? '🎵 ON' : '🔇 OFF'}</button></div>
      <div class="wbl-row"><span>Vibration</span><button class="wbl-icon-btn" id="m1-vib">${s.vibration ? '📳 ON' : 'OFF'}</button></div>
      <div class="wbl-row"><span>Notifications</span><button class="wbl-icon-btn" id="m1-noti">${s.notifications ? '🔔 ON' : 'OFF'}</button></div>
      <div class="wbl-row">
        <span>Graphics Quality</span>
        <select id="m1-gfx" style="background:#081226;color:#fde68a;border:1px solid #fbbf24;border-radius:8px;padding:4px 8px;">
          <option value="low" ${s.graphics === 'low' ? 'selected' : ''}>Low</option>
          <option value="medium" ${s.graphics === 'medium' ? 'selected' : ''}>Medium</option>
          <option value="high" ${s.graphics === 'high' ? 'selected' : ''}>High (3D/4D)</option>
        </select>
      </div>
      <div class="wbl-row">
        <span>Language</span>
        <select id="m1-lang" style="background:#081226;color:#fde68a;border:1px solid #fbbf24;border-radius:8px;padding:4px 8px;">
          <option value="en" ${s.language === 'en' ? 'selected' : ''}>English</option>
          <option value="hi" ${s.language === 'hi' ? 'selected' : ''}>Hinglish / Hindi</option>
        </select>
      </div>
      <div class="wbl-row">
        <span>Profile Privacy</span>
        <select id="m1-priv" style="background:#081226;color:#fde68a;border:1px solid #fbbf24;border-radius:8px;padding:4px 8px;">
          <option value="public" ${s.privacy === 'public' ? 'selected' : ''}>Public</option>
          <option value="friends" ${s.privacy === 'friends' ? 'selected' : ''}>Friends Only</option>
        </select>
      </div>
      <div style="font-size:11px;color:#93c5fd;margin:8px 0;">
        <strong>Player ID:</strong> ${d.playerId} • <strong>Version:</strong> 2.0 (Warrior Battle Ludo)
      </div>
      <button class="wbl-action-btn blue" id="m1-go-board">🎮 Direct Game Board</button>
    `);

    const bindToggle = (id, key, onTxt, offTxt) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.onclick = () => {
        d.settings[key] = !d.settings[key];
        saveData(d);
        if (key === 'sound') localStorage.setItem('wbl_sfx', d.settings[key] ? '1' : '0');
        el.textContent = d.settings[key] ? onTxt : offTxt;
        showToast('Setting saved!');
      };
    };

    bindToggle('m1-sfx', 'sound', '🔊 ON', '🔇 OFF');
    bindToggle('m1-bgm', 'music', '🎵 ON', '🔇 OFF');
    bindToggle('m1-vib', 'vibration', '📳 ON', 'OFF');
    bindToggle('m1-noti', 'notifications', '🔔 ON', 'OFF');

    ['m1-gfx', 'm1-lang', 'm1-priv'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.onchange = () => {
        if (id === 'm1-gfx') d.settings.graphics = el.value;
        if (id === 'm1-lang') d.settings.language = el.value;
        if (id === 'm1-priv') d.settings.privacy = el.value;
        saveData(d);
        showToast('Setting saved!');
      };
    });

    const boardBtn = document.getElementById('m1-go-board');
    if (boardBtn && enterBoard) boardBtn.onclick = enterBoard;
  }

  global.WarriorModule1 = {
    loadData,
    saveData,
    logTransaction,
    openProfileModal,
    openWalletModal,
    openInboxModal,
    openSettingsModal
  };
})(typeof window !== 'undefined' ? window : globalThis);
