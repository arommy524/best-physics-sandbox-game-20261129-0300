/* Tumbleyard — particles: dust, shards, sparks, rings, confetti.
   Purely visual: the physics never reads them. */
(function () {
  'use strict';
  var TY = window.TY = window.TY || {};

  function makeFX() {
    return { list: [] };
  }

  function push(fx, p) {
    p.age = 0;
    p.life = p.life || 0.6;
    fx.list.push(p);
    if (fx.list.length > 420) fx.list.splice(0, fx.list.length - 420);
  }

  function dust(fx, x, y, n, color) {
    for (var i = 0; i < n; i++) {
      push(fx, {
        type: 'dust', x: x, y: y,
        vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 90 - 10,
        r: 3 + Math.random() * 6, color: color || '#cbb98f', life: 0.5 + Math.random() * 0.4
      });
    }
  }

  function shards(fx, x, y, vx, vy, color) {
    push(fx, {
      type: 'shard', x: x, y: y, vx: vx, vy: vy,
      w: 4 + Math.random() * 6, h: 3 + Math.random() * 4,
      angle: Math.random() * Math.PI, va: (Math.random() - 0.5) * 12,
      color: color, life: 0.8 + Math.random() * 0.4
    });
  }

  function sparks(fx, x, y, n, color) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 120 + Math.random() * 260;
      push(fx, {
        type: 'spark', x: x, y: y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        r: 1.5 + Math.random() * 2, color: color || '#ffd76a', life: 0.3 + Math.random() * 0.3
      });
    }
  }

  function ring(fx, x, y, color) {
    push(fx, { type: 'ring', x: x, y: y, r: 6, vr: 420, color: color || '#ffffff', life: 0.45 });
  }

  function boom(fx, x, y, radius) {
    push(fx, { type: 'ring', x: x, y: y, r: 10, vr: radius * 4, color: '#ffb347', life: 0.5 });
    push(fx, { type: 'flash', x: x, y: y, r: radius * 0.7, color: '#ffdf8a', life: 0.22 });
    dust(fx, x, y, 16, '#8a7a66');
    sparks(fx, x, y, 22, '#ff9a3d');
    for (var i = 0; i < 10; i++) {
      var a = Math.random() * Math.PI * 2;
      push(fx, {
        type: 'smoke', x: x + Math.cos(a) * 20, y: y + Math.sin(a) * 20,
        vx: Math.cos(a) * 40, vy: -30 - Math.random() * 40,
        r: 8 + Math.random() * 10, color: '#6b6258', life: 1 + Math.random() * 0.6
      });
    }
  }

  function confetti(fx, x, y) {
    var colors = ['#e84a5f', '#ffd23d', '#4fc3f7', '#7ed957', '#b388ff'];
    for (var i = 0; i < 60; i++) {
      push(fx, {
        type: 'confetti', x: x + (Math.random() - 0.5) * 120, y: y - Math.random() * 30,
        vx: (Math.random() - 0.5) * 160, vy: -120 - Math.random() * 180,
        w: 5 + Math.random() * 5, h: 3 + Math.random() * 4,
        angle: Math.random() * Math.PI, va: (Math.random() - 0.5) * 14,
        color: colors[i % colors.length], life: 1.6 + Math.random() * 0.8
      });
    }
  }

  function update(fx, dt) {
    var list = fx.list;
    for (var i = list.length - 1; i >= 0; i--) {
      var p = list[i];
      p.age += dt;
      if (p.age >= p.life) { list.splice(i, 1); continue; }
      if (p.type === 'ring') p.r += p.vr * dt;
      else if (p.type === 'flash') { /* fades in place */ }
      else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.type === 'dust' || p.type === 'smoke') { p.vy -= 20 * dt; p.vx *= 0.98; }
        if (p.type === 'shard' || p.type === 'confetti') { p.vy += 500 * dt; p.angle += p.va * dt; p.vx *= 0.99; }
        if (p.type === 'spark') p.vy += 300 * dt;
      }
    }
  }

  function draw(fx, ctx) {
    var list = fx.list;
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      var t = 1 - p.age / p.life;
      if (p.type === 'dust' || p.type === 'smoke') {
        ctx.globalAlpha = t * 0.55;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + (1 - t) * 0.8), 0, Math.PI * 2); ctx.fill();
      } else if (p.type === 'shard' || p.type === 'confetti') {
        ctx.globalAlpha = t;
        ctx.fillStyle = p.color;
        ctx.save();
        ctx.translate(p.x, p.y); ctx.rotate(p.angle);
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      } else if (p.type === 'spark') {
        ctx.globalAlpha = t;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * t + 0.5, 0, Math.PI * 2); ctx.fill();
      } else if (p.type === 'ring') {
        ctx.globalAlpha = t * 0.8;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3 * t + 1;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
      } else if (p.type === 'flash') {
        ctx.globalAlpha = t * 0.5;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.4 - t * 0.4), 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  TY.FX = {
    makeFX: makeFX,
    dust: function (fx, x, y, n, c) { dust(fx, x, y, n, c); },
    shards: function (fx, x, y, vx, vy, c) { shards(fx, x, y, vx, vy, c); },
    sparks: function (fx, x, y, n, c) { sparks(fx, x, y, n, c); },
    ring: function (fx, x, y, c) { ring(fx, x, y, c); },
    boom: function (fx, x, y, r) { boom(fx, x, y, r); },
    confetti: function (fx, x, y) { confetti(fx, x, y); },
    update: update, draw: draw
  };
})();
