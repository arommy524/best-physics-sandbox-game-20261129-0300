/* Tumbleyard — physics: a small 2D rigid-body engine, written for this game.
   Circles and oriented boxes, SAT narrow phase, sequential impulses.
   No library: every line here is the game's own. */
(function () {
  'use strict';
  var TY = window.TY = window.TY || {};
  var V = TY.vec;
  var CFG = TY.CFG;
  var MATS = TY.MATERIALS;

  var _id = 1;

  /* A body: position, velocity, shape, material. invMass 0 = fixed. */
  function makeBody(opts) {
    var mat = MATS[opts.mat || 'wood'];
    var b = {
      id: _id++,
      kind: opts.kind || 'box',
      x: opts.x || 0, y: opts.y || 0, angle: opts.angle || 0,
      vx: opts.vx || 0, vy: opts.vy || 0, w: opts.w || 0,
      r: opts.r || 0, hw: opts.hw || 0, hh: opts.hh || 0,
      mat: opts.mat || 'wood',
      fixed: !!opts.fixed,
      dead: false, cracked: false, sleeping: false,
      tag: opts.tag || null,
      homeX: opts.x || 0, homeY: opts.y || 0
    };
    var area = b.kind === 'circle' ? Math.PI * b.r * b.r : (b.hw * 2) * (b.hh * 2);
    b.mass = mat.density * area / 1000;
    b.invMass = b.fixed ? 0 : 1 / b.mass;
    var inertia = b.kind === 'circle'
      ? 0.5 * b.mass * b.r * b.r
      : (b.mass * ((b.hw * 2) * (b.hw * 2) + (b.hh * 2) * (b.hh * 2))) / 12;
    b.inertia = inertia;
    b.invInertia = b.fixed ? 0 : 1 / inertia;
    b.fric = mat.fric;
    b.rest = mat.rest;
    return b;
  }

  /* Corners of a box in world space (TL, TR, BR, BL). */
  function boxCorners(b) {
    var c = Math.cos(b.angle), s = Math.sin(b.angle);
    var lx = [ -b.hw, b.hw, b.hw, -b.hw ];
    var ly = [ -b.hh, -b.hh, b.hh, b.hh ];
    var out = [];
    for (var i = 0; i < 4; i++) {
      out.push({ x: b.x + lx[i] * c - ly[i] * s, y: b.y + lx[i] * s + ly[i] * c });
    }
    return out;
  }

  /* Axes of a box: its two local unit axes in world space. */
  function boxAxes(b) {
    var c = Math.cos(b.angle), s = Math.sin(b.angle);
    return [ { x: c, y: s }, { x: -s, y: c } ];
  }

  function project(corners, ax) {
    var mn = Infinity, mx = -Infinity;
    for (var i = 0; i < corners.length; i++) {
      var d = V.dot(corners[i], ax);
      if (d < mn) mn = d;
      if (d > mx) mx = d;
    }
    return { min: mn, max: mx };
  }

  /* Circle vs circle. Returns a manifold or null. */
  function collideCircleCircle(a, b) {
    var dx = b.x - a.x, dy = b.y - a.y;
    var rr = a.r + b.r;
    var d2 = dx * dx + dy * dy;
    if (d2 >= rr * rr) return null;
    var d = Math.sqrt(d2) || 0.001;
    var nx = dx / d, ny = dy / d;
    var px = a.x + nx * a.r, py = a.y + ny * a.r;
    return { contacts: [ { x: px, y: py, nx: nx, ny: ny, pen: rr - d } ] };
  }

  /* Circle (a) vs box (b). Normal points from box toward circle. */
  function collideCircleBox(c, b) {
    var cos = Math.cos(-b.angle), sin = Math.sin(-b.angle);
    var lx = (c.x - b.x) * cos - (c.y - b.y) * sin;
    var ly = (c.x - b.x) * sin + (c.y - b.y) * cos;
    var cx = V.clamp(lx, -b.hw, b.hw);
    var cy = V.clamp(ly, -b.hh, b.hh);
    var dx = lx - cx, dy = ly - cy;
    var d2 = dx * dx + dy * dy;
    var nx, ny, pen, px, py;
    var cos2 = Math.cos(b.angle), sin2 = Math.sin(b.angle);
    if (d2 > 1e-9) {
      var d = Math.sqrt(d2);
      if (d >= c.r) return null;
      nx = dx / d; ny = dy / d; pen = c.r - d;
      px = b.x + (cx + nx * 0) * cos2 - (cy + ny * 0) * sin2;
      py = b.y + (cx + nx * 0) * sin2 + (cy + ny * 0) * cos2;
      /* contact point on the box face, in world space */
      px = b.x + cx * cos2 - cy * sin2;
      py = b.y + cx * sin2 + cy * cos2;
      /* rotate the normal back to world space */
      var wnx = nx * cos2 - ny * sin2, wny = nx * sin2 + ny * cos2;
      return { contacts: [ { x: px, y: py, nx: wnx, ny: wny, pen: pen } ] };
    }
    /* Circle centre inside the box: push out along the least-penetration axis. */
    var ex = b.hw - Math.abs(lx), ey = b.hh - Math.abs(ly);
    if (ex < ey) {
      nx = lx >= 0 ? 1 : -1; ny = 0; pen = ex + c.r;
      px = b.x + nx * b.hw * cos2; py = b.y + nx * b.hw * sin2;
    } else {
      nx = 0; ny = ly >= 0 ? 1 : -1; pen = ey + c.r;
      px = b.x - ny * b.hh * sin2; py = b.y + ny * b.hh * cos2;
    }
    var wn2x = nx * cos2 - ny * sin2, wn2y = nx * sin2 + ny * cos2;
    return { contacts: [ { x: px, y: py, nx: wn2x, ny: wn2y, pen: pen } ] };
  }

  /* Clip a segment against a half-plane (keep points with dot(n, p) <= off). */
  function clipSegment(pts, nx, ny, off) {
    var out = [];
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i], q = pts[(i + 1) % pts.length];
      var dp = p.x * nx + p.y * ny - off;
      var dq = q.x * nx + q.y * ny - off;
      if (dp <= 0) out.push(p);
      if ((dp <= 0) !== (dq <= 0)) {
        var t = dp / (dp - dq);
        out.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
      }
    }
    return out;
  }

  /* Box vs box via SAT with face clipping: up to two contact points. */
  function collideBoxBox(a, b) {
    var ca = boxCorners(a), cb = boxCorners(b);
    var axesA = boxAxes(a), axesB = boxAxes(b);
    var axes = axesA.concat(axesB);
    var best = { overlap: Infinity, axis: null, refIsA: true };
    for (var i = 0; i < axes.length; i++) {
      var ax = axes[i];
      var pa = project(ca, ax), pb = project(cb, ax);
      var overlap = Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
      if (overlap <= 0) return null;
      if (overlap < best.overlap) {
        best.overlap = overlap;
        best.axis = ax;
        best.refIsA = i < 2;
      }
    }
    var ref = best.refIsA ? a : b;
    var inc = best.refIsA ? b : a;
    var refC = best.refIsA ? ca : cb;
    var incC = best.refIsA ? cb : ca;
    /* Normal: from reference box toward incident box. */
    var dir = V.sub({ x: inc.x, y: inc.y }, { x: ref.x, y: ref.y });
    var n = best.axis;
    if (V.dot(dir, n) < 0) n = { x: -n.x, y: -n.y };
    /* Reference face: the face of ref most facing n (index-based: 0 = local
       X face, 1 = local Y face). */
    var refAxes = boxAxes(ref);
    var d0 = Math.abs(V.dot(n, refAxes[0])), d1 = Math.abs(V.dot(n, refAxes[1]));
    var faceIdx = d0 > d1 ? 0 : 1;
    var faceAxis = refAxes[faceIdx];
    if (V.dot(n, faceAxis) < 0) faceAxis = { x: -faceAxis.x, y: -faceAxis.y };
    var faceHalf = faceIdx === 0 ? ref.hw : ref.hh;
    var faceC = V.add({ x: ref.x, y: ref.y }, V.scale(faceAxis, faceHalf));
    /* Incident face: the face of inc most facing -n. */
    var incAxes = boxAxes(inc);
    var id0 = Math.abs(V.dot(n, incAxes[0])), id1 = Math.abs(V.dot(n, incAxes[1]));
    var iIdx = id0 > id1 ? 0 : 1;
    var iAxis = incAxes[iIdx];
    if (V.dot(n, iAxis) > 0) iAxis = { x: -iAxis.x, y: -iAxis.y };
    var iHalf = iIdx === 0 ? inc.hw : inc.hh;
    var iTangHalf = iIdx === 0 ? inc.hh : inc.hw;
    var iCenter = V.add({ x: inc.x, y: inc.y }, V.scale(iAxis, iHalf));
    var tangent = V.perp(iAxis);
    var seg = [
      V.add(iCenter, V.scale(tangent, iTangHalf)),
      V.sub(iCenter, V.scale(tangent, iTangHalf))
    ];
    /* Clip the incident segment by the reference face's side planes. */
    var refTangent = V.perp(faceAxis);
    var refTangHalf = faceIdx === 0 ? ref.hh : ref.hw;
    var sideOff = V.dot(faceC, refTangent);
    seg = clipSegment(seg, refTangent.x, refTangent.y, sideOff + refTangHalf);
    seg = clipSegment(seg, -refTangent.x, -refTangent.y, -(sideOff - refTangHalf));
    var contacts = [];
    /* The solver expects the normal to point from a toward b. The manifold
       is built in ref->inc space; when the reference box is b, that points
       b->a, so the stored normal must be flipped (the depth is unchanged). */
    var flipN = !best.refIsA;
    var nnx = flipN ? -n.x : n.x, nny = flipN ? -n.y : n.y;
    for (var j = 0; j < seg.length; j++) {
      var p = seg[j];
      var sep = V.dot(V.sub(p, faceC), n);
      if (sep <= 0.5) {
        contacts.push({ x: p.x, y: p.y, nx: nnx, ny: nny, pen: -sep });
      }
    }
    if (contacts.length === 0) {
      /* Fallback: deepest corner of the incident box. */
      var deepest = null, deepSep = Infinity;
      for (var k = 0; k < incC.length; k++) {
        var s = V.dot(V.sub(incC[k], faceC), n);
        if (s < deepSep) { deepSep = s; deepest = incC[k]; }
      }
      if (deepest) contacts.push({ x: deepest.x, y: deepest.y, nx: nnx, ny: nny, pen: -deepSep });
    }
    return { contacts: contacts.slice(0, 2) };
  }

  function collide(a, b) {
    if (a.kind === 'circle' && b.kind === 'circle') return collideCircleCircle(a, b);
    if (a.kind === 'circle' && b.kind === 'box') {
      var m = collideCircleBox(a, b);
      if (!m) return null;
      /* Flip the normal: collideCircleBox returns box->circle; we need a->b. */
      m.contacts.forEach(function (c) { c.nx = -c.nx; c.ny = -c.ny; });
      return m;
    }
    if (a.kind === 'box' && b.kind === 'circle') return collideCircleBox(b, a);
    return collideBoxBox(a, b);
  }

  /* One contact's impulse solve (normal + friction), with accumulated impulses.
     `first` is true only on the solver's first iteration: the Baumgarte
     bias is applied once per step, or it would be multiplied by the
     iteration count and blow stacks apart. */
  function solveContact(a, b, c, dt, onImpact, first) {
    var ra = { x: c.x - a.x, y: c.y - a.y };
    var rb = { x: c.x - b.x, y: c.y - b.y };
    var va = { x: a.vx - a.w * ra.y, y: a.vy + a.w * ra.x };
    var vb = { x: b.vx - b.w * rb.y, y: b.vy + b.w * rb.x };
    var rv = V.sub(vb, va);
    var vn = V.dot(rv, { x: c.nx, y: c.ny });
    var raCn = V.cross(ra, { x: c.nx, y: c.ny });
    var rbCn = V.cross(rb, { x: c.nx, y: c.ny });
    var kn = a.invMass + b.invMass + raCn * raCn * a.invInertia + rbCn * rbCn * b.invInertia;
    if (kn < 1e-9) return;
    var rest = (vn < -CFG.restSpeed) ? Math.max(a.rest, b.rest) : 0;
    if (first) {
      /* Restitution target: the separating speed the bounce should reach.
         Stored on the contact so later iterations converge to it instead of
         cancelling the bounce (the accumulated impulse would otherwise see
         the separating velocity as an error and eat the whole bounce). */
      c.restVn = rest > 0 ? -vn * rest : 0;
    }
    var bias = first ? Math.max(0, (c.pen - CFG.slop)) * CFG.posSplit / dt : 0;
    var jn = ((c.restVn || 0) - vn + bias) / kn;
    var jAcc = c.jnAcc || 0;
    var jNew = Math.max(0, jAcc + jn);
    var dj = jNew - jAcc;
    c.jnAcc = jNew;
    var imp = { x: c.nx * dj, y: c.ny * dj };
    applyImpulse(a, V.scale(imp, -1), ra);
    applyImpulse(b, imp, rb);
    if (onImpact && Math.abs(vn) > 120) onImpact(a, b, Math.abs(vn), c);
    /* Friction. */
    var tx = -c.ny, ty = c.nx;
    var vt = V.dot(rv, { x: tx, y: ty });
    var raCt = V.cross(ra, { x: tx, y: ty });
    var rbCt = V.cross(rb, { x: tx, y: ty });
    var kt = a.invMass + b.invMass + raCt * raCt * a.invInertia + rbCt * rbCt * b.invInertia;
    if (kt < 1e-9) return;
    var jt = -vt / kt;
    var mu = Math.sqrt(a.fric * b.fric);
    var jtAcc = c.jtAcc || 0;
    var jtNew = V.clamp(jtAcc + jt, -mu * jNew, mu * jNew);
    var djt = jtNew - jtAcc;
    c.jtAcc = jtNew;
    var fimp = { x: tx * djt, y: ty * djt };
    applyImpulse(a, V.scale(fimp, -1), ra);
    applyImpulse(b, fimp, rb);
  }

  function applyImpulse(b, imp, r) {
    if (b.invMass === 0) return;
    b.vx += imp.x * b.invMass;
    b.vy += imp.y * b.invMass;
    b.w += V.cross(r, imp) * b.invInertia;
  }

  /* The physics world: bodies, joints, stepping. */
  function makeWorld() {
    return {
      bodies: [], joints: [],
      gravity: CFG.gravity,
      impacts: [] /* {a, b, speed, x, y} collected during the step */
    };
  }

  function addBody(world, body) {
    if (world.bodies.length >= CFG.maxBodies + 40) return null;
    world.bodies.push(body);
    return body;
  }

  function removeBody(world, body) {
    body.dead = true;
  }

  function step(world, dt, events) {
    var bodies = world.bodies;
    var sub = CFG.substeps;
    var h = dt / sub;
    world.impacts.length = 0;
    for (var s = 0; s < sub; s++) {
      for (var i = 0; i < bodies.length; i++) {
        var b = bodies[i];
        if (b.dead || b.fixed) continue;
        b.vy += world.gravity * h;
        /* Gentle air drag so throws settle instead of flying forever. */
        b.vx *= (1 - 0.02 * h * 60 / 60);
        b.vy *= (1 - 0.005 * h * 60 / 60);
      }
      /* Integrate positions. */
      for (var j = 0; j < bodies.length; j++) {
        var p = bodies[j];
        if (p.dead || p.fixed) continue;
        p.x += p.vx * h;
        p.y += p.vy * h;
        p.angle += p.w * h;
      }
      /* Collisions. */
      var pairs = [];
      for (var m = 0; m < bodies.length; m++) {
        var A = bodies[m];
        if (A.dead) continue;
        for (var n = m + 1; n < bodies.length; n++) {
          var B = bodies[n];
          if (B.dead || (A.fixed && B.fixed)) continue;
          /* Cheap broad phase: bounding circles. */
          var radA = A.kind === 'circle' ? A.r : Math.sqrt(A.hw * A.hw + A.hh * A.hh);
          var radB = B.kind === 'circle' ? B.r : Math.sqrt(B.hw * B.hw + B.hh * B.hh);
          var dx = B.x - A.x, dy = B.y - A.y;
          var rr = radA + radB;
          if (dx * dx + dy * dy > rr * rr) continue;
          var man = collide(A, B);
          if (man && man.contacts.length) pairs.push({ a: A, b: B, contacts: man.contacts });
        }
      }
      /* Solve: velocity iterations over contacts and joints. */
      for (var it = 0; it < CFG.velIters; it++) {
        for (var k = 0; k < pairs.length; k++) {
          var pr = pairs[k];
          for (var c = 0; c < pr.contacts.length; c++) {
            solveContact(pr.a, pr.b, pr.contacts[c], h, function (a, b, speed, ct) {
              if (it === 0) world.impacts.push({ a: a, b: b, speed: speed, x: ct.x, y: ct.y });
            }, it === 0);
          }
        }
        for (var ji = 0; ji < world.joints.length; ji++) {
          TY.Joints.solveJoint(world.joints[ji], h, it === 0);
        }
      }
      /* Positional split: push overlapping pairs apart a little. */
      for (var q = 0; q < pairs.length; q++) {
        var pq = pairs[q];
        for (var d = 0; d < pq.contacts.length; d++) {
          var ct = pq.contacts[d];
          var corr = Math.max(0, ct.pen - CFG.slop) * CFG.posSplit;
          var totalInv = pq.a.invMass + pq.b.invMass;
          if (totalInv < 1e-9) continue;
          var push = { x: ct.nx * corr, y: ct.ny * corr };
          pq.a.x -= push.x * (pq.a.invMass / totalInv);
          pq.a.y -= push.y * (pq.a.invMass / totalInv);
          pq.b.x += push.x * (pq.b.invMass / totalInv);
          pq.b.y += push.y * (pq.b.invMass / totalInv);
        }
      }
    }
    /* Sweep dead bodies and bodies that fell out of the world. */
    for (var t = bodies.length - 1; t >= 0; t--) {
      var bd = bodies[t];
      if (bd.dead || (!bd.fixed && bd.y > 980)) {
        if (!bd.fixed && bd.y > 980 && events && events.onFall) events.onFall(bd);
        bodies.splice(t, 1);
      }
    }
    /* Joints whose bodies are gone are dropped. */
    for (var u = world.joints.length - 1; u >= 0; u--) {
      var jn2 = world.joints[u];
      if (jn2.a.dead || jn2.b.dead) world.joints.splice(u, 1);
    }
    return world.impacts;
  }

  TY.Physics = {
    makeBody: makeBody, makeWorld: makeWorld, addBody: addBody, removeBody: removeBody,
    step: step, boxCorners: boxCorners, collide: collide, applyImpulse: applyImpulse
  };
})();
