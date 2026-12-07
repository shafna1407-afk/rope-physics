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
    {
      id: 3,
      name: 'Swing & Momentum',
      difficulty: 'Medium',
      themeIndex: 2,
      maxRopes: 1,
      maxMistakes: null,
      objective: 'Build pendulum momentum and time your release through each obstacle window to chain anchors to the goal.',
      tips: 'Pump [A]/[D] while swinging. Release [SPACE] on the upswing and immediately click (or press E) on the next anchor!',
      bounds: { minX: 0, minY: 0, maxX: 1640, maxY: 720 },
      spawn: { x: 140, y: 380 },
      goal: { x: 1480, y: 330 },
      platforms: [
        { x: 40, y: 400, w: 200, h: 36 },
        { x: 540, y: 0, w: 52, h: 205 },
        { x: 540, y: 430, w: 52, h: 250 },
        { x: 995, y: 0, w: 52, h: 235 },
        { x: 995, y: 445, w: 52, h: 235 },
        { x: 1350, y: 370, w: 230, h: 36 },
        { x: 0, y: 680, w: 1640, h: 40 },
      ],
      anchors: [
        { id: 'L3_A1', x: 380, y: 175, kind: 'fixed', label: 'A1' },
        { id: 'L3_A2', x: 830, y: 165, kind: 'fixed', label: 'A2' },
        { id: 'L3_A3', x: 1210, y: 185, kind: 'fixed', label: 'A3' },
      ],
      crates: [],
      plates: [],
      hazards: [
        { x: 240, y: 656, w: 1110, h: 24, kind: 'spikes' },
        { x: 540, y: 414, w: 52, h: 16, kind: 'spikes' },
        { x: 995, y: 429, w: 52, h: 16, kind: 'spikes' },
      ],
      hints: [
        { x: 380, y: 125, text: 'Swing & detach on the upswing to clear the gap!' },
        { x: 830, y: 115, text: 'Catch A2 mid-flight and chain to A3' },
      ],
    },
    {
      id: 4,
      name: 'Moving Anchors',
      difficulty: 'Medium+',
      themeIndex: 3,
      maxRopes: 1,
      maxMistakes: null,
      objective: 'Time your tethers to moving overhead anchors and ride the kinetic elevator to reach the portal.',
      tips: 'Wait for a moving anchor to enter your range ring before attaching. Detach near the end of its travel to land smoothly.',
      bounds: { minX: 0, minY: 0, maxX: 1650, maxY: 730 },
      spawn: { x: 140, y: 400 },
      goal: { x: 1470, y: 320 },
      platforms: [
        { x: 40, y: 420, w: 200, h: 36 },
        { x: 630, y: 465, endX: 630, endY: 315, w: 170, h: 28, speed: 1.1 },
        { x: 940, y: 430, w: 56, h: 250 },
        { x: 1330, y: 360, w: 260, h: 36 },
        { x: 0, y: 685, w: 1650, h: 45 },
      ],
      anchors: [
        { id: 'L4_M1', x: 330, y: 210, endX: 600, endY: 210, speed: 1.1, kind: 'moving', label: 'M1' },
        { id: 'L4_M2', x: 860, y: 185, endX: 1190, endY: 185, speed: 1.25, phase: 1.2, kind: 'moving', label: 'M2' },
      ],
      crates: [],
      plates: [],
      hazards: [
        { x: 240, y: 661, w: 1090, h: 24, kind: 'spikes' },
        { x: 940, y: 414, w: 56, h: 16, kind: 'spikes' },
      ],
      hints: [
        { x: 465, y: 155, text: 'Wait for M1 to approach, attach & ride across!' },
        { x: 1025, y: 130, text: 'Reel up if needed & ride M2 over the hazard pillar' },
      ],
    },
  ];

  global.Tether = global.Tether || {};
  global.Tether.Levels = LEVELS;
})(window);
