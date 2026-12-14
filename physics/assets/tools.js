/* 高中物理 · 交互工具（纯前端） */
(function () {
  'use strict';
  var MP = window.MathPlot;
  var AMBER = '#f0c074', GOLD = '#caa14a', GREY = '#8a7c68';

  function val(id) { var e = document.getElementById(id); var v = parseFloat(e.value); return isFinite(v) ? v : 0; }
  function num(v, n) { return (Math.round(v * Math.pow(10, n || 2)) / Math.pow(10, n || 2)); }

  // ---- 工具一：匀变速直线运动 ----
  function initUV() {
    var canvas = document.getElementById('uv-canvas'); if (!canvas) return;
    var out = document.getElementById('uv-out');
    function draw() {
      var v0 = val('uv-v0'), a = val('uv-a'), t = val('uv-t');
      if (t <= 0) { out.textContent = '时间 t 需大于 0。'; return; }
      var vt = v0 + a * t, x = v0 * t + 0.5 * a * t * t;
      out.textContent =
        '末速度  v = v₀ + at = ' + num(vt) + ' m/s\n' +
        '位移    x = v₀t + ½at² = ' + num(x) + ' m\n' +
        (a === 0 ? '匀速直线运动。' : (a > 0 ? '匀加速，速度持续增大。' : '匀减速，注意是否先减速到 0。'));
      var s = MP.setup(canvas, 340);
      var W = s.W, H = s.H;
      var ymin = Math.min(0, v0, vt) - 1, ymax = Math.max(0, v0, vt) + 1;
      var map = MP.drawFrame(s.ctx, W, H, 0, t, ymin, ymax);
      // 面积（位移）填充
      s.ctx.fillStyle = 'rgba(224,164,88,.16)';
      s.ctx.beginPath();
      s.ctx.moveTo(map.sx(0), map.sy(0));
      s.ctx.lineTo(map.sx(0), map.sy(v0));
      for (var i = 0; i <= 60; i++) { var tt = i / 60 * t; s.ctx.lineTo(map.sx(tt), map.sy(v0 + a * tt)); }
      s.ctx.lineTo(map.sx(t), map.sy(0)); s.ctx.closePath(); s.ctx.fill();
      // 速度线
      s.ctx.strokeStyle = AMBER; s.ctx.lineWidth = 2;
      s.ctx.beginPath(); s.ctx.moveTo(map.sx(0), map.sy(v0)); s.ctx.lineTo(map.sx(t), map.sy(vt)); s.ctx.stroke();
      MP.drawPoint(s.ctx, map, 0, v0, GOLD); MP.drawPoint(s.ctx, map, t, vt, GOLD);
    }
    ['uv-v0', 'uv-a', 'uv-t'].forEach(function (id) { document.getElementById(id).addEventListener('input', draw); });
    draw();
  }

  // ---- 工具二：抛体运动模拟 ----
  var projRAF = null;
  function initProjectile() {
    var canvas = document.getElementById('pr-canvas'); if (!canvas) return;
    var out = document.getElementById('pr-out');
    var g = 9.8;
    function read() {
      var mode = document.getElementById('pr-mode').value;
      var v0 = Math.abs(val('pr-v0')), h = Math.abs(val('pr-h'));
      var ang = val('pr-ang') * Math.PI / 180;
      var vx, vy, y0, label;
      if (mode === 'horiz') { vx = v0; vy = 0; y0 = h; label = '平抛: 水平 v₀=' + num(v0) + ' m/s, 高 h=' + num(h) + ' m'; }
      else if (mode === 'vert') { vx = 0; vy = v0; y0 = 0; label = '竖直上抛: v₀=' + num(v0) + ' m/s'; }
      else { vx = v0 * Math.cos(ang); vy = v0 * Math.sin(ang); y0 = 0; label = '斜抛: v₀=' + num(v0) + ' m/s, θ=' + num(val('pr-ang')) + '°'; }
      return { vx: vx, vy: vy, y0: y0, label: label };
    }
    function trajectory(p) {
      var pts = [], t = 0, dt = 0.01;
      while (t < 60) {
        var x = p.vx * t, y = p.y0 + p.vy * t - 0.5 * g * t * t;
        pts.push([x, y]);
        if (y <= 0 && t > 0) { pts.push([p.vx * t, 0]); break; }
        t += dt;
      }
      return pts;
    }
    function play() {
      if (projRAF) cancelAnimationFrame(projRAF);
      var p = read();
      var pts = trajectory(p);
      var T = pts.length ? pts[pts.length - 1][0] : 1;
      var xmax = Math.max(1, T * 1.05), ymax = Math.max(1, Math.max.apply(null, pts.map(function (q) { return q[1]; })) * 1.1);
      out.textContent = p.label + '\n射程 ≈ ' + num(xmax) + ' m';
      var s = MP.setup(canvas, 340), W = s.W, H = s.H;
      function render(progress) {
        var idx = Math.floor(progress * (pts.length - 1));
        var cur = pts[idx];
        var ctx = s.ctx;
        ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#0a0806'; ctx.fillRect(0, 0, W, H);
        var sx = function (x) { return 20 + x / xmax * (W - 40); };
        var sy = function (y) { return H - 24 - y / ymax * (H - 50); };
        // 地面
        ctx.strokeStyle = '#3a2e1d'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(20, H - 24); ctx.lineTo(W - 20, H - 24); ctx.stroke();
        // 轨迹
        ctx.strokeStyle = 'rgba(224,164,88,.45)'; ctx.lineWidth = 1.5; ctx.beginPath();
        pts.forEach(function (q, i) { if (i === 0) ctx.moveTo(sx(q[0]), sy(q[1])); else ctx.lineTo(sx(q[0]), sy(q[1])); });
        ctx.stroke();
        // 当前球
        ctx.fillStyle = AMBER; ctx.beginPath(); ctx.arc(sx(cur[0]), sy(Math.max(0, cur[1])), 6, 0, 7); ctx.fill();
        if (progress < 1) projRAF = requestAnimationFrame(function () { render(Math.min(1, progress + 0.012)); });
      }
      render(0);
    }
    document.getElementById('pr-go').addEventListener('click', play);
    document.getElementById('pr-mode').addEventListener('change', play);
    ['pr-v0', 'pr-h', 'pr-ang'].forEach(function (id) { document.getElementById(id).addEventListener('input', play); });
    play();
  }

  // ---- 工具三：力的合成 ----
  function initForces() {
    var canvas = document.getElementById('fc-canvas'); if (!canvas) return;
    var out = document.getElementById('fc-out');
    function draw() {
      var f1 = Math.abs(val('fc-f1')), a1 = val('fc-a1') * Math.PI / 180;
      var f2 = Math.abs(val('fc-f2')), a2 = val('fc-a2') * Math.PI / 180;
      var x1 = f1 * Math.cos(a1), y1 = f1 * Math.sin(a1);
      var x2 = f2 * Math.cos(a2), y2 = f2 * Math.sin(a2);
      var sx = x1 + x2, sy = y1 + y2, R = Math.hypot(sx, sy);
      var ang = R ? Math.atan2(sy, sx) * 180 / Math.PI : 0;
      out.textContent =
        'F₁ = (' + num(x1) + ', ' + num(y1) + ')，|F₁| = ' + num(f1) + '\n' +
        'F₂ = (' + num(x2) + ', ' + num(y2) + ')，|F₂| = ' + num(f2) + '\n' +
        '合力 F = F₁ + F₂ = (' + num(sx) + ', ' + num(sy) + ')\n' +
        '|F| = ' + num(R) + ' N，方向与 x 轴约 ' + num(ang) + '°';
      var s = MP.setup(canvas, 340), W = s.W, H = s.H, cx = W / 2, cy = H / 2, sc = 16;
      var ctx = s.ctx;
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#0a0806'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(224,164,88,.2)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(W, cy); ctx.moveTo(cx, 0); ctx.lineTo(cx, H); ctx.stroke();
      function vec(vx, vy, col) { var ex = cx + vx * sc, ey = cy - vy * sc; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ex, ey); ctx.stroke(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(ex, ey, 4, 0, 7); ctx.fill(); }
      vec(x1, y1, AMBER); vec(x2, y2, GOLD); vec(sx, sy, '#efe9df');
      ctx.strokeStyle = 'rgba(239,233,223,.4)'; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(cx + x1 * sc, cy - y1 * sc); ctx.lineTo(cx + sx * sc, cy - sy * sc); ctx.lineTo(cx + x2 * sc, cy - y2 * sc); ctx.stroke(); ctx.setLineDash([]);
    }
    ['fc-f1', 'fc-a1', 'fc-f2', 'fc-a2'].forEach(function (id) { document.getElementById(id).addEventListener('input', draw); });
    draw();
  }

  // ---- 工具四：简谐运动 ----
  var shmRAF = null;
  function initSHM() {
    var canvas = document.getElementById('shm-canvas'); if (!canvas) return;
    var out = document.getElementById('shm-out');
    function play() {
      if (shmRAF) cancelAnimationFrame(shmRAF);
      var A = Math.abs(val('shm-a')), w = Math.abs(val('shm-w')), ph = val('shm-p') * Math.PI / 180;
      out.textContent = 'x = ' + num(A) + '·cos(' + num(w) + 't + ' + num(val('shm-p')) + '°)\n振幅 A=' + num(A) + '，角频率 ω=' + num(w) + ' rad/s，周期 T=' + num(2 * Math.PI / (w || 1)) + ' s';
      var s = MP.setup(canvas, 340), W = s.W, H = s.H;
      var t0 = performance.now();
      function render(now) {
        var t = (now - t0) / 1000;
        var x = A * Math.cos(w * t + ph);
        var ctx = s.ctx;
        ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#0a0806'; ctx.fillRect(0, 0, W, H);
        var cy = H / 2, midx = W / 2;
        // 平衡线
        ctx.strokeStyle = '#3a2e1d'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(W, cy); ctx.stroke();
        // x-t 图（滚动）
        ctx.strokeStyle = 'rgba(224,164,88,.5)'; ctx.lineWidth = 1.5; ctx.beginPath();
        for (var i = 0; i <= 120; i++) { var tt = t - 2 + i / 120 * 4; var xx = midx + (tt - t + 2) / 4 * W; var yy = cy - A / (A + 1) * (H / 3) * Math.cos(w * tt + ph); if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy); }
        ctx.stroke();
        // 质量块（横线位置表示位移）
        var bx = midx + x / (A + 1) * (W / 3);
        ctx.fillStyle = AMBER; ctx.beginPath(); ctx.arc(bx, cy, 12, 0, 7); ctx.fill();
        out.textContent = out.textContent.split('\n')[0] + '\n' + out.textContent.split('\n')[1] + '\n当前 t=' + num(t) + ' s, x=' + num(x) + ' m';
        shmRAF = requestAnimationFrame(render);
      }
      shmRAF = requestAnimationFrame(render);
    }
    document.getElementById('shm-go').addEventListener('click', play);
    ['shm-a', 'shm-w', 'shm-p'].forEach(function (id) { document.getElementById(id).addEventListener('input', play); });
    play();
  }

  function ready() {
    initUV(); initProjectile(); initForces(); initSHM();
    document.documentElement.classList.add('js-anim');
    document.querySelectorAll('.fade').forEach(function (e) { e.classList.add('in'); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
