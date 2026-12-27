(function (global) {
  'use strict';

  const BIPLANES = (global.BIPLANES = global.BIPLANES || {});
  const C = BIPLANES.CONSTANTS;

  class HUDController {
    constructor(handlers) {
      this.handlers = handlers;
      this.keys = new Set();
      this._bindDOM();
      this._bindKeyboard();
    }

    _bindDOM() {
      this.el = {
        menuOverlay: document.getElementById('menu-overlay'),
        pauseOverlay: document.getElementById('pause-overlay'),
        gameoverOverlay: document.getElementById('gameover-overlay'),
        p1Score: document.getElementById('p1-score'),
        p2Score: document.getElementById('p2-score'),
        p1Hp: document.getElementById('p1-hp'),
        p2Hp: document.getElementById('p2-hp'),
        p1Buffs: document.getElementById('p1-buffs'),
        p2Buffs: document.getElementById('p2-buffs'),
        p1Pad: document.getElementById('p1-pad'),
        p2Pad: document.getElementById('p2-pad'),
        p1Label: document.getElementById('p1-label'),
        p2Label: document.getElementById('p2-label'),
        p2Badge: document.getElementById('p2-badge'),
        matchGoalLabel: document.getElementById('match-goal-label'),
        weatherPill: document.getElementById('weather-pill'),
        difficultyGroup: document.getElementById('difficulty-group'),
        p2LoadoutBox: document.getElementById('p2-loadout-box'),
        p2LoadoutHead: document.getElementById('p2-loadout-head'),
        p1PlaneName: document.getElementById('p1-plane-name'),
        p1PlaneRole: document.getElementById('p1-plane-role'),
        p1PilotName: document.getElementById('p1-pilot-name'),
        p1PilotPerk: document.getElementById('p1-pilot-perk'),
        p2PlaneName: document.getElementById('p2-plane-name'),
        p2PlaneRole: document.getElementById('p2-plane-role'),
        p2PilotName: document.getElementById('p2-pilot-name'),
        p2PilotPerk: document.getElementById('p2-pilot-perk'),
        p2ControlsCard: document.getElementById('p2-controls-card'),
        p2ControlsTitle: document.getElementById('p2-controls-title'),
        muteIcon: document.getElementById('mute-icon'),
        muteBtn: document.getElementById('btn-mute'),
        themeSwitch: document.getElementById('theme-switch'),
        winnerRibbon: document.getElementById('winner-ribbon'),
        winnerTitle: document.getElementById('winner-title'),
        finalScoreText: document.getElementById('final-score-text'),
      };

      this._bindSegmented('mode-select', (val) => this.handlers.onModeChange(val));
      this._bindSegmented('difficulty-select', (val) => this.handlers.onDifficultyChange(val));
      this._bindSegmented('era-select', (val) => this.handlers.onEraChange(val));
      this._bindSegmented('target-select', (val) => this.handlers.onTargetChange(Number(val)));
      this._bindSegmented('map-select', (val) => this.handlers.onMapChange(val));
      this._bindSegmented('weather-select', (val) => this.handlers.onWeatherChange(val));
      this._bindSegmented('powerups-select', (val) => this.handlers.onPowerupsChange(val === 'on'));
      this._bindSegmented('parachutes-select', (val) => this.handlers.onParachutesChange(val === 'on'));

      document.querySelectorAll('.cycler').forEach((cyc) => {
        cyc.addEventListener('click', (e) => {
          const btn = e.target.closest('.cyc-btn');
          if (!btn) return;
          const playerIndex = Number(cyc.dataset.player);
          const kind = cyc.dataset.kind;
          const dir = Number(btn.dataset.dir);
          this.handlers.onCycleLoadout(playerIndex, kind, dir);
        });
      });

      document.getElementById('btn-start').addEventListener('click', () => this.handlers.onStart());
      document.getElementById('btn-resume').addEventListener('click', () => this.handlers.onTogglePause());
      document.getElementById('btn-restart-pause').addEventListener('click', () => this.handlers.onStart());
      document.getElementById('btn-menu-pause').addEventListener('click', () => this.handlers.onShowMenu());
      document.getElementById('btn-play-again').addEventListener('click', () => this.handlers.onStart());
      document.getElementById('btn-menu-gameover').addEventListener('click', () => this.handlers.onShowMenu());

      document.getElementById('btn-pause').addEventListener('click', () => this.handlers.onTogglePause());
      document.getElementById('btn-mute').addEventListener('click', () => this.handlers.onToggleMute());

      this._initThemeToggle();
    }

    _initThemeToggle() {
      if (!this.el.themeSwitch) return;
      const STORAGE_KEY = 'biplanes-theme';
      const buttons = this.el.themeSwitch.querySelectorAll('.theme-btn');
      const media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

      const getSavedTheme = () => {
        try {
          const val = localStorage.getItem(STORAGE_KEY);
          return val === 'light' || val === 'dark' ? val : null;
        } catch (_) {
          return null;
        }
      };

      const getEffectiveTheme = () => {
        const saved = getSavedTheme();
        if (saved) return saved;
        return media && media.matches ? 'dark' : 'light';
      };

      const syncThemeButtons = () => {
        const effective = getEffectiveTheme();
        buttons.forEach((btn) => {
          const active = btn.dataset.themeValue === effective;
          btn.classList.toggle('active', active);
          btn.setAttribute('aria-pressed', String(active));
        });
      };

      this.el.themeSwitch.addEventListener('click', (e) => {
        const btn = e.target.closest('.theme-btn');
        if (!btn) return;
        const val = btn.dataset.themeValue;
        if (val !== 'light' && val !== 'dark') return;
        document.documentElement.dataset.theme = val;
        try {
          localStorage.setItem(STORAGE_KEY, val);
        } catch (_) {}
        syncThemeButtons();
      });

      if (media) {
        const onSchemeChange = () => {
          if (!getSavedTheme()) syncThemeButtons();
        };
        if (typeof media.addEventListener === 'function') {
          media.addEventListener('change', onSchemeChange);
        } else if (typeof media.addListener === 'function') {
          media.addListener(onSchemeChange);
        }
      }

      syncThemeButtons();
    }

    _bindSegmented(containerId, onChange) {
      const container = document.getElementById(containerId);
      container.addEventListener('click', (e) => {
        const btn = e.target.closest('.seg-btn');
        if (!btn) return;
        for (const child of container.querySelectorAll('.seg-btn')) {
          child.classList.remove('active');
        }
        btn.classList.add('active');
        onChange(btn.dataset.value);
      });
    }

    _bindKeyboard() {
      const preventedKeys = new Set([
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'Space',
      ]);

      window.addEventListener('keydown', (e) => {
        if (preventedKeys.has(e.code)) {
          e.preventDefault();
        }
        this.keys.add(e.code);
        if (e.repeat) return;

        if (e.code === 'KeyP' || e.code === 'Escape') {
          this.handlers.onTogglePause();
        } else if (e.code === 'KeyM') {
          this.handlers.onToggleMute();
        } else if (e.code === 'KeyR') {
          this.handlers.onQuickRestart();
        }
      });

      window.addEventListener('keyup', (e) => {
        this.keys.delete(e.code);
      });

      window.addEventListener('blur', () => {
        this.keys.clear();
      });
    }

    setMuteIcon(muted) {
      const isMuted = Boolean(muted);
      this.el.muteIcon.textContent = isMuted ? '✕' : '♪';
      if (this.el.muteBtn) {
        this.el.muteBtn.setAttribute('aria-pressed', String(isMuted));
      }
    }

    showScreen(status) {
      this.el.menuOverlay.classList.toggle('hidden', status !== 'menu');
      this.el.pauseOverlay.classList.toggle('hidden', status !== 'paused');
      this.el.gameoverOverlay.classList.toggle('hidden', status !== 'gameover');
    }

    showGameOver(winnerName, isDefeat, scores, isTraining = false) {
      this.el.winnerRibbon.textContent = isTraining ? 'COMPLETE' : isDefeat ? 'DEFEAT' : 'VICTORY';
      this.el.winnerTitle.textContent = isTraining ? 'TARGET PRACTICE DONE!' : `${winnerName} WINS!`;
      this.el.finalScoreText.textContent = isTraining
        ? `${scores[0]} BALLOONS`
        : `${scores[0]} — ${scores[1]}`;
      this.showScreen('gameover');
    }

    syncUI(snapshot) {
      const is1P = snapshot.mode === '1p';
      const isTraining = snapshot.mode === 'training';
      this.el.difficultyGroup.classList.toggle('disabled', !is1P);
      this.el.p2ControlsCard.classList.toggle('dimmed', is1P || isTraining);
      this.el.p2ControlsTitle.textContent = isTraining
        ? 'Training Targets (Hot Air Balloons)'
        : is1P
          ? 'Player 2 (AI Controlled in 1P)'
          : 'Player 2 (Cobalt — 2P Mode)';

      this.el.p1Label.textContent = isTraining ? 'TRAINEE' : is1P ? 'RED BARON' : 'PLAYER 1';
      this.el.p2Badge.textContent = isTraining ? 'TGT' : is1P ? 'AI' : 'P2';
      this.el.p2Label.textContent = isTraining
        ? 'BALLOONS'
        : is1P
          ? (C.AI_PRESETS[snapshot.difficulty] || C.AI_PRESETS.ace).label
          : 'PLAYER 2';

      this.el.matchGoalLabel.textContent =
        snapshot.targetScore > 0 ? `FIRST TO ${snapshot.targetScore}` : 'ENDLESS';
      const wMeta = C.WEATHER_META[snapshot.weatherActive] || C.WEATHER_META.clear;
      this.el.weatherPill.textContent = wMeta.pill;

      this.el.p1Score.textContent = String(snapshot.scores[0]);
      this.el.p2Score.textContent = isTraining ? String(snapshot.balloonCount || 0) : String(snapshot.scores[1]);

      this._updateHpPips(this.el.p1Hp, snapshot.planes[0].hp, snapshot.planes[0].maxHp);
      this._updateHpPips(
        this.el.p2Hp,
        isTraining ? 0 : snapshot.planes[1].hp,
        isTraining ? 3 : snapshot.planes[1].maxHp
      );

      // Sync loadout cards
      this.el.p2LoadoutBox.classList.toggle('disabled', isTraining);
      this.el.p2LoadoutHead.textContent = is1P ? 'AI Loadout' : 'Player 2 Loadout';
      const p0Plane = snapshot.planes[0].planeSpec;
      const p0Pilot = snapshot.planes[0].pilotSpec;
      const p1Plane = snapshot.planes[1].planeSpec;
      const p1Pilot = snapshot.planes[1].pilotSpec;
      this.el.p1PlaneName.textContent = p0Plane.name;
      this.el.p1PlaneRole.textContent = p0Plane.role;
      this.el.p1PilotName.textContent = p0Pilot.name;
      this.el.p1PilotPerk.textContent = p0Pilot.perk;
      this.el.p2PlaneName.textContent = p1Plane.name;
      this.el.p2PlaneRole.textContent = p1Plane.role;
      this.el.p2PilotName.textContent = p1Pilot.name;
      this.el.p2PilotPerk.textContent = p1Pilot.perk;

      this.syncBuffsAndPads(snapshot);
    }

    syncBuffsAndPads(snapshot) {
      const slots = snapshot.connectedPads;
      this.el.p1Pad.classList.toggle('hidden', !slots[0]);
      this.el.p2Pad.classList.toggle('hidden', !slots[1] || snapshot.mode !== '2p');

      this._renderBuffPills(this.el.p1Buffs, snapshot.planes[0], snapshot.specialPills[0]);
      this._renderBuffPills(this.el.p2Buffs, snapshot.planes[1], snapshot.specialPills[1]);
    }

    _renderBuffPills(container, plane, specialPills) {
      const pills = [];
      if (plane.buffs.spread > 0) {
        pills.push({ text: `3X ${Math.ceil(plane.buffs.spread)}s`, color: C.POWERUP_TYPES.spread.color });
      }
      if (plane.buffs.rapid > 0) {
        pills.push({ text: `FAST ${Math.ceil(plane.buffs.rapid)}s`, color: C.POWERUP_TYPES.rapid.color });
      }
      if (plane.buffs.shield > 0) {
        pills.push({ text: `SHLD ${Math.ceil(plane.buffs.shield)}s`, color: C.POWERUP_TYPES.shield.color });
      }
      for (const sp of specialPills) {
        pills.push(sp);
      }

      container.innerHTML = '';
      for (const p of pills) {
        const el = document.createElement('span');
        el.className = 'buff-pill';
        el.style.background = p.color;
        el.textContent = p.text;
        container.appendChild(el);
      }
    }

    _updateHpPips(container, hp, maxHp = C.MAX_HP) {
      if (container.children.length !== maxHp) {
        container.innerHTML = '';
        for (let i = 0; i < maxHp; i++) {
          const pip = document.createElement('span');
          pip.className = 'pip';
          container.appendChild(pip);
        }
      }
      const pips = container.querySelectorAll('.pip');
      pips.forEach((pip, idx) => {
        pip.classList.toggle('active', idx < hp);
      });
    }
  }

  BIPLANES.HUDController = HUDController;
})(window);
