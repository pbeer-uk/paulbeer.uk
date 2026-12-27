(function (global) {
  'use strict';

  const BIPLANES = (global.BIPLANES = global.BIPLANES || {});
  const C = BIPLANES.CONSTANTS;
  const { WorldRenderer, EntityRenderer, renderHelpers } = BIPLANES;

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.time = 0;
      this.world = new WorldRenderer();
      this.entities = new EntityRenderer();
    }

    render(state, dt) {
      this.time += dt;
      const ctx = this.ctx;
      ctx.save();

      if (state.shake > 0) {
        const mag = state.shake * 9;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      const map = BIPLANES.maps.current();
      const mapId = map.id;
      const weather = state.weather || {
        active: 'clear',
        windX: 0,
        lightningAlpha: 0,
        rain: [],
        windStreaks: [],
      };
      const sp = state.specials || state;

      this.world.drawSky(ctx, mapId, weather, this.time);
      this.world.drawDistantMountains(ctx, mapId);
      this.world.drawClouds(ctx, state.clouds, 'back', weather);

      if (mapId === 'alpine' && sp.searchlight && sp.searchlight.timer > 0) {
        this.world.drawSearchlightBeam(ctx, sp.searchlight);
      }

      this.world.drawTerrain(ctx, mapId, this.time);
      this.world.drawRunways(ctx, mapId, this.time);

      const sockDir1 = Math.abs(weather.windX) > 12 ? Math.sign(weather.windX) : 1;
      const sockDir2 = Math.abs(weather.windX) > 12 ? Math.sign(weather.windX) : -1;
      const sockStrength = Math.min(1.45, 0.8 + Math.abs(weather.windX) / 85);
      if (mapId !== 'carriers') {
        this.world.drawWindsock(ctx, map.leftRunway.end + 14, map.leftRunway.y, sockDir1, sockStrength, this.time);
        this.world.drawWindsock(ctx, map.rightRunway.start - 14, map.rightRunway.y, sockDir2, sockStrength, this.time);
      }

      if (mapId === 'valley') {
        this.world.drawBarn(ctx, sp.flak);
        if (sp.flak && sp.flak.timer > 0) {
          this.world.drawFlakCeiling(ctx, sp.flak);
        }
      } else if (mapId === 'carriers') {
        this.world.drawSeaBuoy(ctx, this.time);
      } else if (mapId === 'canyon') {
        this.world.drawCanyonArch(ctx);
        if (sp.ambush && sp.ambush.timer > 0) {
          this.world.drawOutlawMortars(ctx, sp.ambush);
        }
      } else if (mapId === 'alpine') {
        this.world.drawWatchtower(ctx, sp.searchlight);
      }

      for (const crate of sp.crates || []) {
        this.entities.drawSupplyCrate(ctx, crate);
      }

      for (const balloon of state.balloons || []) {
        this.entities.drawBalloon(ctx, balloon, this.time);
      }

      for (const chute of state.parachutes) {
        this.entities.drawParachute(ctx, chute, chute.playerIndex === 0 || state.mode === '2p', this.time);
      }

      for (const plane of state.planes) {
        if (plane.alive && mapId !== 'carriers') {
          this.entities.drawPlaneShadow(ctx, plane);
        }
      }
      for (const plane of state.planes) {
        if (plane.alive) {
          if (mapId === 'alpine') {
            this.entities.drawHeadlight(ctx, plane);
          }
          this.entities.drawPlane(ctx, plane, this.time);
        }
      }

      if (sp.wingman && sp.wingman.active) {
        this.entities.drawWingman(ctx, sp.wingman);
      }

      for (const b of state.bullets) {
        this.entities.drawBullet(ctx, b);
      }
      for (const shell of sp.flakShells || []) {
        this.entities.drawFlakShell(ctx, shell);
      }
      for (const m of sp.mortarShells || []) {
        this.entities.drawMortarShell(ctx, m);
      }
      for (const fl of sp.skyFlares || []) {
        this.entities.drawSkyFlare(ctx, fl, this.time);
      }

      this.world.drawClouds(ctx, state.clouds, 'front', weather);
      this.world.drawWeatherForeground(ctx, weather);

      this._drawParticles(ctx, state.particles);
      this._drawCallouts(ctx, state.callouts);
      if (state.announcement && state.announcement.life > 0) {
        this._drawAnnouncement(ctx, state.announcement);
      }
      this._drawRespawnHints(ctx, state.planes, state.parachutes, map, state.mode);

      ctx.restore();
    }

    _drawParticles(ctx, particles) {
      for (const pt of particles) {
        const alpha = Math.max(0, pt.life / pt.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (pt.grow ? 1 + (1 - alpha) * 1.4 : alpha * 0.7 + 0.3), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _drawCallouts(ctx, callouts) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = '900 20px "Inter", system-ui, sans-serif';
      for (const c of callouts) {
        const alpha = Math.min(1, c.life / 0.45);
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.strokeText(c.text, c.x, c.y);
        ctx.fillStyle = c.color;
        ctx.fillText(c.text, c.x, c.y);
      }
      ctx.restore();
    }

    _drawAnnouncement(ctx, ann) {
      const fadeIn = Math.min(1, (ann.maxLife - ann.life) / 0.18);
      const fadeOut = Math.min(1, ann.life / 0.45);
      const alpha = Math.min(fadeIn, fadeOut);

      ctx.save();
      ctx.globalAlpha = alpha;
      const cx = C.WIDTH / 2;
      const cy = 54;

      ctx.font = '900 17px "Inter", system-ui, sans-serif';
      const textWidth = ctx.measureText(ann.text).width;
      const boxW = Math.max(240, textWidth + 46);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      renderHelpers.roundedRect(ctx, cx - boxW / 2, cy - 20, boxW, 40, 12);
      ctx.fill();
      ctx.strokeStyle = ann.color;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.fillStyle = ann.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ann.text, cx, cy + 0.5);
      ctx.restore();
    }

    _drawRespawnHints(ctx, planes, parachutes, map, mode) {
      const runwayY = map ? map.leftRunway.y : C.LEFT_RUNWAY.y;
      for (const plane of planes) {
        if (plane.alive) continue;
        if (mode === 'training' && plane.playerIndex === 1) continue;
        const hasChute = parachutes.some((ch) => ch.playerIndex === plane.playerIndex && ch.alive);
        const x = plane.playerIndex === 0 ? 150 : C.WIDTH - 150;
        const y = runwayY - 48;
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.beginPath();
        ctx.roundRect(x - 82, y - 16, 164, 28, 8);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 12px "Inter", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          hasChute
            ? 'PILOT IN AIR!'
            : `SCRAMBLING ${Math.max(0.1, plane.respawnTimer).toFixed(1)}s`,
          x,
          y + 2
        );
        ctx.restore();
      }
    }
  }

  BIPLANES.Renderer = Renderer;
})(window);
