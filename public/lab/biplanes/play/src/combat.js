(function (global) {
  'use strict';

  const BIPLANES = (global.BIPLANES = global.BIPLANES || {});
  const C = BIPLANES.CONSTANTS;
  const { terrain, math } = BIPLANES;
  const { shortestWrappedDeltaX } = math;

  function createBullet(owner, x, y, angle, randFn = Math.random) {
    const spread = (randFn() - 0.5) * 0.04;
    const fireAngle = angle + spread;
    const baseSpeed = owner.planeSpec ? owner.planeSpec.bulletSpeed : C.BULLET_SPEED;
    const baseTtl = owner.planeSpec ? owner.planeSpec.bulletTtl : C.BULLET_TTL;
    const speedMult = owner.pilotSpec ? owner.pilotSpec.bulletSpeedMult : 1;
    const ttlMult = owner.pilotSpec ? owner.pilotSpec.bulletTtlMult : 1;
    const speed = baseSpeed * speedMult + owner.speed * 0.35;

    return {
      ownerIndex: owner.playerIndex,
      x,
      y,
      vx: Math.cos(fireAngle) * speed,
      vy: Math.sin(fireAngle) * speed,
      life: baseTtl * ttlMult,
      color: owner.palette.bullet,
    };
  }

  function checkMidairCollision(p0, p1) {
    if (!p0.alive || !p1.alive || p0.grounded || p1.grounded) {
      return false;
    }
    if (p0.shieldTimer > 0 || p1.shieldTimer > 0) {
      return false;
    }
    const dx = shortestWrappedDeltaX(p0.x, p1.x);
    const dy = p0.y - p1.y;
    const minDist = C.PLANE_RADIUS * 1.9;
    return dx * dx + dy * dy <= minDist * minDist;
  }

  function stepBullets(bullets, dt, windX, planes, hooks = {}) {
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.life -= dt;
      b.vx += windX * 0.14 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.x < 0) b.x += C.WIDTH;
      if (b.x >= C.WIDTH) b.x -= C.WIDTH;

      if (b.life <= 0 || b.y < -10) {
        bullets.splice(i, 1);
        continue;
      }

      if (b.y >= terrain.getGroundY(b.x) || terrain.collidesWithObstacle(b.x, b.y, C.BULLET_RADIUS)) {
        const hitWater = b.y >= terrain.getGroundY(b.x) && terrain.isWaterAt(b.x);
        if (hooks.onTerrainHit) hooks.onTerrainHit(b, hitWater);
        bullets.splice(i, 1);
        continue;
      }

      if (hooks.onPrePlaneHit && hooks.onPrePlaneHit(b)) {
        bullets.splice(i, 1);
        continue;
      }

      const targetIndex = b.ownerIndex === 0 ? 1 : 0;
      const target = planes[targetIndex];
      if (!target || !target.alive) continue;

      const dx = shortestWrappedDeltaX(target.x, b.x);
      const dy = b.y - target.y;
      const hitR = C.PLANE_RADIUS + C.BULLET_RADIUS;
      if (dx * dx + dy * dy <= hitR * hitR) {
        bullets.splice(i, 1);
        if (target.grounded || target.shieldTimer > 0) {
          if (hooks.onPlaneBlocked) hooks.onPlaneBlocked(b, target);
        } else if (hooks.onPlaneHit) {
          hooks.onPlaneHit(b, target, planes[b.ownerIndex]);
        }
      }
    }
  }

  function applyPlaneDamage(target) {
    if (target.buffs.shield > 0) {
      target.buffs.shield = 0;
      target.hitFlash = 0.1;
      return 'shield_blocked';
    }

    target.hp -= 1;
    target.noDamageTimer = 0;
    target.hitFlash = 0.11;
    return target.hp <= 0 ? 'destroyed' : 'damaged';
  }

  function applyPlaneDestruction(victim) {
    if (!victim.alive) return false;
    victim.alive = false;
    victim.hp = 0;
    victim.buffs = { spread: 0, rapid: 0, shield: 0 };
    victim.respawnTimer = victim.getRespawnDelay();
    return true;
  }

  BIPLANES.combat = {
    createBullet,
    checkMidairCollision,
    stepBullets,
    applyPlaneDamage,
    applyPlaneDestruction,
  };
})(typeof window !== 'undefined' ? window : globalThis);
