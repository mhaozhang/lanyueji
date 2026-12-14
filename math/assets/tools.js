/* 高中数学 · 交互工具（纯前端） */
(function () {
  'use strict';
  var MP = window.MathPlot;

  function autoRange(fn, xmin, xmax) {
    var lo = Infinity, hi = -Infinity;
    for (var i = 0; i <= 240; i++) {
      var x = xmin + i / 240 * (xmax - xmin);
      var y = fn(x);
      if (isFinite(y)) { if (y < lo) lo = y; if (y > hi) hi = y; }
    }
    if (!isFinite(lo) || !isFinite(hi) || lo === hi) return [-10, 10];
    var pad = (hi - lo) * 0.12 || 1;
    return [lo - pad, hi + pad];
  }

  // ---- 工具一：函数绘图器 ----
  function initPlotter() {
    var canvas = document.getElementById('plt-canvas');
    if (!canvas) return;
    var expr = document.getElementById('plt-expr');
    var out = document.getElementById('plt-out');
    var aEl = document.getElementById('plt-a'), bEl = document.getElementById('plt-b'), cEl = document.getElementById('plt-c');
    var av = document.getElementById('plt-av'), bv = document.getElementById('plt-bv'), cv = document.getElementById('plt-cv');
    var xmin = -10, xmax = 10;

    function draw() {
      var p = { a: parseFloat(aEl.value) || 0, b: parseFloat(bEl.value) || 0, c: parseFloat(cEl.value) || 0 };
      av.textContent = p.a; bv.textContent = p.b; cv.textContent = p.c;
      var res = MP.compile(expr.value);
      if (res.error) { out.textContent = '表达式有误：' + res.error; return; }
      var fn = res.fn;
      var s = MP.setup(canvas, 360);
      var yr = autoRange(function (x) { return fn(x, p); }, xmin, xmax);
      var map = MP.drawFrame(s.ctx, s.W, s.H, xmin, xmax, yr[0], yr[1]);
      MP.plotCurve(s.ctx, map, function (x) { return fn(x, p); }, xmin, xmax, '#7fe0c8');
      out.textContent = '已绘制  y = ' + expr.value + '   （参数 a=' + p.a + ', b=' + p.b + ', c=' + p.c + '）';
    }
    [expr, aEl, bEl, cEl].forEach(function (e) {
      e.addEventListener('input', draw); e.addEventListener('change', draw);
    });
    draw();
  }

  // ---- 工具二：二次函数配方 ----
  function initQuad() {
    var canvas = document.getElementById('quad-canvas');
    if (!canvas) return;
    var a = document.getElementById('q-a'), b = document.getElementById('q-b'), c = document.getElementById('q-c');
    var out = document.getElementById('quad-out');
    function draw() {
      var A = parseFloat(a.value), B = parseFloat(b.value), C = parseFloat(c.value);
      if (!isFinite(A) || A === 0) { out.textContent = '请输入非零的 a。'; return; }
      var D = B * B - 4 * A * C;
      var h = -B / (2 * A), k = -D / (4 * A);
      var info = '解析式：y = ' + A + 'x² ' + (B >= 0 ? '+' : '−') + Math.abs(B) + 'x ' + (C >= 0 ? '+' : '−') + Math.abs(C) + '\n';
      info += '配方：y = ' + A + '(x ' + (h >= 0 ? '−' : '+') + Math.abs(h) + ')² ' + (k >= 0 ? '+' : '−') + Math.abs(k) + '\n';
      info += '对称轴 x = ' + MP.round(h) + '；顶点 (' + MP.round(h) + ', ' + MP.round(k) + ')\n';
      info += '判别式 Δ = ' + MP.round(D) + '；';
      if (D > 1e-9) {
        var r1 = (-B + Math.sqrt(D)) / (2 * A), r2 = (-B - Math.sqrt(D)) / (2 * A);
        info += '两个实根 x₁=' + MP.round(r1) + ', x₂=' + MP.round(r2);
      } else if (Math.abs(D) <= 1e-9) {
        info += '一个重根 x = ' + MP.round(-B / (2 * A));
      } else {
        info += '无实根（开口向下/上的抛物线不与 x 轴相交）';
      }
      out.textContent = info;
      var fn = function (x) { return A * x * x + B * x + C; };
      var s = MP.setup(canvas, 360);
      var xmin = h - 6, xmax = h + 6;
      var yr = autoRange(fn, xmin, xmax);
      var map = MP.drawFrame(s.ctx, s.W, s.H, xmin, xmax, yr[0], yr[1]);
      MP.plotCurve(s.ctx, map, fn, xmin, xmax, '#7fe0c8');
      MP.drawPoint(s.ctx, map, h, k, '#caa14a');
      if (D > 1e-9) {
        MP.drawPoint(s.ctx, map, (-B + Math.sqrt(D)) / (2 * A), 0, '#caa14a');
        MP.drawPoint(s.ctx, map, (-B - Math.sqrt(D)) / (2 * A), 0, '#caa14a');
      }
    }
    [a, b, c].forEach(function (e) { e.addEventListener('input', draw); });
    draw();
  }

  // ---- 工具三：平面向量运算 ----
  function initVector() {
    var canvas = document.getElementById('vec-canvas');
    if (!canvas) return;
    var x1 = document.getElementById('v-x1'), y1 = document.getElementById('v-y1');
    var x2 = document.getElementById('v-x2'), y2 = document.getElementById('v-y2');
    var out = document.getElementById('vec-out');
    function draw() {
      var ax = parseFloat(x1.value) || 0, ay = parseFloat(y1.value) || 0;
      var bx = parseFloat(x2.value) || 0, by = parseFloat(y2.value) || 0;
      var sx = ax + bx, sy = ay + by;
      var dot = ax * bx + ay * by;
      var ma = Math.hypot(ax, ay), mb = Math.hypot(bx, by), ms = Math.hypot(sx, sy);
      var cos = (ma && mb) ? dot / (ma * mb) : NaN;
      var ang = isFinite(cos) ? Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI : NaN;
      out.textContent =
        'a = (' + MP.round(ax) + ', ' + MP.round(ay) + ')，|a| = ' + MP.round(ma) + '\n' +
        'b = (' + MP.round(bx) + ', ' + MP.round(by) + ')，|b| = ' + MP.round(mb) + '\n' +
        'a + b = (' + MP.round(sx) + ', ' + MP.round(sy) + ')，|a+b| = ' + MP.round(ms) + '\n' +
        'a·b = ' + MP.round(dot) + (isFinite(ang) ? '；夹角 ≈ ' + MP.round(ang) + '°' : '');
      var s = MP.setup(canvas, 360);
      var W = s.W, H = s.H, cx = W / 2, cy = H / 2, sc = 26;
      var ctx = s.ctx;
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#0a1014'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(78,201,176,.18)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(W, cy); ctx.moveTo(cx, 0); ctx.lineTo(cx, H); ctx.stroke();
      function vec(vx, vy, color) {
        var ex = cx + vx * sc, ey = cy - vy * sc;
        ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.fillStyle = color; ctx.beginPath(); ctx.arc(ex, ey, 4, 0, 7); ctx.fill();
      }
      vec(ax, ay, '#7fe0c8'); vec(bx, by, '#caa14a'); vec(sx, sy, '#e7efea');
      // 平行四边形虚线
      ctx.strokeStyle = 'rgba(231,239,234,.4)'; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(cx + ax * sc, cy - ay * sc); ctx.lineTo(cx + sx * sc, cy - sy * sc); ctx.lineTo(cx + bx * sc, cy - by * sc); ctx.stroke();
      ctx.setLineDash([]);
    }
    [x1, y1, x2, y2].forEach(function (e) { e.addEventListener('input', draw); });
    draw();
  }

  function ready() {
    initPlotter(); initQuad(); initVector();
    var els = document.querySelectorAll('.fade');
    document.documentElement.classList.add('js-anim');
    els.forEach(function (e) { e.classList.add('in'); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
