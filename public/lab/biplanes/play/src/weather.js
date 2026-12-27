(function (global) {
  'use strict';

  const BIPLANES = (global.BIPLANES = global.BIPLANES || {});
  const C = BIPLANES.CONSTANTS;

  class WeatherSystem {
    constructor(sound) {
      this.sound = sound;
      this.mode = 'clear';
      this.state = this._createState('clear');
    }

    _createState(active) {
      const rain = [];
      for (let i = 0; i < 65; i++) {
        rain.push({
          x: Math.random() * C.WIDTH,
          y: Math.random() * C.HEIGHT,
          len: 12 + Math.random() * 14,
          speed: 480 + Math.random() * 180,
        });
      }
      const windStreaks = [];
      for (let i = 0; i < 18; i++) {
        windStreaks.push({
          x: Math.random() * C.WIDTH,
          y: 50 + Math.random() * 480,
          len: 28 + Math.random() * 44,
          speed: 220 + Math.random() * 140,
        });
      }
      return {
        active,
        windX: 0,
        targetWindX: 0,
        gustTimer: 8,
        cycleTimer: 24,
        lightningAlpha: 0,
        lightningTimer: 3.5,
        rain,
        windStreaks,
      };
    }

    setMode(mode) {
      this.mode = mode;
      this.reset();
    }

    reset() {
      const initial = this.mode === 'dynamic' ? 'clear' : this.mode;
      this.state = this._createState(initial);
      this.setWeather(initial, null);
    }

    setWeather(type, announceOwnerName = null, onAnnounce = null) {
      const w = this.state;
      w.active = type;
      const dir = Math.random() < 0.5 ? -1 : 1;

      if (type === 'windy') {
        w.targetWindX = dir * (58 + Math.random() * 20);
        w.gustTimer = 9 + Math.random() * 5;
      } else if (type === 'storm') {
        w.targetWindX = dir * (36 + Math.random() * 16);
        w.gustTimer = 7 + Math.random() * 4;
        w.lightningAlpha = 0.75;
        w.lightningTimer = 4 + Math.random() * 5;
        this.sound.playThunder();
      } else {
        w.targetWindX = 0;
      }

      if (announceOwnerName && onAnnounce) {
        const wMeta = C.WEATHER_META[type] || C.WEATHER_META.clear;
        onAnnounce({
          text: `${announceOwnerName}: ${wMeta.label}!`,
          color: C.POWERUP_TYPES.weather.color,
          life: 2.4,
          maxLife: 2.4,
        });
      }
    }

    update(dt, activeGameplay, onAnnounce = null, onWeatherChange = null) {
      const w = this.state;
      w.windX += (w.targetWindX - w.windX) * Math.min(1, 2.2 * dt);
      w.lightningAlpha = Math.max(0, w.lightningAlpha - dt * 2.4);

      if (w.active === 'windy' || w.active === 'storm') {
        w.gustTimer -= dt;
        if (w.gustTimer <= 0) {
          const flip = Math.random() < 0.65 ? -1 : 1;
          const prevSign = Math.sign(w.targetWindX) || 1;
          const mag = w.active === 'windy' ? 56 + Math.random() * 22 : 34 + Math.random() * 18;
          w.targetWindX = prevSign * flip * mag;
          w.gustTimer = 8 + Math.random() * 6;
        }
      }

      if (w.active === 'storm') {
        for (const drop of w.rain) {
          drop.x += (w.windX * 1.4 - 90) * dt;
          drop.y += drop.speed * dt;
          if (drop.y > C.HEIGHT) {
            drop.y = -20;
            drop.x = Math.random() * C.WIDTH;
          }
          if (drop.x < 0) drop.x += C.WIDTH;
          if (drop.x >= C.WIDTH) drop.x -= C.WIDTH;
        }
        if (activeGameplay) {
          w.lightningTimer -= dt;
          if (w.lightningTimer <= 0) {
            w.lightningAlpha = 0.85;
            w.lightningTimer = 5 + Math.random() * 7;
            this.sound.playThunder();
          }
        }
      }

      if (w.active === 'windy' || Math.abs(w.windX) > 15) {
        const dir = Math.sign(w.windX) || 1;
        for (const st of w.windStreaks) {
          st.x += dir * (st.speed + Math.abs(w.windX) * 1.8) * dt;
          if (st.x > C.WIDTH + 60) st.x = -60;
          if (st.x < -60) st.x = C.WIDTH + 60;
        }
      }

      if (activeGameplay && this.mode === 'dynamic') {
        w.cycleTimer -= dt;
        if (w.cycleTimer <= 0) {
          w.cycleTimer = 22 + Math.random() * 8;
          const pool = ['clear', 'windy', 'storm', 'fog'].filter((id) => id !== w.active);
          const next = pool[Math.floor(Math.random() * pool.length)];
          this.setWeather(next, 'WEATHER SHIFT', onAnnounce);
          if (onWeatherChange) onWeatherChange();
        }
      }
    }
  }

  BIPLANES.WeatherSystem = WeatherSystem;
})(window);
