(function (global) {
  'use strict';

  const BIPLANES = (global.BIPLANES = global.BIPLANES || {});
  const C = BIPLANES.CONSTANTS;

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function smoothstep(a, b, x) {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function rectCircleCollide(cx, cy, r, left, top, right, bottom) {
    const closestX = clamp(cx, left, right);
    const closestY = clamp(cy, top, bottom);
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy <= r * r;
  }

  const MAPS = {
    valley: {
      id: 'valley',
      name: 'GREEN VALLEY',
      waterY: null,
      leftRunway: { start: 40, end: 235, y: 590 },
      rightRunway: { start: 965, end: 1160, y: 590 },
      special: { id: 'flak', label: 'BARN FLAK', badge: 'FLAK', color: '#a855f7', duration: 14 },

      getGroundY(x) {
        const wx = ((x % C.WIDTH) + C.WIDTH) % C.WIDTH;
        if (wx >= 40 && wx <= 235) return 590;
        if (wx >= 965 && wx <= 1160) return 590;
        if (wx >= 530 && wx <= 670) return 592;

        const wave =
          Math.sin((wx / C.WIDTH) * Math.PI * 4) * 14 +
          Math.cos((wx / C.WIDTH) * Math.PI * 2) * 8;
        const base = 594 + wave;

        if (wx > 235 && wx < 305) {
          const s = smoothstep(235, 305, wx);
          return 590 * (1 - s) + base * s;
        }
        if (wx < 40) {
          const s = smoothstep(0, 40, wx);
          return base * (1 - s) + 590 * s;
        }
        if (wx > 895 && wx < 965) {
          const s = smoothstep(895, 965, wx);
          return base * (1 - s) + 590 * s;
        }
        if (wx > 1160) {
          const s = smoothstep(1160, C.WIDTH, wx);
          return 590 * (1 - s) + base * s;
        }
        if (wx > 480 && wx < 530) {
          const s = smoothstep(480, 530, wx);
          return base * (1 - s) + 592 * s;
        }
        if (wx > 670 && wx < 720) {
          const s = smoothstep(670, 720, wx);
          return 592 * (1 - s) + base * s;
        }
        return base;
      },

      collidesWithObstacle(x, y, radius) {
        const b = C.BARN;
        const left = b.x - b.width / 2;
        const right = b.x + b.width / 2;
        const topWall = b.groundY - b.wallHeight;
        const peakY = topWall - b.roofHeight;

        if (x + radius < left - 6 || x - radius > right + 6 || y + radius < peakY || y - radius > b.groundY) {
          return null;
        }
        if (rectCircleCollide(x, y, radius, left, topWall, right, b.groundY)) {
          return 'barn';
        }
        if (y >= peakY - radius && y <= topWall + radius) {
          const roofT = clamp((y - peakY) / b.roofHeight, 0, 1);
          const halfSpan = (b.width / 2 + 5) * roofT;
          if (Math.abs(x - b.x) <= halfSpan + radius * 0.75) {
            return 'barn';
          }
        }
        return null;
      },

      getCrateStopY(x) {
        if (this.collidesWithObstacle(x, 536, 10)) {
          return 506;
        }
        return this.getGroundY(x) - 12;
      },
    },

    carriers: {
      id: 'carriers',
      name: 'AIRCRAFT CARRIERS',
      waterY: 616,
      leftRunway: { start: 38, end: 242, y: 576 },
      rightRunway: { start: 958, end: 1162, y: 576 },
      special: { id: 'wingman', label: 'CARRIER WINGMAN', badge: 'WING', color: '#38bdf8', duration: 14 },

      getGroundY(x) {
        const wx = ((x % C.WIDTH) + C.WIDTH) % C.WIDTH;
        if (wx >= 38 && wx <= 242) return 576;
        if (wx >= 958 && wx <= 1162) return 576;
        return 616;
      },

      isWaterAt(x) {
        const wx = ((x % C.WIDTH) + C.WIDTH) % C.WIDTH;
        return !(wx >= 34 && wx <= 246) && !(wx >= 954 && wx <= 1166);
      },

      collidesWithObstacle(x, y, radius) {
        // Low central marker buoy
        if (rectCircleCollide(x, y, radius, 588, 596, 612, 616)) {
          return 'buoy';
        }
        return null;
      },

      getCrateStopY(x) {
        return this.getGroundY(x) - 12;
      },
    },

    canyon: {
      id: 'canyon',
      name: 'RED CANYON',
      waterY: null,
      leftRunway: { start: 38, end: 238, y: 562 },
      rightRunway: { start: 962, end: 1162, y: 562 },
      special: { id: 'ambush', label: 'OUTLAW AMBUSH', badge: 'MORTAR', color: '#fb923c', duration: 14 },

      getGroundY(x) {
        const wx = ((x % C.WIDTH) + C.WIDTH) % C.WIDTH;
        if (wx >= 38 && wx <= 238) return 562;
        if (wx >= 962 && wx <= 1162) return 562;
        if (wx >= 500 && wx <= 700) return 622;

        const floorBase = 620 + Math.sin((wx / C.WIDTH) * Math.PI * 6) * 5;
        if (wx < 38) {
          const s = smoothstep(0, 38, wx);
          return floorBase * (1 - s) + 562 * s;
        }
        if (wx > 238 && wx < 310) {
          const s = smoothstep(238, 310, wx);
          return 562 * (1 - s) + floorBase * s;
        }
        if (wx > 890 && wx < 962) {
          const s = smoothstep(890, 962, wx);
          return floorBase * (1 - s) + 562 * s;
        }
        if (wx > 1162) {
          const s = smoothstep(1162, C.WIDTH, wx);
          return 562 * (1 - s) + floorBase * s;
        }
        return floorBase;
      },

      collidesWithObstacle(x, y, radius) {
        // Central Red Canyon Stone Arch: left pillar, right pillar, and top span (open gap underneath!)
        if (
          rectCircleCollide(x, y, radius, 530, 492, 556, 624) ||
          rectCircleCollide(x, y, radius, 644, 492, 670, 624) ||
          rectCircleCollide(x, y, radius, 524, 456, 676, 492)
        ) {
          return 'arch';
        }
        return null;
      },

      getCrateStopY(x) {
        if (x >= 522 && x <= 678) {
          return 444; // land atop the stone arch
        }
        return this.getGroundY(x) - 12;
      },
    },

    alpine: {
      id: 'alpine',
      name: 'ALPINE NIGHT',
      waterY: null,
      leftRunway: { start: 40, end: 235, y: 586 },
      rightRunway: { start: 965, end: 1160, y: 586 },
      special: { id: 'searchlight', label: 'SEARCHLIGHT', badge: 'LIGHT', color: '#facc15', duration: 14 },

      getGroundY(x) {
        const wx = ((x % C.WIDTH) + C.WIDTH) % C.WIDTH;
        if (wx >= 40 && wx <= 235) return 586;
        if (wx >= 965 && wx <= 1160) return 586;
        if (wx >= 550 && wx <= 650) return 590;

        const ridge =
          592 +
          Math.sin((wx / C.WIDTH) * Math.PI * 5) * 16 -
          Math.abs(Math.cos((wx / C.WIDTH) * Math.PI * 3)) * 12;

        if (wx < 40) {
          const s = smoothstep(0, 40, wx);
          return ridge * (1 - s) + 586 * s;
        }
        if (wx > 235 && wx < 310) {
          const s = smoothstep(235, 310, wx);
          return 586 * (1 - s) + ridge * s;
        }
        if (wx > 890 && wx < 965) {
          const s = smoothstep(890, 965, wx);
          return ridge * (1 - s) + 586 * s;
        }
        if (wx > 1160) {
          const s = smoothstep(1160, C.WIDTH, wx);
          return 586 * (1 - s) + ridge * s;
        }
        if (wx > 505 && wx < 550) {
          const s = smoothstep(505, 550, wx);
          return ridge * (1 - s) + 590 * s;
        }
        if (wx > 650 && wx < 695) {
          const s = smoothstep(650, 695, wx);
          return 590 * (1 - s) + ridge * s;
        }
        return ridge;
      },

      collidesWithObstacle(x, y, radius) {
        // Watchtower body + upper cab
        if (
          rectCircleCollide(x, y, radius, 584, 526, 616, 592) ||
          rectCircleCollide(x, y, radius, 578, 502, 622, 528)
        ) {
          return 'tower';
        }
        return null;
      },

      getCrateStopY(x) {
        if (x >= 574 && x <= 626) {
          return 490;
        }
        return this.getGroundY(x) - 12;
      },
    },
  };

  let activeMapId = 'valley';

  BIPLANES.maps = {
    ALL: MAPS,
    setCurrent(id) {
      activeMapId = MAPS[id] ? id : 'valley';
    },
    current() {
      return MAPS[activeMapId];
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
