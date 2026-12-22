/**
 * Warrior Battle Ludo — Hard 12s Auto-Turn Timer + Background Audio Pause
 * 1) Background mein jaate hi saare <audio> aur WebAudio turant pause ho jayenge.
 * 2) Dice roll aur token move dono par 12-second ka hard timer chalega — game kabhi nahi rukega.
 */
(function (global) {
  const TURN_SECONDS = 12;
  let timeLeft = TURN_SECONDS;
  let timerId = null;

  // ===== 1. BACKGROUND MUSIC / AUDIO AUTO-PAUSE =====
  function pauseAllAudio() {
    document.querySelectorAll('audio, video').forEach(m => {
      try { m.pause(); } catch (e) {}
    });
    if (global.audioCtx && global.audioCtx.state === 'running') {
      try { global.audioCtx.suspend(); } catch (e) {}
    }
  }

  function resumeAllAudio() {
    const sfxOn = localStorage.getItem('wbl_sfx') !== '0';
    if (!sfxOn) return;
    if (global.audioCtx && global.audioCtx.state === 'suspended') {
      try { global.audioCtx.resume(); } catch (e) {}
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseAllAudio();
    else resumeAllAudio();
  });
  window.addEventListener('pagehide', pauseAllAudio);
  window.addEventListener('blur', pauseAllAudio);
  window.addEventListener('focus', resumeAllAudio);

  // ===== 2. HARD AUTO-TURN TIMER (EVERYWHERE ON BOARD) =====
  function createTimerBadge() {
    if (document.getElementById('wbl-turn-timer')) return;
    const badge = document.createElement('div');
    badge.id = 'wbl-turn-timer';
    badge.style.cssText = `
      position: fixed; top: 58px; right: 12px; z-index: 9985;
      display: none; align-items: center; gap: 5px;
      padding: 6px 12px; border-radius: 999px;
      border: 1.5px solid #fbbf24; background: rgba(11,22,51,0.95);
      color: #fde047; font-size: 12px; font-weight: 900;
      box-shadow: 0 4px 12px rgba(0,0,0,0.6);
      font-family: system-ui, -apple-system, sans-serif;
    `;
    document.body.appendChild(badge);
  }

  function isOnBoard() {
    const lobby = document.getElementById('wbl-lobby');
    return lobby && lobby.classList.contains('wbl-hidden') && !document.hidden;
  }

  function forceAutoMove() {
    // 1. Pehle check karo agar koi token move ke liye ready hai
    const movable = document.querySelector('.token.movable, .token.highlight, [data-movable="true"], .selectable');
    if (movable) {
      movable.click();
      return;
    }

    // 2. Nahi to dice roll karne ki koshish karo
    if (typeof global.rollDice === 'function') {
      try { global.rollDice(); } catch (e) {}
    } else {
      const diceBtn = document.querySelector('#dice-btn, .dice-box, [onclick*="rollDice"], #dice');
      if (diceBtn) diceBtn.click();
    }

    // 3. Dice ke baad token auto-click karo, warna turn aage badhao
    setTimeout(() => {
      const m2 = document.querySelector('.token.movable, .token.highlight, [data-movable="true"], .selectable');
      if (m2) {
        m2.click();
      } else if (typeof global.nextTurn === 'function') {
        try { global.nextTurn(false); } catch (e) {}
      }
    }, 550);
  }

  function updateUI() {
    const badge = document.getElementById('wbl-turn-timer');
    if (!badge) return;
    if (!isOnBoard()) {
      badge.style.display = 'none';
      return;
    }
    badge.style.display = 'flex';
    badge.textContent = `⏱️ ${timeLeft}s`;
    badge.style.borderColor = timeLeft <= 4 ? '#ef4444' : '#fbbf24';
    badge.style.color = timeLeft <= 4 ? '#fca5a5' : '#fde047';
  }

  function resetTimer() {
    timeLeft = TURN_SECONDS;
    updateUI();
  }

  function startTimerLoop() {
    createTimerBadge();
    if (timerId) clearInterval(timerId);
    timerId = setInterval(() => {
      if (!isOnBoard()) {
        updateUI();
        return;
      }
      timeLeft -= 1;
      if (timeLeft <= 0) {
        forceAutoMove();
        timeLeft = TURN_SECONDS;
      }
      updateUI();
    }, 1000);

    document.addEventListener('click', (e) => {
      if (!isOnBoard()) return;
      if (e.target.closest('#wbl-back-to-lobby, #wbl-modal-overlay, #wbl-exit-modal')) return;
      resetTimer();
    });
  }

  global.WarriorTurnTimer = { resetTimer, pauseAllAudio, resumeAllAudio };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startTimerLoop);
  else startTimerLoop();
})(typeof window !== 'undefined' ? window : globalThis);
