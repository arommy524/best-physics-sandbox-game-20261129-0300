/* Tumbleyard — random: a small seeded RNG (mulberry32) so staged shots
   and the opening scene are deterministic. */
(function () {
  'use strict';
  var TY = window.TY = window.TY || {};

  function RNG(seed) {
    var s = (seed >>> 0) || 1;
    return {
      next: function () {
        s |= 0; s = (s + 0x6D2B79F5) | 0;
        var t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      },
      range: function (lo, hi) { return lo + this.next() * (hi - lo); },
      int: function (lo, hi) { return Math.floor(this.range(lo, hi + 1)); },
      pick: function (arr) { return arr[Math.floor(this.next() * arr.length)]; }
    };
  }

  TY.RNG = RNG;
})();
