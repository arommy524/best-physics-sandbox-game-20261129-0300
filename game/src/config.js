/* Tumbleyard — config: every constant the game tunes from lives here. */
(function () {
  'use strict';
  var TY = window.TY = window.TY || {};

  TY.CFG = {
    title: 'TUMBLEYARD',
    subtitle: 'a physics sandbox — build it, break it, rebuild it',
    worldW: 1280,
    worldH: 720,
    gravity: 1500,          /* px / s^2, straight down */
    groundY: 640,           /* top of the yard floor */
    gapX0: 560,             /* left cliff edge of the gap */
    gapX1: 900,             /* right cliff edge of the gap */
    maxBodies: 130,         /* dynamic bodies the sim keeps */
    substeps: 2,            /* physics substeps per 60 Hz tick */
    velIters: 8,            /* sequential-impulse iterations */
    posSplit: 0.2,          /* positional split-impulse factor */
    slop: 0.5,              /* allowed penetration, px */
    restSpeed: 70,          /* approach speed below which restitution is 0 */
    dragSpring: 0.055,      /* grab-tool spring stiffness */
    dragDamp: 0.86,         /* grab-tool damping per step */
    tntBlastRadius: 230,
    tntBlastImpulse: 950,
    tntImpact: 260,         /* impact speed that sets TNT off */
    glassImpact: 340,       /* impact speed that shatters glass */
    woodBreak: 900,         /* impulse that splits a wood body in two */
    seed: 20261129
  };

  /* Materials: density (mass per 1000 px^2), friction, restitution, look. */
  TY.MATERIALS = {
    wood:   { density: 0.9, fric: 0.6,  rest: 0.15, label: 'Wood',   color: '#b07a3e', dark: '#7d5527', light: '#d9a55f' },
    steel:  { density: 2.6, fric: 0.5,  rest: 0.05, label: 'Steel',  color: '#8b98a8', dark: '#5b6675', light: '#c3cfdd' },
    rubber: { density: 0.7, fric: 0.9,  rest: 0.75, label: 'Rubber', color: '#c94f4f', dark: '#8f2f2f', light: '#e88a8a' },
    ice:    { density: 0.8, fric: 0.03, rest: 0.10, label: 'Ice',    color: '#a8d8e8', dark: '#6fa8c0', light: '#dcf2fa' },
    glass:  { density: 0.6, fric: 0.4,  rest: 0.20, label: 'Glass',  color: '#bfe8d8', dark: '#7fb8a4', light: '#e8fff4' },
    tnt:    { density: 1.0, fric: 0.6,  rest: 0.10, label: 'TNT',    color: '#c23b2e', dark: '#7e2318', light: '#e86a52' },
    gold:   { density: 1.4, fric: 0.4,  rest: 0.30, label: 'Gold',   color: '#e8b93a', dark: '#a67c1a', light: '#ffe08a' }
  };

  /* Tools the toolbar offers: key, name, hint. */
  TY.TOOLS = [
    { id: 'grab',   key: '1', name: 'Grab',   hint: 'Drag bodies, throw them' },
    { id: 'box',    key: '2', name: 'Box',    hint: 'Drop a wood box' },
    { id: 'ball',   key: '3', name: 'Ball',   hint: 'Drop a bouncy ball' },
    { id: 'plank',  key: '4', name: 'Plank',  hint: 'Drop a long plank (Q/E rotate)' },
    { id: 'steel',  key: '5', name: 'Steel',  hint: 'Drop a heavy steel block' },
    { id: 'glass',  key: '6', name: 'Glass',  hint: 'Drop a fragile glass pane' },
    { id: 'rope',   key: '7', name: 'Rope',   hint: 'Click two bodies to tie them' },
    { id: 'pin',    key: '8', name: 'Pin',    hint: 'Click two bodies to weld them' },
    { id: 'tnt',    key: '9', name: 'TNT',    hint: 'Drop a barrel that blows up' },
    { id: 'eraser', key: '0', name: 'Erase',  hint: 'Click a body to remove it' },
    { id: 'wind',   key: 'w', name: 'Wind',   hint: 'Blast a gust across the yard' },
    { id: 'clear',  key: 'c', name: 'Clear',  hint: 'Remove all loose bodies' }
  ];

  /* The three challenges: id, name, what to do, how the world checks it. */
  TY.CHALLENGES = [
    { id: 'bridge', name: 'Bridge the Gap', goal: 'Get a ball rolling across the gap to the flag' },
    { id: 'tower',  name: 'Tower Up',       goal: 'Stack 6 settled boxes above the blue line' },
    { id: 'target', name: 'Hit the Star',   goal: 'Knock the gold star off its pedestal' }
  ];
})();
