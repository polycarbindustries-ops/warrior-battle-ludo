/**
 * Warrior Battle Ludo — Module 1: Premium AAA AudioManager (Web Audio API)
 * Fixes Bug #3: Reliable background music pause/resume on Android WebView & Browser
 * - Seamless background music loops (lobby, gameplay, tournament, victory, defeat)
 * - pauseMusic() / resumeMusicIfAllowed() with visibilitychange, pagehide, blur, focus
 * - Dice roll variations + landing + special Six chime
 * - 4 unique warrior identities (Red Hammer, Green Sword, Blue Ice, Yellow Fire)
 * - Event SFX (click, turn, safe zone, capture, home, reward, spin, win/loss)
 * - Independent Music / SFX / Ambient volumes, Mute toggle, Audio Ducking
 */
(function (global) {
  const STORAGE_KEY = 'wbl_audio_prefs_v1';

  const defaultPrefs = {
    muted: false,
    musicVol: 0.45,
    sfxVol: 0.8,
    ambientVol: 0.25
  };

  let prefs = { ...defaultPrefs };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved) prefs = { ...defaultPrefs, ...saved };
  } catch (e) {}

  let ctx = null;
  let masterGain = null;
  let musicGain = null;
  let sfxGain = null;
  let ambientGain = null;
  let currentTrack = null;
  let pausedTrack = null;
  let loopTimer = null;
  let stepIndex = 0;
  let unlocked = false;
  let isAppHidden = false;

  function savePrefs() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs)); } catch (e) {}
    applyVolumes();
  }

  function ensureContext() {
    if (!ctx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      masterGain = ctx.createGain();
      musicGain = ctx.createGain();
      sfxGain = ctx.createGain();
      ambientGain = ctx.createGain();

      musicGain.connect(masterGain);
      sfxGain.connect(masterGain);
      ambientGain.connect(masterGain);
      masterGain.connect(ctx.destination);

      global.audioCtx = ctx;
      applyVolumes();
    }
    if (ctx.state === 'suspended' && !isAppHidden && !document.hidden && !prefs.muted) {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function applyVolumes() {
    if (!ctx || !masterGain) return;
    const now = ctx.currentTime;
    masterGain.gain.setTargetAtTime(prefs.muted ? 0 : 1, now, 0.03);
    musicGain.gain.setTargetAtTime(prefs.musicVol, now, 0.04);
    sfxGain.gain.setTargetAtTime(prefs.sfxVol, now, 0.02);
    ambientGain.gain.setTargetAtTime(prefs.ambientVol, now, 0.05);
  }

  function duckMusic(duration = 0.55) {
    if (!ctx || !musicGain || prefs.muted || isAppHidden) return;
    const now = ctx.currentTime;
    const target = Math.max(0.08, prefs.musicVol * 0.35);
    musicGain.gain.cancelScheduledValues(now);
    musicGain.gain.setTargetAtTime(target, now, 0.04);
    musicGain.gain.setTargetAtTime(prefs.musicVol, now + duration, 0.18);
  }

  function playTone({ freq = 440, type = 'triangle', start = 0, dur = 0.18, vol = 0.25, dest = sfxGain, slideTo = null }) {
    if (isAppHidden || document.hidden || prefs.muted) return;
    const c = ensureContext();
    if (!c || !dest) return;
    const t0 = c.currentTime + start;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  function playNoise({ dur = 0.12, vol = 0.18, filterFreq = 900, filterType = 'bandpass', start = 0 }) {
    if (isAppHidden || document.hidden || prefs.muted) return;
    const c = ensureContext();
    if (!c || !sfxGain) return;
    const t0 = c.currentTime + start;
    const bufSize = Math.floor(c.sampleRate * dur);
    const buffer = c.createBuffer(1, bufSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

    const src = c.createBufferSource();
    src.buffer = buffer;

    const filter = c.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, t0);

    const g = c.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(sfxGain);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  // ===== 1. BACKGROUND MUSIC TRACKS =====
  const TRACKS = {
    lobby: {
      tempoMs: 260,
      melody: [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.00, 698.46],
      bass:   [130.81, 130.81, 146.83, 146.83, 164.81, 164.81, 196.00, 146.83]
    },
    gameplay: {
      tempoMs: 220,
      melody: [587.33, 0, 659.25, 783.99, 880.00, 783.99, 659.25, 523.25],
      bass:   [146.83, 146.83, 174.61, 174.61, 196.00, 196.00, 164.81, 130.81]
    },
    tournament: {
      tempoMs: 185,
      melody: [659.25, 783.99, 987.77, 783.99, 880.00, 1046.5, 987.77, 783.99],
      bass:   [164.81, 164.81, 196.00, 196.00, 220.00, 220.00, 196.00, 164.81]
    }
  };

  function startMusic(trackName = 'lobby') {
    if (isAppHidden || document.hidden) {
      pausedTrack = trackName;
      return;
    }
    if (currentTrack === trackName && loopTimer) return;
    stopMusic();
    currentTrack = trackName;
    pausedTrack = trackName;

    if (trackName === 'victory') {
      playVictory();
      return;
    }
    if (trackName === 'defeat') {
      playDefeat();
      return;
    }

    const track = TRACKS[trackName] || TRACKS.lobby;
    stepIndex = 0;

    loopTimer = setInterval(() => {
      if (!ctx || ctx.state !== 'running' || prefs.muted || isAppHidden || document.hidden) return;
      const m = track.melody[stepIndex % track.melody.length];
      const b = track.bass[stepIndex % track.bass.length];
      if (m > 0) {
        playTone({ freq: m, type: 'triangle', dur: 0.16, vol: 0.16, dest: musicGain });
      }
      if (b > 0 && stepIndex % 2 === 0) {
        playTone({ freq: b, type: 'sine', dur: 0.24, vol: 0.22, dest: musicGain });
      }
      stepIndex++;
    }, track.tempoMs);
  }

  function stopMusic() {
    if (loopTimer) {
      clearInterval(loopTimer);
      loopTimer = null;
    }
    currentTrack = null;
  }

  function pauseMusic() {
    isAppHidden = true;
    if (currentTrack) pausedTrack = currentTrack;
    if (loopTimer) {
      clearInterval(loopTimer);
      loopTimer = null;
    }
    if (ctx && ctx.state === 'running') {
      ctx.suspend().catch(() => {});
    }
  }

  function resumeMusicIfAllowed() {
    isAppHidden = false;
    if (prefs.muted || document.hidden) return;
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (unlocked && !loopTimer && pausedTrack && pausedTrack !== 'victory' && pausedTrack !== 'defeat') {
      startMusic(pausedTrack);
    }
  }

  // ===== 2. DICE AUDIO (WITH SUBTLE VARIATIONS) =====
  function playDiceRoll() {
    ensureContext();
    const jitter = 0.92 + Math.random() * 0.18;
    for (let i = 0; i < 4; i++) {
      playNoise({ dur: 0.055, vol: 0.22, filterFreq: (1000 + i * 240) * jitter, start: i * 0.065 });
    }
    playTone({ freq: 180 * jitter, slideTo: 75, type: 'sine', dur: 0.12, vol: 0.35, start: 0.26 });
  }

  function playDiceSix() {
    duckMusic(0.7);
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
      playTone({ freq: n, type: 'triangle', start: i * 0.075, dur: 0.24, vol: 0.32 });
    });
  }

  // ===== 3. WARRIOR MOVEMENT & 4 WEAPON IDENTITIES =====
  function playStep(color = 'red') {
    const pitch = { red: 130, green: 190, blue: 260, yellow: 220 }[(color || 'red').toLowerCase()] || 180;
    playTone({ freq: pitch, slideTo: pitch * 0.65, type: 'sine', dur: 0.07, vol: 0.18 });
  }

  function playWarriorAttack(color = 'red') {
    duckMusic(0.6);
    const c = (color || 'red').toLowerCase();
    if (c === 'red') {
      playNoise({ dur: 0.12, vol: 0.2, filterFreq: 420, filterType: 'lowpass' });
      playTone({ freq: 150, slideTo: 48, type: 'triangle', start: 0.08, dur: 0.32, vol: 0.48 });
      playNoise({ dur: 0.22, vol: 0.28, filterFreq: 280, filterType: 'lowpass', start: 0.09 });
    } else if (c === 'green') {
      playNoise({ dur: 0.16, vol: 0.24, filterFreq: 2400, filterType: 'bandpass' });
      playTone({ freq: 1480, slideTo: 820, type: 'sawtooth', start: 0.09, dur: 0.18, vol: 0.14 });
      playTone({ freq: 2150, type: 'triangle', start: 0.1, dur: 0.22, vol: 0.16 });
    } else if (c === 'blue') {
      playNoise({ dur: 0.24, vol: 0.18, filterFreq: 3600, filterType: 'highpass' });
      [1318, 1760, 2093, 2637].forEach((f, i) => {
        playTone({ freq: f, type: 'sine', start: i * 0.055, dur: 0.25, vol: 0.18 });
      });
    } else {
      playNoise({ dur: 0.3, vol: 0.3, filterFreq: 680, filterType: 'bandpass' });
      playTone({ freq: 220, slideTo: 90, type: 'sawtooth', start: 0.04, dur: 0.26, vol: 0.18 });
      playNoise({ dur: 0.18, vol: 0.22, filterFreq: 1350, filterType: 'lowpass', start: 0.1 });
    }
  }

  // ===== 4. GAME EVENT SFX =====
  function playClick() {
    playTone({ freq: 620, slideTo: 840, type: 'sine', dur: 0.06, vol: 0.18 });
  }

  function playTurn(isMine = true) {
    playTone({ freq: isMine ? 587 : 440, type: 'triangle', dur: 0.12, vol: 0.22 });
    if (isMine) playTone({ freq: 880, type: 'triangle', start: 0.09, dur: 0.16, vol: 0.22 });
  }

  function playSafeZone() {
    [523.25, 659.25].forEach((f, i) => playTone({ freq: f, type: 'sine', start: i * 0.07, dur: 0.18, vol: 0.22 }));
  }

  function playHomeEntry() {
    duckMusic(0.6);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      playTone({ freq: f, type: 'triangle', start: i * 0.06, dur: 0.26, vol: 0.28 });
    });
  }

  function playReward() {
    duckMusic(0.5);
    [784, 988, 1175, 1568].forEach((f, i) => {
      playTone({ freq: f, type: 'sine', start: i * 0.055, dur: 0.22, vol: 0.24 });
    });
  }

  function playError() {
    playTone({ freq: 210, slideTo: 150, type: 'sawtooth', dur: 0.18, vol: 0.16 });
  }

  function playVictory() {
    duckMusic(1.5);
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      playTone({ freq: f, type: 'triangle', start: i * 0.11, dur: 0.42, vol: 0.34 });
    });
  }

  function playDefeat() {
    duckMusic(1.2);
    [392, 349.23, 329.63, 261.63].forEach((f, i) => {
      playTone({ freq: f, type: 'sine', start: i * 0.14, dur: 0.36, vol: 0.26 });
    });
  }

  // ===== 5. CONTROLS & LIFECYCLE EVENTS =====
  function setMuted(m) {
    prefs.muted = !!m;
    savePrefs();
    if (prefs.muted) pauseMusic();
    else resumeMusicIfAllowed();
  }
  function setMusicVolume(v) { prefs.musicVol = Math.max(0, Math.min(1, Number(v))); savePrefs(); }
  function setSfxVolume(v) { prefs.sfxVol = Math.max(0, Math.min(1, Number(v))); savePrefs(); }
  function setAmbientVolume(v) { prefs.ambientVol = Math.max(0, Math.min(1, Number(v))); savePrefs(); }

  function unlockOnFirstGesture() {
    if (unlocked) return;
    unlocked = true;
    ensureContext();
    startMusic('lobby');
  }

  document.addEventListener('pointerdown', unlockOnFirstGesture, { once: true, passive: true });
  document.addEventListener('click', (e) => {
    if (e.target && e.target.closest('button, .btn, [role="button"]')) playClick();
  }, { passive: true });

  // Strict Background Audio Lifecycle (Browser + Android WebView / Capacitor)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseMusic();
    else resumeMusicIfAllowed();
  });
  global.addEventListener('pagehide', pauseMusic);
  global.addEventListener('blur', pauseMusic);
  global.addEventListener('focus', () => {
    if (!document.hidden) resumeMusicIfAllowed();
  });

  // Auto-switch lobby vs gameplay music
  setInterval(() => {
    if (!unlocked || !ctx || isAppHidden || document.hidden || prefs.muted) return;
    const gameShell = document.getElementById('gameShell');
    const inGame = gameShell && !gameShell.classList.contains('hidden');
    const desired = inGame ? 'gameplay' : 'lobby';
    if (currentTrack !== desired && currentTrack !== 'victory' && currentTrack !== 'defeat') {
      startMusic(desired);
    }
  }, 1200);

  global.WarriorAudio = {
    getPrefs: () => ({ ...prefs }),
    setMuted,
    setMusicVolume,
    setSfxVolume,
    setAmbientVolume,
    startMusic,
    stopMusic,
    pauseMusic,
    resumeMusicIfAllowed,
    playDiceRoll,
    playDiceSix,
    playStep,
    playWarriorAttack,
    playCapture: playWarriorAttack,
    playClick,
    playTurn,
    playSafeZone,
    playHomeEntry,
    playReward,
    playError,
    playVictory,
    playDefeat
  };
})(typeof window !== 'undefined' ? window : globalThis);
