(function (global) {
  'use strict';

  const BIPLANES = (global.BIPLANES = global.BIPLANES || {});
  const C = BIPLANES.CONSTANTS;

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function shortestAngleDiff(from, to) {
    return normalizeAngle(to - from);
  }

  function shortestWrappedDeltaX(fromX, toX) {
    let dx = toX - fromX;
    if (dx > C.WIDTH / 2) dx -= C.WIDTH;
    if (dx < -C.WIDTH / 2) dx += C.WIDTH;
    return dx;
  }

  function getRunway(playerIndex) {
    const map = BIPLANES.maps.current();
    return playerIndex === 0 ? map.leftRunway : map.rightRunway;
  }

  function getGroundY(x) {
    return BIPLANES.maps.current().getGroundY(x);
  }

  function isOnRunway(x, playerIndex) {
    const runway = getRunway(playerIndex);
    return x >= runway.start - 8 && x <= runway.end + 8;
  }

  function isWaterAt(x) {
    const map = BIPLANES.maps.current();
    return typeof map.isWaterAt === 'function' ? map.isWaterAt(x) : false;
  }

  function collidesWithObstacle(x, y, radius) {
    return BIPLANES.maps.current().collidesWithObstacle(x, y, radius);
  }

  function collidesWithBarn(x, y, radius) {
    return Boolean(collidesWithObstacle(x, y, radius));
  }

  class Plane {
    constructor(playerIndex, palette, planeId = 'camel', pilotId = 'baron') {
      this.playerIndex = playerIndex;
      this.palette = palette;
      this.selectedPlaneId = planeId;
      this.pilotId = pilotId;
      this.reset();
    }

    configure(planeId, pilotId) {
      this.selectedPlaneId = planeId;
      this.pilotId = pilotId;
      this.reset();
    }

    reset() {
      const isP1 = this.playerIndex === 0;
      const runway = getRunway(this.playerIndex);
      this.planeId = this.selectedPlaneId;
      this.planeSpec = BIPLANES.aircraft.getPlane(this.planeId);
      this.pilotSpec = BIPLANES.aircraft.getPilot(this.pilotId);
      this.x = isP1 ? runway.start + 55 : runway.end - 55;
      this.y = runway.y - 13;
      this.angle = isP1 ? 0 : Math.PI;
      this.speed = 0;
      this.maxHp = this.planeSpec.hp;
      this.hp = this.maxHp;
      this.noDamageTimer = 0;
      this.alive = true;
      this.grounded = true;
      this.respawnTimer = 0;
      this.fireCooldown = 0;
      this.shieldTimer = C.SPAWN_SHIELD_TIME;
      this.hitFlash = 0;
      this.propPhase = Math.random() * Math.PI * 2;
      this.scarfWave = Math.random() * Math.PI * 2;
      this.smokeTimer = 0;
      this.muzzleFlash = 0;
      this.buffs = { spread: 0, rapid: 0, shield: 0 };
      this.lastInput = { steer: 0, throttle: 0, fire: false };
    }

    takeoverFromHijack(donorPlane) {
      this.planeId = donorPlane.planeId;
      this.planeSpec = donorPlane.planeSpec;
      this.maxHp = donorPlane.maxHp;
      this.x = donorPlane.x;
      this.y = donorPlane.y;
      this.angle = donorPlane.angle;
      this.speed = Math.max(this.planeSpec.cruiseSpeed * 0.85, donorPlane.speed);
      this.hp = Math.max(1, donorPlane.hp);
      this.noDamageTimer = 0;
      this.alive = true;
      this.grounded = false;
      this.respawnTimer = 0;
      this.fireCooldown = 0.2;
      this.shieldTimer = 0.65;
      this.hitFlash = 0.14;
      this.muzzleFlash = 0;
      this.buffs = {
        spread: donorPlane.buffs.spread,
        rapid: donorPlane.buffs.rapid,
        shield: donorPlane.buffs.shield,
      };
    }

    getRespawnDelay() {
      return Math.max(0.7, C.RESPAWN_DELAY - (this.pilotSpec.respawnReduction || 0));
    }

    update(dt, input, callbacks, env = {}) {
      if (!this.alive) {
        this.respawnTimer -= dt;
        return;
      }

      this.lastInput = input;
      this.fireCooldown = Math.max(0, this.fireCooldown - dt);
      this.shieldTimer = Math.max(0, this.shieldTimer - dt);
      this.hitFlash = Math.max(0, this.hitFlash - dt);
      this.muzzleFlash = Math.max(0, this.muzzleFlash - dt);
      this.buffs.spread = Math.max(0, this.buffs.spread - dt);
      this.buffs.rapid = Math.max(0, this.buffs.rapid - dt);
      this.buffs.shield = Math.max(0, this.buffs.shield - dt);
      this.propPhase += dt * (16 + this.speed * 0.11);
      this.scarfWave += dt * (8 + this.speed * 0.04);

      // Tinker auto-repair perk
      if (this.pilotSpec.autoRepairSec > 0 && this.hp < this.maxHp) {
        this.noDamageTimer += dt;
        if (this.noDamageTimer >= this.pilotSpec.autoRepairSec) {
          this.noDamageTimer = 0;
          this.hp = Math.min(this.maxHp, this.hp + 1);
          if (callbacks.onAutoRepair) callbacks.onAutoRepair(this);
        }
      } else {
        this.noDamageTimer = 0;
      }

      if (this.grounded) {
        this._updateGrounded(dt, input, callbacks);
      } else {
        this._updateAirborne(dt, input, callbacks, env);
      }

      // Damaged smoke trail
      if (this.hp < this.maxHp && this.alive) {
        this.smokeTimer -= dt;
        if (this.smokeTimer <= 0) {
          this.smokeTimer = this.hp === 1 ? 0.045 : 0.11;
          callbacks.spawnSmoke(
            this.x - Math.cos(this.angle) * 14,
            this.y - Math.sin(this.angle) * 14,
            this.hp === 1
          );
        }
      }

      // Firing (with plane gunMode + Spread & Rapid buffs)
      if (input.fire && this.fireCooldown <= 0) {
        const baseCd = this.planeSpec.fireCooldown || C.FIRE_COOLDOWN;
        this.fireCooldown = this.buffs.rapid > 0 ? baseCd * 0.48 : baseCd;
        this.muzzleFlash = 0.055;
        this.shieldTimer = Math.min(this.shieldTimer, 0.2);
        const muzzleX = this.x + Math.cos(this.angle) * 23;
        const muzzleY = this.y + Math.sin(this.angle) * 23;
        if (this.buffs.spread > 0) {
          const offsets = [-0.14, 0, 0.14];
          for (const offset of offsets) {
            callbacks.spawnBullet(this, muzzleX, muzzleY, this.angle + offset, offset === 0);
          }
        } else if (this.planeSpec.gunMode === 'twin') {
          const nx = -Math.sin(this.angle) * 4.5;
          const ny = Math.cos(this.angle) * 4.5;
          callbacks.spawnBullet(this, muzzleX + nx, muzzleY + ny, this.angle, true);
          callbacks.spawnBullet(this, muzzleX - nx, muzzleY - ny, this.angle, false);
        } else {
          callbacks.spawnBullet(this, muzzleX, muzzleY, this.angle, true);
        }
      }
    }

    _updateGrounded(dt, input, callbacks) {
      const runway = getRunway(this.playerIndex);
      const facingDir = Math.cos(this.angle) >= 0 ? 1 : -1;
      const spec = this.planeSpec;
      const turnRate = spec.turnRate * (this.pilotSpec.turnMult || 1);

      if (input.throttle > 0) {
        this.speed = Math.min(spec.thrustSpeed * 0.85, this.speed + (spec.isJet ? 310 : 230) * dt);
      } else if (input.throttle < 0) {
        this.speed = Math.max(0, this.speed - 280 * dt);
      } else {
        this.speed = Math.max(0, this.speed - 95 * dt);
      }

      this.x += facingDir * this.speed * dt;
      this.y = getGroundY(this.x) - 13;

      const desiredFlatAngle = facingDir > 0 ? 0 : Math.PI;
      if (this.speed < C.TAKEOFF_SPEED) {
        this.angle = desiredFlatAngle;
      } else {
        const upSteer = facingDir > 0 ? input.steer < 0 : input.steer > 0;
        if (upSteer) {
          this.angle = normalizeAngle(this.angle + input.steer * turnRate * dt);
        } else {
          this.angle = normalizeAngle(
            this.angle + shortestAngleDiff(this.angle, desiredFlatAngle) * Math.min(1, 8 * dt)
          );
        }

        const climbing = Math.sin(this.angle) < -0.14;
        if (climbing || this.speed >= C.TAKEOFF_SPEED + 75) {
          if (!climbing) {
            this.angle = normalizeAngle(desiredFlatAngle + (facingDir > 0 ? -0.18 : 0.18));
          }
          this.grounded = false;
          this.y -= 4;
          callbacks.onTakeoff(this);
        }
      }

      if (this.x < runway.start - 10 || this.x > runway.end + 10) {
        this.grounded = false;
      }
    }

    _updateAirborne(dt, input, callbacks, env = {}) {
      const spec = this.planeSpec;
      const turnRate = spec.turnRate * (this.pilotSpec.turnMult || 1);
      this.angle = normalizeAngle(this.angle + input.steer * turnRate * dt);

      const glareScale = env.glareSlow ? 0.86 : 1;
      let targetSpeed = spec.cruiseSpeed * glareScale;
      if (input.throttle > 0) targetSpeed = spec.thrustSpeed * glareScale;
      else if (input.throttle < 0) targetSpeed = spec.brakeSpeed;

      const accelRate = spec.isJet ? 2.8 : 2.4;
      const minSpd = Math.max(85, spec.stallSpeed - 45);
      const maxSpd = spec.thrustSpeed * 1.24;

      this.speed += (targetSpeed - this.speed) * accelRate * dt;
      this.speed += Math.sin(this.angle) * C.GRAVITY_ENERGY * dt;
      this.speed = clamp(this.speed, minSpd, maxSpd);

      let sinkY = 0;
      if (this.speed < spec.stallSpeed) {
        const stallRatio = (spec.stallSpeed - this.speed) / Math.max(20, spec.stallSpeed - minSpd);
        const noseDown = Math.PI / 2;
        this.angle = normalizeAngle(
          this.angle + shortestAngleDiff(this.angle, noseDown) * stallRatio * 2.6 * dt
        );
        sinkY = stallRatio * 85;
      }

      const windX = env.windX || 0;
      this.x += (Math.cos(this.angle) * this.speed + windX * 0.25) * dt;
      this.y += (Math.sin(this.angle) * this.speed + sinkY) * dt;

      // Horizontal screen wrap
      if (this.x < 0) this.x += C.WIDTH;
      if (this.x >= C.WIDTH) this.x -= C.WIDTH;

      // Soft ceiling push-back
      if (this.y < C.CEILING_Y) {
        this.y = C.CEILING_Y;
        if (Math.sin(this.angle) < 0) {
          const target = Math.cos(this.angle) >= 0 ? 0.15 : Math.PI - 0.15;
          this.angle = normalizeAngle(
            this.angle + shortestAngleDiff(this.angle, target) * Math.min(1, 7 * dt)
          );
        }
      }

      // Landmark / obstacle collision (barn, arch, tower, buoy)
      const obstacleHit = collidesWithObstacle(this.x, this.y, C.PLANE_RADIUS - 2);
      if (obstacleHit) {
        callbacks.onCrash(this, obstacleHit);
        return;
      }

      // Ground / runway / water touchdown check
      const groundY = getGroundY(this.x);
      if (this.y + 13 >= groundY) {
        // Gentle landing allowed on own runway/carrier deck when roughly level
        const roughlyLevel = Math.abs(Math.sin(this.angle)) < 0.35;
        if (isOnRunway(this.x, this.playerIndex) && roughlyLevel) {
          this.y = groundY - 13;
          this.angle = Math.cos(this.angle) >= 0 ? 0 : Math.PI;
          this.grounded = true;
        } else {
          callbacks.onCrash(this, isWaterAt(this.x) ? 'water' : 'ground');
        }
      }
    }
  }

  function createClouds() {
    const clouds = [];
    const presets = [
      { x: 160, y: 125, scale: 1.05, speed: 12, layer: 'front' },
      { x: 470, y: 175, scale: 0.85, speed: 9, layer: 'back' },
      { x: 760, y: 110, scale: 1.2, speed: 14, layer: 'front' },
      { x: 1030, y: 205, scale: 0.9, speed: 10, layer: 'back' },
      { x: 310, y: 270, scale: 0.78, speed: 7, layer: 'back' },
      { x: 910, y: 285, scale: 0.95, speed: 11, layer: 'front' },
    ];
    for (const p of presets) {
      clouds.push({
        x: p.x,
        y: p.y,
        scale: p.scale,
        speed: p.speed,
        layer: p.layer,
      });
    }
    return clouds;
  }

  class PilotChute {
    constructor(playerIndex, x, y, vx, color, fireHeldAtEject) {
      this.playerIndex = playerIndex;
      this.x = x;
      this.y = y;
      this.vx = vx;
      this.vy = -85;
      this.color = color;
      this.age = 0;
      this.chuteOpen = false;
      this.deployLock = 0.18;
      this.requireRelease = Boolean(fireHeldAtEject);
      this.alive = true;
    }

    openChute() {
      if (this.chuteOpen) return false;
      this.chuteOpen = true;
      this.vy = Math.min(this.vy, C.CHUTE_FALL_SPEED);
      return true;
    }

    update(dt, input, windX = 0) {
      this.age += dt;
      this.deployLock = Math.max(0, this.deployLock - dt);
      if (!input.fire) {
        this.requireRelease = false;
      }

      let deployedNow = false;
      if (!this.chuteOpen && this.deployLock <= 0 && !this.requireRelease && input.fire) {
        deployedNow = this.openChute();
      }

      if (this.chuteOpen) {
        const targetVx = input.steer * C.CHUTE_STEER_SPEED + windX * 0.65 + Math.sin(this.age * 2.5) * 14;
        this.vx += (targetVx - this.vx) * Math.min(1, 7 * dt);
        this.vy += (C.CHUTE_FALL_SPEED - this.vy) * Math.min(1, 6 * dt);
      } else {
        const targetVx = input.steer * C.FREEFALL_STEER_SPEED + windX * 0.35;
        this.vx += (targetVx - this.vx) * Math.min(1, 4.5 * dt);
        this.vy = Math.min(C.FREEFALL_MAX_VY, this.vy + C.FREEFALL_GRAVITY * dt);
      }

      this.x += this.vx * dt;
      this.y += this.vy * dt;

      if (this.x < 0) this.x += C.WIDTH;
      if (this.x >= C.WIDTH) this.x -= C.WIDTH;
      if (this.y < C.CEILING_Y) {
        this.y = C.CEILING_Y;
        this.vy = Math.max(0, this.vy);
      }

      return deployedNow;
    }
  }

  class SupplyCrate {
    constructor(typeKey, x) {
      this.type = C.POWERUP_TYPES[typeKey];
      this.x = x;
      this.y = -24;
      this.age = 0;
      this.landed = false;
      this.groundTimer = C.POWERUP_GROUND_TTL;
    }

    update(dt, windX = 0) {
      this.age += dt;
      if (!this.landed) {
        this.y += 56 * dt;
        this.x += (Math.sin(this.age * 2.2) * 16 + windX * 0.5) * dt;
        if (this.x < 24) this.x = 24;
        if (this.x > C.WIDTH - 24) this.x = C.WIDTH - 24;
        const stopY = BIPLANES.maps.current().getCrateStopY(this.x);
        if (this.y >= stopY) {
          this.y = stopY;
          this.landed = true;
        }
      } else {
        this.groundTimer -= dt;
      }
      return !this.landed || this.groundTimer > 0;
    }
  }

  BIPLANES.math = {
    clamp,
    normalizeAngle,
    shortestAngleDiff,
    shortestWrappedDeltaX,
  };
  BIPLANES.terrain = {
    getRunway,
    getGroundY,
    isOnRunway,
    isWaterAt,
    collidesWithObstacle,
    collidesWithBarn,
  };
  BIPLANES.Plane = Plane;
  BIPLANES.PilotChute = PilotChute;
  BIPLANES.SupplyCrate = SupplyCrate;
  BIPLANES.createClouds = createClouds;
})(typeof window !== 'undefined' ? window : globalThis);
