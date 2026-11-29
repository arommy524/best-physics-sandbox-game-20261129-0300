/* Tumbleyard — main: boot, the fixed-step loop, impact sounds and breaks,
   wind gusts, resize. The game object lives on window.TY.game so the
   playtest driver can inspect it. */
(function () {
  'use strict';
  var TY = window.TY = window.TY || {};
  var CFG = TY.CFG;

  var canvas, ctx, hud, input, game;
  var scale = 1, offsetX = 0, offsetY = 0;
  var last = 0, acc = 0, fps = 60, fpsCount = 0, fpsTime = 0;

  function boot() {
    canvas = document.getElementById('game');
    ctx = canvas.getContext('2d');
    var params = new URLSearchParams(window.location.search);
    var seed = parseInt(params.get('seed') || String(CFG.seed), 10) || CFG.seed;
    game = TY.World.makeGame(seed);
    game.tool = 'grab';
    hud = TY.HUD.build(game, function (tool) { TY.Input.setTool(game, tool); });
    input = TY.Input.makeInput(game, canvas, toWorld);
    window.TY.game = game;
    resize();
    window.addEventListener('resize', resize);
    var shot = params.get('shot');
    if (shot) {
      TY.Shots.stage(game, shot);
      game.title = (shot === 'title');
      window.__shotReady = true;
      window.__shotName = shot;
    } else {
      game.title = true;
    }
    requestAnimationFrame(frame);
  }

  function resize() {
    var w = window.innerWidth, h = window.innerHeight;
    canvas.width = w; canvas.height = h;
    scale = Math.min(w / CFG.worldW, h / CFG.worldH);
    offsetX = (w - CFG.worldW * scale) / 2;
    offsetY = (h - CFG.worldH * scale) / 2;
  }

  function toWorld(ev) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left - offsetX) / scale,
      y: (ev.clientY - rect.top - offsetY) / scale
    };
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (!last) last = now;
    var dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    fpsCount++; fpsTime += dt;
    if (fpsTime >= 0.5) { fps = Math.round(fpsCount / fpsTime); fpsCount = 0; fpsTime = 0; }
    if (!game.paused) {
      acc += dt;
      var step = 1 / 60;
      var n = 0;
      while (acc >= step && n < 4) {
        tick(step);
        acc -= step;
        n++;
      }
      if (n === 4) acc = 0;
    }
    draw();
    TY.HUD.update(game, hud, fps);
  }

  function tick(dt) {
    game.time += dt;
    TY.Input.applyGrab(game, input);
    if (game.time < game.windUntil) {
      for (var i = 0; i < game.world.bodies.length; i++) {
        var b = game.world.bodies[i];
        if (!b.fixed && !b.dead) b.vx += game.windDir * 900 * dt;
      }
    }
    var impacts = TY.Physics.step(game.world, dt, {
      onFall: function (b) { game.fell++; }
    });
    for (var j = 0; j < impacts.length; j++) {
      var im = impacts[j];
      if (im.speed < 90) continue;
      var kind = TY.Materials.handleImpact(game.world, game.fx, im.a, im.speed);
      if (!kind) kind = TY.Materials.handleImpact(game.world, game.fx, im.b, im.speed);
      if (kind === 'explode') {
        TY.Audio.boomSound(game.audio);
        game.broken++;
      } else if (kind === 'shatter') {
        TY.Audio.shatterSound(game.audio);
        game.broken++;
      } else if (kind === 'split') {
        game.broken++;
      } else if (im.speed > 140) {
        TY.Audio.thud(game.audio, im.speed);
        if (im.speed > 320) TY.FX.dust(game.fx, im.x, im.y, 3, '#cbb98f');
      }
    }
    TY.FX.update(game.fx, dt);
    TY.World.checkChallenges(game);
  }

  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#10142a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    TY.Render.draw(game, ctx, { grab: input.grab ? { body: input.grab.body, x: input.mouse.x, y: input.mouse.y } : null });
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
