(function (global) {
  'use strict';

  const BIPLANES = (global.BIPLANES = global.BIPLANES || {});
  const C = BIPLANES.CONSTANTS;
  const { SupplyCrate, terrain, math } = BIPLANES;

  class SpecialsSystem {
    constructor(sound, gamepads) {
      this.sound = sound;
      this.gamepads = gamepads;
      this.reset();
    }

    reset() {
      this.crates = [];
      this.crateSpawnTimer = 6.5;
      this.flakShells = [];
      this.mortarShells = [];
      this.skyFlares = [];
      this.flak = { ownerIndex: -1, timer: 0, cooldown: 0, angle: -Math.PI / 2, muzzleFlash: 0 };
      this.wingman = {
        active: false,
        ownerIndex: -1,
        timer: 0,
        x: 0,
        y: 0,
        angle: 0,
        speed: 240,
        hp: 2,
        fireCooldown: 0,
        propPhase: 0,
      };
      this.ambush = {
        ownerIndex: -1,
        timer: 0,
        cooldownLeft: 0,
        cooldownRight: 0,
        leftAngle: -0.7,
        rightAngle: -Math.PI + 0.7,
      };
      this.searchlight = {
        ownerIndex: -1,
        timer: 0,
        beamAngle: -Math.PI / 2,
        locked: false,
        flareCooldown: 0,
      };
    }

    getPillsForPlayer(playerIndex) {
      const pills = [];
      if (this.flak.timer > 0 && this.flak.ownerIndex === playerIndex) {
        pills.push({ text: `FLAK ${Math.ceil(this.flak.timer)}s`, color: BIPLANES.maps.ALL.valley.special.color });
      }
      if (this.wingman.active && this.wingman.ownerIndex === playerIndex) {
        pills.push({ text: `WING ${Math.ceil(this.wingman.timer)}s`, color: BIPLANES.maps.ALL.carriers.special.color });
      }
      if (this.ambush.timer > 0 && this.ambush.ownerIndex === playerIndex) {
        pills.push({ text: `MORTAR ${Math.ceil(this.ambush.timer)}s`, color: BIPLANES.maps.ALL.canyon.special.color });
      }
      if (this.searchlight.timer > 0 && this.searchlight.ownerIndex === playerIndex) {
        pills.push({ text: `LIGHT ${Math.ceil(this.searchlight.timer)}s`, color: BIPLANES.maps.ALL.alpine.special.color });
      }
      return pills;
    }

    hasFlakDangerForP2() {
      return this.flak.timer > 0 && this.flak.ownerIndex === 0;
    }

    isGlared(playerIndex) {
      return (
        this.searchlight.timer > 0 &&
        this.searchlight.ownerIndex !== playerIndex &&
        this.searchlight.locked
      );
    }

    update(dt, game) {
      this._updateCrates(dt, game);
      this._updateBarnFlak(dt, game);
      this._updateWingman(dt, game);
      this._updateOutlawAmbush(dt, game);
      this._updateSearchlight(dt, game);
    }

    handleBulletHit(bullet, game) {
      if (!this.wingman.active || bullet.ownerIndex === this.wingman.ownerIndex) {
        return false;
      }
      const wdx = bullet.x - this.wingman.x;
      const wdy = bullet.y - this.wingman.y;
      if (wdx * wdx + wdy * wdy > 16 * 16) {
        return false;
      }

      this.wingman.hp -= 1;
      game._spawnSparks(this.wingman.x, this.wingman.y, '#bae6fd', 8);
      if (this.wingman.hp <= 0) {
        this.wingman.active = false;
        this.wingman.timer = 0;
        this.sound.playExplosion();
        game._spawnExplosion(this.wingman.x, this.wingman.y, '#38bdf8');
        game.callouts.push({
          x: this.wingman.x,
          y: Math.max(70, this.wingman.y - 20),
          text: 'WINGMAN DOWN!',
          color: '#93c5fd',
          life: 1.0,
        });
      } else {
        this.sound.playHit();
      }
      return true;
    }

    _updateCrates(dt, game) {
      this.crateSpawnTimer -= dt;
      if (this.crateSpawnTimer <= 0) {
        this.crateSpawnTimer =
          C.POWERUP_SPAWN_MIN + Math.random() * (C.POWERUP_SPAWN_MAX - C.POWERUP_SPAWN_MIN);
        if (this.crates.length < C.POWERUP_MAX_ACTIVE) {
          let chosen = 'weather';
          if (Math.random() >= 0.12) {
            const standardKeys = ['repair', 'spread', 'rapid', 'shield', 'special'];
            chosen = standardKeys[Math.floor(Math.random() * standardKeys.length)];
          }
          const spawnX = 330 + Math.random() * 540;
          this.crates.push(new SupplyCrate(chosen, spawnX));
        }
      }

      for (let i = this.crates.length - 1; i >= 0; i--) {
        const cr = this.crates[i];
        if (!cr.update(dt, game.weatherSystem.state.windX)) {
          this.crates.splice(i, 1);
          continue;
        }

        for (const plane of game.planes) {
          if (!plane.alive) continue;
          const dx = plane.x - cr.x;
          const dy = plane.y - cr.y;
          if (dx * dx + dy * dy <= (C.PLANE_RADIUS + 18) * (C.PLANE_RADIUS + 18)) {
            this._applyPowerup(plane, cr.type, cr.x, cr.y, game);
            this.crates.splice(i, 1);
            break;
          }
        }
      }
    }

    _applyPowerup(plane, type, x, y, game) {
      this.sound.playPowerup();
      this.gamepads.rumble(plane.playerIndex, 0.25, 0.4, 110);
      const ownerName = game.getPlayerLabel(plane.playerIndex);

      let text = `${type.label}!`;
      let color = type.color;

      if (type.id === 'weather') {
        const pool = ['clear', 'windy', 'storm', 'fog'].filter(
          (id) => id !== game.weatherSystem.state.active
        );
        const nextWeather = pool[Math.floor(Math.random() * pool.length)];
        game.weatherSystem.setWeather(nextWeather, ownerName, (ann) => {
          game.announcement = ann;
        });
        game._spawnSparks(x, y, color, 16);
        game.callouts.push({
          x,
          y: Math.max(70, y - 20),
          text: C.WEATHER_META[nextWeather].label,
          color,
          life: 1.25,
        });
        game.syncUI();
        return;
      }

      if (type.id === 'repair') {
        plane.hp = Math.min(plane.maxHp || C.MAX_HP, plane.hp + 1);
        text = '+1 HP REPAIR!';
      } else if (type.id === 'spread') {
        const dur = type.duration * (plane.pilotSpec.buffMult || 1);
        plane.buffs.spread = dur;
        text = 'SPREAD CANNON!';
      } else if (type.id === 'rapid') {
        const dur = type.duration * (plane.pilotSpec.buffMult || 1);
        plane.buffs.rapid = dur;
        text = 'RAPID FIRE!';
      } else if (type.id === 'shield') {
        const dur = type.duration * (plane.pilotSpec.buffMult || 1);
        plane.buffs.shield = dur;
        text = 'WING SHIELD!';
      } else if (type.id === 'special') {
        const spec = BIPLANES.maps.current().special;
        const dur = spec.duration * (plane.pilotSpec.buffMult || 1);
        color = spec.color;
        text = `${spec.label}!`;
        if (spec.id === 'flak') {
          this.flak.ownerIndex = plane.playerIndex;
          this.flak.timer = dur;
          this.flak.cooldown = 0.35;
        } else if (spec.id === 'wingman') {
          const runway = terrain.getRunway(plane.playerIndex);
          const isP1 = plane.playerIndex === 0;
          this.wingman = {
            active: true,
            ownerIndex: plane.playerIndex,
            timer: dur,
            x: isP1 ? runway.start + 95 : runway.end - 95,
            y: runway.y - 26,
            angle: isP1 ? -0.35 : -Math.PI + 0.35,
            speed: 255,
            hp: 2,
            fireCooldown: 0.6,
            propPhase: 0,
          };
        } else if (spec.id === 'ambush') {
          this.ambush.ownerIndex = plane.playerIndex;
          this.ambush.timer = dur;
          this.ambush.cooldownLeft = 0.35;
          this.ambush.cooldownRight = 0.9;
        } else if (spec.id === 'searchlight') {
          this.searchlight.ownerIndex = plane.playerIndex;
          this.searchlight.timer = dur;
          this.searchlight.flareCooldown = 0.6;
        }
      }

      game._spawnSparks(x, y, color, 14);
      game.announcement = {
        text: `${ownerName}: ${text}`,
        color,
        life: 2.3,
        maxLife: 2.3,
      };
      game.callouts.push({
        x,
        y: Math.max(70, y - 20),
        text,
        color,
        life: 1.2,
      });
      game.syncUI();
    }

    _updateBarnFlak(dt, game) {
      if (this.flak.timer > 0) {
        this.flak.timer = Math.max(0, this.flak.timer - dt);
        this.flak.cooldown = Math.max(0, this.flak.cooldown - dt);
        this.flak.muzzleFlash = Math.max(0, this.flak.muzzleFlash - dt);

        const oppIndex = this.flak.ownerIndex === 0 ? 1 : 0;
        const target = game.planes[oppIndex];
        const turretX = C.BARN.x;
        const turretY = C.BARN.groundY - C.BARN.wallHeight - C.BARN.roofHeight + 4;

        if (
          target.alive &&
          !target.grounded &&
          target.shieldTimer <= 0 &&
          target.buffs.shield <= 0 &&
          target.y > C.FLAK_ALTITUDE_Y
        ) {
          this.flak.angle = Math.atan2(target.y - turretY, target.x - turretX);
          if (this.flak.cooldown <= 0) {
            this.flak.cooldown = C.FLAK_COOLDOWN;
            this.flak.muzzleFlash = 0.12;
            const dist = Math.hypot(target.x - turretX, target.y - turretY);
            const flightTime = Math.min(0.95, dist / C.FLAK_SHELL_SPEED);
            const leadX = target.x + Math.cos(target.angle) * target.speed * flightTime * 0.75;
            const leadY = target.y + Math.sin(target.angle) * target.speed * flightTime * 0.75;
            const fireAngle = Math.atan2(leadY - turretY, leadX - turretX);
            this.flak.angle = fireAngle;

            this.flakShells.push({
              ownerIndex: this.flak.ownerIndex,
              x: turretX + Math.cos(fireAngle) * 28,
              y: turretY + Math.sin(fireAngle) * 28,
              vx: Math.cos(fireAngle) * C.FLAK_SHELL_SPEED,
              vy: Math.sin(fireAngle) * C.FLAK_SHELL_SPEED,
              age: 0,
              fuseTime: Math.max(0.18, flightTime),
            });
            this.sound.playFlakFire();
          }
        } else {
          this.flak.angle += (-Math.PI / 2 - this.flak.angle) * Math.min(1, 3 * dt);
        }
      }

      for (let i = this.flakShells.length - 1; i >= 0; i--) {
        const s = this.flakShells[i];
        s.age += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;

        const targetIndex = s.ownerIndex === 0 ? 1 : 0;
        const target = game.planes[targetIndex];
        const proxHit =
          target.alive &&
          !target.grounded &&
          target.shieldTimer <= 0 &&
          Math.hypot(s.x - target.x, s.y - target.y) <= 22;
        const outOfBounds =
          s.x < -20 || s.x > C.WIDTH + 20 || s.y < -20 || s.y >= terrain.getGroundY(s.x);

        if (proxHit || s.age >= s.fuseTime || outOfBounds) {
          this.detonateExplosion(s, game);
          this.flakShells.splice(i, 1);
        }
      }
    }

    detonateExplosion(shell, game) {
      this.sound.playFlakBurst();
      const colors = ['#1e293b', '#475569', '#f97316', '#fde047'];
      for (let i = 0; i < 16; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 25 + Math.random() * 110;
        const life = 0.25 + Math.random() * 0.25;
        game.particles.push({
          x: shell.x,
          y: shell.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          gravity: 10,
          size: 4 + Math.random() * 5,
          life,
          maxLife: life,
          color: colors[i % colors.length],
          grow: i % 2 === 0,
        });
      }

      const targetIndex = shell.ownerIndex === 0 ? 1 : 0;
      const target = game.planes[targetIndex];
      if (target.alive && !target.grounded && target.shieldTimer <= 0) {
        const dist = Math.hypot(shell.x - target.x, shell.y - target.y);
        if (dist <= C.FLAK_BLAST_RADIUS + C.PLANE_RADIUS) {
          game._damagePlane(target, game.planes[shell.ownerIndex], shell.x, shell.y);
        }
      }
    }

    _updateWingman(dt, game) {
      const w = this.wingman;
      if (!w.active) return;

      w.timer -= dt;
      w.fireCooldown = Math.max(0, w.fireCooldown - dt);
      w.propPhase += dt * 28;
      if (w.timer <= 0) {
        w.active = false;
        game._spawnSparks(w.x, w.y, '#bae6fd', 10);
        return;
      }

      const oppIndex = w.ownerIndex === 0 ? 1 : 0;
      const target = game.planes[oppIndex];
      const { normalizeAngle, shortestAngleDiff, shortestWrappedDeltaX } = math;

      let desiredAngle = w.angle;
      const groundAhead = terrain.getGroundY((w.x + Math.cos(w.angle) * 90 + C.WIDTH) % C.WIDTH);
      if (w.y > groundAhead - 75 || w.y > terrain.getGroundY(w.x) - 80) {
        desiredAngle = Math.cos(w.angle) >= 0 ? -0.55 : -Math.PI + 0.55;
      } else if (w.y < C.CEILING_Y + 55) {
        desiredAngle = Math.cos(w.angle) >= 0 ? 0.35 : Math.PI - 0.35;
      } else if (target.alive && !target.grounded) {
        const dx = shortestWrappedDeltaX(w.x, target.x);
        const dy = target.y - w.y;
        desiredAngle = Math.atan2(dy, dx);
        const dist = Math.hypot(dx, dy);
        const err = Math.abs(shortestAngleDiff(w.angle, desiredAngle));
        if (dist < 480 && err < 0.24 && target.shieldTimer <= 0 && w.fireCooldown <= 0) {
          w.fireCooldown = 0.42;
          const owner = game.planes[w.ownerIndex];
          game._spawnBullet(
            owner,
            w.x + Math.cos(w.angle) * 18,
            w.y + Math.sin(w.angle) * 18,
            w.angle,
            true
          );
        }
      } else {
        const facingRight = Math.cos(w.angle) >= 0;
        const altErr = 230 - w.y;
        desiredAngle = facingRight ? altErr * 0.004 : Math.PI - altErr * 0.004;
      }

      const diff = shortestAngleDiff(w.angle, desiredAngle);
      w.angle = normalizeAngle(w.angle + Math.sign(diff) * Math.min(Math.abs(diff), 3.1 * dt));
      w.x += (Math.cos(w.angle) * w.speed + game.weatherSystem.state.windX * 0.2) * dt;
      w.y += Math.sin(w.angle) * w.speed * dt;
      if (w.x < 0) w.x += C.WIDTH;
      if (w.x >= C.WIDTH) w.x -= C.WIDTH;
    }

    _updateOutlawAmbush(dt, game) {
      const a = this.ambush;
      if (a.timer > 0) {
        a.timer = Math.max(0, a.timer - dt);
        a.cooldownLeft = Math.max(0, a.cooldownLeft - dt);
        a.cooldownRight = Math.max(0, a.cooldownRight - dt);

        const oppIndex = a.ownerIndex === 0 ? 1 : 0;
        const target = game.planes[oppIndex];
        const canTarget =
          target.alive &&
          !target.grounded &&
          target.shieldTimer <= 0 &&
          target.buffs.shield <= 0 &&
          target.y > 235;

        if (canTarget) {
          const leftOrigin = { x: 234, y: 552 };
          const rightOrigin = { x: 966, y: 552 };
          a.leftAngle = Math.atan2(target.y - 90 - leftOrigin.y, target.x - leftOrigin.x);
          a.rightAngle = Math.atan2(target.y - 90 - rightOrigin.y, target.x - rightOrigin.x);

          if (target.x < 680 && a.cooldownLeft <= 0) {
            a.cooldownLeft = 1.15;
            this._fireMortar(a.ownerIndex, leftOrigin.x, leftOrigin.y, target);
          }
          if (target.x > 520 && a.cooldownRight <= 0) {
            a.cooldownRight = 1.15;
            this._fireMortar(a.ownerIndex, rightOrigin.x, rightOrigin.y, target);
          }
        }
      }

      for (let i = this.mortarShells.length - 1; i >= 0; i--) {
        const m = this.mortarShells[i];
        m.age += dt;
        m.vy += 290 * dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;

        const targetIndex = m.ownerIndex === 0 ? 1 : 0;
        const target = game.planes[targetIndex];
        const proxHit =
          target.alive &&
          !target.grounded &&
          target.shieldTimer <= 0 &&
          Math.hypot(m.x - target.x, m.y - target.y) <= 24;
        const hitTerrain =
          m.age > 0.15 &&
          (m.y >= terrain.getGroundY(m.x) || terrain.collidesWithObstacle(m.x, m.y, 5));

        if (proxHit || hitTerrain || m.age >= m.fuseTime) {
          this.detonateExplosion(m, game);
          this.mortarShells.splice(i, 1);
        }
      }
    }

    _fireMortar(ownerIndex, ox, oy, target) {
      const flightTime = 0.72;
      const predX = target.x + Math.cos(target.angle) * target.speed * flightTime * 0.55;
      const predY = target.y + Math.sin(target.angle) * target.speed * flightTime * 0.55;
      const vx = (predX - ox) / flightTime;
      const vy = (predY - oy - 0.5 * 290 * flightTime * flightTime) / flightTime;
      this.mortarShells.push({
        ownerIndex,
        x: ox,
        y: oy - 6,
        vx,
        vy,
        age: 0,
        fuseTime: flightTime + 0.12,
      });
      this.sound.playFlakFire();
    }

    _updateSearchlight(dt, game) {
      const sl = this.searchlight;
      const windX = game.weatherSystem.state.windX;
      if (sl.timer > 0) {
        sl.timer = Math.max(0, sl.timer - dt);
        sl.flareCooldown = Math.max(0, sl.flareCooldown - dt);
        const oppIndex = sl.ownerIndex === 0 ? 1 : 0;
        const target = game.planes[oppIndex];
        const towerX = 600;
        const towerY = 506;

        if (target.alive && !target.grounded && target.shieldTimer <= 0 && target.buffs.shield <= 0) {
          const desired = Math.atan2(target.y - towerY, target.x - towerX);
          const diff = math.shortestAngleDiff(sl.beamAngle, desired);
          sl.beamAngle = math.normalizeAngle(
            sl.beamAngle + Math.sign(diff) * Math.min(Math.abs(diff), 3.6 * dt)
          );
          sl.locked = Math.abs(diff) < 0.28;

          if (sl.locked && sl.flareCooldown <= 0) {
            sl.flareCooldown = 2.1;
            this.skyFlares.push({
              ownerIndex: sl.ownerIndex,
              x: Math.max(80, Math.min(C.WIDTH - 80, target.x + Math.cos(target.angle) * 140)),
              y: Math.max(70, target.y - 35),
              vx: windX * 0.3,
              vy: 18,
              life: 5.5,
              maxLife: 5.5,
            });
          }
        } else {
          sl.locked = false;
          sl.beamAngle = -Math.PI / 2 + Math.sin(performance.now() * 0.002) * 0.9;
        }
      } else {
        sl.locked = false;
      }

      for (let i = this.skyFlares.length - 1; i >= 0; i--) {
        const fl = this.skyFlares[i];
        fl.life -= dt;
        fl.x += (fl.vx + windX * 0.35) * dt;
        fl.y += fl.vy * dt;

        if (fl.life <= 0 || fl.y >= terrain.getGroundY(fl.x)) {
          this.skyFlares.splice(i, 1);
          continue;
        }

        const oppIndex = fl.ownerIndex === 0 ? 1 : 0;
        const target = game.planes[oppIndex];
        if (target.alive && !target.grounded && target.shieldTimer <= 0) {
          const dist = Math.hypot(fl.x - target.x, fl.y - target.y);
          if (dist <= C.PLANE_RADIUS + 14) {
            this.detonateExplosion({ ownerIndex: fl.ownerIndex, x: fl.x, y: fl.y }, game);
            this.skyFlares.splice(i, 1);
          }
        }
      }
    }
  }

  BIPLANES.SpecialsSystem = SpecialsSystem;
})(window);
