(function (global) {
  'use strict';

  const BIPLANES = (global.BIPLANES = global.BIPLANES || {});
  const C = BIPLANES.CONSTANTS;
  const {
    Plane,
    PilotChute,
    createClouds,
    terrain,
    AIController,
    SoundEngine,
    GamepadManager,
    WeatherSystem,
    HUDController,
    SpecialsSystem,
    Renderer,
    combat,
  } = BIPLANES;

  class BiplanesGame {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.renderer = new Renderer(this.canvas);
      this.sound = new SoundEngine();
      this.gamepads = new GamepadManager();
      this.ai = new AIController('ace');
      this.weatherSystem = new WeatherSystem(this.sound);
      this.specials = new SpecialsSystem(this.sound, this.gamepads);

      // Configuration
      this.mode = '1p';
      this.difficulty = 'ace';
      this.eraId = 'wwi';
      this.targetScore = 5;
      this.mapId = 'valley';
      this.powerupsEnabled = true;
      this.parachutesEnabled = true;
      this.loadouts = [
        { planeId: 'camel', pilotId: 'baron' },
        { planeId: 'camel', pilotId: 'baron' },
      ];

      // Match State
      this.status = 'menu';
      this.scores = [0, 0];
      this.planes = [
        new Plane(0, C.PALETTE.p1, this.loadouts[0].planeId, this.loadouts[0].pilotId),
        new Plane(1, C.PALETTE.p2, this.loadouts[1].planeId, this.loadouts[1].pilotId),
      ];
      this.bullets = [];
      this.balloons = [];
      this.balloonSpawnTimer = 0;
      this.particles = [];
      this.parachutes = [];
      this.callouts = [];
      this.announcement = null;
      this.clouds = createClouds();
      this.hudSyncTimer = 0;
      this.padState = {
        inputs: [{ steer: 0, throttle: 0, fire: false }, { steer: 0, throttle: 0, fire: false }],
        connectedSlots: [false, false],
      };
      this.shake = 0;
      this.lastTime = 0;

      this.hud = new HUDController({
        onModeChange: (val) => {
          this.mode = val;
          if (val === 'training') {
            this.planes[1].alive = false;
            this._spawnInitialBalloons();
          } else {
            this.balloons = [];
            this.planes[1].reset();
          }
          this.syncUI();
        },
        onDifficultyChange: (val) => { this.difficulty = val; this.ai.setDifficulty(val); this.syncUI(); },
        onEraChange: (val) => {
          this.eraId = val;
          const allowed = BIPLANES.aircraft.getEraPlanes(val);
          this.loadouts.forEach((lo, idx) => {
            if (!allowed.includes(lo.planeId)) {
              lo.planeId = allowed[0];
              this.planes[idx].configure(lo.planeId, lo.pilotId);
            }
          });
          if (this.mode === 'training') this.planes[1].alive = false;
          this.syncUI();
        },
        onCycleLoadout: (playerIndex, kind, dir) => {
          const lo = this.loadouts[playerIndex];
          if (kind === 'plane') {
            const list = BIPLANES.aircraft.getEraPlanes(this.eraId);
            const cur = Math.max(0, list.indexOf(lo.planeId));
            lo.planeId = list[(cur + dir + list.length) % list.length];
          } else {
            const list = BIPLANES.aircraft.PILOT_IDS;
            const cur = Math.max(0, list.indexOf(lo.pilotId));
            lo.pilotId = list[(cur + dir + list.length) % list.length];
          }
          this.planes[playerIndex].configure(lo.planeId, lo.pilotId);
          if (this.mode === 'training') this.planes[1].alive = false;
          this.syncUI();
        },
        onTargetChange: (val) => { this.targetScore = val; this.syncUI(); },
        onMapChange: (val) => {
          this.mapId = val;
          BIPLANES.maps.setCurrent(val);
          this.planes[0].reset();
          if (this.mode === 'training') {
            this.planes[1].alive = false;
          } else {
            this.planes[1].reset();
          }
          this.syncUI();
        },
        onWeatherChange: (val) => { this.weatherSystem.setMode(val); this.syncUI(); },
        onPowerupsChange: (val) => { this.powerupsEnabled = val; },
        onParachutesChange: (val) => { this.parachutesEnabled = val; },
        onStart: () => this.startMatch(),
        onShowMenu: () => this.showMenu(),
        onTogglePause: () => {
          if (this.status === 'playing' || this.status === 'paused') {
            this.togglePause();
          }
        },
        onToggleMute: () => this.hud.setMuteIcon(this.sound.toggleMute()),
        onQuickRestart: () => {
          if (this.status === 'playing' || this.status === 'paused' || this.status === 'gameover') {
            this.startMatch();
          }
        },
      });

      this.syncUI();
      requestAnimationFrame((t) => this._loop(t));
    }

    get weather() {
      return this.weatherSystem.state;
    }

    getPlayerLabel(playerIndex) {
      if (playerIndex === 0) {
        return this.mode === '1p' ? 'RED BARON' : 'PLAYER 1';
      }
      return this.mode === '1p'
        ? (C.AI_PRESETS[this.difficulty] || C.AI_PRESETS.ace).label
        : 'PLAYER 2';
    }

    _hudSnapshot() {
      return {
        mode: this.mode,
        difficulty: this.difficulty,
        targetScore: this.targetScore,
        weatherActive: this.weatherSystem.state.active,
        scores: this.scores,
        balloonCount: this.balloons.length,
        planes: this.planes,
        connectedPads: this.padState.connectedSlots,
        specialPills: [this.specials.getPillsForPlayer(0), this.specials.getPillsForPlayer(1)],
      };
    }

    syncUI() {
      this.hud.syncUI(this._hudSnapshot());
    }

    startMatch() {
      this.sound.ensureContext();
      BIPLANES.maps.setCurrent(this.mapId);
      this.scores = [0, 0];
      this.bullets = [];
      this.balloons = [];
      this.balloonSpawnTimer = 0;
      this.particles = [];
      this.parachutes = [];
      this.callouts = [];
      this.announcement = null;
      this.specials.reset();
      this.weatherSystem.reset();
      this.shake = 0;

      this.planes[0].reset();
      if (this.mode === 'training') {
        this.planes[1].alive = false;
        this.planes[1].hp = 0;
        this._spawnInitialBalloons();
      } else {
        this.planes[1].reset();
      }
      this.ai.setDifficulty(this.difficulty);

      this.status = 'playing';
      this.hud.showScreen('playing');
      this.syncUI();
    }

    showMenu() {
      this.status = 'menu';
      this.hud.showScreen('menu');
    }

    togglePause() {
      this.status = this.status === 'playing' ? 'paused' : 'playing';
      this.hud.showScreen(this.status);
    }

    _readHumanInput(playerIndex) {
      const k = this.hud.keys;
      const pad = this.padState.inputs[playerIndex] || { steer: 0, throttle: 0, fire: false };
      let kbSteer = 0;
      let kbThrottle = 0;
      let kbFire = false;

      if (playerIndex === 0) {
        const allowArrows = this.mode !== '2p';
        const left = k.has('KeyA') || (allowArrows && k.has('ArrowLeft'));
        const right = k.has('KeyD') || (allowArrows && k.has('ArrowRight'));
        const up = k.has('KeyW') || (allowArrows && k.has('ArrowUp'));
        const down = k.has('KeyS') || (allowArrows && k.has('ArrowDown'));
        kbFire = k.has('Space') || k.has('KeyF');
        kbSteer = (right ? 1 : 0) - (left ? 1 : 0);
        kbThrottle = (up ? 1 : 0) - (down ? 1 : 0);
      } else {
        const left = k.has('ArrowLeft');
        const right = k.has('ArrowRight');
        const up = k.has('ArrowUp');
        const down = k.has('ArrowDown');
        kbFire = k.has('Enter') || k.has('Slash') || k.has('Period');
        kbSteer = (right ? 1 : 0) - (left ? 1 : 0);
        kbThrottle = (up ? 1 : 0) - (down ? 1 : 0);
      }

      return {
        steer: kbSteer !== 0 ? kbSteer : pad.steer,
        throttle: kbThrottle !== 0 ? kbThrottle : pad.throttle,
        fire: kbFire || pad.fire,
      };
    }

    _loop(timestamp) {
      if (!this.lastTime) this.lastTime = timestamp;
      const dt = Math.min(0.033, (timestamp - this.lastTime) / 1000);
      this.lastTime = timestamp;

      const prevConnected = this.padState.connectedSlots;
      this.padState = this.gamepads.pollAll(this.mode);
      if (this.padState.pauseTriggered && (this.status === 'playing' || this.status === 'paused')) {
        this.togglePause();
      }
      if (
        prevConnected[0] !== this.padState.connectedSlots[0] ||
        prevConnected[1] !== this.padState.connectedSlots[1]
      ) {
        this.hud.syncBuffsAndPads(this._hudSnapshot());
      }

      if (this.status !== 'paused') {
        this.weatherSystem.update(
          dt,
          this.status === 'playing',
          (ann) => { this.announcement = ann; },
          () => this.syncUI()
        );
        for (const c of this.clouds) {
          c.x += (c.speed + this.weatherSystem.state.windX * 0.45) * dt;
          if (c.x > C.WIDTH + 90) c.x = -90;
          if (c.x < -90) c.x = C.WIDTH + 90;
        }
      }

      if (this.status === 'playing') {
        this._update(dt);
      }

      this.renderer.render(this, this.status === 'paused' ? 0 : dt);
      requestAnimationFrame((t) => this._loop(t));
    }

    _update(dt) {
      this.shake = Math.max(0, this.shake - dt * 2.8);

      const callbacks = {
        spawnBullet: (owner, x, y, angle, playSound) => this._spawnBullet(owner, x, y, angle, playSound),
        spawnSmoke: (x, y, heavy) => this._spawnSmoke(x, y, heavy),
        onTakeoff: () => this.sound.playTakeoff(),
        onAutoRepair: (plane) => {
          this.sound.playPowerup();
          this._spawnSparks(plane.x, plane.y, '#4ade80', 12);
          this.callouts.push({
            x: plane.x,
            y: Math.max(70, plane.y - 24),
            text: 'AUTO REPAIR +1!',
            color: '#4ade80',
            life: 1.0,
          });
          this.syncUI();
        },
        onCrash: (plane, reason) => this._destroyPlane(plane, null, reason),
      };

      const input0 = this._readHumanInput(0);
      const isTraining = this.mode === 'training';
      const p0Chute = this.parachutes.find((ch) => ch.playerIndex === 0 && ch.alive) || null;
      const input1 = isTraining
        ? { steer: 0, throttle: 0, fire: false }
        : this.mode === '1p'
          ? this.ai.decide(this.planes[1], this.planes[0], dt, {
              crates: this.specials.crates,
              targetChute: p0Chute,
              flakDanger: this.specials.hasFlakDangerForP2(),
            })
          : this._readHumanInput(1);

      const windX = this.weatherSystem.state.windX;
      this.planes[0].update(dt, input0, callbacks, { windX, glareSlow: this.specials.isGlared(0) });
      if (!isTraining) {
        this.planes[1].update(dt, input1, callbacks, { windX, glareSlow: this.specials.isGlared(1) });
      }

      // Head-on midair plane-to-plane collision (invincible while on runway)
      if (!isTraining && combat.checkMidairCollision(this.planes[0], this.planes[1])) {
        this._destroyPlane(this.planes[0], this.planes[1], 'midair', false);
        this._destroyPlane(this.planes[1], this.planes[0], 'midair', true);
      }

      this._updateParachutes(dt, [input0, input1]);

      for (const plane of this.planes) {
        if (isTraining && plane.playerIndex === 1) continue;
        if (plane.alive) continue;
        const hasAirbornePilot = this.parachutes.some(
          (ch) => ch.playerIndex === plane.playerIndex && ch.alive
        );
        if (hasAirbornePilot) {
          plane.respawnTimer = Math.max(0.25, plane.respawnTimer);
        } else if (plane.respawnTimer <= 0 && this.status === 'playing') {
          plane.reset();
          this.syncUI();
        }
      }

      this._updateBullets(dt);
      if (isTraining) {
        this._updateBalloons(dt);
      }
      if (this.powerupsEnabled) {
        this.specials.update(dt, this);
      }

      if (this.announcement) {
        this.announcement.life -= dt;
        if (this.announcement.life <= 0) {
          this.announcement = null;
        }
      }

      this.hudSyncTimer -= dt;
      if (this.hudSyncTimer <= 0) {
        this.hudSyncTimer = 0.2;
        this.hud.syncBuffsAndPads(this._hudSnapshot());
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += pt.gravity * dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.callouts.length - 1; i >= 0; i--) {
        const c = this.callouts[i];
        c.life -= dt;
        c.y -= 26 * dt;
        if (c.life <= 0) this.callouts.splice(i, 1);
      }
    }

    _spawnBullet(owner, x, y, angle, playSound = true) {
      this.bullets.push(combat.createBullet(owner, x, y, angle));
      if (playSound) this.sound.playShoot();
    }

    _updateBullets(dt) {
      const windX = this.weatherSystem.state.windX;
      combat.stepBullets(this.bullets, dt, windX, this.planes, {
        onTerrainHit: (b, hitWater) => {
          this._spawnSparks(b.x, b.y, hitWater ? '#bae6fd' : '#fef08a', 4);
        },
        onPrePlaneHit: (b) => {
          if (this.specials.handleBulletHit(b, this)) return true;

          if (this.mode === 'training') {
            for (let j = this.balloons.length - 1; j >= 0; j--) {
              const bl = this.balloons[j];
              const bdx = b.x - bl.x;
              const bdy = b.y - bl.y;
              const hitR = C.BALLOON_RADIUS + C.BULLET_RADIUS;
              if (bdx * bdx + bdy * bdy <= hitR * hitR) {
                this._popBalloon(j, true);
                return true;
              }
            }
          }

          const targetIndex = b.ownerIndex === 0 ? 1 : 0;
          for (const ch of this.parachutes) {
            if (!ch.alive || ch.playerIndex !== targetIndex) continue;
            const hitY = ch.chuteOpen ? ch.y - 6 : ch.y;
            const hitR = ch.chuteOpen ? 16 : C.PILOT_RADIUS + C.BULLET_RADIUS;
            const pdx = b.x - ch.x;
            const pdy = b.y - hitY;
            if (pdx * pdx + pdy * pdy <= hitR * hitR) {
              ch.alive = false;
              this._spawnSparks(ch.x, ch.y, ch.color, 12);
              this.sound.playSplat();
              this.planes[targetIndex].respawnTimer = this.planes[targetIndex].getRespawnDelay();
              this._awardPoint(b.ownerIndex, ch.x, ch.y - 16, '+1 CHUTE HIT!');
              return true;
            }
          }
          return false;
        },
        onPlaneBlocked: (b) => {
          this._spawnSparks(b.x, b.y, '#e2e8f0', 4);
        },
        onPlaneHit: (b, target, attacker) => {
          this._damagePlane(target, attacker, b.x, b.y);
        },
      });
    }

    _updateParachutes(dt, inputs) {
      const windX = this.weatherSystem.state.windX;
      for (let i = this.parachutes.length - 1; i >= 0; i--) {
        const ch = this.parachutes[i];
        if (!ch.alive) {
          this.parachutes.splice(i, 1);
          continue;
        }

        const oppIndex = ch.playerIndex === 0 ? 1 : 0;
        const opp = this.planes[oppIndex];
        const chInput =
          this.mode === '1p' && ch.playerIndex === 1
            ? this.ai.decideChute(ch, opp)
            : inputs[ch.playerIndex];

        if (ch.update(dt, chInput, windX)) {
          this.sound.playChuteOpen();
        }

        if (opp.alive && !opp.grounded && opp.shieldTimer <= 0) {
          const dx = ch.x - opp.x;
          const dy = ch.y - opp.y;
          const dist = Math.hypot(dx, dy);
          if (dist <= C.PLANE_RADIUS + C.PILOT_RADIUS + 4) {
            const fx = Math.cos(opp.angle);
            const fy = Math.sin(opp.angle);
            const forwardDot = (dx * fx + dy * fy) / (dist || 1);

            if (forwardDot > 0.45 && opp.speed > 130) {
              ch.alive = false;
              this.parachutes.splice(i, 1);
              this._spawnSparks(ch.x, ch.y, '#ef4444', 16);
              this.sound.playSplat();
              this.gamepads.rumble(oppIndex, 0.4, 0.5, 160);
              this.planes[ch.playerIndex].respawnTimer = this.planes[ch.playerIndex].getRespawnDelay();
              this._awardPoint(oppIndex, ch.x, ch.y - 18, '+1 PROP SPLAT!');
              continue;
            }

            ch.alive = false;
            this.parachutes.splice(i, 1);
            const stealer = this.planes[ch.playerIndex];
            stealer.takeoverFromHijack(opp);

            opp.alive = false;
            opp.hp = 0;
            opp.respawnTimer = opp.getRespawnDelay();
            this.parachutes.push(
              new PilotChute(
                oppIndex,
                opp.x,
                opp.y - 18,
                Math.cos(opp.angle) * opp.speed * 0.2,
                opp.palette.wing,
                opp.lastInput.fire
              )
            );

            this.sound.playHijack();
            this._spawnSparks(stealer.x, stealer.y, '#fde047', 14);
            this.gamepads.rumble(ch.playerIndex, 0.5, 0.6, 180);
            this.gamepads.rumble(oppIndex, 0.7, 0.7, 220);
            this.callouts.push({
              x: stealer.x,
              y: Math.max(70, stealer.y - 28),
              text: 'HIJACKED!',
              color: ch.playerIndex === 0 ? '#fca5a5' : '#93c5fd',
              life: 1.25,
            });
            this.syncUI();
            continue;
          }
        }

        const groundY = terrain.getGroundY(ch.x);
        if (ch.y + 8 >= groundY) {
          ch.alive = false;
          this.parachutes.splice(i, 1);
          const ownerPlane = this.planes[ch.playerIndex];
          const inWater = terrain.isWaterAt(ch.x);

          if (!ch.chuteOpen) {
            if (inWater) {
              this._spawnWaterSplash(ch.x, groundY, 16);
              this.sound.playSplash();
            } else {
              this._spawnSparks(ch.x, groundY - 2, '#94a3b8', 10);
              this.sound.playSplat();
            }
            ownerPlane.respawnTimer = ownerPlane.getRespawnDelay();
            this.callouts.push({
              x: ch.x,
              y: groundY - 28,
              text: inWater ? 'BELLY FLOP!' : 'HARD LANDING!',
              color: inWater ? '#bae6fd' : '#cbd5e1',
              life: 1.0,
            });
          } else if (terrain.isOnRunway(ch.x, ch.playerIndex)) {
            ownerPlane.reset();
            this.sound.playPowerup();
            this._spawnSparks(ch.x, groundY - 4, '#22c55e', 10);
            this.callouts.push({
              x: ch.x,
              y: groundY - 30,
              text: 'INSTANT SCRAMBLE!',
              color: '#86efac',
              life: 1.15,
            });
            this.syncUI();
          } else if (inWater) {
            this._spawnWaterSplash(ch.x, groundY, 14);
            this.sound.playSplash();
            this.callouts.push({
              x: ch.x,
              y: groundY - 26,
              text: 'WATER LANDING!',
              color: '#7dd3fc',
              life: 0.95,
            });
          } else {
            ownerPlane.respawnTimer = Math.max(0.25, ownerPlane.respawnTimer - C.CHUTE_SAFE_BONUS);
            this.callouts.push({
              x: ch.x,
              y: groundY - 26,
              text: 'SAFE BAILOUT!',
              color: '#fde047',
              life: 0.95,
            });
          }
        }
      }
    }

    _awardPoint(scorerIndex, x, y, text) {
      this.scores[scorerIndex] += 1;
      this.callouts.push({
        x,
        y: Math.max(70, y),
        text,
        color: scorerIndex === 0 ? '#fca5a5' : '#93c5fd',
        life: 1.15,
      });
      this.syncUI();
      if (this.targetScore > 0 && this.scores[scorerIndex] >= this.targetScore) {
        this._endMatch(scorerIndex);
      }
    }

    _damagePlane(target, attacker, hitX, hitY) {
      const outcome = combat.applyPlaneDamage(target);
      if (outcome === 'shield_blocked') {
        this._spawnSparks(hitX, hitY, '#22d3ee', 14);
        this.sound.playHit();
        this.gamepads.rumble(target.playerIndex, 0.35, 0.5, 130);
        this.callouts.push({
          x: target.x,
          y: Math.max(70, target.y - 24),
          text: 'SHIELD BLOCKED!',
          color: '#22d3ee',
          life: 0.9,
        });
        this.hud.syncBuffsAndPads(this._hudSnapshot());
        return;
      }

      this._spawnSparks(hitX, hitY, '#fbbf24', 8);

      if (outcome === 'destroyed') {
        this._destroyPlane(target, attacker, 'shot');
      } else {
        this.shake = Math.max(this.shake, 0.22);
        this.sound.playHit();
        this.gamepads.rumble(target.playerIndex, 0.3, 0.45, 110);
        this.syncUI();
      }
    }

    _destroyPlane(victim, attacker, reason, silent = false) {
      if (!combat.applyPlaneDestruction(victim)) return;

      this.shake = 0.85;
      if (!silent) {
        if (reason === 'water') this.sound.playSplash();
        else this.sound.playExplosion();
      }
      this.gamepads.rumble(victim.playerIndex, 0.8, 0.8, 260);
      if (reason === 'water') {
        this._spawnWaterSplash(victim.x, terrain.getGroundY(victim.x), 28);
      } else {
        this._spawnExplosion(victim.x, victim.y, victim.palette.wing);
      }

      if (this.parachutesEnabled && victim.y < terrain.getGroundY(victim.x) - 35) {
        this.parachutes.push(
          new PilotChute(
            victim.playerIndex,
            victim.x,
            victim.y - 8,
            Math.cos(victim.angle) * victim.speed * 0.25,
            victim.palette.wing,
            victim.lastInput.fire
          )
        );
      }

      const oppIndex = victim.playerIndex === 0 ? 1 : 0;
      if (reason !== 'midair' && this.mode !== 'training') {
        this.scores[oppIndex] += 1;
      }

      if (!silent) {
        const calloutMap = {
          shot: '+1 SPLASH!',
          barn: 'BARN CRASH!',
          arch: 'ARCH CRASH!',
          tower: 'TOWER CRASH!',
          buoy: 'BUOY CRASH!',
          water: 'SPLASH DOWN!',
          midair: 'MIDAIR COLLISION!',
        };
        this.callouts.push({
          x: victim.x,
          y: Math.max(70, victim.y - 24),
          text: calloutMap[reason] || 'CRASH!',
          color: reason === 'midair' ? '#fde047' : oppIndex === 0 ? '#fca5a5' : '#93c5fd',
          life: 1.15,
        });
      }

      this.syncUI();
      if (this.mode !== 'training' && this.targetScore > 0 && this.scores[oppIndex] >= this.targetScore) {
        this._endMatch(oppIndex);
      }
    }

    _spawnInitialBalloons() {
      this.balloons = [];
      for (let i = 0; i < C.BALLOON_MAX_ACTIVE; i++) {
        this._spawnBalloon(260 + i * 210);
      }
    }

    _spawnBalloon(xOverride = null) {
      const palette = C.BALLOON_COLORS[Math.floor(Math.random() * C.BALLOON_COLORS.length)];
      const dir = Math.random() < 0.5 ? -1 : 1;
      this.balloons.push({
        x: xOverride !== null ? xOverride : 180 + Math.random() * 840,
        y: 120 + Math.random() * 250,
        vx: dir * (16 + Math.random() * 18),
        colors: palette,
        phase: Math.random() * Math.PI * 2,
      });
    }

    _updateBalloons(dt) {
      if (this.balloons.length < C.BALLOON_MAX_ACTIVE) {
        this.balloonSpawnTimer -= dt;
        if (this.balloonSpawnTimer <= 0) {
          this.balloonSpawnTimer = 1.4;
          this._spawnBalloon();
        }
      }

      const windX = this.weatherSystem.state.windX;
      const p0 = this.planes[0];
      for (let i = this.balloons.length - 1; i >= 0; i--) {
        const bl = this.balloons[i];
        bl.x += (bl.vx + windX * 0.45) * dt;
        if (bl.x < -30) bl.x = C.WIDTH + 30;
        if (bl.x > C.WIDTH + 30) bl.x = -30;

        // Harmlessly pop balloon if trainee flies straight through it (no penalty)
        if (p0.alive) {
          const dx = p0.x - bl.x;
          const dy = p0.y - bl.y;
          const r = C.PLANE_RADIUS + C.BALLOON_RADIUS - 2;
          if (dx * dx + dy * dy <= r * r) {
            this._popBalloon(i, false);
          }
        }
      }
    }

    _popBalloon(index, awardPoint) {
      const bl = this.balloons[index];
      if (!bl) return;
      this.balloons.splice(index, 1);
      this.sound.playFlakBurst();
      this._spawnSparks(bl.x, bl.y, bl.colors[0], 16);
      this._spawnSparks(bl.x, bl.y, bl.colors[1], 10);
      if (awardPoint) {
        this._awardPoint(0, bl.x, bl.y - 16, '+1 POP!');
      } else {
        this.callouts.push({
          x: bl.x,
          y: Math.max(70, bl.y - 16),
          text: 'POP!',
          color: bl.colors[1],
          life: 0.8,
        });
      }
    }

    _endMatch(winnerIndex) {
      this.status = 'gameover';
      this.sound.playVictory();
      this.hud.showGameOver(
        this.getPlayerLabel(winnerIndex),
        this.mode === '1p' && winnerIndex === 1,
        this.scores,
        this.mode === 'training'
      );
    }

    _spawnSmoke(x, y, heavy) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 4,
        y: y + (Math.random() - 0.5) * 4,
        vx: (Math.random() - 0.5) * 18,
        vy: -12 - Math.random() * 14,
        gravity: -4,
        size: heavy ? 7 : 5,
        life: heavy ? 0.65 : 0.45,
        maxLife: heavy ? 0.65 : 0.45,
        color: heavy ? '#334155' : '#e2e8f0',
        grow: true,
      });
    }

    _spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 60 + Math.random() * 170;
        const life = 0.18 + Math.random() * 0.22;
        this.particles.push({
          x, y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s,
          gravity: 220,
          size: 2.5 + Math.random() * 2,
          life,
          maxLife: life,
          color,
          grow: false,
        });
      }
    }

    _spawnExplosion(x, y, wingColor) {
      const colors = ['#fef08a', '#fb923c', '#ef4444', '#475569', wingColor];
      for (let i = 0; i < 34; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 40 + Math.random() * 240;
        const isSmoke = i % 3 === 0;
        const life = isSmoke ? 0.75 + Math.random() * 0.4 : 0.35 + Math.random() * 0.35;
        this.particles.push({
          x, y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s - (isSmoke ? 30 : 10),
          gravity: isSmoke ? -15 : 210,
          size: isSmoke ? 9 + Math.random() * 7 : 3 + Math.random() * 4,
          life,
          maxLife: life,
          color: colors[i % colors.length],
          grow: isSmoke,
        });
      }
    }

    _spawnWaterSplash(x, y, count) {
      const colors = ['#ffffff', '#e0f2fe', '#7dd3fc', '#38bdf8'];
      for (let i = 0; i < count; i++) {
        const spread = (Math.random() - 0.5) * 1.4 - Math.PI / 2;
        const speed = 90 + Math.random() * 210;
        const life = 0.4 + Math.random() * 0.35;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 18,
          y: y - 2,
          vx: Math.cos(spread) * speed,
          vy: Math.sin(spread) * speed,
          gravity: 340,
          size: 3 + Math.random() * 4.5,
          life,
          maxLife: life,
          color: colors[i % colors.length],
          grow: false,
        });
      }
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    BIPLANES.game = new BiplanesGame();
  });
})(window);
