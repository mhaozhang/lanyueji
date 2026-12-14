/* 数学站 · 本科可视化实验室
   五件纯 canvas 工具：线性变换 / 泰勒逼近 / 傅里叶合成 / 中心极限 / 梯度下降
   复用 MathPlot 的 setup() 与 drawFrame()，零依赖、全本地计算、不上传数据。 */
(function () {
  'use strict';
  var MP = window.MathPlot;
  var TEAL = '#4ec9b0', TEAL2 = '#7fe0c8', GOLD = '#caa14a', PAPER = '#b3c3bb';

  function $(id) { return document.getElementById(id); }
  function out(id, txt) { var e = $(id); if (e) e.textContent = txt; }
  function val(id, txt) { var e = $(id); if (e) e.textContent = txt; }
  function fx(v, n) { return (Math.round(v * Math.pow(10, n)) / Math.pow(10, n)).toFixed(n); }

  /* 建一张带网格与坐标轴的画布 */
  function frame(id, h, xmin, xmax, ymin, ymax) {
    var c = $(id); if (!c || !MP) return null;
    var s = MP.setup(c, h);
    var m = MP.drawFrame(s.ctx, s.W, s.H, xmin, xmax, ymin, ymax);
    m.ctx = s.ctx; m.W = s.W; m.H = s.H;
    m.xmin = xmin; m.xmax = xmax; m.ymin = ymin; m.ymax = ymax;
    return m;
  }
  /* 折线 */
  function poly(m, pts, color, width, dash) {
    var ctx = m.ctx;
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = width || 1.2;
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    var started = false;
    pts.forEach(function (p) {
      if (!isFinite(p[0]) || !isFinite(p[1])) { started = false; return; }
      if (!started) { ctx.moveTo(m.sx(p[0]), m.sy(p[1])); started = true; }
      else ctx.lineTo(m.sx(p[0]), m.sy(p[1]));
    });
    ctx.stroke();
    ctx.restore();
  }
  /* 箭头 */
  function arrow(m, x0, y0, x1, y1, color, label) {
    var ctx = m.ctx;
    var px0 = m.sx(x0), py0 = m.sy(y0), px1 = m.sx(x1), py1 = m.sy(y1);
    ctx.save();
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(px0, py0); ctx.lineTo(px1, py1); ctx.stroke();
    var ang = Math.atan2(py1 - py0, px1 - px0), L = 10;
    ctx.beginPath();
    ctx.moveTo(px1, py1);
    ctx.lineTo(px1 - L * Math.cos(ang - 0.42), py1 - L * Math.sin(ang - 0.42));
    ctx.lineTo(px1 - L * Math.cos(ang + 0.42), py1 - L * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fill();
    if (label) {
      ctx.font = '12px ui-monospace,monospace';
      ctx.fillText(label, px1 + 7, py1 - 6);
    }
    ctx.restore();
  }

  /* ============ ① 线性变换 ============ */
  var la = { a: 1, b: 0.8, c: 0, d: 1 };
  var PRESETS = {
    shear: [1, 0.8, 0, 1], identity: [1, 0, 0, 1], rotate: [0.8, -0.6, 0.6, 0.8],
    scale: [1.8, 0, 0, 1.8], flatten: [1, 2, 0.5, 1], flip: [-1, 0, 0, 1]
  };
  function setLA(v) {
    la.a = v[0]; la.b = v[1]; la.c = v[2]; la.d = v[3];
    ['a', 'b', 'c', 'd'].forEach(function (k) {
      var r = $('la-' + k); if (r) r.value = la[k];
      val('la-' + k + 'v', fx(la[k], 1));
    });
    drawLA();
  }
  function drawLA() {
    var m = frame('la-canvas', 340, -4.4, 4.4, -3.6, 3.6);
    if (!m) return;
    var ctx = m.ctx, k, t, p, first;
    var A = function (x, y) { return [la.a * x + la.b * y, la.c * x + la.d * y]; };

    // 原单位网格（淡）
    ctx.save();
    ctx.strokeStyle = 'rgba(179,195,187,.13)'; ctx.lineWidth = 1;
    for (k = -5; k <= 5; k++) {
      ctx.beginPath(); ctx.moveTo(m.sx(k), m.sy(-5)); ctx.lineTo(m.sx(k), m.sy(5)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(m.sx(-6), m.sy(k)); ctx.lineTo(m.sx(6), m.sy(k)); ctx.stroke();
    }
    ctx.restore();

    // 原单位方格
    ctx.save();
    ctx.strokeStyle = 'rgba(202,161,74,.35)'; ctx.lineWidth = 1;
    ctx.strokeRect(m.sx(0), m.sy(1), m.sx(1) - m.sx(0), m.sy(0) - m.sy(1));
    ctx.restore();

    // 变换后的网格
    ctx.save();
    ctx.strokeStyle = 'rgba(78,201,176,.55)'; ctx.lineWidth = 1.1;
    for (k = -5; k <= 5; k++) {
      first = true; ctx.beginPath();
      for (t = -6; t <= 6.001; t += 0.15) {
        p = A(k, t);
        if (first) { ctx.moveTo(m.sx(p[0]), m.sy(p[1])); first = false; }
        else ctx.lineTo(m.sx(p[0]), m.sy(p[1]));
      }
      ctx.stroke();
      first = true; ctx.beginPath();
      for (t = -6; t <= 6.001; t += 0.15) {
        p = A(t, k);
        if (first) { ctx.moveTo(m.sx(p[0]), m.sy(p[1])); first = false; }
        else ctx.lineTo(m.sx(p[0]), m.sy(p[1]));
      }
      ctx.stroke();
    }
    ctx.restore();

    // 变换后的单位方格（平行四边形）
    var q = [A(0, 0), A(1, 0), A(1, 1), A(0, 1)];
    ctx.save();
    ctx.beginPath();
    q.forEach(function (p2, i) { i ? ctx.lineTo(m.sx(p2[0]), m.sy(p2[1])) : ctx.moveTo(m.sx(p2[0]), m.sy(p2[1])); });
    ctx.closePath();
    ctx.fillStyle = 'rgba(202,161,74,.20)'; ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.restore();

    // 两条基向量
    arrow(m, 0, 0, la.a, la.c, TEAL2, 'Aî = (' + fx(la.a, 1) + ', ' + fx(la.c, 1) + ')');
    arrow(m, 0, 0, la.b, la.d, GOLD, 'Aĵ = (' + fx(la.b, 1) + ', ' + fx(la.d, 1) + ')');

    var det = la.a * la.d - la.b * la.c;
    var tr = la.a + la.d, disc = tr * tr - 4 * det;
    var eig = disc >= 0
      ? 'λ₁ = ' + fx((tr + Math.sqrt(disc)) / 2, 3) + '，λ₂ = ' + fx((tr - Math.sqrt(disc)) / 2, 3)
      : 'λ = ' + fx(tr / 2, 3) + ' ± ' + fx(Math.sqrt(-disc) / 2, 3) + ' i（含旋转成分）';
    var shape = Math.abs(det) < 1e-6 ? 'det ≈ 0：空间被压成一条线/一个点，矩阵不可逆'
      : det < 0 ? 'det < 0：定向被翻转（镜像），面积伸缩 ' + fx(Math.abs(det), 2) + ' 倍'
        : 'det > 0：保定向，面积伸缩 ' + fx(det, 2) + ' 倍';
    out('la-out',
      'A = [[ ' + fx(la.a, 1) + ', ' + fx(la.b, 1) + ' ], [ ' + fx(la.c, 1) + ', ' + fx(la.d, 1) + ' ]]\n' +
      'det A = ad − bc = ' + fx(det, 3) + '　·　tr A = ' + fx(tr, 2) + '\n' +
      '特征值：' + eig + '\n' + shape);
  }
  function initLA() {
    ['a', 'b', 'c', 'd'].forEach(function (k) {
      var r = $('la-' + k);
      if (!r) return;
      r.addEventListener('input', function () {
        la[k] = Number(r.value);
        val('la-' + k + 'v', fx(la[k], 1));
        var sel = $('la-preset'); if (sel) sel.value = '';
        drawLA();
      });
    });
    var sel = $('la-preset');
    if (sel) sel.addEventListener('change', function () { if (PRESETS[sel.value]) setLA(PRESETS[sel.value]); });
  }

  /* ============ ② 泰勒多项式逼近 ============ */
  function fact(n) { var r = 1; for (var i = 2; i <= n; i++) r *= i; return r; }
  var TY = {
    sin: { label: 'sin x', f: Math.sin, dom: [-6.5, 6.5, -2.2, 2.2],
      coef: function (k) { return k % 2 === 0 ? 0 : (((k - 1) / 2) % 2 ? -1 : 1) / fact(k); },
      note: '整函数：对任意 x 都收敛，加阶数就能越推越远' },
    cos: { label: 'cos x', f: Math.cos, dom: [-6.5, 6.5, -2.2, 2.2],
      coef: function (k) { return k % 2 === 1 ? 0 : ((k / 2) % 2 ? -1 : 1) / fact(k); },
      note: '整函数：对任意 x 都收敛（偶函数，只有偶次项）' },
    exp: { label: 'eˣ', f: Math.exp, dom: [-3.2, 3.2, -1.5, 13],
      coef: function (k) { return 1 / fact(k); },
      note: '整函数：全域收敛，但 x 大时需要更高阶才追得上' },
    ln: { label: 'ln(1+x)', f: function (x) { return x > -1 ? Math.log(1 + x) : NaN; }, dom: [-1.6, 1.6, -3.2, 2.6],
      coef: function (k) { return k === 0 ? 0 : ((k % 2 === 1) ? 1 : -1) / k; },
      note: '收敛半径 R = 1：|x| ≥ 1 时怎么加项都拟合不上（x = −1 处还有奇点）' },
    geo: { label: '1/(1−x)', f: function (x) { return Math.abs(1 - x) > 1e-8 ? 1 / (1 - x) : NaN; }, dom: [-1.6, 1.6, -3.2, 5.5],
      coef: function () { return 1; },
      note: '几何级数：收敛半径 R = 1，x = 1 是极点' }
  };
  function tyPoly(o, n, x) {
    var s = 0;
    for (var k = 0; k <= n; k++) s += o.coef(k) * Math.pow(x, k);
    return s;
  }
  function drawTY() {
    var key = $('ty-fn') ? $('ty-fn').value : 'sin';
    var n = $('ty-n') ? Number($('ty-n').value) : 3;
    var o = TY[key] || TY.sin;
    val('ty-nv', n);
    var d = o.dom;
    var m = frame('ty-canvas', 320, d[0], d[1], d[2], d[3]);
    if (!m) return;
    MP.plotCurve(m.ctx, m, o.f, d[0], d[1], PAPER);
    MP.plotCurve(m.ctx, m, function (x) { return tyPoly(o, n, x); }, d[0], d[1], TEAL2);
    // 图例
    var ctx = m.ctx;
    ctx.save(); ctx.font = '12px ui-monospace,monospace';
    ctx.fillStyle = PAPER; ctx.fillText('— 原函数 ' + o.label, 12, 18);
    ctx.fillStyle = TEAL2; ctx.fillText('— ' + n + ' 阶泰勒多项式', 12, 36);
    ctx.restore();

    // 误差：只在原函数有定义且有限处采样
    var maxErr = 0, sample = null, cnt = 0;
    for (var i = 0; i <= 400; i++) {
      var x = d[0] + i / 400 * (d[1] - d[0]);
      var f = o.f(x), t = tyPoly(o, n, x);
      if (!isFinite(f) || !isFinite(t)) continue;
      var e = Math.abs(f - t);
      if (e > maxErr) { maxErr = e; sample = x; }
      cnt++;
    }
    var x1 = 1, f1 = o.f(x1), t1 = tyPoly(o, n, x1);
    var line1 = isFinite(f1) ? 'x = 1 处：f = ' + fx(f1, 5) + '，Tₙ = ' + fx(t1, 5) + '，误差 ' + fx(Math.abs(f1 - t1), 5) : '';
    out('ty-out',
      'f(x) = ' + o.label + '　·　阶数 n = ' + n + '\n' +
      (line1 ? line1 + '\n' : '') +
      '当前可视区间内最大误差 ≈ ' + (maxErr > 1e4 ? maxErr.toExponential(2) : fx(maxErr, 4)) +
      (sample !== null ? '（在 x ≈ ' + fx(sample, 2) + ' 附近）' : '') + '\n' + o.note);
  }
  function initTY() {
    var f = $('ty-fn'), n = $('ty-n');
    if (f) f.addEventListener('change', drawTY);
    if (n) n.addEventListener('input', drawTY);
  }

  /* ============ ③ 傅里叶方波合成 ============ */
  function fourier(x, N) {
    var s = 0;
    for (var k = 0; k < N; k++) { var h = 2 * k + 1; s += Math.sin(h * x) / h; }
    return 4 / Math.PI * s;
  }
  function drawFO() {
    var N = $('fo-n') ? Number($('fo-n').value) : 3;
    val('fo-nv', N);
    var m = frame('fo-canvas', 320, -6.8, 6.8, -1.6, 1.6);
    if (!m) return;
    // 目标方波
    var target = [];
    for (var i = 0; i <= 600; i++) {
      var x = -6.8 + i / 600 * 13.6;
      var s = Math.sin(x);
      target.push([x, Math.abs(s) < 1e-6 ? 0 : (s > 0 ? 1 : -1)]);
    }
    poly(m, target, 'rgba(202,161,74,.65)', 1.4, [5, 4]);
    MP.plotCurve(m.ctx, m, function (x) { return fourier(x, N); }, -6.8, 6.8, TEAL2);
    var ctx = m.ctx;
    ctx.save(); ctx.font = '12px ui-monospace,monospace';
    ctx.fillStyle = GOLD; ctx.fillText('┄ 目标方波 sign(sin x)', 12, 18);
    ctx.fillStyle = TEAL2; ctx.fillText('— 前 ' + N + ' 个奇次谐波之和', 12, 36);
    ctx.restore();

    // 吉布斯超调：跳变点 x=0 右侧找峰值
    var peak = 0;
    for (var j = 1; j <= 800; j++) {
      var xx = j / 800 * 1.2;
      var v = fourier(xx, N);
      if (v > peak) peak = v;
    }
    out('fo-out',
      'S_N(x) = (4/π)·Σ_{k=0}^{N−1} sin((2k+1)x)/(2k+1)　·　N = ' + N + '\n' +
      '用到最高谐波次数：' + (2 * N - 1) + ' 次，每项振幅按 1/(2k+1) 衰减\n' +
      '跳变点附近峰值 ≈ ' + fx(peak, 4) + '，超调 ≈ ' + fx((peak - 1) * 100, 2) + '%\n' +
      'N 再大超调也不消失，只是被挤到更窄的一段——吉布斯现象。');
  }
  function initFO() {
    var n = $('fo-n');
    if (n) n.addEventListener('input', drawFO);
  }

  /* ============ ④ 中心极限定理 ============ */
  var DIST = {
    uniform: { name: 'U(0,1)', mu: 0.5, sigma: Math.sqrt(1 / 12), draw: function () { return Math.random(); } },
    exp: { name: 'Exp(1)', mu: 1, sigma: 1, draw: function () { return -Math.log(1 - Math.random()); } },
    bern: { name: 'P(1)=0.3', mu: 0.3, sigma: Math.sqrt(0.3 * 0.7), draw: function () { return Math.random() < 0.3 ? 1 : 0; } }
  };
  function drawCL() {
    var key = $('cl-dist') ? $('cl-dist').value : 'uniform';
    var n = $('cl-n') ? Number($('cl-n').value) : 5;
    var d = DIST[key] || DIST.uniform;
    val('cl-nv', n);
    var TRIALS = 4000, BINS = 40, lo = -4, hi = 4, bw = (hi - lo) / BINS;
    var bins = new Array(BINS).fill(0), zs = [];
    for (var i = 0; i < TRIALS; i++) {
      var s = 0;
      for (var j = 0; j < n; j++) s += d.draw();
      var z = (s / n - d.mu) / (d.sigma / Math.sqrt(n));
      zs.push(z);
      var b = Math.floor((z - lo) / bw);
      if (b >= 0 && b < BINS) bins[b]++;
    }
    var dens = bins.map(function (c2) { return c2 / (TRIALS * bw); });
    var m = frame('cl-canvas', 320, lo, hi, 0, 0.58);
    if (!m) return;
    var ctx = m.ctx;
    ctx.save();
    ctx.fillStyle = 'rgba(78,201,176,.42)';
    for (var b2 = 0; b2 < BINS; b2++) {
      var x0 = lo + b2 * bw;
      ctx.fillRect(m.sx(x0) + 1, m.sy(dens[b2]), Math.max(1, m.sx(x0 + bw) - m.sx(x0) - 1.5), m.sy(0) - m.sy(dens[b2]));
    }
    ctx.restore();
    // 标准正态密度
    MP.plotCurve(m.ctx, m, function (x) { return Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI); }, lo, hi, GOLD);
    ctx.save(); ctx.font = '12px ui-monospace,monospace';
    ctx.fillStyle = TEAL2; ctx.fillText('▮ 标准化样本均值的分布（' + TRIALS + ' 次抽样）', 12, 18);
    ctx.fillStyle = GOLD; ctx.fillText('— N(0,1) 理论密度', 12, 36);
    ctx.restore();
    var mean = zs.reduce(function (a, b3) { return a + b3; }, 0) / zs.length;
    var varr = zs.reduce(function (a, b4) { return a + (b4 - mean) * (b4 - mean); }, 0) / zs.length;
    out('cl-out',
      '总体：' + d.name + '　理论 μ = ' + fx(d.mu, 4) + '，σ = ' + fx(d.sigma, 4) + '　·　每组 n = ' + n + '\n' +
      '标准化量 Z = (X̄ − μ)/(σ/√n)，' + TRIALS + ' 次抽样\n' +
      '实测 E[Z] ≈ ' + fx(mean, 4) + '（理论 0）　·　实测 SD[Z] ≈ ' + fx(Math.sqrt(varr), 4) + '（理论 1）\n' +
      (n === 1 ? 'n = 1 时标准化后仍保留原分布形状；把 n 拉大，直方图会逐步贴近金色正态曲线。'
        : 'n 越大越贴近 N(0,1)。注意原分布完全不必是正态——这正是中心极限定理的内容。'));
  }
  function initCL() {
    var d = $('cl-dist'), n = $('cl-n'), b = $('cl-again');
    if (d) d.addEventListener('change', drawCL);
    if (n) n.addEventListener('input', drawCL);
    if (b) b.addEventListener('click', drawCL);
  }

  /* ============ ⑤ 梯度下降 ============ */
  var GD = {
    quad: {
      name: 'x² + 2y²', dom: [-2.6, 2.6, -2.6, 2.6], emin: 0.005, emax: 0.5,
      f: function (x, y) { return x * x + 2 * y * y; },
      g: function (x, y) { return [2 * x, 4 * y]; }
    },
    rose: {
      name: '(1−x)² + 100(y−x²)²', dom: [-1.6, 2.1, -0.6, 3.1], emin: 0.0002, emax: 0.006,
      f: function (x, y) { return Math.pow(1 - x, 2) + 100 * Math.pow(y - x * x, 2); },
      g: function (x, y) {
        var t = y - x * x;
        return [-2 * (1 - x) - 400 * x * t, 200 * t];
      }
    },
    himmel: {
      name: 'Himmelblau 多峰函数', dom: [-5, 5, -5, 5], emin: 0.0002, emax: 0.02,
      f: function (x, y) { return Math.pow(x * x + y - 11, 2) + Math.pow(x + y * y - 7, 2); },
      g: function (x, y) {
        return [4 * x * (x * x + y - 11) + 2 * (x + y * y - 7),
          2 * (x * x + y - 11) + 4 * y * (x + y * y - 7)];
      }
    }
  };
  var gdStart = { quad: [-2.2, 2.0], rose: [-1.2, 2.6], himmel: [-4, 4] };
  function gdEta(o) {
    var v = $('gd-eta') ? Number($('gd-eta').value) : 10;
    return o.emin + (v - 1) / 59 * (o.emax - o.emin);
  }
  function drawGD() {
    var key = $('gd-fn') ? $('gd-fn').value : 'quad';
    var o = GD[key] || GD.quad;
    var eta = gdEta(o);
    val('gd-etav', eta < 0.01 ? eta.toExponential(2) : fx(eta, 4));
    var d = o.dom, H = 340;
    var c = $('gd-canvas');
    if (!c || !MP) return;
    var s = MP.setup(c, H), ctx = s.ctx, W = s.W;
    var sx = function (x) { return (x - d[0]) / (d[1] - d[0]) * W; };
    var sy = function (y) { return H - (y - d[2]) / (d[3] - d[2]) * H; };
    var m = { ctx: ctx, W: W, H: H, sx: sx, sy: sy };
    ctx.fillStyle = '#0a1014'; ctx.fillRect(0, 0, W, H);

    // 等高带：按 log(1+f) 分档上色（暗处 = 谷底）
    var NX = 90, NY = 64;
    for (var i = 0; i < NX; i++) {
      for (var j = 0; j < NY; j++) {
        var x = d[0] + (i + 0.5) / NX * (d[1] - d[0]);
        var y = d[2] + (j + 0.5) / NY * (d[3] - d[2]);
        var f = o.f(x, y);
        var t = Math.log(1 + Math.min(f, 1e6)) / 8;
        if (t > 1) t = 1;
        ctx.fillStyle = 'rgba(78,201,176,' + (0.025 + 0.34 * t).toFixed(3) + ')';
        ctx.fillRect(i / NX * W, H - (j + 1) / NY * H, W / NX + 1, H / NY + 1);
      }
    }
    // 中心轴
    ctx.save();
    ctx.strokeStyle = 'rgba(58,90,82,.8)'; ctx.lineWidth = 1;
    if (d[0] < 0 && d[1] > 0) { ctx.beginPath(); ctx.moveTo(sx(0), 0); ctx.lineTo(sx(0), H); ctx.stroke(); }
    if (d[2] < 0 && d[3] > 0) { ctx.beginPath(); ctx.moveTo(0, sy(0)); ctx.lineTo(W, sy(0)); ctx.stroke(); }
    ctx.restore();

    if (!gdStart[key]) gdStart[key] = [0.8 * (d[0] + d[1]) / 2, 0.8 * (d[2] + d[3]) / 2];
    var pt = gdStart[key].slice(), pts = [[pt[0], pt[1]]], diverge = false;
    for (var k = 0; k < 320; k++) {
      var g = o.g(pt[0], pt[1]);
      var nx = pt[0] - eta * g[0], ny = pt[1] - eta * g[1];
      if (!isFinite(nx) || !isFinite(ny) || Math.abs(nx) > 1e5 || Math.abs(ny) > 1e5) { diverge = true; break; }
      pt = [nx, ny]; pts.push([nx, ny]);
      if (k > 8 && Math.abs(pts[k][0] - pt[0]) + Math.abs(pts[k][1] - pt[1]) < 1e-9) break;
    }
    poly(m, pts, GOLD, 2);
    ctx.save(); ctx.fillStyle = TEAL2;
    pts.forEach(function (p, i2) {
      if (i2 % Math.max(1, Math.floor(pts.length / 14)) === 0 || i2 === pts.length - 1) {
        ctx.beginPath(); ctx.arc(sx(p[0]), sy(p[1]), 2.4, 0, 7); ctx.fill();
      }
    });
    ctx.fillStyle = GOLD;
    ctx.beginPath(); ctx.arc(sx(pts[0][0]), sy(pts[0][1]), 5.5, 0, 7); ctx.fill();
    ctx.font = '12px ui-monospace,monospace';
    ctx.fillStyle = PAPER; ctx.fillText('● 起点　— 迭代轨迹　暗处 = 函数值低', 12, 18);
    ctx.fillText('点击画布任意位置可换起点', 12, 36);
    ctx.restore();

    var fEnd = o.f(pt[0], pt[1]);
    out('gd-out',
      'f(x,y) = ' + o.name + '　·　学习率 η = ' + (eta < 0.01 ? eta.toExponential(3) : fx(eta, 4)) + '\n' +
      '起点 (' + fx(pts[0][0], 3) + ', ' + fx(pts[0][1], 3) + ')　→　' + pts.length + ' 步后 (' + fx(pt[0], 3) + ', ' + fx(pt[1], 3) + ')\n' +
      'f(起点) = ' + fx(o.f(pts[0][0], pts[0][1]), 4) + '　→　f(终点) = ' + (isFinite(fEnd) ? fx(fEnd, 6) : '溢出') + '\n' +
      (diverge ? '⚠ 学习率过大或函数曲率太陡，轨迹发散了——把 η 调小。'
        : '沿负梯度方向前进；η 太小收敛慢，太大则会震荡甚至发散。'));
  }
  function initGD() {
    var f = $('gd-fn'), e = $('gd-eta'), r = $('gd-reset'), c = $('gd-canvas');
    if (f) f.addEventListener('change', function () { if (e) e.value = 10; drawGD(); });
    if (e) e.addEventListener('input', drawGD);
    if (r) r.addEventListener('click', function () {
      var key = f ? f.value : 'quad';
      var o = GD[key] || GD.quad, d = o.dom;
      gdStart[key] = [d[0] * 0.8, d[3] * 0.8];
      drawGD();
    });
    if (c) c.addEventListener('click', function (ev) {
      var key = f ? f.value : 'quad';
      var o = GD[key] || GD.quad, d = o.dom;
      var rect = c.getBoundingClientRect();
      var px = (ev.clientX - rect.left) / rect.width;
      var py = (ev.clientY - rect.top) / rect.height;
      gdStart[key] = [d[0] + px * (d[1] - d[0]), d[3] - py * (d[3] - d[2])];
      drawGD();
    });
  }

  /* ============ 启动 ============ */
  function drawAll() { drawLA(); drawTY(); drawFO(); drawCL(); drawGD(); }
  function boot() {
    initLA(); initTY(); initFO(); initCL(); initGD();
    drawAll();
    var timer = null;
    window.addEventListener('resize', function () {
      clearTimeout(timer);
      timer = setTimeout(drawAll, 180);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
