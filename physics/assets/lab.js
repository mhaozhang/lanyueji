/* 物理站 · 大学可视化实验室
   五件纯 canvas 工具：受迫共振 / 双缝干涉 / 点电荷场线 / 麦克斯韦分布 / 量子势阱
   复用 MathPlot 的 setup() 与 drawFrame()，零依赖、全本地计算、不上传数据。 */
(function () {
  'use strict';
  var MP = window.MathPlot;
  var TEAL = '#e0a458', TEAL2 = '#f0c074', GOLD = '#caa14a', PAPER = '#c3b69f',
      MUTED = '#8a7c68', BLUE = '#7fb3c8', PURPLE = '#b18cd6', GREEN = '#8fbf9f';
  var FRAME_OPTS = { axis: '#5a4426', grid: 'rgba(224,164,88,.09)', text: '#8a7c68' };

  function $(id) { return document.getElementById(id); }
  function out(id, txt) { var e = $(id); if (e) e.textContent = txt; }
  function val(id, txt) { var e = $(id); if (e) e.textContent = txt; }
  function fx(v, n) { return (Math.round(v * Math.pow(10, n)) / Math.pow(10, n)).toFixed(n); }
  function num(id, d) { var e = $(id); return e ? (parseFloat(e.value) || d) : d; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  /* 建一张带网格与坐标轴的画布 */
  function frame(id, h, xmin, xmax, ymin, ymax) {
    var c = $(id); if (!c || !MP) return null;
    var s = MP.setup(c, h);
    var m = MP.drawFrame(s.ctx, s.W, s.H, xmin, xmax, ymin, ymax, FRAME_OPTS);
    m.ctx = s.ctx; m.W = s.W; m.H = s.H;
    m.xmin = xmin; m.xmax = xmax; m.ymin = ymin; m.ymax = ymax;
    return m;
  }
  /* 空白画布（场线图用，自己画边框） */
  function blank(id, h) {
    var c = $(id); if (!c || !MP) return null;
    var s = MP.setup(c, h);
    var m = { ctx: s.ctx, W: s.W, H: s.H, xmin: -3, xmax: 3, ymin: -2, ymax: 2 };
    m.sx = function (x) { return (x - m.xmin) / (m.xmax - m.xmin) * m.W; };
    m.sy = function (y) { return m.H - (y - m.ymin) / (m.ymax - m.ymin) * m.H; };
    m.ctx.fillStyle = '#0a1014'; m.ctx.fillRect(0, 0, m.W, m.H);
    m.ctx.strokeStyle = 'rgba(224,164,88,.10)'; m.ctx.lineWidth = 1;
    for (var i = 1; i < 6; i++) {
      var px = m.W * i / 6, py = m.H * i / 4;
      m.ctx.beginPath(); m.ctx.moveTo(px, 0); m.ctx.lineTo(px, m.H); m.ctx.stroke();
      m.ctx.beginPath(); m.ctx.moveTo(0, py); m.ctx.lineTo(m.W, py); m.ctx.stroke();
    }
    return m;
  }
  /* 折线 */
  function poly(m, pts, color, width, dash) {
    var ctx = m.ctx;
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = width || 1.4;
    ctx.lineJoin = 'round';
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
  /* 填充曲线下方 */
  function fillArea(m, pts, color) {
    var ctx = m.ctx;
    ctx.save();
    ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(m.sx(pts[0][0]), m.sy(m.ymin));
    pts.forEach(function (p) { ctx.lineTo(m.sx(p[0]), m.sy(p[1])); });
    ctx.lineTo(m.sx(pts[pts.length - 1][0]), m.sy(m.ymin));
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  /* 竖线 */
  function vline(m, x, color, width, dash) {
    var ctx = m.ctx; ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = width || 1;
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); ctx.moveTo(m.sx(x), 0); ctx.lineTo(m.sx(x), m.H); ctx.stroke();
    ctx.restore();
  }
  /* 圆点 */
  function dot(m, x, y, r, color) {
    var ctx = m.ctx;
    ctx.fillStyle = color; ctx.beginPath();
    ctx.arc(m.sx(x), m.sy(y), r || 3.5, 0, 7); ctx.fill();
  }
  /* 文字标签 */
  function label(m, x, y, txt, color, align) {
    var ctx = m.ctx;
    ctx.save(); ctx.font = '11px ui-monospace,monospace';
    ctx.fillStyle = color || MUTED; ctx.textAlign = align || 'left';
    ctx.fillText(txt, m.sx(x), m.sy(y)); ctx.restore();
  }
  function note(m, txt, color) {
    var ctx = m.ctx;
    ctx.save(); ctx.font = '11px ui-monospace,monospace';
    ctx.fillStyle = color || MUTED; ctx.textAlign = 'right';
    ctx.fillText(txt, m.W - 10, 16); ctx.restore();
  }

  /* ==================================================================
     ① 受迫振动与共振： ẍ + 2βẋ + x = cos(ωt)（ω₀=1, F₀/m=1）
     ================================================================== */
  function rfParams() {
    var b = num('rf-beta', 15) / 100;      // 0.02 .. 1.20
    var w = num('rf-w', 100) / 100;        // 0.20 .. 2.20
    return { b: b, w: w };
  }
  function rfAmp(b, w) { return 1 / Math.sqrt(Math.pow(1 - w * w, 2) + 4 * b * b * w * w); }
  function rfPhase(b, w) { return Math.atan2(2 * b * w, 1 - w * w); }

  function drawRF() {
    var p = rfParams(), b = p.b, w = p.w;
    val('rf-bv', fx(b, 2)); val('rf-wv', fx(w, 2));

    var A = rfAmp(b, w), phi = rfPhase(b, w);
    var wr = (b < 0.707) ? Math.sqrt(1 - 2 * b * b) : 0;
    var Amax = wr > 0 ? rfAmp(b, wr) : rfAmp(b, 0.001);
    var ymax = Math.min(14, Math.max(2.2, Amax * 1.18));

    /* 幅频响应曲线 */
    var m = frame('rf-canvas', 240, 0, 2.2, 0, ymax);
    if (m) {
      var pts = [];
      for (var i = 0; i <= 440; i++) {
        var x = 2.2 * i / 440;
        pts.push([x, Math.min(ymax * 1.05, rfAmp(b, x))]);
      }
      fillArea(m, pts, 'rgba(224,164,88,.10)');
      poly(m, pts, TEAL2, 2);
      if (wr > 0) {
        vline(m, wr, 'rgba(202,161,74,.45)', 1, [4, 4]);
        dot(m, wr, Math.min(ymax, Amax), 3.5, GOLD);
        label(m, wr + 0.03, ymax * 0.93, 'ω_r=' + fx(wr, 2), GOLD);
      }
      vline(m, w, 'rgba(127,179,200,.55)', 1, [3, 4]);
      dot(m, w, Math.min(ymax, A), 5, BLUE);
      note(m, 'A(ω) = 1 / √[(1−ω²)² + (2βω)²]', PAPER);
      label(m, 0.03, ymax * 0.06, '稳态振幅', MUTED);
    }

    /* x−t 全解：稳态 + 衰减瞬态，取 x(0)=v(0)=0 */
    var wd = Math.sqrt(Math.max(0.04, 1 - b * b));
    var C = -A * Math.cos(phi);
    var D = (b * C - A * w * Math.sin(phi)) / wd;
    function xfull(t) {
      var steady = A * Math.cos(w * t - phi);
      var trans = Math.exp(-b * t) * (C * Math.cos(wd * t) + D * Math.sin(wd * t));
      return steady + trans;
    }
    function xsteady(t) { return A * Math.cos(w * t - phi); }

    var T = 42, ylim = Math.max(1.2, A * 1.35);
    var mw = frame('rf-wave', 220, 0, T, -ylim, ylim);
    if (mw) {
      var env1 = [], env2 = [], st = [], all = [];
      for (var j = 0; j <= 700; j++) {
        var t = T * j / 700;
        var e = Math.exp(-b * t) * (Math.abs(C) + Math.abs(D)) + A;
        env1.push([t, Math.min(ylim, e)]);
        env2.push([t, -Math.min(ylim, e)]);
        st.push([t, xsteady(t)]);
        all.push([t, xfull(t)]);
      }
      poly(mw, env1, 'rgba(224,164,88,.28)', 1, [4, 4]);
      poly(mw, env2, 'rgba(224,164,88,.28)', 1, [4, 4]);
      poly(mw, st, 'rgba(127,179,200,.55)', 1.2, [5, 4]);
      poly(mw, all, TEAL2, 1.8);
      note(mw, '实线 = 全解　蓝虚线 = 稳态　淡线 = 瞬态包络', PAPER);
    }

    var Q = 1 / (2 * b);
    out('rf-out',
      '阻尼 β/ω₀ = ' + fx(b, 2) + '　驱动 ω/ω₀ = ' + fx(w, 2) + '　品质因数 Q ≈ 1/(2β) = ' + fx(Q, 2) + '\n' +
      '共振频率 ω_r = √(1−2β²) = ' + (wr > 0 ? fx(wr, 3) : '无（β≥1/√2 时无共振峰）') +
      '　峰值振幅 A_max = ' + fx(Amax, 2) + '\n' +
      '当前稳态振幅 A = ' + fx(A, 3) + '　相位滞后 φ = ' + fx(phi * 180 / Math.PI, 1) + '°' +
      '　（β 越小峰越尖越高；把 ω 拉到 1 附近看振幅飙升）');
  }
  function initRF() {
    ['rf-beta', 'rf-w'].forEach(function (id) {
      var e = $(id); if (e) e.addEventListener('input', drawRF);
    });
  }

  /* ==================================================================
     ② 双缝干涉 + 单缝衍射包络： I = (sin α/α)² · cos²(πd y / λL)
     ================================================================== */
  function slIntensity(lamM, dM, aM, yM) {
    var L = 1;                              // 屏距 1 m
    var sinT = yM / Math.sqrt(L * L + yM * yM);
    var alpha = Math.PI * aM * sinT / lamM;
    var beta = Math.PI * dM * sinT / lamM;
    var s = (Math.abs(alpha) < 1e-8) ? 1 : Math.sin(alpha) / alpha;
    return s * s * Math.cos(beta) * Math.cos(beta);
  }
  function drawSL() {
    var lam = num('sl-lam', 550), d = num('sl-d', 30) / 100, a = num('sl-a', 8) / 100; // nm, mm, mm
    val('sl-lamv', String(lam)); val('sl-dv', fx(d, 2)); val('sl-av', fx(a, 2));
    var lamM = lam * 1e-9, dM = d * 1e-3, aM = a * 1e-3;
    var yRange = 12;                        // ±12 mm
    var m = frame('sl-canvas', 300, -yRange, yRange, 0, 1.12);
    if (!m) return;
    var pts = [], env = [];
    for (var i = 0; i <= 900; i++) {
      var ymm = -yRange + 2 * yRange * i / 900;
      var alpha = Math.PI * aM * (ymm * 1e-3) / lamM;
      var s = (Math.abs(alpha) < 1e-8) ? 1 : Math.sin(alpha) / alpha;
      env.push([ymm, s * s]);
      pts.push([ymm, slIntensity(lamM, dM, aM, ymm * 1e-3)]);
    }
    fillArea(m, pts, 'rgba(224,164,88,.13)');
    poly(m, env, 'rgba(202,161,74,.6)', 1.2, [5, 4]);
    poly(m, pts, TEAL2, 1.8);
    note(m, '亮线 = 实际强度　金虚线 = 单缝衍射包络', PAPER);

    /* 底部屏上条纹色带 */
    var ctx = m.ctx, bandY = m.H - 26, bandH = 20;
    ctx.fillStyle = '#080705'; ctx.fillRect(0, bandY, m.W, bandH);
    for (var px = 0; px < m.W; px += 2) {
      var yy = -yRange + 2 * yRange * px / m.W;
      var I = slIntensity(lamM, dM, aM, yy * 1e-3);
      ctx.fillStyle = 'rgba(' + Math.round(224 + 16 * I) + ',' + Math.round(164 + 28 * I) + ',' + Math.round(88 + 28 * I) + ',' + (0.06 + 0.94 * I) + ')';
      ctx.fillRect(px, bandY, 2, bandH);
    }
    ctx.strokeStyle = 'rgba(224,164,88,.25)'; ctx.strokeRect(0, bandY, m.W, bandH);

    var dy = lamM * 1 / dM * 1000;          // 条纹间距 mm
    var firstDark = lamM * 1 / aM * 1000;   // 第一衍射极小 mm
    var ratio = d / a;
    out('sl-out',
      'λ = ' + lam + ' nm　d = ' + fx(d, 2) + ' mm　a = ' + fx(a, 2) + ' mm　屏距 L = 1 m\n' +
      '相邻明纹间距 Δy = λL/d = ' + fx(dy, 2) + ' mm　单缝第一暗纹 y₁ = λL/a = ' + fx(firstDark, 2) + ' mm\n' +
      'd/a = ' + fx(ratio, 2) + (Math.abs(ratio - Math.round(ratio)) < 0.08 && Math.round(ratio) > 1
        ? '　→ 接近整数，第 ' + Math.round(ratio) + ' 级明纹落在衍射极小处，出现「缺级」'
        : '　→ 包络内可见约 ' + Math.max(1, Math.floor(2 * firstDark / dy)) + ' 条明纹（中央两侧合计）'));
  }
  function initSL() {
    ['sl-lam', 'sl-d', 'sl-a'].forEach(function (id) {
      var e = $(id); if (e) e.addEventListener('input', drawSL);
    });
  }

  /* ==================================================================
     ③ 两个点电荷：场线（RK2 追踪）+ 等势线（marching squares）
     ================================================================== */
  function efField(q1, q2, x, y) {
    var sum = [0, 0], soft = 0.0025;
    [[-1, 0, q1], [1, 0, q2]].forEach(function (c) {
      var dx = x - c[0], dy = y - c[1];
      var r2 = dx * dx + dy * dy + soft;
      var k = c[2] / (r2 * Math.sqrt(r2));
      sum[0] += k * dx; sum[1] += k * dy;
    });
    return sum;
  }
  function efPotential(q1, q2, x, y) {
    var r1 = Math.sqrt((x + 1) * (x + 1) + y * y + 0.0025);
    var r2 = Math.sqrt((x - 1) * (x - 1) + y * y + 0.0025);
    return q1 / r1 + q2 / r2;
  }
  /* marching squares：在网格上画某一电势值的等值线 */
  function contour(m, q1, q2, level, color) {
    var nx = 110, ny = 74, xmin = -3, xmax = 3, ymin = -2, ymax = 2;
    var g = [], i, j;
    for (j = 0; j <= ny; j++) {
      g[j] = [];
      for (i = 0; i <= nx; i++) {
        g[j][i] = efPotential(q1, q2, xmin + (xmax - xmin) * i / nx, ymin + (ymax - ymin) * j / ny);
      }
    }
    var ctx = m.ctx;
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 1;
    ctx.beginPath();
    function ix(v0, v1) { return Math.abs(v1 - v0) < 1e-12 ? 0.5 : clamp((level - v0) / (v1 - v0), 0, 1); }
    for (j = 0; j < ny; j++) {
      for (i = 0; i < nx; i++) {
        var x0 = xmin + (xmax - xmin) * i / nx, x1 = xmin + (xmax - xmin) * (i + 1) / nx;
        var y0 = ymin + (ymax - ymin) * j / ny, y1 = ymin + (ymax - ymin) * (j + 1) / ny;
        var v00 = g[j][i], v10 = g[j][i + 1], v11 = g[j + 1][i + 1], v01 = g[j + 1][i];
        var pts = [];
        if ((v00 < level) !== (v10 < level)) pts.push([x0 + (x1 - x0) * ix(v00, v10), y0]);
        if ((v10 < level) !== (v11 < level)) pts.push([x1, y0 + (y1 - y0) * ix(v10, v11)]);
        if ((v01 < level) !== (v11 < level)) pts.push([x0 + (x1 - x0) * ix(v01, v11), y1]);
        if ((v00 < level) !== (v01 < level)) pts.push([x0, y0 + (y1 - y0) * ix(v00, v01)]);
        if (pts.length === 2) {
          ctx.moveTo(m.sx(pts[0][0]), m.sy(pts[0][1]));
          ctx.lineTo(m.sx(pts[1][0]), m.sy(pts[1][1]));
        } else if (pts.length === 4) {
          ctx.moveTo(m.sx(pts[0][0]), m.sy(pts[0][1]));
          ctx.lineTo(m.sx(pts[1][0]), m.sy(pts[1][1]));
          ctx.moveTo(m.sx(pts[2][0]), m.sy(pts[2][1]));
          ctx.lineTo(m.sx(pts[3][0]), m.sy(pts[3][1]));
        }
      }
    }
    ctx.stroke(); ctx.restore();
  }
  /* 沿场方向 RK2 追踪一条场线 */
  function fieldLine(m, q1, q2, sx, sy, sign, color) {
    var x = sx, y = sy, pts = [[x, y]], ds = 0.028;
    for (var k = 0; k < 900; k++) {
      var e = efField(q1, q2, x, y);
      var mag = Math.sqrt(e[0] * e[0] + e[1] * e[1]);
      if (!isFinite(mag) || mag < 1e-9) break;
      var ux = sign * e[0] / mag, uy = sign * e[1] / mag;
      var mx = x + ux * ds / 2, my = y + uy * ds / 2;
      var e2 = efField(q1, q2, mx, my);
      var m2 = Math.sqrt(e2[0] * e2[0] + e2[1] * e2[1]);
      if (!isFinite(m2) || m2 < 1e-9) break;
      x += sign * e2[0] / m2 * ds; y += sign * e2[1] / m2 * ds;
      pts.push([x, y]);
      if (x < -3.1 || x > 3.1 || y < -2.1 || y > 2.1) break;
      if (Math.hypot(x - (-1), y) < 0.09 || Math.hypot(x - 1, y) < 0.09) break;
      if (k > 6 && (Math.hypot(x - sx, y - sy) < 0.07)) break;
    }
    poly(m, pts, color, 1.15);
    /* 在弧长约 1/3 处画一个小箭头表示方向 */
    if (pts.length > 26) {
      var a = pts[Math.floor(pts.length / 3)], b = pts[Math.floor(pts.length / 3) + 3];
      var dx = b[0] - a[0], dy = b[1] - a[1];
      var ang = Math.atan2(-dy, dx);
      var px = m.sx(a[0]), py = m.sy(a[1]), S = 5;
      var ctx = m.ctx;
      ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 1.3; ctx.beginPath();
      ctx.moveTo(px - Math.cos(ang - 0.5) * S, py - Math.sin(ang - 0.5) * S);
      ctx.lineTo(px, py);
      ctx.lineTo(px - Math.cos(ang + 0.5) * S, py - Math.sin(ang + 0.5) * S);
      ctx.stroke(); ctx.restore();
    }
  }
  function drawEF() {
    var q1 = num('ef-q1', 2), q2 = num('ef-q2', -1), n = num('ef-n', 16);
    val('ef-q1v', (q1 > 0 ? '+' : '') + q1);
    val('ef-q2v', (q2 > 0 ? '+' : '') + q2);
    val('ef-nv', String(n));
    var m = blank('ef-canvas', 400);
    if (!m) return;

    /* 等势线：取一组势值，避开 0（0 线形状特殊，也画上） */
    var levels = [-4, -3, -2.2, -1.6, -1.1, -0.75, -0.45, -0.2, 0.2, 0.45, 0.75, 1.1, 1.6, 2.2, 3, 4];
    levels.forEach(function (lv) { contour(m, q1, q2, lv, 'rgba(127,179,200,.26)'); });

    /* 场线：按 |q| 比例分配条数，正电荷沿 +E，负电荷沿 −E 反向追踪 */
    var a1 = Math.abs(q1), a2 = Math.abs(q2), tot = a1 + a2;
    var c1 = tot ? Math.max(4, Math.round(n * a1 / tot)) : n / 2;
    var c2 = tot ? Math.max(4, Math.round(n * a2 / tot)) : n / 2;
    var k, ang, r = 0.11;
    if (q1 !== 0) for (k = 0; k < c1; k++) {
      ang = 2 * Math.PI * (k + 0.5) / c1;
      fieldLine(m, q1, q2, -1 + r * Math.cos(ang), r * Math.sin(ang), q1 > 0 ? 1 : -1, 'rgba(240,192,116,.78)');
    }
    if (q2 !== 0) for (k = 0; k < c2; k++) {
      ang = 2 * Math.PI * (k + 0.5) / c2;
      fieldLine(m, q1, q2, 1 + r * Math.cos(ang), r * Math.sin(ang), q2 > 0 ? 1 : -1, 'rgba(240,192,116,.78)');
    }

    /* 电荷标记 */
    var ctx = m.ctx;
    [[-1, q1], [1, q2]].forEach(function (c) {
      var px = m.sx(c[0]), py = m.sy(0);
      ctx.save();
      ctx.fillStyle = c[1] > 0 ? TEAL2 : (c[1] < 0 ? BLUE : MUTED);
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(px, py, 9, 0, 7);
      if (c[1] >= 0) ctx.fill(); else ctx.stroke();
      ctx.fillStyle = '#12100b'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
      if (c[1] > 0) ctx.fillText('+', px, py + 4.5);
      else if (c[1] < 0) { ctx.fillStyle = BLUE; ctx.fillText('−', px, py + 4.5); }
      ctx.restore();
    });
    note(m, '亮线 = 电场线　蓝线 = 等势线（处处正交）', PAPER);

    /* 沿 x 轴找场强为零的中性点：异号不等量时零点可能在画布外，扫描范围要放宽 */
    var neutral = '无有限零点（等量异号或单个电荷）', prevX = -20, prevV = null, found = [];
    for (var i2 = 0; i2 <= 4000; i2++) {
      var x = -20 + 40 * i2 / 4000;
      if (Math.abs(x + 1) < 0.12 || Math.abs(x - 1) < 0.12) { prevV = null; continue; }
      var ev = efField(q1, q2, x, 0)[0];
      if (prevV !== null && prevV * ev < 0) found.push((prevX + x) / 2);
      prevV = ev; prevX = x;
    }
    if (found.length) neutral = found.map(function (v) {
      return 'x ≈ ' + fx(v, 2) + (Math.abs(v) > 3 ? '（画布外，' + (v < 0 ? '左' : '右') + '侧）' : '');
    }).join('、');
    out('ef-out',
      'q₁ = ' + (q1 > 0 ? '+' : '') + q1 + '　q₂ = ' + (q2 > 0 ? '+' : '') + q2 +
      '　总电荷 Q = ' + (q1 + q2 > 0 ? '+' : '') + (q1 + q2) + '　场线条数 ' + (c1 + c2) + '\n' +
      '电势 φ = k(q₁/r₁ + q₂/r₂)，场强 E = −∇φ；图中两类曲线处处正交。\n' +
      '中性点（E=0，沿 x 轴数值搜索）：' + neutral +
      (q1 * q2 < 0 ? '　→ 异号电荷：场线从正电荷出发、终止于负电荷。' : '　→ 同号电荷：场线互相排开，中间出现零点。'));
  }
  function initEF() {
    ['ef-q1', 'ef-q2', 'ef-n'].forEach(function (id) {
      var e = $(id); if (e) e.addEventListener('input', drawEF);
    });
  }

  /* ==================================================================
     ④ 麦克斯韦速率分布
     ================================================================== */
  var K_B = 1.380649e-23, N_A = 6.02214076e23;
  function mwF(v, m, T) {
    var c = m / (2 * Math.PI * K_B * T);
    return 4 * Math.PI * c * Math.sqrt(c) * v * v * Math.exp(-m * v * v / (2 * K_B * T));
  }
  function drawMW() {
    var M = num('mw-gas', 28), T = num('mw-T', 300);
    val('mw-tv', String(T));
    var m = M * 1e-3 / N_A;
    var vp = Math.sqrt(2 * K_B * T / m);
    var vbar = Math.sqrt(8 * K_B * T / (Math.PI * m));
    var vrms = Math.sqrt(3 * K_B * T / m);
    var T2 = T / 2, vp2 = Math.sqrt(2 * K_B * T2 / m);
    var vmax = vp * 3.4;
    /* f(v) 绝对值约 1e-3 量级，纵轴刻度会全被四舍五入成 0；
       改按「当前温度峰值 = 1」归一化，形状完全不变、刻度可读 */
    var fpeak = mwF(vp, m, T);
    function fRel(v, TT) { return mwF(v, m, TT) / fpeak; }
    var fmax = Math.max(1, fRel(vp2, m, T2)) * 1.18;
    var mm = frame('mw-canvas', 300, 0, vmax, 0, fmax);
    if (!mm) return;
    var p1 = [], p2 = [], N = 600;
    for (var i = 0; i <= N; i++) {
      var v = vmax * i / N;
      p1.push([v, fRel(v, T)]);
      p2.push([v, fRel(v, T2)]);
    }
    fillArea(mm, p1, 'rgba(224,164,88,.13)');
    poly(mm, p1, TEAL2, 2);
    poly(mm, p2, 'rgba(127,179,200,.75)', 1.5, [5, 4]);
    [[vp, GREEN, 'v_p'], [vbar, BLUE, 'v̄'], [vrms, PURPLE, 'v_rms']].forEach(function (d) {
      vline(mm, d[0], d[1], 1.2, [4, 4]);
      label(mm, d[0] + vmax * 0.012, fmax * (d[2] === 'v_p' ? 0.72 : (d[2] === 'v̄' ? 0.84 : 0.94)), d[2], d[1]);
    });
    note(mm, '实线 = T　蓝虚线 = T/2　纵轴按 T 峰值归一化', PAPER);
    label(mm, vmax * 0.02, fmax * 0.06, 'f(v)/f_max · 速率 (m/s)', MUTED);
    out('mw-out',
      '气体摩尔质量 M = ' + M + ' g/mol　温度 T = ' + T + ' K\n' +
      '最概然速率 v_p = √(2kT/m) = ' + fx(vp, 0) + ' m/s　平均速率 v̄ = ' + fx(vbar, 0) +
      ' m/s　方均根速率 v_rms = ' + fx(vrms, 0) + ' m/s\n' +
      '三者之比 1 : ' + fx(vbar / vp, 3) + ' : ' + fx(vrms / vp, 3) +
      '　（T 翻倍，整条曲线右移 √2 倍且变矮；同温下分子越轻速率越大）');
  }
  function initMW() {
    ['mw-gas', 'mw-T'].forEach(function (id) {
      var e = $(id); if (e) e.addEventListener('input', drawMW);
    });
  }

  /* ==================================================================
     ⑤ 无限深方势阱： E_n = n²π²ℏ²/(2mL²)， ψ_n = √(2/L)sin(nπx/L)
     ================================================================== */
  var HBAR = 1.054571817e-34, EV = 1.602176634e-19, ME = 9.1093837e-31, MP_ = 1.67262192e-27;
  function qwEnergy(n, Lnm, mass) {
    var L = Lnm * 1e-9;
    return n * n * Math.PI * Math.PI * HBAR * HBAR / (2 * mass * L * L) / EV;
  }
  function drawQW() {
    var n = num('qw-n', 1), L = num('qw-L', 10) / 10;
    var isE = ($('qw-mass') || {}).value !== 'p';
    var mass = isE ? ME : MP_;
    val('qw-nv', String(n)); val('qw-lv', fx(L, 1));
    var E1 = qwEnergy(1, L, mass), En = qwEnergy(n, L, mass);
    var ymax = Math.max(qwEnergy(8, L, mass), En * 1.5);
    var ymin = -ymax * 0.30;   // 负向留白：E₁ 不再贴底，|ψ|² 条带有独立空间
    var m = frame('qw-canvas', 340, -0.12 * L, 1.12 * L, ymin, ymax);
    if (!m) return;
    var ctx = m.ctx;

    /* 势阱两侧无穷高墙 */
    ctx.save();
    ctx.strokeStyle = 'rgba(211,112,92,.85)'; ctx.lineWidth = 3;
    [0, L].forEach(function (xw) {
      ctx.beginPath(); ctx.moveTo(m.sx(xw), m.H); ctx.lineTo(m.sx(xw), 12); ctx.stroke();
    });
    ctx.fillStyle = 'rgba(211,112,92,.75)'; ctx.font = '11px ui-monospace,monospace';
    ctx.fillText('V = ∞', 4, 16);
    ctx.restore();

    /* 前 8 条能级 */
    for (var k = 1; k <= 8; k++) {
      var Ek = qwEnergy(k, L, mass);
      if (Ek > ymax) break;
      var on = (k === n);
      ctx.save();
      ctx.strokeStyle = on ? TEAL2 : 'rgba(202,161,74,.32)';
      ctx.lineWidth = on ? 2 : 1;
      if (!on) ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(m.sx(0), m.sy(Ek)); ctx.lineTo(m.sx(L), m.sy(Ek)); ctx.stroke();
      ctx.restore();
      label(m, L * 1.02, Ek, 'E' + k + (on ? ' ◀' : ''), on ? TEAL2 : MUTED);
    }

    /* ψ_n 以选中能级为基线画驻波 */
    var gap = (ymax / 9), amp = gap * 0.42;
    var psi = [], N = 400;
    for (var i = 0; i <= N; i++) {
      var x = L * i / N;
      var s = Math.sin(n * Math.PI * x / L);
      psi.push([x, En + s * amp]);
    }
    poly(m, psi, GOLD, 2);
    vline(m, 0, 'rgba(211,112,92,.4)', 1);
    vline(m, L, 'rgba(211,112,92,.4)', 1);
    label(m, 0, Math.min(ymax * 0.97, En + amp * 1.3), 'ψ_' + n + '(x)', GOLD);

    /* 底部 |ψ|² 概率密度条带 */
    var bandY = m.H - 46, bandH = 40;
    ctx.save();
    ctx.fillStyle = '#080705'; ctx.fillRect(m.sx(0), bandY, m.sx(L) - m.sx(0), bandH);
    for (var px = 0; px <= 300; px++) {
      var xx = L * px / 300;
      var s2 = Math.sin(n * Math.PI * xx / L);
      var I = s2 * s2;
      ctx.fillStyle = 'rgba(224,164,88,' + (0.10 + 0.85 * I) + ')';
      ctx.fillRect(m.sx(xx), bandY, Math.max(1, (m.sx(L) - m.sx(0)) / 300 + 1), bandH * I);
    }
    ctx.strokeStyle = 'rgba(224,164,88,.25)';
    ctx.strokeRect(m.sx(0), bandY, m.sx(L) - m.sx(0), bandH);
    ctx.fillStyle = MUTED; ctx.font = '11px ui-monospace,monospace';
    ctx.fillText('|ψ|²', m.sx(0) + 4, bandY + 12);
    ctx.restore();

    note(m, '金线 = ψ_n（以 E_n 为基线）　底部 = |ψ|²', PAPER);
    var lam = 2 * L / n;
    var dE = n > 1 ? En - qwEnergy(n - 1, L, mass) : 0;
    var photonNm = dE > 0 ? 1240 / dE : 0;
    var photonTxt = photonNm >= 1e6 ? fx(photonNm / 1e6, 2) + ' mm'
      : (photonNm >= 1000 ? fx(photonNm / 1000, 2) + ' μm' : fx(photonNm, 1) + ' nm');
    out('qw-out',
      '粒子 = ' + (isE ? '电子' : '质子') + '　阱宽 L = ' + fx(L, 1) + ' nm　能级 n = ' + n + '\n' +
      '基态能量 E₁ = ' + fx(E1, 4) + ' eV　当前 E_' + n + ' = n²E₁ = ' + fx(En, 4) + ' eV\n' +
      '德布罗意波长 λ = 2L/n = ' + fx(lam, 2) + ' nm　波函数节点数 = n−1 = ' + (n - 1) +
      (dE > 0 ? '　从 n 跃迁到 n−1 放出光子 λ ≈ ' + photonTxt : '') + '\n' +
      '把 L 调小看 E ∝ 1/L² 急剧升高；把 n 调大看节点变多、能级间隔按 2n−1 增长。');
  }
  function initQW() {
    ['qw-n', 'qw-L', 'qw-mass'].forEach(function (id) {
      var e = $(id); if (e) e.addEventListener('input', drawQW);
    });
  }

  /* ============ 启动 ============ */
  function drawAll() { drawRF(); drawSL(); drawEF(); drawMW(); drawQW(); }
  function boot() {
    initRF(); initSL(); initEF(); initMW(); initQW();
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
