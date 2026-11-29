/* Tumbleyard — world: the yard itself. Static ground and cliffs, the crane
   with its wrecking ball, the gold star on its pedestal, the flag, and the
   three challenges with their checks. */
(function () {
  'use strict';
  var TY = window.TY = window.TY || {};
  var CFG = TY.CFG;
  var P = TY.Physics;

  function makeGame(seed) {
    var rng = TY.RNG(seed || CFG.seed);
    var world = P.makeWorld();
    var fx = TY.FX.makeFX();
    var audio = TY.Audio.makeAudio();
    var g = {
      world: world, fx: fx, audio: audio, rng: rng,
      time: 0, paused: false, muted: false,
      tool: 'grab', plankAngle: 0,
      stars: { bridge: false, tower: false, target: false },
      towerHold: 0,
      message: '', messageUntil: 0,
      fell: 0, built: 0, broken: 0,
      windUntil: 0, windDir: 1,
      grab: null, ropeFirst: null, pinFirst: null,
      craneBall: null, starBody: null, flagX: 1150,
      title: false
    };
    buildStatic(g);
    seedOpening(g);
    return g;
  }

  /* Static yard: floor left and right of the gap, cliffs, side walls. */
  function buildStatic(g) {
    var w = g.world;
    var floor = function (x, y, hw, hh) {
      return P.addBody(w, P.makeBody({ kind: 'box', fixed: true, x: x, y: y, hw: hw, hh: hh, mat: 'wood' }));
    };
    floor(CFG.gapX0 / 2, CFG.groundY + 40, CFG.gapX0 / 2, 40);            /* left floor */
    floor((CFG.gapX1 + CFG.worldW) / 2, CFG.groundY + 40, (CFG.worldW - CFG.gapX1) / 2, 40); /* right floor */
    floor(-40, CFG.worldH / 2, 40, CFG.worldH / 2);                        /* left wall */
    floor(CFG.worldW + 40, CFG.worldH / 2, 40, CFG.worldH / 2);           /* right wall */
    /* Crane: a steel arm across the top right, anchor for the wrecking ball. */
    var arm = P.addBody(w, P.makeBody({ kind: 'box', fixed: true, x: 1060, y: 46, hw: 220, hh: 14, mat: 'steel' }));
    arm.tag = 'crane';
    var post = P.addBody(w, P.makeBody({ kind: 'box', fixed: true, x: 1240, y: 200, hw: 16, hh: 170, mat: 'steel' }));
    post.tag = 'crane';
    /* Wrecking ball on a rope from the crane arm. */
    var ball = P.addBody(w, P.makeBody({
      kind: 'circle', mat: 'steel', r: 34, x: 1000, y: 300, vx: 160
    }));
    ball.tag = 'wrecking';
    g.craneBall = ball;
    var anchor = P.makeBody({ kind: 'box', fixed: true, x: 1000, y: 60, hw: 4, hh: 4, mat: 'steel' });
    P.addBody(w, anchor);
    w.joints.push(TY.Joints.makeRope(anchor, ball, { x: 1000, y: 60 }, { x: 1000, y: 300 }));
    /* The gold star on its pedestal (left side). The pedestal is fixed
       and wide so the star rests still until the player knocks it off. */
    var ped = P.addBody(w, P.makeBody({ kind: 'box', mat: 'wood', x: 180, y: 600, hw: 20, hh: 40, fixed: true }));
    ped.tag = 'pedestal';
    var star = P.addBody(w, P.makeBody({ kind: 'circle', mat: 'gold', r: 20, x: 180, y: 540 }));
    star.tag = 'star';
    g.starBody = star;
    g.starHome = { x: 180, y: 540 };
  }

  /* A few starter props so the yard never opens empty. */
  function seedOpening(g) {
    var w = g.world;
    spawnBox(g, 'wood', 420, 600, 46, 46, 0.1);
    spawnBox(g, 'wood', 466, 600, 46, 46, -0.08);
    spawnBox(g, 'wood', 443, 554, 46, 46, 0);
    spawnBall(g, 'rubber', 330, 560, 22);
    spawnBox(g, 'steel', 1020, 600, 40, 40, 0);
    spawnBox(g, 'glass', 1100, 634, 60, 12, 0); /* resting on the floor, not dropped */
  }

  function spawnBox(g, mat, x, y, w, h, angle) {
    var b = P.addBody(g.world, P.makeBody({
      kind: 'box', mat: mat, x: x, y: y, hw: w / 2, hh: h / 2, angle: angle || 0
    }));
    if (b) g.built++;
    return b;
  }

  function spawnBall(g, mat, x, y, r) {
    var b = P.addBody(g.world, P.makeBody({ kind: 'circle', mat: mat, x: x, y: y, r: r }));
    if (b) g.built++;
    return b;
  }

  function spawnPlank(g, x, y, angle) {
    return spawnBox(g, 'wood', x, y, 110, 16, angle || 0);
  }

  function spawnTNT(g, x, y) {
    var b = P.addBody(g.world, P.makeBody({ kind: 'circle', mat: 'tnt', x: x, y: y, r: 20 }));
    if (b) g.built++;
    return b;
  }

  function clearLoose(g) {
    var w = g.world;
    for (var i = w.bodies.length - 1; i >= 0; i--) {
      var b = w.bodies[i];
      if (!b.fixed && b.tag !== 'wrecking' && b.tag !== 'star' && b.tag !== 'pedestal') {
        w.bodies.splice(i, 1);
      }
    }
    w.joints.length = 0;
    /* Re-hang the wrecking ball (its rope was cleared with the rest). */
    var anchor = P.makeBody({ kind: 'box', fixed: true, x: 1000, y: 60, hw: 4, hh: 4, mat: 'steel' });
    P.addBody(w, anchor);
    g.craneBall.x = 1000; g.craneBall.y = 300; g.craneBall.vx = 120; g.craneBall.vy = 0; g.craneBall.w = 0;
    w.joints.push(TY.Joints.makeRope(anchor, g.craneBall, { x: 1000, y: 60 }, { x: 1000, y: 300 }));
    g.message = 'Yard cleared — build again!';
    g.messageUntil = g.time + 2;
  }

  function reset(g) {
    var keepTool = g.tool;
    var fresh = makeGame(CFG.seed);
    for (var k in fresh) g[k] = fresh[k];
    g.tool = keepTool;
    g.message = 'Fresh yard — build something!';
    g.messageUntil = g.time + 2;
  }

  /* Challenge checks, run every tick. */
  function checkChallenges(g) {
    var w = g.world;
    if (!g.stars.bridge) {
      for (var i = 0; i < w.bodies.length; i++) {
        var b = w.bodies[i];
        /* Only a player's ball counts: the wrecking ball and the star
           must not complete the challenge by themselves. */
        if (b.kind === 'circle' && !b.fixed && !b.tag &&
            (b.mat === 'rubber' || b.mat === 'gold') &&
            b.x > CFG.gapX1 - 20 && b.y > 520 && b.y < CFG.groundY + 10) {
          complete(g, 'bridge', 'Bridge crossed — the ball made it to the flag!');
          break;
        }
      }
    }
    if (!g.stars.tower) {
      var settled = 0;
      for (var j = 0; j < w.bodies.length; j++) {
        var b2 = w.bodies[j];
        if (b2.kind === 'box' && !b2.fixed && b2.mat !== 'glass' &&
            b2.x > 60 && b2.x < 340 && b2.y < 400 &&
            Math.abs(b2.vx) < 25 && Math.abs(b2.vy) < 25 && Math.abs(b2.w) < 0.4) {
          settled++;
        }
      }
      if (settled >= 6) {
        g.towerHold += 1 / 60;
        if (g.towerHold >= 3) complete(g, 'tower', 'Tower held for 3 seconds — six boxes high!');
      } else g.towerHold = 0;
    }
    if (!g.stars.target && g.starBody) {
      var s = g.starBody;
      var moved = Math.abs(s.x - g.starHome.x) + Math.abs(s.y - g.starHome.y);
      if (moved > 70 || s.y > 620) {
        complete(g, 'target', 'Star knocked off — bullseye!');
      }
    }
  }

  function complete(g, id, msg) {
    g.stars[id] = true;
    g.message = '★ ' + msg;
    g.messageUntil = g.time + 4;
    TY.FX.confetti(g.fx, 640, 200);
    TY.Audio.fanfare(g.audio);
  }

  function starCount(g) {
    return (g.stars.bridge ? 1 : 0) + (g.stars.tower ? 1 : 0) + (g.stars.target ? 1 : 0);
  }

  TY.World = {
    makeGame: makeGame, spawnBox: spawnBox, spawnBall: spawnBall,
    spawnPlank: spawnPlank, spawnTNT: spawnTNT, clearLoose: clearLoose,
    reset: reset, checkChallenges: checkChallenges, starCount: starCount
  };
})();
