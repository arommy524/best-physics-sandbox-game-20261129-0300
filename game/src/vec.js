/* Tumbleyard — vec: tiny 2D vector helpers (plain {x, y} objects). */
(function () {
  'use strict';
  var TY = window.TY = window.TY || {};

  function v(x, y) { return { x: x || 0, y: y || 0 }; }
  function add(a, b) { return { x: a.x + b.x, y: a.y + b.y }; }
  function sub(a, b) { return { x: a.x - b.x, y: a.y - b.y }; }
  function scale(a, s) { return { x: a.x * s, y: a.y * s }; }
  function dot(a, b) { return a.x * b.x + a.y * b.y; }
  function cross(a, b) { return a.x * b.y - a.y * b.x; }
  function len(a) { return Math.sqrt(a.x * a.x + a.y * a.y); }
  function len2(a) { return a.x * a.x + a.y * a.y; }
  function norm(a) {
    var l = len(a);
    return l > 1e-9 ? { x: a.x / l, y: a.y / l } : { x: 0, y: 0 };
  }
  function perp(a) { return { x: -a.y, y: a.x }; }
  /* Rotate a vector by an angle (cos/sin supplied to avoid recomputing). */
  function rot(a, c, s) { return { x: a.x * c - a.y * s, y: a.x * s + a.y * c }; }
  function dist(a, b) { return len(sub(a, b)); }
  function clamp(x, lo, hi) { return x < lo ? lo : (x > hi ? hi : x); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  TY.vec = { v: v, add: add, sub: sub, scale: scale, dot: dot, cross: cross, len: len, len2: len2, norm: norm, perp: perp, rot: rot, dist: dist, clamp: clamp, lerp: lerp };
})();
