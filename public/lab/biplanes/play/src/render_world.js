(function (global) {
  'use strict';

  const BIPLANES = (global.BIPLANES = global.BIPLANES || {});
  const C = BIPLANES.CONSTANTS;
  const { getGroundY } = BIPLANES.terrain;

  function roundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  class WorldRenderer {
    drawSky(ctx, mapId, weather, time) {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, C.HEIGHT);
      if (mapId === 'canyon') {
        skyGrad.addColorStop(0, '#4c1d95');
        skyGrad.addColorStop(0.38, '#c2410c');
        skyGrad.addColorStop(0.78, '#fb923c');
        skyGrad.addColorStop(1, '#fde68a');
      } else if (mapId === 'alpine') {
        skyGrad.addColorStop(0, '#070b1a');
        skyGrad.addColorStop(0.55, '#0f172a');
        skyGrad.addColorStop(1, '#1e3a5f');
      } else if (mapId === 'carriers') {
        skyGrad.addColorStop(0, '#0284c7');
        skyGrad.addColorStop(0.5, '#38bdf8');
        skyGrad.addColorStop(0.88, '#bae6fd');
        skyGrad.addColorStop(1, '#e0f2fe');
      } else {
        skyGrad.addColorStop(0, '#1d4ed8');
        skyGrad.addColorStop(0.45, '#38bdf8');
        skyGrad.addColorStop(0.82, '#bae6fd');
        skyGrad.addColorStop(1, '#fef3c7');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, C.WIDTH, C.HEIGHT);

      if (mapId === 'alpine') {
        ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
        for (let i = 0; i < 42; i++) {
          const sx = (i * 197 + 43) % C.WIDTH;
          const sy = (i * 113 + 29) % 340;
          const r = (i % 3 === 0 ? 1.7 : 1.0) * (0.7 + 0.3 * Math.sin(time * 2.5 + i));
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.arc(960, 110, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0c1326';
        ctx.beginPath();
        ctx.arc(971, 102, 24, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const sunX = mapId === 'canyon' ? 860 : 940;
        const sunY = mapId === 'canyon' ? 285 : 125;
        const sunGlow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 190);
        sunGlow.addColorStop(0, 'rgba(254, 249, 195, 0.95)');
        sunGlow.addColorStop(0.25, 'rgba(253, 224, 71, 0.35)');
        sunGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = sunGlow;
        ctx.beginPath();
        ctx.arc(sunX, sunY, 190, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.arc(sunX, sunY, mapId === 'canyon' ? 42 : 34, 0, Math.PI * 2);
        ctx.fill();
      }

      if (weather.active === 'storm') {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
        ctx.fillRect(0, 0, C.WIDTH, C.HEIGHT);
      }
      if (weather.lightningAlpha > 0) {
        ctx.fillStyle = `rgba(248, 250, 252, ${weather.lightningAlpha * 0.48})`;
        ctx.fillRect(0, 0, C.WIDTH, C.HEIGHT);
      }
    }

    drawDistantMountains(ctx, mapId) {
      if (mapId === 'carriers') {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
        ctx.beginPath();
        ctx.moveTo(410, 616);
        ctx.lineTo(470, 588);
        ctx.lineTo(540, 594);
        ctx.lineTo(615, 582);
        ctx.lineTo(680, 616);
        ctx.closePath();
        ctx.fill();
        return;
      }

      if (mapId === 'canyon') {
        ctx.fillStyle = 'rgba(124, 45, 18, 0.36)';
        ctx.beginPath();
        ctx.moveTo(0, C.HEIGHT);
        const mesaPts = [
          [0, 490], [80, 490], [110, 430], [250, 430], [285, 515],
          [420, 515], [450, 445], [560, 445], [600, 520], [740, 520],
          [780, 420], [930, 420], [970, 505], [1110, 465], [1200, 465],
        ];
        for (const [x, y] of mesaPts) ctx.lineTo(x, y);
        ctx.lineTo(C.WIDTH, C.HEIGHT);
        ctx.closePath();
        ctx.fill();
        return;
      }

      if (mapId === 'alpine') {
        ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
        ctx.beginPath();
        ctx.moveTo(0, C.HEIGHT);
        const peaks = [
          [0, 510], [130, 390], [250, 480], [390, 355], [530, 470],
          [680, 370], [820, 465], [970, 345], [1110, 460], [1200, 495],
        ];
        for (const [x, y] of peaks) ctx.lineTo(x, y);
        ctx.lineTo(C.WIDTH, C.HEIGHT);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(226, 232, 240, 0.32)';
        const caps = [
          [130, 390, 40], [390, 355, 52], [680, 370, 46], [970, 345, 55],
        ];
        for (const [px, py, w] of caps) {
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px - w * 0.6, py + w * 0.55);
          ctx.lineTo(px - w * 0.15, py + w * 0.42);
          ctx.lineTo(px + w * 0.2, py + w * 0.58);
          ctx.lineTo(px + w * 0.6, py + w * 0.5);
          ctx.closePath();
          ctx.fill();
        }
        return;
      }

      ctx.fillStyle = 'rgba(71, 85, 105, 0.28)';
      ctx.beginPath();
      ctx.moveTo(0, C.HEIGHT);
      const farPts = [
        [0, 520], [140, 445], [270, 495], [430, 415],
        [590, 490], [750, 425], [920, 480], [1080, 435], [1200, 495],
      ];
      for (const [x, y] of farPts) ctx.lineTo(x, y);
      ctx.lineTo(C.WIDTH, C.HEIGHT);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(22, 101, 52, 0.26)';
      ctx.beginPath();
      ctx.moveTo(0, C.HEIGHT);
      for (let x = 0; x <= C.WIDTH; x += 30) {
        const y = 538 + Math.sin(x * 0.007) * 22 + Math.cos(x * 0.015) * 10;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(C.WIDTH, C.HEIGHT);
      ctx.closePath();
      ctx.fill();
    }

    drawClouds(ctx, clouds, layer, weather) {
      const isStorm = weather && weather.active === 'storm';
      for (const c of clouds) {
        if (c.layer !== layer) continue;
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.scale(c.scale, c.scale);
        ctx.globalAlpha = layer === 'front' ? 0.72 : 0.62;

        ctx.fillStyle = isStorm ? '#475569' : '#cbd5e1';
        this._cloudPath(ctx, 0, 7);
        ctx.fill();

        ctx.fillStyle = isStorm ? '#64748b' : '#ffffff';
        this._cloudPath(ctx, 0, 0);
        ctx.fill();

        ctx.restore();
      }
    }

    _cloudPath(ctx, ox, oy) {
      ctx.beginPath();
      ctx.arc(ox - 34, oy + 6, 22, 0, Math.PI * 2);
      ctx.arc(ox - 10, oy - 8, 28, 0, Math.PI * 2);
      ctx.arc(ox + 22, oy - 3, 24, 0, Math.PI * 2);
      ctx.arc(ox + 44, oy + 9, 18, 0, Math.PI * 2);
      ctx.arc(ox + 6, oy + 12, 22, 0, Math.PI * 2);
    }

    drawTerrain(ctx, mapId, time) {
      if (mapId === 'carriers') {
        const seaGrad = ctx.createLinearGradient(0, 610, 0, C.HEIGHT);
        seaGrad.addColorStop(0, '#0284c7');
        seaGrad.addColorStop(0.35, '#0369a1');
        seaGrad.addColorStop(1, '#0c4a6e');

        ctx.fillStyle = seaGrad;
        ctx.beginPath();
        ctx.moveTo(0, C.HEIGHT);
        for (let x = 0; x <= C.WIDTH; x += 12) {
          const waveY = 616 + Math.sin(x * 0.03 + time * 3.2) * 3.5;
          ctx.lineTo(x, waveY);
        }
        ctx.lineTo(C.WIDTH, C.HEIGHT);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(224, 242, 254, 0.75)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let x = 0; x <= C.WIDTH; x += 12) {
          const waveY = 616 + Math.sin(x * 0.03 + time * 3.2) * 3.5;
          if (x === 0) ctx.moveTo(x, waveY);
          else ctx.lineTo(x, waveY);
        }
        ctx.stroke();
        return;
      }

      const grad = ctx.createLinearGradient(0, 550, 0, C.HEIGHT);
      let rimColor = '#86efac';
      if (mapId === 'canyon') {
        grad.addColorStop(0, '#ea580c');
        grad.addColorStop(0.35, '#9a3412');
        grad.addColorStop(1, '#431407');
        rimColor = '#fdba74';
      } else if (mapId === 'alpine') {
        grad.addColorStop(0, '#e2e8f0');
        grad.addColorStop(0.28, '#94a3b8');
        grad.addColorStop(1, '#334155');
        rimColor = '#f8fafc';
      } else {
        grad.addColorStop(0, '#22c55e');
        grad.addColorStop(0.3, '#16a34a');
        grad.addColorStop(1, '#14532d');
      }

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, C.HEIGHT);
      for (let x = 0; x <= C.WIDTH; x += 8) {
        ctx.lineTo(x, getGroundY(x));
      }
      ctx.lineTo(C.WIDTH, C.HEIGHT);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = rimColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x <= C.WIDTH; x += 8) {
        const y = getGroundY(x);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    drawRunways(ctx, mapId, time) {
      const map = BIPLANES.maps.current();
      const strips = [map.leftRunway, map.rightRunway];

      if (mapId === 'carriers') {
        strips.forEach((r, idx) => {
          const w = r.end - r.start;
          const bob = Math.sin(time * 2.2 + idx * 1.4) * 1.6;
          ctx.save();
          ctx.translate(0, bob);

          const towerX = idx === 0 ? r.start + 18 : r.end - 52;
          ctx.fillStyle = '#475569';
          ctx.fillRect(towerX, r.y - 26, 34, 24);
          ctx.fillStyle = '#334155';
          ctx.fillRect(towerX + 6, r.y - 36, 18, 10);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(towerX + 6, r.y - 20, 22, 4);

          ctx.fillStyle = '#334155';
          ctx.beginPath();
          ctx.moveTo(r.start - 10, r.y + 4);
          ctx.lineTo(r.end + 10, r.y + 4);
          ctx.lineTo(r.end - 6, r.y + 44);
          ctx.lineTo(r.start + 6, r.y + 44);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#1e293b';
          ctx.fillRect(r.start - 6, r.y - 3, w + 12, 9);
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(r.start - 6, r.y - 3, w + 12, 1.5);
          ctx.fillStyle = '#f8fafc';
          for (let x = r.start + 10; x < r.end - 16; x += 22) {
            ctx.fillRect(x, r.y + 0.5, 11, 2);
          }
          ctx.restore();
        });
        return;
      }

      for (const r of strips) {
        const w = r.end - r.start;
        ctx.fillStyle = mapId === 'canyon' ? '#57534e' : '#334155';
        ctx.fillRect(r.start, r.y - 3, w, 9);

        ctx.fillStyle = mapId === 'canyon' ? '#d6d3d1' : '#94a3b8';
        ctx.fillRect(r.start, r.y - 3, w, 1.5);

        ctx.fillStyle = '#f8fafc';
        for (let x = r.start + 12; x < r.end - 18; x += 22) {
          ctx.fillRect(x, r.y + 0.5, 11, 2);
        }

        if (mapId === 'alpine') {
          ctx.fillStyle = '#38bdf8';
          for (let x = r.start + 6; x <= r.end - 6; x += 38) {
            ctx.beginPath();
            ctx.arc(x, r.y - 4, 2.3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    drawWindsock(ctx, x, groundY, dir, strength, time) {
      ctx.save();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x, groundY);
      ctx.lineTo(x, groundY - 32);
      ctx.stroke();

      const wave = Math.sin(time * (5 * strength) + x) * (2.5 * strength);
      const len = 18 * strength;
      ctx.beginPath();
      ctx.moveTo(x, groundY - 30);
      ctx.lineTo(x + dir * len, groundY - 26 + wave);
      ctx.lineTo(x + dir * len, groundY - 20 + wave);
      ctx.lineTo(x, groundY - 22);
      ctx.closePath();
      ctx.fillStyle = '#f97316';
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + (dir > 0 ? 5 : -10), groundY - 27 + wave * 0.4, 5, 5);
      ctx.restore();
    }

    drawBarn(ctx, flak) {
      const b = C.BARN;
      const left = b.x - b.width / 2;
      const right = b.x + b.width / 2;
      const wallTop = b.groundY - b.wallHeight;
      const peakY = wallTop - b.roofHeight;

      ctx.save();

      if (flak && flak.timer > 0) {
        const ownerColor = flak.ownerIndex === 0 ? '#ef4444' : '#3b82f6';
        const turretY = peakY + 4;

        ctx.save();
        ctx.translate(b.x, turretY);
        ctx.save();
        ctx.rotate(flak.angle);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, -3.5, 28, 7);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(22, -4.5, 7, 9);
        if (flak.muzzleFlash > 0) {
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(33, 0, 7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.arc(0, 2, 13, Math.PI, 0);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = ownerColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 2, 10, Math.PI + 0.3, -0.3);
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(left, wallTop, b.width, b.wallHeight);

      ctx.strokeStyle = 'rgba(0, 0, 0, 0.16)';
      ctx.lineWidth = 1;
      for (let px = left + 10; px < right; px += 10) {
        ctx.beginPath();
        ctx.moveTo(px, wallTop);
        ctx.lineTo(px, b.groundY);
        ctx.stroke();
      }

      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(left - 7, wallTop + 2);
      ctx.lineTo(b.x, peakY);
      ctx.lineTo(right + 7, wallTop + 2);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(left - 7, wallTop + 2);
      ctx.lineTo(b.x, peakY);
      ctx.lineTo(right + 7, wallTop + 2);
      ctx.stroke();

      const doorW = 34;
      const doorH = 30;
      const doorX = b.x - doorW / 2;
      const doorY = b.groundY - doorH;
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(doorX, doorY, doorW, doorH);
      ctx.strokeStyle = '#fef2f2';
      ctx.lineWidth = 2;
      ctx.strokeRect(doorX, doorY, doorW, doorH);
      ctx.beginPath();
      ctx.moveTo(doorX, doorY);
      ctx.lineTo(doorX + doorW, doorY + doorH);
      ctx.moveTo(doorX + doorW, doorY);
      ctx.lineTo(doorX, doorY + doorH);
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      ctx.fillRect(b.x - 7, wallTop - 13, 14, 11);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(b.x - 7, wallTop - 13, 14, 11);

      ctx.restore();
    }

    drawFlakCeiling(ctx, flak) {
      const color = flak.ownerIndex === 0 ? 'rgba(239, 68, 68, 0.35)' : 'rgba(59, 130, 246, 0.35)';
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.moveTo(0, C.FLAK_ALTITUDE_Y);
      ctx.lineTo(C.WIDTH, C.FLAK_ALTITUDE_Y);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = flak.ownerIndex === 0 ? 'rgba(252, 165, 165, 0.85)' : 'rgba(147, 197, 253, 0.85)';
      ctx.font = '700 10px "Inter", system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`BARN FLAK ZONE (${flak.timer.toFixed(0)}s)`, C.WIDTH - 14, C.FLAK_ALTITUDE_Y - 6);
      ctx.restore();
    }

    drawSeaBuoy(ctx, time) {
      const bob = Math.sin(time * 3) * 2;
      ctx.save();
      ctx.translate(600, 614 + bob);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-10, -14, 20, 14);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-6, -18, 12, 4);
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, -21, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawCanyonArch(ctx) {
      ctx.save();
      ctx.fillStyle = 'rgba(67, 20, 7, 0.25)';
      ctx.fillRect(556, 492, 88, 130);

      ctx.fillStyle = '#9a3412';
      ctx.fillRect(530, 492, 26, 132);
      ctx.fillRect(644, 492, 26, 132);
      ctx.beginPath();
      ctx.moveTo(524, 492);
      ctx.lineTo(532, 456);
      ctx.lineTo(668, 456);
      ctx.lineTo(676, 492);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#c2410c';
      ctx.fillRect(534, 464, 132, 10);
      ctx.fillStyle = '#fdba74';
      ctx.fillRect(532, 456, 136, 4);
      ctx.restore();
    }

    drawWatchtower(ctx, searchlight) {
      ctx.save();
      ctx.fillStyle = '#475569';
      ctx.fillRect(584, 526, 32, 66);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(578, 502, 44, 26);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.strokeRect(578, 502, 44, 26);

      const active = searchlight && searchlight.timer > 0;
      ctx.fillStyle = active ? '#fde047' : '#fbbf24';
      ctx.fillRect(585, 509, 30, 10);
      ctx.restore();
    }

    drawSearchlightBeam(ctx, searchlight) {
      ctx.save();
      ctx.translate(600, 506);
      ctx.rotate(searchlight.beamAngle);
      const grad = ctx.createLinearGradient(0, 0, 760, 0);
      grad.addColorStop(0, 'rgba(254, 240, 138, 0.48)');
      grad.addColorStop(0.6, 'rgba(254, 240, 138, 0.14)');
      grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(760, -95);
      ctx.lineTo(760, 95);
      ctx.lineTo(0, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    drawOutlawMortars(ctx, ambush) {
      const color = ambush.ownerIndex === 0 ? '#ef4444' : '#3b82f6';
      const spots = [
        { x: 234, y: 554, angle: ambush.leftAngle },
        { x: 966, y: 554, angle: ambush.rightAngle },
      ];
      for (const s of spots) {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.save();
        ctx.rotate(s.angle);
        ctx.fillStyle = '#334155';
        ctx.fillRect(0, -3.5, 20, 7);
        ctx.restore();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(0, 2, 8, Math.PI, 0);
        ctx.fill();
        ctx.restore();
      }
    }

    drawWeatherForeground(ctx, weather) {
      if (weather.active === 'fog') {
        const fogGrad = ctx.createLinearGradient(0, 390, 0, C.HEIGHT);
        fogGrad.addColorStop(0, 'rgba(226, 232, 240, 0)');
        fogGrad.addColorStop(0.32, 'rgba(226, 232, 240, 0.42)');
        fogGrad.addColorStop(0.7, 'rgba(241, 245, 249, 0.58)');
        fogGrad.addColorStop(1, 'rgba(203, 213, 225, 0.45)');
        ctx.fillStyle = fogGrad;
        ctx.fillRect(0, 390, C.WIDTH, C.HEIGHT - 390);
      }

      if (weather.active === 'storm') {
        ctx.save();
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.42)';
        ctx.lineWidth = 1.4;
        for (const d of weather.rain) {
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x + (weather.windX * 0.04 - 4), d.y + d.len);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (weather.active === 'windy' || Math.abs(weather.windX) > 20) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
        ctx.lineWidth = 1.5;
        for (const st of weather.windStreaks) {
          ctx.beginPath();
          ctx.moveTo(st.x, st.y);
          ctx.lineTo(st.x + st.len, st.y);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  BIPLANES.renderHelpers = { roundedRect };
  BIPLANES.WorldRenderer = WorldRenderer;
})(window);
