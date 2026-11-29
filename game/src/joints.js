/* Tumbleyard — joints: pin (weld) and rope constraints between bodies.
   Solved with sequential impulses alongside the contact solver. */
(function () {
  'use strict';
  var TY = window.TY = window.TY || {};
  var V = TY.vec;

  /* Local anchor of a body in world space. */
  function anchorWorld(b, local) {
    var c = Math.cos(b.angle), s = Math.sin(b.angle);
    return {
      x: b.x + local.x * c - local.y * s,
      y: b.y + local.x * s + local.y * c
    };
  }

  /* Local anchor from a world point. */
  function anchorLocal(b, world) {
    var c = Math.cos(-b.angle), s = Math.sin(-b.angle);
    var dx = world.x - b.x, dy = world.y - b.y;
    return { x: dx * c - dy * s, y: dx * s + dy * c };
  }

  function makePin(a, b, worldPoint) {
    return {
      type: 'pin', a: a, b: b,
      la: anchorLocal(a, worldPoint),
      lb: anchorLocal(b, worldPoint)
    };
  }

  function makeRope(a, b, worldA, worldB) {
    return {
      type: 'rope', a: a, b: b,
      la: anchorLocal(a, worldA),
      lb: anchorLocal(b, worldB),
      maxLen: V.dist(worldA, worldB)
    };
  }

  /* Point velocity of a body at a world point. */
  function pointVel(b, p) {
    var r = { x: p.x - b.x, y: p.y - b.y };
    return { x: b.vx - b.w * r.y, y: b.vy + b.w * r.x };
  }

  function applyAt(b, imp, p) {
    if (b.invMass === 0) return;
    var r = { x: p.x - b.x, y: p.y - b.y };
    b.vx += imp.x * b.invMass;
    b.vy += imp.y * b.invMass;
    b.w += V.cross(r, imp) * b.invInertia;
  }

  /* Solve one joint for one iteration. `first` is true only on the first
     iteration: positional bias is applied once per step. */
  function solveJoint(j, dt, first) {
    var pa = anchorWorld(j.a, j.la);
    var pb = anchorWorld(j.b, j.lb);
    if (j.type === 'pin') {
      /* Both anchor points must share one velocity (a 2x2 solve). */
      var va = pointVel(j.a, pa), vb = pointVel(j.b, pb);
      var rv = V.sub(vb, va);
      var ra = { x: pa.x - j.a.x, y: pa.y - j.a.y };
      var rb = { x: pb.x - j.b.x, y: pb.y - j.b.y };
      var k11 = j.a.invMass + j.b.invMass + ra.y * ra.y * j.a.invInertia + rb.y * rb.y * j.b.invInertia;
      var k12 = -ra.x * ra.y * j.a.invInertia - rb.x * rb.y * j.b.invInertia;
      var k22 = j.a.invMass + j.b.invMass + ra.x * ra.x * j.a.invInertia + rb.x * rb.x * j.b.invInertia;
      /* Positional error: pull the anchors together a little each step. */
      var err = V.sub(pb, pa);
      var bias = first ? { x: err.x * 0.15 / dt, y: err.y * 0.15 / dt } : { x: 0, y: 0 };
      var rhs = { x: -(rv.x + bias.x), y: -(rv.y + bias.y) };
      var det = k11 * k22 - k12 * k12;
      if (Math.abs(det) < 1e-9) return;
      var ix = (rhs.x * k22 - rhs.y * k12) / det;
      var iy = (k11 * rhs.y - k12 * rhs.x) / det;
      var imp = { x: ix, y: iy };
      applyAt(j.a, V.scale(imp, -1), pa);
      applyAt(j.b, imp, pb);
    } else {
      /* Rope: only pulls when stretched past its length. */
      var d = V.sub(pb, pa);
      var len = V.len(d);
      if (len <= j.maxLen || len < 1e-6) return;
      var n = { x: d.x / len, y: d.y / len };
      var va2 = pointVel(j.a, pa), vb2 = pointVel(j.b, pb);
      var vn = V.dot(V.sub(vb2, va2), n);
      var ra2 = { x: pa.x - j.a.x, y: pa.y - j.a.y };
      var rb2 = { x: pb.x - j.b.x, y: pb.y - j.b.y };
      var kn = j.a.invMass + j.b.invMass +
        Math.pow(V.cross(ra2, n), 2) * j.a.invInertia +
        Math.pow(V.cross(rb2, n), 2) * j.b.invInertia;
      if (kn < 1e-9) return;
      /* Pull the bodies together when the rope is stretched: a toward b,
         b toward a. (The signs are the opposite of a contact impulse, which
         pushes bodies apart; getting them backwards makes the rope shove
         the ball down through the floor instead of holding it up.) */
      var bias2 = first ? (len - j.maxLen) * 0.2 / dt : 0;
      var jimp = Math.max(0, (vn + bias2) / kn);
      var imp2 = V.scale(n, jimp);
      applyAt(j.a, imp2, pa);
      applyAt(j.b, V.scale(imp2, -1), pb);
    }
  }

  TY.Joints = {
    makePin: makePin, makeRope: makeRope, solveJoint: solveJoint,
    anchorWorld: anchorWorld, anchorLocal: anchorLocal
  };
})();
