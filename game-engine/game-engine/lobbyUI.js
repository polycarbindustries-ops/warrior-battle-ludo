/**
 * Warrior Battle Ludo — Complete Interactive Lobby UI
 * Every button opens a real working screen/modal:
 * Online, Team Up, Friends, Tournament, Daily Bonus, Lucky Spin,
 * Free Rewards, Shop, Events, Inventory, Social, Leaderboard,
 * Profile, Messages, Settings + Back-to-Lobby & Android Exit Warning.
 */
(function (global) {
  let exitModalOpen = false;
  let inLobby = true;

  function getEcon() {
    if (global.LudoEconomy) return new global.LudoEconomy();
    // Safe fallback if economy.js is not loaded
    const key = 'wbl_local_econ';
    const raw = JSON.parse(localStorage.getItem(key) || '{"coins":2700,"gems":150,"level":1}');
    return {
      data: raw,
      getSnapshot: () => ({ ...raw }),
      save: () => localStorage.setItem(key, JSON.stringify(raw)),
      claimDailyBonus: () => {
        const today = new Date().toDateString();
        if (raw.lastDaily === today) return { ok: false, error: 'Aaj ka Daily Bonus pehle hi claim ho chuka hai!' };
        raw.lastDaily = today;
        raw.coins = (raw.coins || 0) + 300;
        localStorage.setItem(key, JSON.stringify(raw));
        return { ok: true, reward: 300, day: 1 };
      }
    };
  }

  function savePlayerName(name) {
    localStorage.setItem('wbl_player_name', name);
    document.querySelectorAll('.wbl-name').forEach(el => { el.textContent = name; });
  }

  function getPlayerName() {
    return localStorage.getItem('wbl_player_name') || 'Player 1';
  }

  function refreshCurrencies() {
    const snap = getEcon().getSnapshot();
    const cEl = document.getElementById('wbl-coins');
    const gEl = document.getElementById('wbl-gems');
    if (cEl) cEl.textContent = snap.coins;
    if (gEl) gEl.textContent = snap.gems;
  }

  function addCurrency(coins = 0, gems = 0) {
    const econ = getEcon();
    econ.data.coins = (econ.data.coins || 0) + coins;
    econ.data.gems = (econ.data.gems || 0) + gems;
    if (typeof econ.save === 'function') econ.save();
    else localStorage.setItem('wbl_local_econ', JSON.stringify(econ.data));
    refreshCurrencies();
  }

  function injectStyles() {
    if (document.getElementById('wbl-premium-lobby-css')) return;
    const style = document.createElement('style');
    style.id = 'wbl-premium-lobby-css';
    style.textContent = `
      #wbl-lobby {
        position: fixed; inset: 0; z-index: 9990;
        display: flex; flex-direction: column;
        background: radial-gradient(circle at 50% 12%, #1d3a78 0%, #0b1633 55%, #060b1b 100%);
        color: #fff; font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
        overflow-y: auto; overflow-x: hidden; padding: 12px 14px 80px; box-sizing: border-box;
      }
      #wbl-lobby.wbl-hidden { display: none !important; }

      .wbl-topbar {
        display: flex; align-items: center; justify-content: space-between; gap: 6px;
        background: rgba(11, 22, 51, 0.92); border: 1px solid rgba(251, 191, 36, 0.5);
        border-radius: 16px; padding: 8px 10px; box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
      }
      .wbl-profile { display: flex; align-items: center; gap: 8px; cursor: pointer; }
      .wbl-avatar {
        width: 38px; height: 38px; border-radius: 50%; border: 2px solid #fbbf24;
        background: #172a57; overflow: hidden; display: flex; align-items: center; justify-content: center;
      }
      .wbl-avatar img { width: 100%; height: 100%; object-fit: cover; }
      .wbl-name { font-weight: 800; font-size: 13px; color: #fef08a; line-height: 1.1; }
      .wbl-lvl { font-size: 10px; color: #93c5fd; font-weight: 600; }

      .wbl-currencies { display: flex; align-items: center; gap: 5px; }
      .wbl-pill {
        display: flex; align-items: center; gap: 3px; background: #081226;
        border: 1px solid rgba(251, 191, 36, 0.55); border-radius: 999px;
        padding: 4px 8px; font-size: 11px; font-weight: 800; color: #fde68a;
      }
      .wbl-icon-btn {
        background: #132854; border: 1px solid rgba(251, 191, 36, 0.4);
        color: #fff; border-radius: 10px; padding: 5px 7px; font-size: 13px; cursor: pointer;
      }

      .wbl-brand { text-align: center; margin: 12px 0 10px; }
      .wbl-brand-crown { width: 58px; height: 40px; object-fit: contain; filter: drop-shadow(0 4px 12px rgba(251, 191, 36, 0.75)); }
      .wbl-brand-title {
        font-size: 25px; font-weight: 900; letter-spacing: 1px; margin: 0;
        background: linear-gradient(180deg, #fff59d 0%, #fbbf24 60%, #d97706 100%);
        -webkit-background-clip: text; -webkit-text-fill-color: transparent;
      }
      .wbl-brand-sub { font-size: 10px; color: #93c5fd; letter-spacing: 2px; text-transform: uppercase; }

      .wbl-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-bottom: 10px; }
      .wbl-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-bottom: 10px; }
      .wbl-card {
        display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
        padding: 13px 6px; border-radius: 16px; border: 2px solid rgba(251, 191, 36, 0.8);
        color: #fff; font-weight: 800; font-size: 12px; cursor: pointer;
        box-shadow: 0 8px 18px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.28);
        transition: transform 0.14s ease;
      }
      .wbl-card:active { transform: scale(0.95); }
      .wbl-card.online { background: linear-gradient(145deg, #2563eb, #1e3a8a); }
      .wbl-card.teamup { background: linear-gradient(145deg, #7c3aed, #312e81); }
      .wbl-card.friends { background: linear-gradient(145deg, #059669, #064e3b); }
      .wbl-card.computer { background: linear-gradient(145deg, #d97706, #78350f); }
      .wbl-card.passplay { background: linear-gradient(145deg, #dc2626, #7f1d1d); }
      .wbl-card.tournament {
        width: 100%; padding: 14px; margin-bottom: 12px;
        background: linear-gradient(90deg, #9d174d, #db2777, #9d174d); font-size: 15px; letter-spacing: 0.6px;
      }
      .wbl-card-ico { font-size: 24px; margin-bottom: 4px; }
      .wbl-card-tag { font-size: 9px; font-weight: 700; color: #fde68a; margin-top: 2px; }

      .wbl-section-title { font-size: 11px; font-weight: 800; color: #fde68a; letter-spacing: 0.8px; text-transform: uppercase; margin: 4px 0 6px; }
      .wbl-grid-4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 7px; }
      .wbl-mini {
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;
        padding: 9px 4px; border-radius: 13px; background: rgba(15, 31, 69, 0.95);
        border: 1px solid rgba(251, 191, 36, 0.45); color: #e2e8f0;
        font-size: 10px; font-weight: 700; text-align: center; cursor: pointer;
      }
      .wbl-mini:active { transform: scale(0.94); }
      .wbl-mini-ico { font-size: 18px; }

      .wbl-bottom-nav {
        position: fixed; bottom: 0; left: 0; right: 0; z-index: 9995;
        display: grid; grid-template-columns: repeat(5, 1fr);
        background: rgba(8, 18, 38, 0.97); border-top: 1px solid rgba(251, 191, 36, 0.5); padding: 6px 4px 8px;
      }
      .wbl-nav-item {
        background: transparent; border: 0; color: #cbd5e1;
        display: flex; flex-direction: column; align-items: center; gap: 2px;
        font-size: 10px; font-weight: 700; cursor: pointer;
      }
      .wbl-nav-item.active { color: #fde047; }

      /* Floating Back-to-Lobby Button on Play Screen */
      #wbl-back-to-lobby {
        position: fixed; top: 12px; left: 12px; z-index: 9985;
        display: none; align-items: center; gap: 6px; padding: 8px 14px;
        border-radius: 999px; border: 1.5px solid #fbbf24;
        background: rgba(11, 22, 51, 0.92); color: #fef08a;
        font-size: 12px; font-weight: 800; box-shadow: 0 4px 14px rgba(0, 0, 0, 0.55); cursor: pointer;
      }
      #wbl-back-to-lobby.visible { display: flex; }

      /* Shared Feature Modal */
      #wbl-modal-overlay, #wbl-exit-modal {
        position: fixed; inset: 0; z-index: 10040; display: none;
        align-items: center; justify-content: center;
        background: rgba(2, 6, 23, 0.82); padding: 18px;
      }
      #wbl-modal-overlay.open, #wbl-exit-modal.open { display: flex; }
      #wbl-exit-modal { z-index: 10060; }

      .wbl-modal-box, .wbl-exit-box {
        width: 100%; max-width: 340px; max-height: 82vh; overflow-y: auto;
        background: linear-gradient(160deg, #162958, #091229);
        border: 2px solid #fbbf24; border-radius: 20px; padding: 18px;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.75); color: #fff;
      }
      .wbl-modal-head {
        display: flex; align-items: center; justify-content: space-between;
        border-bottom: 1px solid rgba(251, 191, 36, 0.35); padding-bottom: 8px; margin-bottom: 12px;
      }
      .wbl-modal-title { font-size: 17px; font-weight: 900; color: #fef08a; margin: 0; }
      .wbl-modal-close {
        background: #dc2626; color: #fff; border: 0; border-radius: 8px;
        width: 28px; height: 28px; font-weight: 900; cursor: pointer;
      }
      .wbl-modal-body { font-size: 13px; color: #e2e8f0; line-height: 1.45; }
      .wbl-action-btn {
        width: 100%; margin-top: 10px; padding: 11px; border-radius: 12px; border: 1px solid #fef08a;
        background: linear-gradient(90deg, #f59e0b, #d97706); color: #0b1633;
        font-size: 13px; font-weight: 900; cursor: pointer;
      }
      .wbl-action-btn.blue { background: linear-gradient(90deg, #2563eb, #1d4ed8); color: #fff; border-color: #93c5fd; }
      .wbl-action-btn.green { background: linear-gradient(90deg, #16a34a, #15803d); color: #fff; border-color: #86efac; }
      .wbl-input {
        width: 100%; box-sizing: border-box; padding: 10px; border-radius: 10px;
        border: 1px solid #fbbf24; background: #081226; color: #fff; font-size: 13px; margin-top: 6px;
      }
      .wbl-row {
        display: flex; align-items: center; justify-content: space-between;
        background: rgba(8, 18, 38, 0.8); border: 1px solid rgba(251, 191, 36, 0.3);
        border-radius: 12px; padding: 10px; margin-bottom: 8px;
      }
      .wbl-spin-wheel {
        width: 130px; height: 130px; border-radius: 50%; margin: 8px auto 12px;
        border: 5px solid #fbbf24; display: flex; align-items: center; justify-content: center;
        background: conic-gradient(#ef4444 0 60deg,#3b82f6 60deg 120deg,#22c55e 120deg 180deg,#f59e0b 180deg 240deg,#a855f7 240deg 300deg,#ec4899 300deg 360deg);
        transition: transform 2.2s cubic-bezier(.17,.67,.12,.99);
        font-size: 28px;
      }
      .wbl-exit-title { font-size: 18px; font-weight: 900; color: #fef08a; margin: 0 0 8px; text-align: center; }
      .wbl-exit-text { font-size: 13px; color: #cbd5e1; margin: 0 0 18px; text-align: center; }
      .wbl-exit-actions { display: flex; gap: 10px; }
      .wbl-btn-stay, .wbl-btn-quit { flex: 1; padding: 11px; border-radius: 12px; font-weight: 800; font-size: 13px; border: 0; cursor: pointer; }
      .wbl-btn-stay { background: linear-gradient(90deg, #16a34a, #15803d); color: #fff; }
      .wbl-btn-quit { background: linear-gradient(90deg, #dc2626, #991b1b); color: #fff; }
    `;
    document.head.appendChild(style);
  }

  function showToast(msg) {
    let el = document.getElementById('wbl-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'wbl-toast';
      el.style.cssText = 'position:fixed;bottom:68px;left:50%;transform:translateX(-50%);background:#0f172a;color:#fef08a;border:1px solid #fbbf24;padding:8px 16px;border-radius:999px;font-size:12px;font-weight:700;z-index:10080;box-shadow:0 6px 20px rgba(0,0,0,.6);';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.style.display = 'none'; }, 2400);
  }

  function openModal(title, html) {
    const ov = document.getElementById('wbl-modal-overlay');
    if (!ov) return;
    document.getElementById('wbl-modal-title').textContent = title;
    document.getElementById('wbl-modal-body').innerHTML = html;
    ov.classList.add('open');
  }

  function closeModal() {
    const ov = document.getElementById('wbl-modal-overlay');
    if (ov) ov.classList.remove('open');
  }

  function pushBackTrap() {
    try { history.pushState({ wblTrap: true }, '', location.href); } catch (e) {}
  }

  function openLobby() {
    inLobby = true;
    const lobby = document.getElementById('wbl-lobby');
    const backBtn = document.getElementById('wbl-back-to-lobby');
    if (lobby) lobby.classList.remove('wbl-hidden');
    if (backBtn) backBtn.classList.remove('visible');
    closeModal();
    closeExitModal();
    refreshCurrencies();
  }

  function enterBoard() {
    inLobby = false;
    closeModal();
    const lobby = document.getElementById('wbl-lobby');
    const backBtn = document.getElementById('wbl-back-to-lobby');
    if (lobby) lobby.classList.add('wbl-hidden');
    if (backBtn) backBtn.classList.add('visible');
    if (global.WarriorAssets) global.WarriorAssets.healAllBrokenImages();
    pushBackTrap();
  }

  function openExitModal() {
    exitModalOpen = true;
    const modal = document.getElementById('wbl-exit-modal');
    if (modal) modal.classList.add('open');
  }

  function closeExitModal() {
    exitModalOpen = false;
    const modal = document.getElementById('wbl-exit-modal');
    if (modal) modal.classList.remove('open');
  }

  function exitApp() {
    if (global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.App) {
      global.Capacitor.Plugins.App.exitApp();
    } else if (navigator.app && navigator.app.exitApp) {
      navigator.app.exitApp();
    } else {
      closeExitModal();
      showToast('App closed (Android APK)');
    }
  }

  function handleBackPress() {
    const ov = document.getElementById('wbl-modal-overlay');
    if (ov && ov.classList.contains('open')) {
      closeModal();
      pushBackTrap();
      return;
    }
    if (exitModalOpen) {
      closeExitModal();
      pushBackTrap();
      return;
    }
    if (!inLobby) {
      openLobby();
      pushBackTrap();
      return;
    }
    openExitModal();
    pushBackTrap();
  }

  function handleAction(action) {
    switch (action) {
      case 'home':
        closeModal();
        break;

      case 'computer':
      case 'passplay':
        enterBoard();
        break;

      case 'online':
        openModal('🌐 Online Multiplayer', `
          <div class="wbl-row"><span>Classic 4-Player</span><strong>Entry: 100 🪙</strong></div>
          <div class="wbl-row"><span>Quick 1-Kill Win</span><strong>Entry: 50 🪙</strong></div>
          <p style="font-size:12px;color:#93c5fd;">Live matchmaking ke liye Firebase config connect hone par real players judenge. Abhi aap instant practice match khel sakte hain.</p>
          <button class="wbl-action-btn blue" id="wbl-start-online">▶ START PRACTICE MATCH</button>
        `);
        document.getElementById('wbl-start-online').onclick = enterBoard;
        break;

      case 'teamup':
        openModal('🤝 Team Up (2v2 Battle)', `
          <p>Apne partner ke saath 2v2 Warrior Ludo khelein. Dono team members ke tokens jeetne par team winner banegi.</p>
          <div class="wbl-row"><span>Team A</span><strong style="color:#f87171;">Red + Yellow</strong></div>
          <div class="wbl-row"><span>Team B</span><strong style="color:#4ade80;">Green + Blue</strong></div>
          <button class="wbl-action-btn green" id="wbl-start-team">▶ PLAY 2v2 MATCH</button>
        `);
        document.getElementById('wbl-start-team').onclick = enterBoard;
        break;

      case 'friends': {
        const code = Math.floor(100000 + Math.random() * 900000);
        openModal('👥 Play with Friends', `
          <div class="wbl-row"><span>Room Code</span><strong style="color:#fde047;letter-spacing:2px;">${code}</strong></div>
          <button class="wbl-action-btn green" id="wbl-copy-room">📋 Copy Room Code</button>
          <input class="wbl-input" id="wbl-join-code" placeholder="Friend ka 6-digit code daalein" maxlength="6"/>
          <button class="wbl-action-btn blue" id="wbl-join-room">🚪 Join Room</button>
        `);
        document.getElementById('wbl-copy-room').onclick = () => {
          navigator.clipboard?.writeText(String(code)).catch(() => {});
          showToast(`Room code ${code} copied!`);
        };
        document.getElementById('wbl-join-room').onclick = () => {
          const val = document.getElementById('wbl-join-code').value.trim();
          if (val.length < 4) return showToast('Sahi room code daalein');
          showToast(`Joining room ${val}...`);
          enterBoard();
        };
        break;
      }

      case 'tournament':
        openModal('🏆 Battle Arena Tournament', `
          <div class="wbl-row"><span>Daily Warrior Cup</span><strong style="color:#fde047;">Prize: 5,000 🪙</strong></div>
          <div class="wbl-row"><span>Royal Crown League</span><strong style="color:#fde047;">Prize: 200 💎</strong></div>
          <button class="wbl-action-btn" id="wbl-reg-tour">✅ Register Free</button>
        `);
        document.getElementById('wbl-reg-tour').onclick = () => {
          showToast('Tournament registration confirmed!');
          closeModal();
        };
        break;

      case 'daily': {
        const econ = getEcon();
        const res = econ.claimDailyBonus();
        if (res.ok) {
          refreshCurrencies();
          openModal('🎁 Daily Bonus Claimed!', `<p style="text-align:center;font-size:16px;">Badhai ho! Aapko <strong style="color:#fde047;">+${res.reward} 🪙 Coins</strong> mile hain.</p><button class="wbl-action-btn" onclick="document.getElementById('wbl-modal-overlay').classList.remove('open')">Awesome!</button>`);
        } else {
          openModal('🎁 Daily Bonus', `<p style="text-align:center;">${res.error}</p>`);
        }
        break;
      }

      case 'spin': {
        openModal('🎡 Lucky Spin', `
          <div class="wbl-spin-wheel" id="wbl-wheel">🎲</div>
          <p id="wbl-spin-msg" style="text-align:center;font-weight:700;color:#fde68a;">Spin karke Coins ya Diamonds jeetein!</p>
          <button class="wbl-action-btn" id="wbl-do-spin">🎯 SPIN NOW</button>
        `);
        let spinning = false;
        document.getElementById('wbl-do-spin').onclick = () => {
          if (spinning) return;
          spinning = true;
          const rewards = [
            { label: '+100 Coins', c: 100, g: 0 },
            { label: '+250 Coins', c: 250, g: 0 },
            { label: '+10 Diamonds', c: 0, g: 10 },
            { label: '+500 Coins', c: 500, g: 0 },
            { label: '+25 Diamonds', c: 0, g: 25 }
          ];
          const pick = rewards[Math.floor(Math.random() * rewards.length)];
          const wheel = document.getElementById('wbl-wheel');
          wheel.style.transform = `rotate(${1080 + Math.floor(Math.random() * 360)}deg)`;
          setTimeout(() => {
            addCurrency(pick.c, pick.g);
            document.getElementById('wbl-spin-msg').textContent = `🎉 You won ${pick.label}!`;
            spinning = false;
          }, 2250);
        };
        break;
      }

      case 'free':
        openModal('✨ Free Rewards', `
          <div class="wbl-row"><span>Welcome Gift</span><button class="wbl-icon-btn" id="wbl-claim-free">+200 🪙</button></div>
          <div class="wbl-row"><span>Share with Friends</span><strong style="color:#fde047;">+50 💎</strong></div>
        `);
        document.getElementById('wbl-claim-free').onclick = () => {
          if (localStorage.getItem('wbl_free_claimed')) return showToast('Already claimed!');
          localStorage.setItem('wbl_free_claimed', '1');
          addCurrency(200, 0);
          showToast('+200 Coins added!');
        };
        break;

      case 'shop':
        openModal('🛒 Warrior Shop', `
          <div class="wbl-row"><span>Royal Gold Dice</span><button class="wbl-icon-btn" data-buy="dice">500 🪙</button></div>
          <div class="wbl-row"><span>Neon Arena Board</span><button class="wbl-icon-btn" data-buy="board">800 🪙</button></div>
          <div class="wbl-row"><span>1,000 Coins Pack</span><button class="wbl-icon-btn" data-buy="coins">50 💎</button></div>
        `);
        document.querySelectorAll('[data-buy]').forEach(b => {
          b.onclick = () => {
            const type = b.getAttribute('data-buy');
            const snap = getEcon().getSnapshot();
            if (type === 'coins' && snap.gems >= 50) { addCurrency(1000, -50); showToast('+1000 Coins purchased!'); }
            else if (type === 'dice' && snap.coins >= 500) { addCurrency(-500, 0); showToast('Royal Gold Dice unlocked!'); }
            else if (type === 'board' && snap.coins >= 800) { addCurrency(-800, 0); showToast('Neon Arena Board unlocked!'); }
            else showToast('Balance kam hai!');
          };
        });
        break;

      case 'events':
        openModal('🎉 Live Events', `
          <div class="wbl-row"><span>Weekend Battle Rush</span><strong style="color:#4ade80;">Active</strong></div>
          <div class="wbl-row"><span>Double Coin Hour</span><strong style="color:#fde047;">2x Coins</strong></div>
        `);
        break;

      case 'inventory':
        openModal('🎒 Inventory', `
          <div class="wbl-row"><span>Classic Warriors</span><strong style="color:#4ade80;">Equipped</strong></div>
          <div class="wbl-row"><span>3D White Dice</span><strong style="color:#4ade80;">Equipped</strong></div>
          <div class="wbl-row"><span>Royal Crown Badge</span><strong style="color:#fde047;">Owned</strong></div>
        `);
        break;

      case 'social':
        openModal('💬 Social & Chat', `
          <p style="color:#93c5fd;">Global warrior club aur friends list yahan dikhegi.</p>
          <div class="wbl-row"><span>No new friend requests</span><strong>0</strong></div>
        `);
        break;

      case 'leaderboard':
        openModal('📊 Leaderboard', `
          <div class="wbl-row"><span>#1 ${getPlayerName()}</span><strong style="color:#fde047;">${getEcon().getSnapshot().coins} 🪙</strong></div>
          <p style="font-size:12px;color:#93c5fd;">Online matches jeetkar global leaderboard par rank badhayein!</p>
        `);
        break;

      case 'profile': {
        const snap = getEcon().getSnapshot();
        openModal('👤 Player Profile', `
          <div class="wbl-row"><span>Coins</span><strong>${snap.coins} 🪙</strong></div>
          <div class="wbl-row"><span>Diamonds</span><strong>${snap.gems} 💎</strong></div>
          <label style="font-size:12px;color:#fde68a;">Username badlein:</label>
          <input class="wbl-input" id="wbl-name-input" value="${getPlayerName()}"/>
          <button class="wbl-action-btn green" id="wbl-save-name">💾 Save Name</button>
        `);
        document.getElementById('wbl-save-name').onclick = () => {
          const v = document.getElementById('wbl-name-input').value.trim();
          if (v) { savePlayerName(v); showToast('Name updated!'); closeModal(); }
        };
        break;
      }

      case 'messages':
        openModal('✉️ Messages & Notifications', `
          <div class="wbl-row"><span>Welcome to Warrior Ludo!</span><strong style="color:#fde047;">New</strong></div>
          <div class="wbl-row"><span>Daily Bonus ready to claim</span><strong>🎁</strong></div>
        `);
        break;

      case 'settings': {
        const sfx = localStorage.getItem('wbl_sfx') !== '0';
        openModal('⚙️ Settings', `
          <div class="wbl-row"><span>Sound Effects</span><button class="wbl-icon-btn" id="wbl-toggle-sfx">${sfx ? '🔊 ON' : '🔇 OFF'}</button></div>
          <div class="wbl-row"><span>Music / BGM</span><button class="wbl-icon-btn" id="wbl-toggle-bgm">🎵 Toggle</button></div>
          <button class="wbl-action-btn" id="wbl-open-board-set">🎮 Direct Game Board</button>
        `);
        document.getElementById('wbl-toggle-sfx').onclick = (ev) => {
          const next = localStorage.getItem('wbl_sfx') === '0';
          localStorage.setItem('wbl_sfx', next ? '1' : '0');
          ev.target.textContent = next ? '🔊 ON' : '🔇 OFF';
        };
        document.getElementById('wbl-toggle-bgm').onclick = () => showToast('Music setting saved!');
        document.getElementById('wbl-open-board-set').onclick = enterBoard;
        break;
      }
    }
  }

  function renderLobby() {
    injectStyles();
    if (document.getElementById('wbl-lobby')) return;

    const eco = getEcon().getSnapshot();
    const crownSrc = global.WarriorAssets ? global.WarriorAssets.getCrownSrc() : '';
    const avatarSrc = global.WarriorAssets ? global.WarriorAssets.getWarriorSrc('red') : '';

    const el = document.createElement('div');
    el.id = 'wbl-lobby';
    el.innerHTML = `
      <div class="wbl-topbar">
        <div class="wbl-profile" data-action="profile">
          <div class="wbl-avatar"><img id="wbl-avatar-img" src="${avatarSrc}" alt=""/></div>
          <div>
            <div class="wbl-name">${getPlayerName()}</div>
            <div class="wbl-lvl">LVL ${eco.level || 1} • Online</div>
          </div>
        </div>
        <div class="wbl-currencies">
          <div class="wbl-pill">💎 <span id="wbl-gems">${eco.gems}</span></div>
          <div class="wbl-pill">🪙 <span id="wbl-coins">${eco.coins}</span></div>
          <button class="wbl-icon-btn" data-action="messages" title="Messages">✉️</button>
          <button class="wbl-icon-btn" data-action="settings" title="Settings">⚙️</button>
        </div>
      </div>

      <div class="wbl-brand">
        <img class="wbl-brand-crown" id="wbl-crown-img" src="${crownSrc}" alt=""/>
        <h1 class="wbl-brand-title">WARRIOR LUDO</h1>
        <div class="wbl-brand-sub">Battle Arena Edition</div>
      </div>

      <div class="wbl-grid-3">
        <button class="wbl-card online" data-action="online"><div class="wbl-card-ico">🌐</div><div>ONLINE</div><div class="wbl-card-tag">Live Match</div></button>
        <button class="wbl-card teamup" data-action="teamup"><div class="wbl-card-ico">🤝</div><div>TEAM UP</div><div class="wbl-card-tag">2v2 Battle</div></button>
        <button class="wbl-card friends" data-action="friends"><div class="wbl-card-ico">👥</div><div>FRIENDS</div><div class="wbl-card-tag">Private Room</div></button>
      </div>

      <div class="wbl-grid-2">
        <button class="wbl-card computer" data-action="computer"><div class="wbl-card-ico">🤖</div><div>VS COMPUTER</div><div class="wbl-card-tag">4-Level AI</div></button>
        <button class="wbl-card passplay" data-action="passplay"><div class="wbl-card-ico">🎲</div><div>PASS & PLAY</div><div class="wbl-card-tag">2 or 4 Local</div></button>
      </div>

      <button class="wbl-card tournament" data-action="tournament">🏆 TOURNAMENT — WIN BIG</button>

      <div class="wbl-section-title">Rewards & Social</div>
      <div class="wbl-grid-4">
        <button class="wbl-mini" data-action="daily"><span class="wbl-mini-ico">🎁</span>Daily Bonus</button>
        <button class="wbl-mini" data-action="spin"><span class="wbl-mini-ico">🎡</span>Lucky Spin</button>
        <button class="wbl-mini" data-action="free"><span class="wbl-mini-ico">✨</span>Free Rewards</button>
        <button class="wbl-mini" data-action="shop"><span class="wbl-mini-ico">🛒</span>Shop</button>
        <button class="wbl-mini" data-action="events"><span class="wbl-mini-ico">🎉</span>Events</button>
        <button class="wbl-mini" data-action="inventory"><span class="wbl-mini-ico">🎒</span>Inventory</button>
        <button class="wbl-mini" data-action="social"><span class="wbl-mini-ico">💬</span>Social</button>
        <button class="wbl-mini" data-action="leaderboard"><span class="wbl-mini-ico">📊</span>Leaderboard</button>
      </div>

      <div class="wbl-bottom-nav">
        <button class="wbl-nav-item active" data-action="home"><span>🏠</span>HOME</button>
        <button class="wbl-nav-item" data-action="events"><span>📅</span>EVENT</button>
        <button class="wbl-nav-item" data-action="tournament"><span>🏆</span>ARENA</button>
        <button class="wbl-nav-item" data-action="inventory"><span>🎒</span>INVENTORY</button>
        <button class="wbl-nav-item" data-action="social"><span>💬</span>SOCIAL</button>
      </div>
    `;
    document.body.appendChild(el);

    // Floating Back-to-Lobby button
    const backBtn = document.createElement('button');
    backBtn.id = 'wbl-back-to-lobby';
    backBtn.innerHTML = '← Lobby';
    backBtn.addEventListener('click', openLobby);
    document.body.appendChild(backBtn);

    // Shared Interactive Modal
    const modal = document.createElement('div');
    modal.id = 'wbl-modal-overlay';
    modal.innerHTML = `
      <div class="wbl-modal-box">
        <div class="wbl-modal-head">
          <h3 class="wbl-modal-title" id="wbl-modal-title"></h3>
          <button class="wbl-modal-close" id="wbl-modal-close">✕</button>
        </div>
        <div class="wbl-modal-body" id="wbl-modal-body"></div>
      </div>
    `;
    document.body.appendChild(modal);
    document.getElementById('wbl-modal-close').addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

    // Exit Confirmation Modal
    const exitModal = document.createElement('div');
    exitModal.id = 'wbl-exit-modal';
    exitModal.innerHTML = `
      <div class="wbl-exit-box">
        <h3 class="wbl-exit-title">Exit Warrior Ludo?</h3>
        <p class="wbl-exit-text">Kya aap game se bahar nikalna chahte hain?</p>
        <div class="wbl-exit-actions">
          <button class="wbl-btn-stay" id="wbl-stay-btn">STAY</button>
          <button class="wbl-btn-quit" id="wbl-quit-btn">EXIT</button>
        </div>
      </div>
    `;
    document.body.appendChild(exitModal);
    document.getElementById('wbl-stay-btn').addEventListener('click', () => { closeExitModal(); pushBackTrap(); });
    document.getElementById('wbl-quit-btn').addEventListener('click', exitApp);

    if (global.WarriorAssets) {
      global.WarriorAssets.bindSafeImage(document.getElementById('wbl-avatar-img'), avatarSrc, 'red');
      global.WarriorAssets.bindSafeImage(document.getElementById('wbl-crown-img'), crownSrc, 'crown');
    }

    el.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      handleAction(btn.getAttribute('data-action'));
    });

    pushBackTrap();
    window.addEventListener('popstate', handleBackPress);
    if (global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.App) {
      global.Capacitor.Plugins.App.addListener('backButton', handleBackPress);
    }
  }

  global.WarriorLobby = { renderLobby, openLobby, enterBoard };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderLobby);
  } else {
    renderLobby();
  }
})(typeof window !== 'undefined' ? window : globalThis);
