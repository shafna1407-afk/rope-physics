(function (global) {
  'use strict';

  const Config = {
    FIXED_DT: 1 / 60,
    SUBSTEPS: 5,
    CONSTRAINT_ITERS: 14,

    GRAVITY: 980, // px/s^2
    AIR_DAMPING: 0.996,
    GROUND_FRICTION: 0.84,

    PLAYER: {
      RADIUS: 16,
      MASS: 1.0,
      GROUND_ACCEL: 1550,
      MAX_GROUND_SPEED: 260,
      SWING_PUMP_ACCEL: 560,
      MAX_AIR_SPEED: 680,
      JUMP_SPEED: 250,
      BOUNCE: 0.12,
    },

    ROPE: {
      ATTACH_RANGE: 320,
      MIN_LENGTH: 42,
      MAX_LENGTH: 400,
      REEL_SPEED: 195,
      SEGMENTS: 12,
      BREAK_STRETCH_RATIO: 0.42, // snap if stretched 42% past restLength under sustained load
      BREAK_TIME: 0.35, // seconds at critical overstretch before breaking
      STRETCH_HIGH_RATIO: 0.14,
      DEFAULT_SLACK_OFFSET: 6,
    },

    THEMES: [
      {
        name: 'Dawn Lab',
        bgTop: '#0b1324',
        bgBottom: '#162544',
        grid: 'rgba(56, 189, 248, 0.06)',
        platform: '#233554',
        platformTop: '#38bdf8',
        hazard: '#ef4444',
        accent: '#38bdf8',
      },
      {
        name: 'Copper Foundry',
        bgTop: '#16101c',
        bgBottom: '#2b1b2d',
        grid: 'rgba(245, 158, 11, 0.06)',
        platform: '#3b2634',
        platformTop: '#f59e0b',
        hazard: '#fb7185',
        accent: '#fbbf24',
      },
      {
        name: 'Sky Gorge',
        bgTop: '#081b26',
        bgBottom: '#123647',
        grid: 'rgba(45, 212, 191, 0.06)',
        platform: '#1b3e4f',
        platformTop: '#2dd4bf',
        hazard: '#f43f5e',
        accent: '#2dd4bf',
      },
      {
        name: 'Clockwork Transit',
        bgTop: '#121528',
        bgBottom: '#23284a',
        grid: 'rgba(129, 140, 248, 0.07)',
        platform: '#2a3058',
        platformTop: '#818cf8',
        hazard: '#ef4444',
        accent: '#a5b4fc',
      },
      {
        name: 'Heavy Quarry',
        bgTop: '#171412',
        bgBottom: '#2c231c',
        grid: 'rgba(251, 146, 60, 0.06)',
        platform: '#3e3026',
        platformTop: '#fb923c',
        hazard: '#ef4444',
        accent: '#fb923c',
      },
      {
        name: 'Twin-Tether Vault',
        bgTop: '#0d1821',
        bgBottom: '#172b3a',
        grid: 'rgba(52, 211, 153, 0.06)',
        platform: '#1f3646',
        platformTop: '#34d399',
        hazard: '#f43f5e',
        accent: '#34d399',
      },
      {
        name: 'Obsidian Core',
        bgTop: '#120812',
        bgBottom: '#240f26',
        grid: 'rgba(244, 63, 94, 0.07)',
        platform: '#321836',
        platformTop: '#e879f9',
        hazard: '#ff2e55',
        accent: '#e879f9',
      },
    ],
  };

  global.Tether = global.Tether || {};
  global.Tether.Config = Config;
})(window);
