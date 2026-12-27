(function (global) {
  'use strict';

  const BIPLANES = (global.BIPLANES = global.BIPLANES || {});
  const C = BIPLANES.CONSTANTS;
  const { normalizeAngle, shortestAngleDiff, shortestWrappedDeltaX } = BIPLANES.math;
  const { getGroundY, getRunway, collidesWithObstacle } = BIPLANES.terrain;

  function smoothstep01(t) {
    const x = Math.max(0, Math.min(1, t));
    return x * x * (3 - 2 * x);
  }

  class AIController {
    constructor(difficulty, options = {}) {
      this.setDifficulty(difficulty || 'ace');
      this.setStyle((options && options.style) || 'adaptive');
      this.burstTimer = 0;
      this.burstCooldown = 0;
      this.extendTimer = 0;
      this.extendCooldown = 0;
      this.extendPitch = 0.24;
      this.breakTimer = 0;
      this.breakSteer = 0;
      this.breakDir = Math.random() < 0.5 ? -1 : 1;
      this.wobblePhase = Math.random() * Math.PI * 2;
    }

    setDifficulty(difficulty) {
      this.difficulty = difficulty;
      this.preset = C.AI_PRESETS[difficulty] || C.AI_PRESETS.ace;
    }

    setStyle(style) {
      this.style = style === 'turnfight' || style === 'energy' ? style : 'adaptive';
    }

    decide(aiPlane, targetPlane, dt, context = {}) {
      if (!aiPlane.alive) {
        return { steer: 0, throttle: 0, fire: false };
      }

      this.wobblePhase += dt * 2.4;
      this.extendTimer = Math.max(0, this.extendTimer - dt);
      this.extendCooldown = Math.max(0, this.extendCooldown - dt);
      this.breakTimer = Math.max(0, this.breakTimer - dt);

      // Takeoff sequence from runway
      if (aiPlane.grounded) {
        this.extendTimer = 0;
        this.extendCooldown = 0;
        this.breakTimer = 0;
        const pitchUp = aiPlane.speed >= C.TAKEOFF_SPEED ? (Math.cos(aiPlane.angle) >= 0 ? -1 : 1) : 0;
        return { steer: pitchUp, throttle: 1, fire: false };
      }

      let desiredAngle = aiPlane.angle;
      let throttle = 1;
      let avoidActive = false;
      let directSteer = null;

      // 1. Multi-point Pull-Radius-Scaled Ground, Obstacle & Enemy Flak Avoidance
      const myEffTurn = (aiPlane.planeSpec.turnRate || C.TURN_RATE) * (aiPlane.pilotSpec.turnMult || 1) * this.preset.turnMultiplier;
      const pullRadius = aiPlane.speed / Math.max(1.2, myEffTurn);
      const downFrac = Math.max(0, Math.sin(aiPlane.angle));
      const groundBuffer = Math.min(265, 90 + pullRadius * downFrac * 1.02);
      const lookDist = Math.max(125, Math.min(290, aiPlane.speed * 0.48));
      const cosA = Math.cos(aiPlane.angle);
      const sinA = Math.sin(aiPlane.angle);
      const fracs = [0.34, 0.67, 1.0];

      let nearGround = aiPlane.y > getGroundY(aiPlane.x) - groundBuffer;
      let nearObstacle = Boolean(collidesWithObstacle(aiPlane.x, aiPlane.y, 44));
      for (let i = 0; i < fracs.length; i++) {
        const d = lookDist * fracs[i];
        const sx = ((aiPlane.x + cosA * d) % C.WIDTH + C.WIDTH) % C.WIDTH;
        const sy = aiPlane.y + sinA * d;
        if (!nearGround && sy > getGroundY(sx) - 52) {
          nearGround = true;
        }
        if (!nearObstacle && collidesWithObstacle(sx, sy, 46)) {
          nearObstacle = true;
        }
        if (nearGround && nearObstacle) break;
      }

      const isAdvanced = this.difficulty === 'ace' || this.difficulty === 'baron';
      const inFlakZone =
        Boolean(context.flakDanger) &&
        isAdvanced &&
        aiPlane.y > C.FLAK_ALTITUDE_Y - 15;

      if (nearGround || nearObstacle || inFlakZone) {
        avoidActive = true;
        this.extendTimer = 0;
        this.breakTimer = 0;
        this.breakSteer = 0;
        const facingRight = cosA >= 0;
        desiredAngle = facingRight ? -0.62 : -Math.PI + 0.62;
        throttle = downFrac > 0.65 ? -1 : 1;
      }
      const nearCeilingBand = !avoidActive && aiPlane.y < C.CEILING_Y + 65;

      // 2. Opportunistic crate grab or combat pursuit
      let fire = false;
      const baseCd = (aiPlane.planeSpec && aiPlane.planeSpec.fireCooldown) || C.FIRE_COOLDOWN;
      const effectiveCd = aiPlane.buffs && aiPlane.buffs.rapid > 0 ? baseCd * 0.48 : baseCd;
      const cdMult = this.preset.fireCooldownMult != null ? this.preset.fireCooldownMult : 1.0;

      const crates = context.crates || [];
      let chosenCrate = null;
      if (!avoidActive && isAdvanced && crates.length > 0) {
        let bestScore = Infinity;
        for (const cr of crates) {
          if (cr.y > getGroundY(cr.x) - 65) continue; // skip risky low-ground grabs
          const dx = shortestWrappedDeltaX(aiPlane.x, cr.x);
          const dy = cr.y - aiPlane.y;
          const d = Math.hypot(dx, dy);
          if (d < 300 && d < bestScore) {
            bestScore = d;
            chosenCrate = cr;
          }
        }
      }

      if (!avoidActive && chosenCrate && (!targetPlane.alive || aiPlane.hp === 1)) {
        const dx = shortestWrappedDeltaX(aiPlane.x, chosenCrate.x);
        const dy = chosenCrate.y - aiPlane.y;
        desiredAngle = Math.atan2(dy, dx);
        throttle = 1;
      } else if (!avoidActive && targetPlane.alive) {
        const rawDx = shortestWrappedDeltaX(aiPlane.x, targetPlane.x);
        const rawDy = targetPlane.y - aiPlane.y;
        const dist = Math.hypot(rawDx, rawDy);

        const bulletSpd = (aiPlane.planeSpec.bulletSpeed || C.BULLET_SPEED) * (aiPlane.pilotSpec.bulletSpeedMult || 1);
        const bulletTtl = ((aiPlane.planeSpec && aiPlane.planeSpec.bulletTtl) || C.BULLET_TTL) * ((aiPlane.pilotSpec && aiPlane.pilotSpec.bulletTtlMult) || 1);
        const bulletReach = (bulletSpd + aiPlane.speed * 0.35) * bulletTtl;
        const effectiveFireRange = Math.min(this.preset.fireRange, bulletReach * 0.92);

        const timeToTarget = Math.min(0.8, dist / bulletSpd) * this.preset.leadFactor;
        const leadX = targetPlane.x + Math.cos(targetPlane.angle) * targetPlane.speed * timeToTarget;
        const leadY = targetPlane.y + Math.sin(targetPlane.angle) * targetPlane.speed * timeToTarget;

        const dx = shortestWrappedDeltaX(aiPlane.x, leadX);
        const dy = leadY - aiPlane.y;
        const aimAngle = Math.atan2(dy, dx);

        const losToTarget = Math.atan2(rawDy, rawDx);
        const losToMe = normalizeAngle(losToTarget + Math.PI);
        const myClosing = Math.abs(shortestAngleDiff(aiPlane.angle, losToTarget));
        const oppClosing = Math.abs(shortestAngleDiff(targetPlane.angle, losToMe));
        const isHeadOnApproach = !targetPlane.grounded && myClosing < 0.72 && oppClosing < 0.72;

        // Subtle continuous weave breaks mirror symmetry on head-on approaches without disturbing aim
        const skillWeave = (1 - this.preset.aggression) * Math.sin(this.wobblePhase) * 0.25;
        const microWeave = isHeadOnApproach ? Math.sin(this.wobblePhase) * 0.05 : 0;
        desiredAngle = normalizeAngle(aimAngle + skillWeave + microWeave);

        const angleErr = Math.abs(shortestAngleDiff(aiPlane.angle, aimAngle));

        // Physics-derived 2D normal-vector CPA collision avoidance
        const rvx = Math.cos(targetPlane.angle) * targetPlane.speed - cosA * aiPlane.speed;
        const rvy = Math.sin(targetPlane.angle) * targetPlane.speed - sinA * aiPlane.speed;
        const rvSq = rvx * rvx + rvy * rvy;
        const closingDot = -(rawDx * rvx + rawDy * rvy);
        const tCpa = rvSq > 1 ? closingDot / rvSq : -1;
        const latAccel = Math.max(600, aiPlane.speed * myEffTurn);
        const turnLead = Math.min(0.50, Math.max(0.31, Math.sqrt((2 * 50) / latAccel) + 0.11));
        const cpaThreshold = C.PLANE_RADIUS * 3.5;
        const emergencyDist = C.PLANE_RADIUS * 3.8;
        const sideSepDist = C.PLANE_RADIUS * 3.6;
        const sideSepReleaseDist = C.PLANE_RADIUS * 5.8;
        const cpaT = Math.max(0, Math.min(tCpa, turnLead));
        const cpaDx = rawDx + rvx * cpaT;
        const cpaDy = rawDy + rvy * cpaT;
        const cpaDist = Math.hypot(cpaDx, cpaDy);
        const cpaHit =
          !targetPlane.grounded &&
          ((closingDot > 0 && tCpa > 0 && tCpa < turnLead && cpaDist < cpaThreshold) ||
            (closingDot > 0 && dist < emergencyDist) ||
            dist < sideSepDist);

        // Immediate post-pass release once diverging AND clear of separation hysteresis band
        if (this.breakTimer > 0 && closingDot <= 0 && dist >= sideSepReleaseDist) {
          this.breakTimer = 0;
          this.breakSteer = 0;
        }

        if (cpaHit) {
          if (this.breakTimer <= 0) {
            const nx = -sinA;
            const ny = cosA;
            const rawDot = rawDx * nx + rawDy * ny;
            let steerDir;
            if (dist < sideSepDist && closingDot <= 0 && Math.abs(rawDot) >= 3.0) {
              // Side-by-side parallel drift: peel away from neighbor's current position
              steerDir = rawDot > 0 ? -1 : 1;
            } else if (Math.abs(cosA) < 0.25) {
              // Nearly vertical flight: separate horizontally anti-symmetrically using cpaDx
              const wantLeft =
                Math.abs(cpaDx) >= 3.0
                  ? cpaDx > 0
                  : Math.abs(rawDx) >= 2.0
                    ? rawDx > 0
                    : (aiPlane.propPhase % (Math.PI * 2)) < (targetPlane.propPhase % (Math.PI * 2));
              steerDir = (wantLeft ? 1 : -1) * (sinA >= 0 ? 1 : -1);
            } else {
              // Normal / V-shaped / head-on flight: separate vertically anti-symmetrically using cpaDy
              let wantUp;
              if (Math.abs(cpaDy) >= 3.0) {
                wantUp = cpaDy > 0;
              } else if (Math.abs(rawDy) >= 2.0) {
                wantUp = rawDy > 0;
              } else if (Math.abs(sinA - Math.sin(targetPlane.angle)) >= 0.015) {
                wantUp = sinA < Math.sin(targetPlane.angle);
              } else {
                wantUp = (aiPlane.propPhase % (Math.PI * 2)) < (targetPlane.propPhase % (Math.PI * 2));
              }
              const facingRight = cosA >= 0;
              steerDir = wantUp ? (facingRight ? -1 : 1) : (facingRight ? 1 : -1);
              // Asymmetric ground/ceiling guards: hold level instead of forcing both planes the same way
              const lowGround = aiPlane.y > getGroundY(aiPlane.x) - Math.max(185, aiPlane.speed * 0.42);
              const nearCeil = aiPlane.y < C.CEILING_Y + 105;
              if (lowGround && !wantUp) {
                steerDir = 0; // lower plane holds level while higher plane pulls full UP
              } else if (nearCeil && wantUp) {
                steerDir = 0; // higher plane holds level while lower plane pulls full DOWN
              }
            }
            this.breakSteer = steerDir;
            this.breakTimer = 0.16;
            this.extendTimer = 0;
          } else {
            this.breakTimer = Math.max(this.breakTimer, 0.10);
          }
        }

        // Smooth plane-relative energy/turn heuristic (replaces hard isEnergyPlane cliff)
        const myTurn = aiPlane.planeSpec.turnRate * (aiPlane.pilotSpec.turnMult || 1);
        const tgtTurn = targetPlane.planeSpec.turnRate * (targetPlane.pilotSpec.turnMult || 1);
        const myRadius = aiPlane.planeSpec.thrustSpeed / Math.max(0.5, myTurn);
        const tgtRadius = targetPlane.planeSpec.thrustSpeed / Math.max(0.5, tgtTurn);
        const radiusRatio = (myRadius - tgtRadius) / Math.max(1, tgtRadius);
        const speedAdv = (aiPlane.planeSpec.thrustSpeed - targetPlane.planeSpec.thrustSpeed) / Math.max(100, targetPlane.planeSpec.thrustSpeed);
        const turnDeficit = (tgtTurn - myTurn) / Math.max(1.0, tgtTurn);
        const rawEnergyScore = 0.55 * radiusRatio + 0.30 * speedAdv + 0.25 * turnDeficit;
        let energyBias = smoothstep01((rawEnergyScore - 0.02) / 0.30);
        if (this.style === 'turnfight') {
          energyBias = energyBias * 0.25;
        } else if (this.style === 'energy') {
          energyBias = Math.min(1, 0.35 + energyBias * 0.65);
        }

        if (this.breakTimer <= 0 && isAdvanced && energyBias > 0.10 && this.extendTimer <= 0 && this.extendCooldown <= 0) {
          const extendDist = 110 + 95 * energyBias;
          const extendAngle = 2.15 - 0.55 * energyBias;
          if (dist < extendDist && angleErr > extendAngle) {
            this.extendTimer = 0.35 + 0.80 * energyBias;
            this.extendPitch = 0.18 + 0.14 * energyBias;
            this.extendCooldown = this.extendTimer + 1.8;
          }
        }

        if (this.breakTimer > 0) {
          if (this.breakSteer !== 0) {
            directSteer = this.breakSteer * this.preset.turnMultiplier;
          } else {
            const facingRight = cosA >= 0;
            if (aiPlane.y < C.CEILING_Y + 105) {
              desiredAngle = facingRight ? 0.08 : Math.PI - 0.08;
            } else {
              desiredAngle = facingRight ? -0.06 : -Math.PI + 0.06;
            }
          }
          // Longitudinal split during parallel wingtip-to-wingtip flight so trailing plane drops onto target's tail
          if (!targetPlane.grounded && dist < sideSepReleaseDist && Math.abs(shortestAngleDiff(aiPlane.angle, targetPlane.angle)) < 0.7) {
            const aheadDot = rawDx * cosA + rawDy * sinA;
            throttle = aheadDot > 0 ? -1 : 1;
          } else {
            throttle = 1;
          }
        } else if (this.extendTimer > 0) {
          const facingRight = Math.cos(aiPlane.angle) >= 0;
          if (aiPlane.y < C.CEILING_Y + 95) {
            desiredAngle = facingRight ? 0.24 : Math.PI - 0.24;
          } else {
            desiredAngle = facingRight ? -this.extendPitch : -Math.PI + this.extendPitch;
          }
          throttle = 1;
        } else if (nearCeilingBand) {
          const facingRight = cosA >= 0;
          desiredAngle = facingRight ? 0.35 : Math.PI - 0.35;
          throttle = 0;
        } else {
          // Tail-chase speed matching prevents faster fighters from rear-ending slower targets
          if (!targetPlane.grounded && dist < 145 && closingDot > 0 && myClosing < 0.75 && aiPlane.speed > targetPlane.speed * 0.92) {
            throttle = dist < 100 || aiPlane.speed > targetPlane.speed + 25 ? -1 : 0;
          } else {
            const brakeAngle = 1.15 + 0.75 * energyBias;
            const brakeFloor =
              aiPlane.planeSpec.brakeSpeed +
              30 +
              (aiPlane.planeSpec.cruiseSpeed - aiPlane.planeSpec.brakeSpeed) * 0.55 * energyBias;
            const coastDist = 185 - 55 * energyBias;
            const coastAngle = 0.55 + 0.35 * energyBias;
            if (angleErr > brakeAngle && aiPlane.speed > brakeFloor) {
              throttle = -1;
            } else if (dist < coastDist && angleErr > coastAngle) {
              throttle = 0;
            } else {
              throttle = 1;
            }
          }
        }

        this.burstCooldown = Math.max(0, this.burstCooldown - dt);
        const targetProtected = targetPlane.shieldTimer > 0.25;
        if (
          !targetProtected &&
          dist <= effectiveFireRange &&
          angleErr <= this.preset.aimTolerance &&
          this.burstCooldown <= 0
        ) {
          if (cdMult <= 1.0) {
            fire = true;
          } else if (aiPlane.fireCooldown <= 0) {
            fire = true;
            this.burstCooldown = effectiveCd * cdMult;
          }
        }
      } else if (!avoidActive && !targetPlane.alive) {
        // Opportunistically line up on an exposed enemy chute on Ace/Baron
        const chute = context.targetChute;
        if (chute && chute.chuteOpen && isAdvanced && chute.y < getGroundY(chute.x) - 85) {
          const dx = shortestWrappedDeltaX(aiPlane.x, chute.x);
          const dy = chute.y - aiPlane.y;
          const dist = Math.hypot(dx, dy);
          const aimAngle = Math.atan2(dy, dx);
          desiredAngle = aimAngle;
          throttle = dist < 160 ? 0 : 1;
          this.burstCooldown = Math.max(0, this.burstCooldown - dt);
          const angleErr = Math.abs(shortestAngleDiff(aiPlane.angle, aimAngle));
          if (dist < 420 && angleErr < this.preset.aimTolerance * 0.9 && this.burstCooldown <= 0 && aiPlane.fireCooldown <= 0) {
            fire = true;
            this.burstCooldown = effectiveCd * Math.max(1.25, cdMult * 1.25);
          }
        } else {
          // Patrol level flight while waiting for respawn
          const facingRight = Math.cos(aiPlane.angle) >= 0;
          const targetAlt = 250 + Math.sin(this.wobblePhase * 0.7) * 45;
          const altDiff = targetAlt - aiPlane.y;
          const pitchOffset = Math.max(-0.35, Math.min(0.35, altDiff * 0.006));
          desiredAngle = facingRight ? pitchOffset : Math.PI - pitchOffset;
          throttle = 0;
        }
      }

      let steer = 0;
      if (directSteer !== null) {
        steer = directSteer;
      } else {
        const diff = shortestAngleDiff(aiPlane.angle, desiredAngle);
        if (Math.abs(diff) > 0.05) {
          steer = Math.sign(diff) * this.preset.turnMultiplier;
        }
      }

      return { steer, throttle, fire };
    }

    decideChute(pilot, targetPlane) {
      if (!pilot || !pilot.alive) return { steer: 0, fire: false };

      const groundY = getGroundY(pilot.x);
      const runway = getRunway(pilot.playerIndex);
      const runwayCenter = (runway.start + runway.end) / 2;

      // Steer toward own runway, or onto opponent plane if directly below!
      let targetX = runwayCenter;
      if (targetPlane.alive && targetPlane.y > pilot.y + 15 && Math.abs(shortestWrappedDeltaX(pilot.x, targetPlane.x)) < 110) {
        targetX = targetPlane.x;
      }
      const dx = shortestWrappedDeltaX(pilot.x, targetX);
      const steer = Math.abs(dx) > 10 ? Math.sign(dx) : 0;

      // Deploy chute at safe height above terrain
      const deployHeight = this.difficulty === 'baron' ? 145 : this.difficulty === 'ace' ? 185 : 225;
      const fire = !pilot.chuteOpen && (pilot.y >= groundY - deployHeight || pilot.age > 0.9);
      return { steer, fire };
    }
  }

  BIPLANES.AIController = AIController;
})(typeof window !== 'undefined' ? window : globalThis);
