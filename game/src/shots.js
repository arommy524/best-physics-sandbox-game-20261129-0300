/* Tumbleyard — shots: deterministic staged scenes for the screenshots.
   ?shot=title|play|bridge|catapult stages a scene, steps the physics so
   it is caught mid-motion, then sets window.__shotReady. */
(function () {
  'use strict';
  var TY = window.TY = window.TY || {};
  var CFG = TY.CFG;
  var W = TY.World;
  var P = TY.Physics;

  function stage(g, name) {
    if (name === 'title') return stageTitle(g);
    if (name === 'bridge') return stageBridge(g);
    if (name === 'catapult') return stageCatapult(g);
    return stagePlay(g);
  }

  /* A busy yard behind the title: tower, bridge, swinging wrecking ball. */
  function stageTitle(g) {
    g.title = true;
    buildTower(g, 230, true);
    buildBridge(g);
    /* A gold ball resting on the bridge: shows it in use without rolling
       far enough to complete the bridge challenge. */
    W.spawnBall(g, 'gold', 700, 560, 20);
    W.spawnTNT(g, 980, 600);
    W.spawnBox(g, 'glass', 340, 600, 60, 12, 0.2);
    step(g, 50);
    return true;
  }

  /* A tower mid-collapse: boxes in the air, dust everywhere. */
  function stagePlay(g) {
    buildTower(g, 230, true);
    buildBridge(g);
    /* Knock the tower over: a steel ball smashes into its base. */
    var smash = W.spawnBall(g, 'steel', 60, 520, 26);
    smash.vx = 520; smash.vy = -60;
    W.spawnBall(g, 'rubber', 480, 480, 22).vy = -120;
    W.spawnTNT(g, 1050, 600);
    step(g, 42);
    var impacts = g.world.impacts;
    for (var i = 0; i < impacts.length; i++) {
      TY.FX.dust(g.fx, impacts[i].x, impacts[i].y, 3, '#cbb98f');
    }
    return true;
  }

  /* The bridge challenge, mid-crossing: planks pinned across the gap,
     a gold ball rolling on them, flag ahead. The bridge is raised above
     the toolbar so the planks and the ball read clearly in the frame. */
  function stageBridge(g) {
    buildBridge(g, CFG.groundY - 40);
    var ball = W.spawnBall(g, 'gold', 640, 540, 20);
    ball.vx = 110; ball.vy = 0;
    buildTower(g, 230, false);
    step(g, 55);
    return true;
  }

  /* A seesaw catapult mid-launch: the ball is in the air on an arc
     toward the gold star. */
  function stageCatapult(g) {
    /* Fulcrum + long plank seesaw on the left floor. */
    var ful = W.spawnBox(g, 'steel', 420, 612, 36, 56, 0);
    var plank = W.spawnPlank(g, 420, 560, -0.35);
    /* A heavy weight dropped on the low end fires the ball off the high end. */
    var weight = W.spawnBox(g, 'steel', 340, 420, 44, 44, 0);
    weight.vy = 120;
    /* Gold reads against the dusk sky; launched hard to the right, it
       arcs over the gap and lands on the far floor by the flag. Tagged
       'stunt' so a staged ball never completes the player's bridge
       challenge (the check only counts untagged player balls). */
    var ball = W.spawnBall(g, 'gold', 500, 500, 22);
    ball.tag = 'stunt';
    ball.vx = 450; ball.vy = -550;
    buildTower(g, 230, false);
    W.spawnTNT(g, 1050, 600);
    step(g, 25);
    TY.FX.sparks(g.fx, ball.x, ball.y, 12, '#ffd76a');
    return true;
  }

  /* A six-box tower (plus a plank cap) on the left floor. */
  function buildTower(g, x, withCap) {
    var y = CFG.groundY - 23;
    for (var i = 0; i < 3; i++) {
      W.spawnBox(g, 'wood', x, y - i * 47, 46, 46, (i % 2 ? 0.04 : -0.04));
      W.spawnBox(g, 'wood', x + 48, y - i * 47, 46, 46, (i % 2 ? -0.03 : 0.05));
    }
    W.spawnBox(g, 'wood', x + 24, y - 3 * 47, 46, 46, 0);
    if (withCap) W.spawnPlank(g, x + 24, y - 3 * 47 - 32, 0.06);
  }

  /* One long beam across the gap, pinned to a support post at each cliff
     edge. A rope can only hold a beam *below* its anchor, so ropes let
     the beam sag under the toolbar; pins hold it level at the plank line.
     (A chain of pinned planks sags for the same reason — a pinned chain
     is a catenary, not a beam.) */
  function buildBridge(g, y) {
    var plankY = (y === undefined) ? CFG.groundY - 8 : y;
    var beam = W.spawnBox(g, 'wood', (CFG.gapX0 + CFG.gapX1) / 2, plankY, CFG.gapX1 - CFG.gapX0, 16, 0);
    var postH = (CFG.groundY - 8) - plankY;
    var postL, postR;
    if (postH > 4) {
      /* Raised bridge: a post from the plank line down to the cliff top. */
      postL = P.makeBody({ kind: 'box', fixed: true, x: CFG.gapX0, y: plankY + postH / 2, hw: 4, hh: postH / 2, mat: 'steel' });
      postR = P.makeBody({ kind: 'box', fixed: true, x: CFG.gapX1, y: plankY + postH / 2, hw: 4, hh: postH / 2, mat: 'steel' });
    } else {
      /* Ground-level bridge: a small bolt at each cliff edge. */
      postL = P.makeBody({ kind: 'box', fixed: true, x: CFG.gapX0, y: plankY, hw: 4, hh: 4, mat: 'steel' });
      postR = P.makeBody({ kind: 'box', fixed: true, x: CFG.gapX1, y: plankY, hw: 4, hh: 4, mat: 'steel' });
    }
    P.addBody(g.world, postL);
    g.world.joints.push(TY.Joints.makePin(postL, beam, { x: CFG.gapX0, y: plankY }));
    P.addBody(g.world, postR);
    g.world.joints.push(TY.Joints.makePin(postR, beam, { x: CFG.gapX1, y: plankY }));
  }

  /* Step the sim without rendering, so the staged scene is mid-motion. */
  function step(g, ticks) {
    for (var i = 0; i < ticks; i++) {
      TY.Physics.step(g.world, 1 / 60, { onFall: function (b) { g.fell++; } });
    }
  }

  TY.Shots = { stage: stage };
})();
