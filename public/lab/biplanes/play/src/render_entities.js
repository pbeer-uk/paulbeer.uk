(function (global) {
  'use strict';

  const BIPLANES = (global.BIPLANES = global.BIPLANES || {});
  const C = BIPLANES.CONSTANTS;
  const { getGroundY } = BIPLANES.terrain;
  const { roundedRect } = BIPLANES.renderHelpers;

  class EntityRenderer {
    drawPlaneShadow(ctx, plane) {
      const gy = getGroundY(plane.x);
      const height = Math.max(0, gy - plane.y);
      if (height > 260) return;

      const ratio = 1 - height / 260;
      ctx.save();
      ctx.fillStyle = `rgba(15, 23, 42, ${0.32 * ratio})`;
      ctx.beginPath();
      ctx.ellipse(plane.x, gy + 1, 20 * ratio + 4, 4 * ratio + 1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawHeadlight(ctx, plane) {
      ctx.save();
      ctx.translate(plane.x, plane.y);
      ctx.rotate(plane.angle);
      const grad = ctx.createLinearGradient(18, 0, 210, 0);
      grad.addColorStop(0, 'rgba(254, 249, 195, 0.42)');
      grad.addColorStop(1, 'rgba(254, 249, 195, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(18, -3);
      ctx.lineTo(210, -48);
      ctx.lineTo(210, 48);
      ctx.lineTo(18, 3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    drawPlane(ctx, plane, time) {
      const p = plane.palette;
      const flash = plane.hitFlash > 0;

      ctx.save();
      ctx.translate(plane.x, plane.y);
      ctx.rotate(plane.angle);

      if (Math.cos(plane.angle) < 0) {
        ctx.scale(1, -1);
      }

      if (plane.shieldTimer > 0) {
        const pulse = 0.35 + Math.sin(time * 16) * 0.2;
        ctx.strokeStyle = `rgba(255, 255, 255, ${pulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 27, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (plane.buffs && plane.buffs.shield > 0) {
        const pulse = 0.55 + Math.sin(time * 10) * 0.2;
        ctx.fillStyle = 'rgba(6, 182, 212, 0.16)';
        ctx.strokeStyle = `rgba(34, 211, 238, ${pulse})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      const spec = plane.planeSpec || { silhouette: 'biplane', isJet: false };
      const scarfColor = (plane.pilotSpec && plane.pilotSpec.scarfColor) || p.scarf;

      if (spec.isJet) {
        this._drawJetSilhouette(ctx, plane, p, flash, spec.silhouette, time);
      } else if (spec.silhouette === 'spitfire' || spec.silhouette === 'mustang' || spec.silhouette === 'thunderbolt') {
        this._drawWW2Silhouette(ctx, plane, p, flash, spec.silhouette);
      } else {
        this._drawWW1Silhouette(ctx, plane, p, flash, spec.silhouette, scarfColor);
      }

      if (plane.muzzleFlash > 0) {
        const muzzleX = spec.isJet ? 25 : 22;
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(muzzleX, -4);
        ctx.lineTo(muzzleX + 12, 0);
        ctx.lineTo(muzzleX, 4);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    }

    _drawWW1Silhouette(ctx, plane, p, flash, silhouette, scarfColor) {
      const isTri = silhouette === 'triplane';
      const isSpad = silhouette === 'spad';

      // Fluttering pilot scarf colored by pilot perk
      ctx.strokeStyle = scarfColor;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(isSpad ? -3 : -4, -5);
      const wave1 = Math.sin(plane.scarfWave) * 3;
      const wave2 = Math.cos(plane.scarfWave * 1.3) * 4;
      ctx.quadraticCurveTo(-12, -8 + wave1, -21, -5 + wave2);
      ctx.stroke();

      // Distinct WWI tail fin & rudder per plane
      ctx.fillStyle = flash ? '#ffffff' : p.bodyDark;
      ctx.beginPath();
      if (isTri) {
        // Fokker Dr.I iconic curved comma rudder
        ctx.moveTo(-14, -2);
        ctx.quadraticCurveTo(-18, -14, -24, -10);
        ctx.quadraticCurveTo(-25, -3, -18, 0);
      } else if (isSpad) {
        // SPAD XIII rounded swept fin
        ctx.moveTo(-13, -2);
        ctx.quadraticCurveTo(-20, -13, -24, -9);
        ctx.lineTo(-22, 0);
      } else {
        // Sopwith Camel squared rudder
        ctx.moveTo(-14, -2);
        ctx.lineTo(-22, -11);
        ctx.lineTo(-23, 0);
      }
      ctx.closePath();
      ctx.fill();

      // Landing gear struts, wheel & Fokker Dr.I mini axle-wing
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(4, 4);
      ctx.lineTo(7, 12);
      ctx.moveTo(10, 4);
      ctx.lineTo(7, 12);
      ctx.stroke();

      if (isTri) {
        ctx.fillStyle = flash ? '#ffffff' : p.bodyDark;
        roundedRect(ctx, 2, 10, 10, 2.6, 1.2);
        ctx.fill();
      }

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(7, 12, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(7, 12, 1.4, 0, Math.PI * 2);
      ctx.fill();

      // Fuselage
      ctx.fillStyle = flash ? '#ffffff' : p.body;
      ctx.beginPath();
      if (isSpad) {
        // Longer sleeker SPAD XIII V-8 nose
        ctx.moveTo(-20, -2.5);
        ctx.lineTo(18, -4.5);
        ctx.lineTo(19, 4);
        ctx.lineTo(-20, 2);
      } else if (isTri) {
        // Short stubby Fokker fuselage
        ctx.moveTo(-17, -3);
        ctx.lineTo(13, -5.5);
        ctx.quadraticCurveTo(18, 0, 13, 5);
        ctx.lineTo(-17, 2);
      } else {
        // Sopwith Camel with twin-gun hump cowling ahead of cockpit
        ctx.moveTo(-18, -3);
        ctx.lineTo(2, -4.5);
        ctx.quadraticCurveTo(6, -7.5, 11, -5);
        ctx.lineTo(15, -5);
        ctx.quadraticCurveTo(20, 0, 15, 5);
        ctx.lineTo(-18, 2);
      }
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = p.stripe;
      ctx.fillRect(-10, -1.2, isSpad ? 22 : 18, 2.2);

      // Pilot head & goggles
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(isSpad ? -1 : -3, -6.5, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(isSpad ? 1 : -1, -8, 3, 2);

      // Wing struts & bracing wire
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(2, isTri ? -14 : -12);
      ctx.lineTo(2, 4);
      ctx.moveTo(10, isTri ? -14 : -12);
      ctx.lineTo(10, 4);
      if (isSpad) {
        ctx.moveTo(6, -12);
        ctx.lineTo(6, 4);
      }
      ctx.stroke();

      // Lower wing
      ctx.fillStyle = flash ? '#ffffff' : p.bodyDark;
      roundedRect(ctx, -2, 2.5, isTri ? 14 : 16, 3.8, 1.8);
      ctx.fill();

      // Triplane middle wing
      if (isTri) {
        ctx.fillStyle = flash ? '#ffffff' : p.wing;
        roundedRect(ctx, -3, -5.5, 17, 3.5, 1.7);
        ctx.fill();
      }

      // Upper wing
      ctx.fillStyle = flash ? '#ffffff' : p.wing;
      roundedRect(ctx, isSpad ? -3 : -4, isTri ? -15 : -13.5, isSpad ? 22 : 20, 4.4, 2.1);
      ctx.fill();

      // Nose cowling: SPAD flat dark radiator grille vs rotary cowl
      if (isSpad) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(17, -4.5, 3.5, 8.5);
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.moveTo(20, -2.5);
        ctx.lineTo(23, 0);
        ctx.lineTo(20, 2.5);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(isTri ? 14 : 16, 0, 4.5, -Math.PI / 2, Math.PI / 2);
        ctx.fill();
      }

      // Spinning propeller blur
      const propX = isSpad ? 22 : isTri ? 19 : 20;
      const propLen = 7 + Math.abs(Math.sin(plane.propPhase)) * 7;
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(propX, -propLen);
      ctx.lineTo(propX, propLen);
      ctx.stroke();
    }

    _drawWW2Silhouette(ctx, plane, p, flash, silhouette) {
      const isSpit = silhouette === 'spitfire';
      const isMustang = silhouette === 'mustang';
      const isJug = silhouette === 'thunderbolt';

      // Distinct WWII tail fin
      ctx.fillStyle = flash ? '#ffffff' : p.bodyDark;
      ctx.beginPath();
      if (isSpit) {
        // Spitfire iconic rounded elliptical tail fin
        ctx.moveTo(-14, -2);
        ctx.quadraticCurveTo(-20, -14, -24, -8);
        ctx.quadraticCurveTo(-25, -2, -21, 1);
      } else if (isMustang) {
        // P-51 Mustang angular squared fin + dorsal fillet
        ctx.moveTo(-11, -2);
        ctx.lineTo(-17, -5);
        ctx.lineTo(-20, -13);
        ctx.lineTo(-24, -13);
        ctx.lineTo(-23, 0);
      } else {
        // P-47 Thunderbolt tall broad rounded fin
        ctx.moveTo(-13, -3);
        ctx.lineTo(-18, -14);
        ctx.quadraticCurveTo(-24, -15, -24, -8);
        ctx.lineTo(-22, 1);
      }
      ctx.closePath();
      ctx.fill();

      // Landing gear wheel (when grounded)
      if (plane.grounded) {
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(5, 4);
        ctx.lineTo(7, 12);
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(7, 12, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Distinct WWII fuselage
      ctx.fillStyle = flash ? '#ffffff' : p.body;
      ctx.beginPath();
      if (isJug) {
        // P-47 Thunderbolt thick barrel-chested radial body
        ctx.moveTo(-21, -3);
        ctx.lineTo(-6, -6.5);
        ctx.lineTo(17, -7);
        ctx.lineTo(19, -5);
        ctx.lineTo(19, 5.5);
        ctx.lineTo(14, 7);
        ctx.lineTo(-21, 2.5);
      } else if (isSpit) {
        // Spitfire long slender tapered nose
        ctx.moveTo(-21, -2);
        ctx.lineTo(17, -3.8);
        ctx.lineTo(20, -1.5);
        ctx.lineTo(20, 2);
        ctx.lineTo(14, 4.2);
        ctx.lineTo(-21, 2);
      } else {
        // P-51 Mustang sleek razor fuselage
        ctx.moveTo(-22, -2.5);
        ctx.lineTo(16, -4.2);
        ctx.lineTo(20, -1.8);
        ctx.lineTo(20, 2.2);
        ctx.lineTo(14, 4.5);
        ctx.lineTo(-22, 2);
      }
      ctx.closePath();
      ctx.fill();

      // P-51 Mustang distinctive boxy ventral belly scoop
      if (isMustang) {
        ctx.fillStyle = flash ? '#ffffff' : p.bodyDark;
        ctx.beginPath();
        ctx.moveTo(-11, 2.5);
        ctx.lineTo(-2, 2.5);
        ctx.lineTo(-1, 7.2);
        ctx.lineTo(-10, 6.2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-2, 3.2, 1.8, 3.5);
      }

      // P-47 Thunderbolt blunt radial engine cowl ring
      if (isJug) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(16, -6, 3.5, 12);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(18.5, -4, 2.5, 8);
      }

      ctx.fillStyle = p.stripe;
      ctx.fillRect(-13, -1.2, 24, 2.2);

      // Canopy (teardrop Spitfire vs crisp bubble Mustang/Jug)
      ctx.fillStyle = 'rgba(186, 230, 253, 0.92)';
      ctx.beginPath();
      if (isJug) {
        ctx.ellipse(-2, -6.5, 6.5, 4.2, 0, Math.PI, 0);
      } else if (isSpit) {
        ctx.ellipse(-2, -3.8, 6.8, 3.6, 0, Math.PI, 0);
      } else {
        ctx.ellipse(-1, -4.4, 6.6, 4.1, 0, Math.PI, 0);
      }
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Wing (forward-set elliptical Spitfire vs straight-tapered Mustang vs broad P-47)
      ctx.fillStyle = flash ? '#ffffff' : p.wing;
      if (isSpit) {
        roundedRect(ctx, -2, 0.5, 20, 4.4, 2.2);
      } else if (isJug) {
        roundedRect(ctx, -4, 1.5, 20, 5.2, 2.4);
      } else {
        roundedRect(ctx, -4, 0.6, 18, 4.2, 2);
      }
      ctx.fill();

      // Nose spinner & prop
      if (!isJug) {
        ctx.fillStyle = p.stripe;
        ctx.beginPath();
        ctx.moveTo(19, -3.2);
        ctx.lineTo(25, 0);
        ctx.lineTo(19, 3.2);
        ctx.closePath();
        ctx.fill();
      }

      const propX = isJug ? 21 : 22;
      const propLen = (isJug ? 9 : 7.5) + Math.abs(Math.sin(plane.propPhase)) * 7.5;
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
      ctx.lineWidth = isJug ? 2.6 : 2.2;
      ctx.beginPath();
      ctx.moveTo(propX, -propLen);
      ctx.lineTo(propX, propLen);
      ctx.stroke();
    }

    _drawJetSilhouette(ctx, plane, p, flash, silhouette, time) {
      const isSabre = silhouette === 'sabre';
      const isMig = silhouette === 'mig21';
      const isPhantom = silhouette === 'phantom';

      // Afterburner flame (twin wider plume on F-4 Phantom!)
      const thrusting = plane.lastInput && plane.lastInput.throttle > 0 && !plane.grounded;
      const flameLen = thrusting
        ? (isPhantom ? 21 : 18) + Math.sin(time * 48 + plane.playerIndex) * 5
        : plane.grounded
          ? 0
          : 7 + Math.sin(time * 32) * 2;
      if (flameLen > 0) {
        const exhaustX = isMig ? -23 : -21;
        const spreadY = isPhantom ? 5.2 : 3.5;
        ctx.fillStyle = thrusting ? '#fb923c' : 'rgba(251, 146, 60, 0.65)';
        ctx.beginPath();
        ctx.moveTo(exhaustX, -spreadY);
        ctx.lineTo(exhaustX - flameLen, 0);
        ctx.lineTo(exhaustX, spreadY);
        ctx.closePath();
        ctx.fill();

        if (thrusting) {
          ctx.fillStyle = '#e0f2fe';
          ctx.beginPath();
          ctx.moveTo(exhaustX, -spreadY * 0.55);
          ctx.lineTo(exhaustX - flameLen * 0.55, 0);
          ctx.lineTo(exhaustX, spreadY * 0.55);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Distinct Jet Tail Fin (+ ventral fin on MiG-21, anhedral tail on F-4 Phantom)
      ctx.fillStyle = flash ? '#ffffff' : p.bodyDark;
      ctx.beginPath();
      if (isMig) {
        // Tall angular MiG-21 swept fin
        ctx.moveTo(-10, -3);
        ctx.lineTo(-23, -15);
        ctx.lineTo(-24, -15);
        ctx.lineTo(-22, -2);
      } else if (isPhantom) {
        // F-4 Phantom tall clipped fin
        ctx.moveTo(-11, -3);
        ctx.lineTo(-20, -15);
        ctx.lineTo(-25, -14);
        ctx.lineTo(-20, -2);
      } else {
        // F-86 Sabre sleek swept fin
        ctx.moveTo(-12, -2.5);
        ctx.lineTo(-21, -13);
        ctx.lineTo(-24, -13);
        ctx.lineTo(-19, -2);
      }
      ctx.closePath();
      ctx.fill();

      if (isMig) {
        // MiG-21 ventral stabilizer fin
        ctx.beginPath();
        ctx.moveTo(-14, 3);
        ctx.lineTo(-21, 7.5);
        ctx.lineTo(-22, 3);
        ctx.closePath();
        ctx.fill();
      } else if (isPhantom) {
        // F-4 Phantom iconic drooped anhedral tailplane
        ctx.fillStyle = flash ? '#ffffff' : p.wing;
        ctx.beginPath();
        ctx.moveTo(-14, 1);
        ctx.lineTo(-24, 7.5);
        ctx.lineTo(-20, 7.5);
        ctx.lineTo(-12, 2);
        ctx.closePath();
        ctx.fill();
      }

      // Grounded gear
      if (plane.grounded) {
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(6, 4);
        ctx.lineTo(7, 12);
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(7, 12, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Distinct Jet Fuselage
      ctx.fillStyle = flash ? '#ffffff' : p.body;
      ctx.beginPath();
      if (isSabre) {
        // F-86 Sabre blunt open nose air intake
        ctx.moveTo(-21, -3.5);
        ctx.lineTo(15, -4.8);
        ctx.lineTo(22, -3.2);
        ctx.lineTo(22, 3.2);
        ctx.lineTo(15, 4.8);
        ctx.lineTo(-21, 3.5);
      } else if (isMig) {
        // MiG-21 pencil-thin cylindrical fuselage + dorsal spine
        ctx.moveTo(-23, -3);
        ctx.lineTo(-10, -4.6);
        ctx.lineTo(20, -3.4);
        ctx.lineTo(22, 0);
        ctx.lineTo(20, 3.4);
        ctx.lineTo(-23, 3);
      } else {
        // F-4 Phantom drooped radar nose & bulky twin-engine rear
        ctx.moveTo(-21, -4.5);
        ctx.lineTo(12, -4.5);
        ctx.lineTo(26, 1.5);
        ctx.lineTo(14, 5.2);
        ctx.lineTo(-21, 4.5);
      }
      ctx.closePath();
      ctx.fill();

      // Sabre dark intake mouth vs MiG-21 pointed nose shock cone vs Phantom side cheek intake
      if (isSabre) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(20.5, -2.5, 2.5, 5);
      } else if (isMig) {
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.moveTo(21, -2.4);
        ctx.lineTo(27.5, 0);
        ctx.lineTo(21, 2.4);
        ctx.closePath();
        ctx.fill();
      } else if (isPhantom) {
        ctx.fillStyle = flash ? '#ffffff' : p.bodyDark;
        ctx.fillRect(-3, -3.5, 13, 7);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(9.5, -3.2, 2, 6.4);
      }

      // Stripe
      ctx.fillStyle = p.stripe;
      ctx.fillRect(-14, -1.0, 24, 2.0);

      // Wing (Delta for MiG-21 vs Swept for Sabre/Phantom)
      ctx.fillStyle = flash ? '#ffffff' : p.wing;
      ctx.beginPath();
      if (isMig) {
        ctx.moveTo(-16, 1);
        ctx.lineTo(7, 1);
        ctx.lineTo(-11, 9);
      } else if (isPhantom) {
        ctx.moveTo(-12, 1);
        ctx.lineTo(8, 1);
        ctx.lineTo(-3, 7.5);
        ctx.lineTo(-15, 7.5);
      } else {
        ctx.moveTo(-10, 0.5);
        ctx.lineTo(9, 0.5);
        ctx.lineTo(0, 6.8);
        ctx.lineTo(-13, 6.8);
      }
      ctx.closePath();
      ctx.fill();

      // Canopy (long tandem 2-seat on F-4 Phantom vs sleek single bubble on Sabre/MiG)
      ctx.fillStyle = 'rgba(186, 230, 253, 0.92)';
      ctx.beginPath();
      if (isPhantom) {
        ctx.ellipse(4, -3.6, 10.5, 3.6, 0.12, Math.PI, 0);
      } else if (isMig) {
        ctx.ellipse(5, -3.2, 6.5, 3.1, 0.05, Math.PI, 0);
      } else {
        ctx.ellipse(3, -4.4, 7.2, 3.8, 0.05, Math.PI, 0);
      }
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    drawWingman(ctx, w) {
      const pal = w.ownerIndex === 0 ? C.PALETTE.p1 : C.PALETTE.p2;
      ctx.save();
      ctx.translate(w.x, w.y);
      ctx.rotate(w.angle);
      if (Math.cos(w.angle) < 0) {
        ctx.scale(1, -1);
      }
      ctx.scale(0.76, 0.76);

      ctx.fillStyle = pal.body;
      ctx.fillRect(-14, -4, 28, 8);
      ctx.fillStyle = pal.wing;
      ctx.fillRect(-4, -12, 16, 4);
      ctx.fillStyle = pal.bodyDark;
      ctx.fillRect(-2, 3, 14, 3.5);
      ctx.fillStyle = '#f8fafc';
      const prop = 7 + Math.abs(Math.sin(w.propPhase)) * 6;
      ctx.fillRect(15, -prop, 2, prop * 2);
      ctx.restore();
    }

    drawBullet(ctx, b) {
      ctx.save();
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - b.vx * 0.022, b.y - b.vy * 0.022);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawFlakShell(ctx, shell) {
      ctx.save();
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(shell.x, shell.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    drawMortarShell(ctx, m) {
      ctx.save();
      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    drawSkyFlare(ctx, fl, time) {
      const pulse = 0.65 + Math.sin(time * 12 + fl.x) * 0.35;
      ctx.save();
      ctx.globalAlpha = Math.min(1, fl.life / 0.8) * pulse;
      const glow = ctx.createRadialGradient(fl.x, fl.y, 2, fl.x, fl.y, 24);
      glow.addColorStop(0, '#fef9c3');
      glow.addColorStop(0.45, 'rgba(250, 204, 21, 0.55)');
      glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawSupplyCrate(ctx, crate) {
      if (crate.landed && crate.groundTimer < 2.2 && Math.floor(crate.groundTimer * 8) % 2 === 0) {
        return;
      }

      ctx.save();
      ctx.translate(crate.x, crate.y);

      if (!crate.landed) {
        const sway = Math.sin(crate.age * 3.5) * 0.1;
        ctx.rotate(sway);

        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(0, -24, 15, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(0, -24, 15, Math.PI + 0.8, -0.8);
        ctx.lineTo(0, -24);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, -24, 15, Math.PI, 0);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.moveTo(-14, -24);
        ctx.lineTo(-9, -9);
        ctx.moveTo(14, -24);
        ctx.lineTo(9, -9);
        ctx.stroke();
      }

      ctx.fillStyle = '#1e293b';
      roundedRect(ctx, -13, -10, 26, 20, 4);
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      ctx.font = '900 13px "Inter", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', 0, 1);

      ctx.restore();
    }

    drawParachute(ctx, chute, showHint, time) {
      ctx.save();
      ctx.translate(chute.x, chute.y);

      if (chute.chuteOpen) {
        const sway = Math.sin(chute.age * 4) * 0.16;
        ctx.rotate(sway);

        ctx.fillStyle = chute.color;
        ctx.beginPath();
        ctx.arc(0, -14, 13, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-12, -14);
        ctx.lineTo(0, 2);
        ctx.moveTo(0, -14);
        ctx.lineTo(0, 2);
        ctx.moveTo(12, -14);
        ctx.lineTo(0, 2);
        ctx.stroke();

        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-2.5, 2, 5, 7);
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const tilt = Math.sin(chute.age * 10) * 0.35;
        ctx.rotate(tilt);

        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-6, -2);
        ctx.lineTo(6, -2);
        ctx.stroke();

        ctx.fillStyle = chute.color;
        ctx.fillRect(-3, -2, 6, 8);
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(0, -5, 3, 0, Math.PI * 2);
        ctx.fill();

        if (showHint) {
          ctx.rotate(-tilt);
          const alpha = 0.65 + Math.sin(time * 12) * 0.35;
          ctx.fillStyle = `rgba(254, 240, 138, ${alpha})`;
          ctx.font = '800 10px "Inter", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('FIRE: CHUTE', 0, -14);
        }
      }

      ctx.restore();
    }

    drawBalloon(ctx, b, time) {
      const bob = Math.sin(time * 2.1 + b.phase) * 5;
      ctx.save();
      ctx.translate(b.x, b.y + bob);

      // Ropes & wicker basket
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.85)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-8, 12);
      ctx.lineTo(-5, 24);
      ctx.moveTo(8, 12);
      ctx.lineTo(5, 24);
      ctx.stroke();

      ctx.fillStyle = '#92400e';
      roundedRect(ctx, -6, 24, 12, 8, 2);
      ctx.fill();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Tiny burner glow
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(0, 17, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Balloon envelope
      ctx.fillStyle = b.colors[0];
      ctx.beginPath();
      ctx.arc(0, -4, 19, Math.PI, 0);
      ctx.quadraticCurveTo(19, 8, 8, 14);
      ctx.lineTo(-8, 14);
      ctx.quadraticCurveTo(-19, 8, -19, -4);
      ctx.closePath();
      ctx.fill();

      // Center vertical stripe
      ctx.fillStyle = b.colors[1];
      ctx.beginPath();
      ctx.ellipse(0, -3, 7.5, 17, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crisp outline
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -4, 19, Math.PI, 0);
      ctx.quadraticCurveTo(19, 8, 8, 14);
      ctx.lineTo(-8, 14);
      ctx.quadraticCurveTo(-19, 8, -19, -4);
      ctx.closePath();
      ctx.stroke();

      ctx.restore();
    }
  }

  BIPLANES.EntityRenderer = EntityRenderer;
})(window);
