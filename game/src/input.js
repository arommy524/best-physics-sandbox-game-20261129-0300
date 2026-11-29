/* Tumbleyard — input: mouse and keyboard. Tools place, drag, tie and
   erase bodies; the grab tool throws with a spring. */
(function () {
  'use strict';
  var TY = window.TY = window.TY || {};
  var CFG = TY.CFG;
  var V = TY.vec;
  var P = TY.Physics;

  function makeInput(g, canvas, toWorld) {
    var input = {
      mouse: { x: 0, y: 0, down: false },
      grab: null, /* {body, lx, ly, px, py} */
      ropeFirst: null, pinFirst: null
    };
    canvas.addEventListener('pointerdown', function (ev) {
      if (g.title) { g.title = false; return; }
      var p = toWorld(ev);
      input.mouse.x = p.x; input.mouse.y = p.y; input.mouse.down = true;
      TY.Audio.ensure(g.audio);
      press(g, input, p, ev);
    });
    canvas.addEventListener('pointermove', function (ev) {
      var p = toWorld(ev);
      input.mouse.x = p.x; input.mouse.y = p.y;
      if (input.grab) {
        input.grab.px = p.x; input.grab.py = p.y;
      }
    });
    window.addEventListener('pointerup', function () {
      input.mouse.down = false;
      input.grab = null;
    });
    canvas.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    window.addEventListener('keydown', function (ev) {
      if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA')) return;
      var k = ev.key.toLowerCase();
      for (var i = 0; i < TY.TOOLS.length; i++) {
        if (TY.TOOLS[i].key === k) { setTool(g, TY.TOOLS[i].id); return; }
      }
      if (k === ' ') { g.paused = !g.paused; ev.preventDefault(); }
      else if (k === 'r') TY.World.reset(g);
      else if (k === 'm') { g.muted = !g.muted; g.audio.muted = g.muted; }
      else if (k === 'q') g.plankAngle -= Math.PI / 8;
      else if (k === 'e') g.plankAngle += Math.PI / 8;
    });
    return input;
  }

  function setTool(g, id) {
    g.tool = id;
    g.ropeFirst = null; g.pinFirst = null;
    if (id === 'wind') {
      g.windUntil = g.time + 0.9;
      g.windDir = g.windDir * -1;
      g.message = g.windDir > 0 ? 'Wind gust →' : 'Wind gust ←';
      g.messageUntil = g.time + 1.2;
      g.tool = 'grab';
    } else if (id === 'clear') {
      TY.World.clearLoose(g);
      g.tool = 'grab';
    }
  }

  function bodyAt(g, x, y) {
    var best = null, bestD = 1e9;
    for (var i = 0; i < g.world.bodies.length; i++) {
      var b = g.world.bodies[i];
      if (b.fixed || b.dead) continue;
      var d;
      if (b.kind === 'circle') d = V.dist({ x: x, y: y }, { x: b.x, y: b.y }) - b.r;
      else {
        var c = Math.cos(-b.angle), s = Math.sin(-b.angle);
        var lx = (x - b.x) * c - (y - b.y) * s;
        var ly = (x - b.x) * s + (y - b.y) * c;
        d = Math.max(Math.abs(lx) - b.hw, Math.abs(ly) - b.hh);
      }
      if (d < 6 && d < bestD) { best = b; bestD = d; }
    }
    return best;
  }

  function press(g, input, p, ev) {
    var tool = g.tool;
    if (tool === 'grab') {
      var b = bodyAt(g, p.x, p.y);
      if (b) {
        var c = Math.cos(-b.angle), s = Math.sin(-b.angle);
        input.grab = {
          body: b,
          lx: (p.x - b.x) * c - (p.y - b.y) * s,
          ly: (p.x - b.x) * s + (p.y - b.y) * c,
          px: p.x, py: p.y
        };
      }
      return;
    }
    if (tool === 'eraser') {
      var e = bodyAt(g, p.x, p.y);
      if (e && !e.fixed) {
        TY.FX.dust(g.fx, e.x, e.y, 8, '#cbb98f');
        P.removeBody(g.world, e);
        g.broken++;
      }
      return;
    }
    if (tool === 'rope' || tool === 'pin') {
      var t = bodyAt(g, p.x, p.y);
      if (!t) return;
      var first = tool === 'rope' ? input.ropeFirst : input.pinFirst;
      if (!first) {
        if (tool === 'rope') input.ropeFirst = { body: t, x: p.x, y: p.y };
        else input.pinFirst = { body: t, x: p.x, y: p.y };
        g.message = 'First body picked — click a second one';
        g.messageUntil = g.time + 2;
      } else {
        if (first.body !== t) {
          if (tool === 'rope') g.world.joints.push(TY.Joints.makeRope(first.body, t, { x: first.x, y: first.y }, { x: p.x, y: p.y }));
          else g.world.joints.push(TY.Joints.makePin(first.body, t, { x: (first.x + p.x) / 2, y: (first.y + p.y) / 2 }));
          TY.Audio.click(g.audio);
          g.message = tool === 'rope' ? 'Tied with a rope' : 'Welded with a pin';
          g.messageUntil = g.time + 1.5;
        }
        input.ropeFirst = null; input.pinFirst = null;
      }
      return;
    }
    if (tool === 'box') TY.World.spawnBox(g, 'wood', p.x, p.y, 46, 46, (Math.random() - 0.5) * 0.3);
    else if (tool === 'ball') TY.World.spawnBall(g, 'rubber', p.x, p.y, 22);
    else if (tool === 'plank') TY.World.spawnPlank(g, p.x, p.y, g.plankAngle);
    else if (tool === 'steel') TY.World.spawnBox(g, 'steel', p.x, p.y, 40, 40, (Math.random() - 0.5) * 0.2);
    else if (tool === 'glass') TY.World.spawnBox(g, 'glass', p.x, p.y, 60, 12, (Math.random() - 0.5) * 0.4);
    else if (tool === 'tnt') TY.World.spawnTNT(g, p.x, p.y);
    TY.Audio.click(g.audio);
  }

  /* The grab spring, applied once per physics tick. */
  function applyGrab(g, input) {
    var grab = input.grab;
    if (!grab || grab.body.dead) return;
    var b = grab.body;
    var c = Math.cos(b.angle), s = Math.sin(b.angle);
    var ax = b.x + grab.lx * c - grab.ly * s;
    var ay = b.y + grab.lx * s + grab.ly * c;
    /* Steer the body's velocity toward the pointer: stable, throwable. */
    var tvx = (grab.px - ax) * 14;
    var tvy = (grab.py - ay) * 14;
    b.vx += (tvx - b.vx) * 0.25;
    b.vy += (tvy - b.vy) * 0.25;
    b.w *= 0.8;
  }

  TY.Input = { makeInput: makeInput, setTool: setTool, applyGrab: applyGrab, bodyAt: bodyAt };
})();
