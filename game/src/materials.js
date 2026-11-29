/* Tumbleyard — materials: what happens when bodies hit hard.
   Glass shatters, TNT blows up, wood splits. The world calls these
   from the impact list the physics step collects. */
(function () {
  'use strict';
  var TY = window.TY = window.TY || {};
  var CFG = TY.CFG;
  var V = TY.vec;

  /* Handle one impact event. Returns 'shatter' | 'explode' | 'split' | null. */
  function handleImpact(world, fx, body, speed) {
    if (body.dead || body.fixed) return null;
    if (body.mat === 'glass' && speed > CFG.glassImpact) {
      shatter(world, fx, body);
      return 'shatter';
    }
    if (body.mat === 'tnt' && speed > CFG.tntImpact) {
      explode(world, fx, body);
      return 'explode';
    }
    if (body.mat === 'wood' && speed > CFG.woodBreak && body.kind === 'box' && !body.cracked) {
      body.cracked = true;
      if (speed > CFG.woodBreak * 1.35) {
        splitWood(world, fx, body);
        return 'split';
      }
    }
    return null;
  }

  function shatter(world, fx, body) {
    body.dead = true;
    var n = body.kind === 'circle' ? 10 : 14;
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      TY.FX.shards(fx, body.x, body.y, Math.cos(a) * 160, Math.sin(a) * 160 - 60, '#bfe8d8');
    }
    TY.FX.ring(fx, body.x, body.y, '#e8fff4');
  }

  function explode(world, fx, body) {
    body.dead = true;
    var R = CFG.tntBlastRadius;
    TY.FX.boom(fx, body.x, body.y, R);
    for (var i = 0; i < world.bodies.length; i++) {
      var b = world.bodies[i];
      if (b.dead || b.fixed || b === body) continue;
      var d = V.sub({ x: b.x, y: b.y }, { x: body.x, y: body.y });
      var len = V.len(d);
      if (len < R && len > 1) {
        var fall = 1 - len / R;
        var imp = V.scale(V.norm(d), CFG.tntBlastImpulse * fall * (b.invMass || 0));
        b.vx += imp.x; b.vy += imp.y - 180 * fall;
        b.w += (Math.random() - 0.5) * 6 * fall;
      }
    }
  }

  /* Split a wood box into two halves along its long axis. */
  function splitWood(world, fx, body) {
    body.dead = true;
    var along = body.hw >= body.hh;
    var mk = function (off, hw, hh) {
      var c = Math.cos(body.angle), s = Math.sin(body.angle);
      var ox = along ? off * c : 0, oy = along ? off * s : off;
      var ox2 = along ? 0 : off * -s, oy2 = along ? 0 : off * c;
      var nb = TY.Physics.makeBody({
        kind: 'box', mat: 'wood',
        x: body.x + ox + ox2, y: body.y + oy + oy2,
        angle: body.angle, hw: hw, hh: hh,
        vx: body.vx + (Math.random() - 0.5) * 60,
        vy: body.vy - 40, w: body.w + (Math.random() - 0.5) * 2
      });
      nb.cracked = true;
      TY.Physics.addBody(world, nb);
    };
    if (along) {
      mk(-body.hw / 2, body.hw / 2, body.hh);
      mk(body.hw / 2, body.hw / 2, body.hh);
    } else {
      mk(-body.hh / 2, body.hw, body.hh / 2);
      mk(body.hh / 2, body.hw, body.hh / 2);
    }
    TY.FX.dust(fx, body.x, body.y, 8, '#d9a55f');
  }

  TY.Materials = { handleImpact: handleImpact, explode: explode, shatter: shatter };
})();
