/* Tumbleyard — render: everything the player sees, drawn on one canvas.
   Dusk sky, workshop yard, materials with texture, ropes, and the title
   screen. Nothing here touches the physics. */
(function () {
  'use strict';
  var TY = window.TY = window.TY || {};
  var CFG = TY.CFG;
  var MATS = TY.MATERIALS;

  var clouds = [];
  for (var ci = 0; ci < 6; ci++) {
    clouds.push({ x: (ci * 271) % 1280, y: 60 + (ci * 53) % 140, s: 0.7 + (ci % 3) * 0.35, v: 4 + ci });
  }

  function draw(g, ctx, view) {
    var W = CFG.worldW, H = CFG.worldH;
    drawSky(ctx, W, H, g.time);
    drawHills(ctx, W, H);
    drawGround(ctx, W, H, g);
    drawTowerLine(ctx, g);
    drawFlag(ctx, g);
    drawJoints(g, ctx);
    drawBodies(g, ctx);
    TY.FX.draw(g.fx, ctx);
    if (g.title) drawTitle(ctx, W, H, g.time);
    if (view && view.grab) drawGrabLine(g, ctx, view);
  }

  function drawSky(ctx, W, H, t) {
    var grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#232f52');
    grad.addColorStop(0.45, '#5d4a7a');
    grad.addColorStop(0.75, '#c97a54');
    grad.addColorStop(1, '#e8a35c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    /* Low sun with a soft halo. */
    var sx = 1050, sy = 430;
    var halo = ctx.createRadialGradient(sx, sy, 10, sx, sy, 190);
    halo.addColorStop(0, 'rgba(255, 214, 130, 0.85)');
    halo.addColorStop(0.35, 'rgba(255, 170, 90, 0.28)');
    halo.addColorStop(1, 'rgba(255, 170, 90, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sx - 200, sy - 200, 400, 400);
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(sx, sy, 42, 0, Math.PI * 2); ctx.fill();
    /* Drifting clouds. */
    ctx.fillStyle = 'rgba(255, 235, 220, 0.20)';
    for (var i = 0; i < clouds.length; i++) {
      var c = clouds[i];
      var cx = ((c.x + t * c.v) % (W + 240)) - 120;
      ctx.beginPath();
      ctx.ellipse(cx, c.y, 70 * c.s, 16 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 34 * c.s, c.y + 6, 44 * c.s, 12 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHills(ctx, W, H) {
    ctx.fillStyle = '#3a3f66';
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.quadraticCurveTo(220, 470, 460, 545);
    ctx.quadraticCurveTo(700, 610, 900, 540);
    ctx.quadraticCurveTo(1100, 480, 1280, 555);
    ctx.lineTo(1280, 720); ctx.lineTo(0, 720);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2c3252';
    ctx.beginPath();
    ctx.moveTo(0, 600);
    ctx.quadraticCurveTo(300, 530, 620, 590);
    ctx.quadraticCurveTo(950, 640, 1280, 585);
    ctx.lineTo(1280, 720); ctx.lineTo(0, 720);
    ctx.closePath(); ctx.fill();
  }

  function drawGround(ctx, W, H, g) {
    var gy = CFG.groundY;
    /* Left floor. */
    groundSlab(ctx, 0, gy, CFG.gapX0, H - gy, '#7a5a38', '#5d4226');
    /* Right floor. */
    groundSlab(ctx, CFG.gapX1, gy, W - CFG.gapX1, H - gy, '#7a5a38', '#5d4226');
    /* Grass strips on top. */
    ctx.fillStyle = '#6f9a4e';
    ctx.fillRect(0, gy, CFG.gapX0, 10);
    ctx.fillRect(CFG.gapX1, gy, W - CFG.gapX1, 10);
    ctx.fillStyle = '#8fbf6a';
    ctx.fillRect(0, gy, CFG.gapX0, 3);
    ctx.fillRect(CFG.gapX1, gy, W - CFG.gapX1, 3);
    /* Cliff faces inside the gap: strata lines. */
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    for (var i = 0; i < 4; i++) {
      var y = gy + 18 + i * 16;
      ctx.beginPath(); ctx.moveTo(CFG.gapX0 - 2, y); ctx.lineTo(CFG.gapX0 + 26, y + 4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(CFG.gapX1 + 2, y); ctx.lineTo(CFG.gapX1 - 26, y + 4); ctx.stroke();
    }
    /* "THE GAP" label under the cliffs, for the challenge. */
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('— THE GAP —', (CFG.gapX0 + CFG.gapX1) / 2, gy + 62);
    ctx.textAlign = 'left';
  }

  function groundSlab(ctx, x, y, w, h, c1, c2) {
    ctx.fillStyle = c1;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = c2;
    /* Speckles for dirt texture. */
    for (var i = 0; i < w * h / 2600; i++) {
      var px = x + ((i * 97) % w), py = y + 14 + ((i * 61) % (h - 16));
      ctx.fillRect(px, py, 3, 2);
    }
  }

  function drawTowerLine(ctx, g) {
    /* Blue dashed line: stack six settled boxes above it. */
    ctx.save();
    ctx.strokeStyle = 'rgba(120, 200, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(60, 400); ctx.lineTo(340, 400); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(120, 200, 255, 0.9)';
    ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
    ctx.fillText('TOWER LINE — stack 6 boxes above', 66, 392);
    ctx.restore();
  }

  function drawFlag(ctx, g) {
    var fx = g.flagX, fy = CFG.groundY;
    ctx.strokeStyle = '#e8e2d0';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 110); ctx.stroke();
    var wave = Math.sin(g.time * 3) * 5;
    ctx.fillStyle = '#e84a5f';
    ctx.beginPath();
    ctx.moveTo(fx, fy - 110);
    ctx.quadraticCurveTo(fx + 26, fy - 108 + wave, fx + 48, fy - 100 + wave);
    ctx.lineTo(fx, fy - 86);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd23d';
    ctx.beginPath(); ctx.arc(fx + 4, fy - 114, 5, 0, Math.PI * 2); ctx.fill();
  }

  function drawJoints(g, ctx) {
    var joints = g.world.joints;
    for (var i = 0; i < joints.length; i++) {
      var j = joints[i];
      var pa = TY.Joints.anchorWorld(j.a, j.la);
      var pb = TY.Joints.anchorWorld(j.b, j.lb);
      if (j.type === 'rope') {
        var sag = Math.max(0, Math.abs(pb.x - pa.x) * 0.08 + 10);
        var mx = (pa.x + pb.x) / 2, my = (pa.y + pb.y) / 2 + sag;
        ctx.strokeStyle = '#d8c49a';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(pa.x, pa.y);
        ctx.quadraticCurveTo(mx, my, pb.x, pb.y);
        ctx.stroke();
        ctx.strokeStyle = '#a68d5f';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(pa.x, pa.y);
        ctx.quadraticCurveTo(mx, my, pb.x, pb.y);
        ctx.stroke();
      } else {
        ctx.strokeStyle = '#3a2c18';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
        ctx.fillStyle = '#ffd23d';
        ctx.beginPath(); ctx.arc((pa.x + pb.x) / 2, (pa.y + pb.y) / 2, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#8a6d1f';
        ctx.beginPath(); ctx.arc((pa.x + pb.x) / 2, (pa.y + pb.y) / 2, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  function drawBodies(g, ctx) {
    var bodies = g.world.bodies;
    for (var i = 0; i < bodies.length; i++) {
      var b = bodies[i];
      if (b.dead) continue;
      if (b.tag === 'crane') { drawCranePart(ctx, b); continue; }
      if (b.fixed && b.hw <= 4) continue; /* rope anchors are invisible */
      drawBody(g, ctx, b);
    }
  }

  function drawCranePart(ctx, b) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    ctx.fillStyle = '#f2a541';
    ctx.fillRect(-b.hw, -b.hh, b.hw * 2, b.hh * 2);
    ctx.fillStyle = '#c77f22';
    ctx.fillRect(-b.hw, -b.hh, b.hw * 2, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (var x = -b.hw + 12; x < b.hw; x += 28) ctx.fillRect(x, -b.hh + 4, 3, b.hh * 2 - 8);
    ctx.restore();
  }

  function drawBody(g, ctx, b) {
    var mat = MATS[b.mat];
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    /* Soft shadow under the body, on the ground only when close. */
    ctx.restore();
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    if (b.kind === 'circle') drawCircleBody(ctx, b, mat, g);
    else drawBoxBody(ctx, b, mat, g);
    ctx.restore();
    /* Star glint. */
    if (b.tag === 'star') {
      var tw = 0.6 + 0.4 * Math.sin(g.time * 4);
      ctx.save();
      ctx.globalAlpha = tw;
      ctx.fillStyle = '#fff6c8';
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  function drawCircleBody(ctx, b, mat, g) {
    var grad = ctx.createRadialGradient(-b.r * 0.35, -b.r * 0.4, b.r * 0.1, 0, 0, b.r);
    grad.addColorStop(0, mat.light);
    grad.addColorStop(0.7, mat.color);
    grad.addColorStop(1, mat.dark);
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (b.mat === 'tnt') {
      ctx.fillStyle = '#fff2cf';
      ctx.font = 'bold ' + Math.round(b.r * 0.7) + 'px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TNT', 0, 1);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      /* Fuse spark. */
      var sp = 0.5 + 0.5 * Math.sin(g.time * 10);
      ctx.fillStyle = 'rgba(255, 210, 80, ' + sp + ')';
      ctx.beginPath(); ctx.arc(0, -b.r - 2, 3, 0, Math.PI * 2); ctx.fill();
    } else if (b.mat === 'gold') {
      drawStarShape(ctx, 0, 0, b.r * 0.95, b.r * 0.45, 5);
      ctx.fillStyle = '#ffe08a';
      ctx.fill();
      ctx.strokeStyle = '#a67c1a';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (b.mat === 'glass' || b.mat === 'ice') {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-b.r * 0.5, -b.r * 0.3); ctx.lineTo(b.r * 0.1, b.r * 0.5); ctx.stroke();
    } else if (b.tag === 'wrecking') {
      /* Steel ball with chain link and spikes. */
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      for (var i = 0; i < 8; i++) {
        var a = (i / 8) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(Math.cos(a) * b.r * 0.85, Math.sin(a) * b.r * 0.85, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  function drawStarShape(ctx, x, y, rOut, rIn, points) {
    ctx.beginPath();
    for (var i = 0; i < points * 2; i++) {
      var r = i % 2 === 0 ? rOut : rIn;
      var a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
      var px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawBoxBody(ctx, b, mat, g) {
    var w = b.hw * 2, h = b.hh * 2;
    ctx.fillStyle = mat.color;
    roundRect(ctx, -b.hw, -b.hh, w, h, Math.min(5, b.hh));
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    roundRect(ctx, -b.hw, -b.hh, w, h, Math.min(5, b.hh));
    ctx.stroke();
    if (b.mat === 'wood') {
      ctx.strokeStyle = 'rgba(90, 55, 20, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-b.hw + 4, 0);
      ctx.bezierCurveTo(-b.hw * 0.3, -b.hh * 0.3, b.hw * 0.3, b.hh * 0.3, b.hw - 4, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-b.hw + 4, -b.hh * 0.45);
      ctx.lineTo(b.hw - 4, -b.hh * 0.45);
      ctx.stroke();
      if (b.cracked) {
        ctx.strokeStyle = 'rgba(40, 20, 5, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-b.hw * 0.4, -b.hh);
        ctx.lineTo(-b.hw * 0.1, 0);
        ctx.lineTo(-b.hw * 0.5, b.hh);
        ctx.stroke();
      }
    } else if (b.mat === 'steel') {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(-b.hw + 3, -b.hh + 3, w - 6, 4);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      var riv = [[-b.hw + 7, -b.hh + 7], [b.hw - 7, -b.hh + 7], [-b.hw + 7, b.hh - 7], [b.hw - 7, b.hh - 7]];
      for (var i = 0; i < riv.length; i++) {
        ctx.beginPath(); ctx.arc(riv[i][0], riv[i][1], 2.5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (b.mat === 'glass') {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(-b.hw + 3, -b.hh + 3, w - 6, 5);
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath(); ctx.moveTo(-b.hw + 6, b.hh - 4); ctx.lineTo(b.hw - 8, -b.hh + 6); ctx.stroke();
    } else if (b.mat === 'ice') {
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(-b.hw + 3, -b.hh + 3, w - 6, 5);
    }
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawGrabLine(g, ctx, view) {
    if (!view.grab || !view.grab.body) return;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(view.grab.body.x, view.grab.body.y);
    ctx.lineTo(view.grab.x, view.grab.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawTitle(ctx, W, H, t) {
    /* Soft scrim so the title reads over the busy yard. */
    var scrim = ctx.createLinearGradient(0, 0, 0, H);
    scrim.addColorStop(0, 'rgba(10, 14, 34, 0.55)');
    scrim.addColorStop(0.55, 'rgba(10, 14, 34, 0.25)');
    scrim.addColorStop(1, 'rgba(10, 14, 34, 0.6)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, W, H);
    var bob = Math.sin(t * 1.4) * 4;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3d6';
    ctx.shadowColor = 'rgba(255, 170, 80, 0.7)';
    ctx.shadowBlur = 30;
    ctx.font = 'bold 92px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.fillText('TUMBLEYARD', W / 2, 250 + bob);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.fillText('a physics sandbox — build it, break it, rebuild it', W / 2, 296 + bob);
    ctx.fillStyle = '#ffffff';
    ctx.font = '18px "Trebuchet MS", sans-serif';
    ctx.fillText('Drag bodies · stack boxes · bridge the gap · blow things up', W / 2, 340 + bob);
    var pulse = 0.6 + 0.4 * Math.sin(t * 3);
    ctx.fillStyle = 'rgba(255, 255, 255, ' + pulse + ')';
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.fillText('CLICK TO PLAY', W / 2, 560);
    ctx.textAlign = 'left';
  }

  TY.Render = { draw: draw };
})();
