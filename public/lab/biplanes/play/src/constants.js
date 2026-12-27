(function (global) {
  'use strict';

  const BIPLANES = (global.BIPLANES = global.BIPLANES || {});

  BIPLANES.CONSTANTS = {
    WIDTH: 1200,
    HEIGHT: 680,
    CEILING_Y: 34,

    // Runways & terrain
    LEFT_RUNWAY: { start: 40, end: 235, y: 590 },
    RIGHT_RUNWAY: { start: 965, end: 1160, y: 590 },
    BARN: {
      x: 600,
      width: 90,
      wallHeight: 46,
      roofHeight: 32,
      groundY: 592,
    },

    // Plane physics
    PLANE_RADIUS: 15,
    MAX_HP: 3,
    TURN_RATE: 3.55, // rad/s
    THRUST_SPEED: 385,
    CRUISE_SPEED: 255,
    BRAKE_SPEED: 145,
    MIN_SPEED: 95,
    MAX_SPEED: 470,
    TAKEOFF_SPEED: 155,
    GRAVITY_ENERGY: 170,
    STALL_SPEED: 150,

    // Weapons
    FIRE_COOLDOWN: 0.145,
    BULLET_SPEED: 680,
    BULLET_TTL: 1.25,
    BULLET_RADIUS: 3.4,

    // Match
    RESPAWN_DELAY: 1.85,
    SPAWN_SHIELD_TIME: 1.5,

    // Parachuting & free-fall
    PILOT_RADIUS: 11,
    FREEFALL_GRAVITY: 250,
    FREEFALL_MAX_VY: 255,
    FREEFALL_STEER_SPEED: 100,
    CHUTE_FALL_SPEED: 68,
    CHUTE_STEER_SPEED: 85,
    CHUTE_SAFE_BONUS: 0.55,

    // Power-ups & Barn Flak
    POWERUP_SPAWN_MIN: 10,
    POWERUP_SPAWN_MAX: 14,
    POWERUP_MAX_ACTIVE: 2,
    POWERUP_GROUND_TTL: 8.5,
    FLAK_ALTITUDE_Y: 375,
    FLAK_COOLDOWN: 0.68,
    FLAK_SHELL_SPEED: 540,
    FLAK_BLAST_RADIUS: 34,
    POWERUP_TYPES: {
      repair: { id: 'repair', label: 'REPAIR', badge: '+HP', color: '#22c55e', duration: 0 },
      spread: { id: 'spread', label: 'SPREAD', badge: '3X', color: '#f59e0b', duration: 9 },
      rapid: { id: 'rapid', label: 'RAPID', badge: 'FAST', color: '#f97316', duration: 8 },
      shield: { id: 'shield', label: 'SHIELD', badge: 'SHLD', color: '#06b6d4', duration: 10 },
      special: { id: 'special', label: 'MAP SPECIAL', badge: 'SPEC', color: '#a855f7', duration: 14 },
      weather: { id: 'weather', label: 'WEATHER SHIFT', badge: 'WTHR', color: '#ec4899', duration: 0 },
    },

    WEATHER_META: {
      clear: { id: 'clear', label: 'CLEAR', pill: '☀ CLEAR' },
      windy: { id: 'windy', label: 'GALE WINDS', pill: '💨 WINDY' },
      storm: { id: 'storm', label: 'THUNDERSTORM', pill: '⛈ STORM' },
      fog: { id: 'fog', label: 'LOW FOG', pill: '🌫 FOG' },
    },

    // Training mode hot air balloons
    BALLOON_RADIUS: 22,
    BALLOON_MAX_ACTIVE: 4,
    BALLOON_COLORS: [
      ['#ef4444', '#fef08a'],
      ['#3b82f6', '#e0f2fe'],
      ['#10b981', '#d1fae5'],
      ['#a855f7', '#f3e8ff'],
      ['#f97316', '#ffedd5'],
    ],

    // AI tuning presets
    AI_PRESETS: {
      beginner: {
        label: 'BEGINNER AI',
        turnMultiplier: 0.52,
        aimTolerance: 0.42,
        fireRange: 340,
        fireCooldownMult: 3.2,
        leadFactor: 0.08,
        aggression: 0.42,
      },
      cadet: {
        label: 'CADET AI',
        turnMultiplier: 0.72,
        aimTolerance: 0.34,
        fireRange: 440,
        fireCooldownMult: 1.9,
        leadFactor: 0.35,
        aggression: 0.65,
      },
      ace: {
        label: 'ACE AI',
        turnMultiplier: 0.92,
        aimTolerance: 0.22,
        fireRange: 560,
        fireCooldownMult: 1.0,
        leadFactor: 0.75,
        aggression: 0.85,
      },
      baron: {
        label: 'BARON AI',
        turnMultiplier: 1.0,
        aimTolerance: 0.15,
        fireRange: 640,
        fireCooldownMult: 1.0,
        leadFactor: 1.0,
        aggression: 1.0,
      },
    },

    PALETTE: {
      p1: {
        body: '#dc2626',
        bodyDark: '#991b1b',
        wing: '#ef4444',
        stripe: '#fef3c7',
        scarf: '#fde047',
        bullet: '#fef08a',
      },
      p2: {
        body: '#2563eb',
        bodyDark: '#1e40af',
        wing: '#3b82f6',
        stripe: '#e0f2fe',
        scarf: '#38bdf8',
        bullet: '#bae6fd',
      },
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
