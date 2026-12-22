/**
 * Warrior Battle Ludo — Premium Lobby UI Module
 * Fixes:
 * 1) Floating "← Lobby" back button on the play/board screen
 * 2) Android Back button intercept (Play -> Lobby, Lobby -> Exit Warning modal)
 */
(function (global) {
  let exitModalOpen = false;
  let inLobby = true;

  function injectStyles() {
    if (document.getElementById('wbl-premium-lobby-css')) return;
    const style = document.createElement('style');
    style.id = 'wbl-premium-lobby-css';
    style.textContent = `
      #wbl-lobby {
        position: fixed;
        inset: 0;
        z-index: 9990;
        display: flex;
        flex-direction: column;
        background: radial-gradient(circle at 50% 12%, #1d3a78 0%, #0b1633 55%, #060b1b 100%);
        color: #fff;
        font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
        overflow-y: auto;
        overflow-x: hidden;
        padding: 12px 14px 80px;
        box-sizing: border-box;
      }
      #wbl-lobby.wbl-hidden { display: none !important; }

      .wbl-topbar {
        display: flex; align-items: center; justify-content: space-between; gap: 6px;
        background: rgba(11, 22, 51, 0.92);
        border: 1px solid rgba(251, 191, 36, 0.5);
        border-radius: 16px; padding: 8px 10px;
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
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
        display: flex; align-items: center; gap: 3px;
        background: #081226; border: 1px solid rgba(251, 191, 36, 0.55);
        border-radius: 999px; padding: 4px 8px; font-size: 11px; font-weight: 800; color: #fde68a;
      }
      .wbl-icon-btn {
        background: #132854; border: 1px solid rgba(251, 191, 36, 0.4);
        color: #fff; border-radius: 10px; padding: 5px 7px; font-size: 13px; cursor: pointer;
      }

      .wbl-brand { text-align: center; margin: 12px 0 10px; }
      .wbl-brand-crown {
        width: 58px; height: 40px; object-fit: contain;
        filter: drop-shadow(0 4px 12px rgba(251, 191, 36, 0.75));
      }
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
        background: linear-gradient(90deg, #9d174d, #db2777, #9d174d);
        font-size: 15px; letter-spacing: 0.6px;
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
      .wbl-mini-ico { font-size: 18px; }

      .wbl-bottom-nav {
        position: fixed; bottom: 0; left: 0; right: 0; z-index: 9995;
        display: grid; grid-template-columns: repeat(5, 1fr);
        background: rgba(8, 18, 38, 0.97);
        border-top: 1px solid rgba(251, 191, 36, 0.5);
        padding: 6px 4px 8px;
      }
      .wbl-nav-item {
        background: transparent; border: 0; color: #cbd5e1;
        display: flex; flex-direction: column; align-items: center; gap: 2px;
        font-size: 10px; font-weight: 700; cursor: pointer;
      }
      .wbl-nav-item.active { color: #fde047; }

      /* Floating Back-to-Lobby Button on Play Screen */
      #wbl-back-to-lobby {
        position: fixed;
        top: 12px;
        left: 12px;
        z-index: 9985;
        display: none;
        align-items: center;
        gap: 6px;
        padding: 8px 14px;
        border-radius: 999px;
        border: 1.5px solid #fbbf24;
        background: rgba(11, 22, 51, 0.92);
        color: #fef08a;
        font-size: 12px;
        font-weight: 800;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.55);
        cursor: pointer;
      }
      #wbl-back-to-lobby.visible { display: flex; }

      /* Exit Confirmation Modal */
      #wbl-exit-modal {
        position: fixed;
        inset: 0;
        z-index: 10050;
        display: none;
        align-items: center;
        justify-content: center;
        background: rgba(2, 6, 23, 0.78);
        padding: 20px;
      }
      #wbl-exit-modal.open { display: flex; }
      .wbl-exit-box {
        width: 100%;
        max-width: 310px;
        background: linear-gradient(160deg, #162958, #091229);
        border: 2px solid #fbbf24;
        border-radius: 20px;
        padding: 20px;
        text-align: center;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.7);
      }
      .wbl-exit-title { font-size: 18px; font-weight: 900; color: #fef08a; margin: 0 0 8px; }
      .wbl-exit-text { font-size: 13px; color: #cbd5e1; margin: 0 0 18px; line-height: 1.4; }
      .wbl-exit-actions { display: flex; gap: 10px; }
      .wbl-btn-stay, .wbl-btn-quit {
        flex: 1; padding: 11px; border-radius: 12px; font-weight: 800; font-size: 13px; border: 0; cursor: pointer;
      }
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
      el.style.cssText = 'position:fixed;bottom:68px;left:50%;transform:translateX(-50%);background:#0f172a;color:#fef08a;border:1px solid #fbbf24;padding:8px 16px;border-radius:999px;font-size:12px;font-weight:700;z-index:10000;box-shadow:0 6px 20px rgba(0,0,0,.6);';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.style.display = 'none'; }, 2200);
  }

  function pushBackTrap() {
    try {
      history.pushState({ wblTrap: true }, '', location.href);
    } catch (e) {}
  }

  function openLobby() {
    inLobby = true;
    const lobby = document.getElementById('wbl-lobby');
    const backBtn = document.getElementById('wbl-back-to-lobby');
    if (lobby) lobby.classList.remove('wbl-hidden');
    if (backBtn) backBtn.classList.remove('visible');
    closeExitModal();
  }

  function enterBoard() {
    inLobby = false;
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

  function renderLobby() {
    injectStyles();
    if (document.getElementById('wbl-lobby')) return;

    const eco = global.LudoEconomy ? new global.LudoEconomy().getSnapshot() : { coins: 2550, gems: 150, level: 1 };
    const crownSrc = global.WarriorAssets ? global.WarriorAssets.getCrownSrc() : '';
    const avatarSrc = global.WarriorAssets ? global.WarriorAssets.getWarriorSrc('red') : '';

    // Main Lobby
    const el = document.createElement('div');
    el.id = 'wbl-lobby';
    el.innerHTML = `
      <div class="wbl-topbar">
        <div class="wbl-profile" data-action="profile">
          <div class="wbl-avatar"><img id="wbl-avatar-img" src="${avatarSrc}" alt=""/></div>
          <div>
            <div class="wbl-name">Player 1</div>
            <div class="wbl-lvl">LVL ${eco.level} • Online</div>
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

    document.getElementById('wbl-stay-btn').addEventListener('click', () => {
      closeExitModal();
      pushBackTrap();
    });
    document.getElementById('wbl-quit-btn').addEventListener('click', exitApp);

    if (global.WarriorAssets) {
      global.WarriorAssets.bindSafeImage(document.getElementById('wbl-avatar-img'), avatarSrc, 'red');
      global.WarriorAssets.bindSafeImage(document.getElementById('wbl-crown-img'), crownSrc, 'crown');
    }

    el.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');
      if (action === 'computer' || action === 'passplay') {
        enterBoard();
      } else if (action === 'daily' && global.LudoEconomy) {
        const econ = new global.LudoEconomy();
        const res = econ.claimDailyBonus();
        if (res.ok) {
          document.getElementById('wbl-coins').textContent = econ.data.coins;
          showToast(`+${res.reward} Coins claimed! (Day ${res.day})`);
        } else {
          showToast(res.error);
        }
      } else if (action !== 'home') {
        showToast(`${action.toUpperCase()} ready!`);
      }
    });

    // Back button traps (Browser + Android WebView)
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
