/* Tumbleyard — hud: the DOM chrome around the canvas. Top bar with the
   title and stars, the challenge panel, the build toolbar, the message
   line. The canvas draws the game; the DOM draws the tools. */
(function () {
  'use strict';
  var TY = window.TY = window.TY || {};
  var CFG = TY.CFG;

  var TOOL_ICONS = {
    grab: '✋', box: '■', ball: '●', plank: '▬', steel: '▣', glass: '◇',
    rope: '➰', pin: '◎', tnt: '💣', eraser: '⌫', wind: '≋', clear: '✕'
  };

  function build(g, onTool) {
    var hud = {};
    var top = document.getElementById('topbar');
    top.innerHTML =
      '<span class="brand">TUMBLEYARD</span>' +
      '<span class="tagline">build · break · rebuild</span>' +
      '<span class="spacer"></span>' +
      '<span class="stars" id="hud-stars">☆ ☆ ☆</span>' +
      '<span class="count" id="hud-count"></span>' +
      '<button class="mini" id="hud-mute" title="Mute (M)">♪</button>' +
      '<button class="mini" id="hud-pause" title="Pause (Space)">II</button>' +
      '<button class="mini" id="hud-reset" title="Fresh yard (R)">↺</button>';
    var panel = document.getElementById('challenges');
    var html = '<div class="panel-title">CHALLENGES</div>';
    TY.CHALLENGES.forEach(function (c) {
      html += '<div class="challenge" id="ch-' + c.id + '">' +
        '<span class="ch-star">☆</span>' +
        '<div><div class="ch-name">' + c.name + '</div>' +
        '<div class="ch-goal">' + c.goal + '</div></div></div>';
    });
    html += '<div class="panel-foot" id="hud-stats"></div>';
    panel.innerHTML = html;
    var bar = document.getElementById('toolbar');
    var barHtml = '';
    TY.TOOLS.forEach(function (t) {
      barHtml += '<button class="tool" data-tool="' + t.id + '" title="' + t.name + ' — ' + t.hint + ' (' + t.key + ')">' +
        '<span class="ic">' + (TOOL_ICONS[t.id] || '•') + '</span>' +
        '<span class="nm">' + t.name + '</span>' +
        '<span class="ky">' + t.key + '</span></button>';
    });
    bar.innerHTML = barHtml;
    bar.addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-tool]');
      if (!btn) return;
      onTool(btn.getAttribute('data-tool'));
    });
    document.getElementById('hud-mute').addEventListener('click', function () {
      g.muted = !g.muted;
      g.audio.muted = g.muted;
      this.textContent = g.muted ? '✕' : '♪';
    });
    document.getElementById('hud-pause').addEventListener('click', function () {
      g.paused = !g.paused;
      this.textContent = g.paused ? '▶' : 'II';
    });
    document.getElementById('hud-reset').addEventListener('click', function () {
      TY.World.reset(g);
    });
    hud.top = top; hud.panel = panel; hud.bar = bar;
    return hud;
  }

  function update(g, hud, fps) {
    var stars = '★'.repeat(TY.World.starCount(g)) + '☆'.repeat(3 - TY.World.starCount(g));
    var st = document.getElementById('hud-stars');
    if (st) st.textContent = stars.split('').join(' ');
    var count = document.getElementById('hud-count');
    if (count) {
      var dyn = 0;
      for (var i = 0; i < g.world.bodies.length; i++) if (!g.world.bodies[i].fixed) dyn++;
      count.textContent = dyn + ' bodies · ' + fps + ' fps';
    }
    TY.CHALLENGES.forEach(function (c) {
      var el = document.getElementById('ch-' + c.id);
      if (!el) return;
      el.classList.toggle('done', !!g.stars[c.id]);
      var s = el.querySelector('.ch-star');
      if (s) s.textContent = g.stars[c.id] ? '★' : '☆';
    });
    var stats = document.getElementById('hud-stats');
    if (stats) stats.textContent = 'Built ' + g.built + ' · broke ' + g.broken + ' · fell off ' + g.fell;
    var msg = document.getElementById('message');
    if (msg) {
      if (g.time < g.messageUntil && g.message) {
        msg.textContent = g.message;
        msg.classList.add('show');
      } else msg.classList.remove('show');
    }
    var btns = document.querySelectorAll('#toolbar .tool');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('active', btns[i].getAttribute('data-tool') === g.tool);
    }
  }

  TY.HUD = { build: build, update: update };
})();
