(function (global) {
  'use strict';

  const LEVELS = [
    {
      id: 1,
      name: 'First Anchor',
      difficulty: 'Easy',
      themeIndex: 0,
      maxRopes: 1,
      maxMistakes: null,
      objective: 'Attach your rope to the overhead anchor, swing across the chasm, and reach the green Goal Portal.',
      tips: 'Click an anchor (or press E) to attach. Use A/D to swing, and press Space or Right-Click to detach.',
      bounds: { minX: 0, minY: 0, maxX: 1050, maxY: 660 },
      spawn: { x: 150, y: 420 },
      goal: { x: 780, y: 400 },
      platforms: [
        { x: 40, y: 440, w: 280, h: 44 },
        { x: 580, y: 440, w: 320, h: 44 },
        { x: 0, y: 630, w: 1050, h: 40 },
      ],
      anchors: [
        { id: 'L1_A1', x: 450, y: 225, kind: 'fixed', label: 'ANCHOR' },
      ],
      crates: [],
      plates: [],
      hazards: [
        { x: 320, y: 606, w: 260, h: 24, kind: 'spikes' },
      ],
      hints: [
        { x: 180, y: 370, text: 'Move with [A] / [D]' },
        { x: 450, y: 175, text: 'Click Anchor or [E] to ATTACH' },
        { x: 450, y: 335, text: 'Swing with [A]/[D], press [SPACE] to DETACH' },
      ],
    },
  ];

  global.Tether = global.Tether || {};
  global.Tether.Levels = LEVELS;
})(window);
