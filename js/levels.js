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
    {
      id: 2,
      name: 'Length Control',
      difficulty: 'Easy+',
      themeIndex: 1,
      maxRopes: 1,
      maxMistakes: null,
      objective: 'Lengthen your rope to duck under the hanging wall, then shorten it to climb onto the high ledge.',
      tips: 'Hold [S] / Down (or scroll down) to lengthen rope. Hold [W] / Up (or scroll up) to reel in.',
      bounds: { minX: 0, minY: 0, maxX: 1240, maxY: 680 },
      spawn: { x: 140, y: 240 },
      goal: { x: 1060, y: 230 },
      platforms: [
        { x: 40, y: 260, w: 220, h: 36 },
        { x: 360, y: 0, w: 40, h: 340 },
        { x: 460, y: 470, w: 210, h: 36 },
        { x: 880, y: 270, w: 300, h: 36 },
        { x: 880, y: 306, w: 40, h: 330 },
        { x: 0, y: 640, w: 1240, h: 40 },
      ],
      anchors: [
        { id: 'L2_A1', x: 380, y: 120, kind: 'fixed', label: 'A1' },
        { id: 'L2_A2', x: 770, y: 180, kind: 'fixed', label: 'A2' },
      ],
      crates: [],
      plates: [],
      hazards: [
        { x: 20, y: 616, w: 860, h: 24, kind: 'spikes' },
      ],
      hints: [
        { x: 380, y: 425, text: 'Hold [S] to LENGTHEN & clear under the wall' },
        { x: 770, y: 350, text: 'Hold [W] to REEL UP onto the high ledge' },
      ],
    },
  ];

  global.Tether = global.Tether || {};
  global.Tether.Levels = LEVELS;
})(window);
