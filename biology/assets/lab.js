/* 生物站 · 大学可视化实验室
   五件纯 canvas 工具：米氏动力学与抑制 / Lotka–Volterra 相平面 /
   Hardy–Weinberg 与自然选择 / FitzHugh–Nagumo 动作电位 / Haldane 图距与 LOD
   复用 MathPlot 的 setup() 与 drawFrame()，零依赖、全本地计算、不上传数据。 */
(function () {
  'use strict';
  var MP = window.MathPlot;
  var GRN = '#6fbf8b', GRN2 = '#a8e6bf', GOLD = '#caa14a', PAPER = '#b2d3bd',
      MUTED = '#7f9c89', BLUE = '#7fb3c8', GREEN2 = '#8fbf9f', RED = '#d3705c', VIO = '#a78bc8';
  var FRAME_OPTS = { axis: '#274a35', grid: 'rgba(111,191,139,.10)', text: '#7f9c89' };

  function $(id) { return document.getElementById(id); }
  function out(id, txt) { var e = $(id); if (e) e.textContent = txt; }
  function val(id, txt) { var e = $(id); if (e) e.textContent = txt; }
  function fx(v, n) { return (Math.round(v * Math.pow(10, n)) / Math.pow(10, n)).toFixed(n); }
  function num(id, d) { var e = $(id); return e ? (parseFloat(e.value) || d) : d; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function frame(id, h, xmin, xmax, ymin, ymax) {
    var c = $(id); if (!c || !MP) return null;
    var s = MP.setup(c, h);
    var m = MP.drawFrame(s.ctx, s.W, s.H, xmin, xmax, ymin, ymax, FRAME_OPTS);
    m.ctx = s.ctx; m.W = s.W; m.H = s.H;
    m.xmin = xmin; m.xmax = xmax; m.ymin = ymin; m.ymax = ymax;
    return m;
  }
  function poly(m, pts, color, width, dash) {
    var ctx = m.ctx; ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = width || 1.6; ctx.lineJoin = 'round';
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); var started = false;
    pts.forEach(function (p) {
      if (!isFinite(p[0]) || !isFinite(p[1])) { started = false; return; }
      if (!started) { ctx.moveTo(m.sx(p[0]), m.sy(p[1])); started = true; }
      else ctx.lineTo(m.sx(p[0]), m.sy(p[1]));
    });
    ctx.stroke(); ctx.restore();
  }
  function vline(m, x, color, width, dash) {
    var ctx = m.ctx; ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width || 1;
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); ctx.moveTo(m.sx(x), 0); ctx.lineTo(m.sx(x), m.H); ctx.stroke(); ctx.restore();
  }
  function hline(m, y, color, width, dash) {
    var ctx = m.ctx; ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width || 1;
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); ctx.moveTo(0, m.sy(y)); ctx.lineTo(m.W, m.sy(y)); ctx.stroke(); ctx.restore();
  }
  function dot(m, x, y, r, color) {
    var ctx = m.ctx; ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(m.sx(x), m.sy(y), r || 4, 0, 7); ctx.fill();
  }
  function cross(m, x, y, color) {
    var ctx = m.ctx; ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 1.4;
    var px = m.sx(x), py = m.sy(y);
    ctx.beginPath(); ctx.moveTo(px - 7, py); ctx.lineTo(px + 7, py);
    ctx.moveTo(px, py - 7); ctx.lineTo(px, py + 7); ctx.stroke(); ctx.restore();
  }
  function label(m, x, y, txt, color, align) {
    var ctx = m.ctx; ctx.save(); ctx.font = '11px ui-monospace,monospace';
    ctx.fillStyle = color || MUTED; ctx.textAlign = align || 'left';
    ctx.fillText(txt, m.sx(x), m.sy(y)); ctx.restore();
  }
  function note(m, txt, color) {
    var ctx = m.ctx; ctx.save(); ctx.font = '11px ui-monospace,monospace';
    ctx.fillStyle = color || MUTED; ctx.textAlign = 'right';
    ctx.fillText(txt, m.W - 10, 16); ctx.restore();
  }
  /* 四阶 Runge–Kutta：state 为长度 2 的数组，d(t,s) 返回导数数组 */
  function rk4(s, dt, d) {
    var k1 = d(s), k2 = d([s[0] + dt * k1[0] / 2, s[1] + dt * k1[1] / 2]),
        k3 = d([s[0] + dt * k2[0] / 2, s[1] + dt * k2[1] / 2]),
        k4 = d([s[0] + dt * k3[0], s[1] + dt * k3[1]]);
    return [s[0] + dt * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]) / 6,
            s[1] + dt * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]) / 6];
  }
  var seed = 20261115;
  function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }

  /* ==================================================================
     ① 米氏动力学与抑制类型（含 Lineweaver–Burk 双倒数）
     ================================================================== */
  function drawMM() {
    var Vmax = num('mm-vmax', 100), Km = num('mm-km', 15);
    var I = num('mm-I', 20) / 10, alpha = 1 + I;
    var kind = ($('mm-kind') || {}).value || 'comp';
    val('mm-vv', String(Vmax)); val('mm-kv', String(Km)); val('mm-iv', fx(I, 1));
    function rate(s, inhibited) {
      if (!inhibited || kind === 'none') return Vmax * s / (Km + s);
      if (kind === 'comp') return Vmax * s / (alpha * Km + s);
      if (kind === 'noncomp') return (Vmax / alpha) * s / (Km + s);
      return Vmax * s / (Km + alpha * s);           /* 反竞争 */
    }
    var Vapp = Vmax, Kapp = Km, kname;
    if (kind === 'comp') { Kapp = Km * alpha; kname = '竞争性'; }
    else if (kind === 'noncomp') { Vapp = Vmax / alpha; kname = '非竞争性'; }
    else if (kind === 'uncomp') { Vapp = Vmax / alpha; Kapp = Km / alpha; kname = '反竞争性'; }
    else kname = '无（对照）';

    var ctrl = [], now = [];
    for (var i = 0; i <= 200; i++) {
      var s = i / 2;
      ctrl.push([s, rate(s, false)]);
      now.push([s, rate(s, true)]);
    }
    var m = frame('mm-curve', 250, 0, 100, 0, Vmax * 1.18);
    if (m) {
      poly(m, ctrl, BLUE, 1.6, [6, 4]);
      poly(m, now, GRN, 2.4);
      hline(m, Vmax / 2, MUTED, 1, [3, 4]);
      vline(m, Kapp, GOLD, 1, [3, 4]);
      dot(m, Kapp, rate(Kapp, true), 4.5, GOLD);
      label(m, 52, Vmax * 1.02, 'V_max,app = ' + fx(Vapp, 1), MUTED);
      note(m, '蓝虚线 = 无抑制　绿 = ' + kname + '抑制');
      label(m, 1, Vmax * 0.03, '底物浓度 [S] (mmol/L)', MUTED);
    }
    /* 双倒数：x = 1/[S] ∈ [0, 0.22]，y = 1/v */
    var xmax = 0.22, ytop = 0;
    var cLine = [], nLine = [];
    for (var q = 1; q <= 220; q++) {
      var x = q / 1000;                    /* 0.001 → 0.220 */
      var s2 = 1 / x;
      var v1 = rate(s2, false), v2 = rate(s2, true);
      var y1 = v1 > 1e-9 ? 1 / v1 : 0, y2 = v2 > 1e-9 ? 1 / v2 : 0;
      cLine.push([x, y1]); nLine.push([x, y2]);
      ytop = Math.max(ytop, y1, y2);
    }
    ytop = ytop * 1.15 || 1;
    var m2 = frame('mm-lb', 230, 0, xmax, 0, ytop);
    if (m2) {
      poly(m2, cLine, BLUE, 1.8, [6, 4]);
      poly(m2, nLine, GRN, 2.2);
      dot(m2, 0, 1 / Vapp, 4, GOLD);
      note(m2, '1/v = (K_m,app/V_max,app)·(1/[S]) + 1/V_max,app');
      label(m2, 0.005, ytop * 0.94, '纵截距 = 1/V_max,app = ' + fx(1 / Vapp, 4), MUTED);
      label(m2, 0.005, ytop * 0.06, '横轴 = 1/[S]', MUTED);
    }
    out('mm-out',
      '抑制类型：' + kname + '　[I]/Kᵢ = ' + fx(I, 1) + '　α = ' + fx(alpha, 2) + '。\n' +
      '表观参数：V_max,app = ' + fx(Vapp, 2) + '　K_m,app = ' + fx(Kapp, 2) + ' mmol/L（无抑制时 V_max = ' + Vmax + '，K_m = ' + Km + '）。\n' +
      '[S] = K_m,app 时 v = ' + fx(rate(Kapp, true), 2) + ' = V_max,app/2。\n' +
      (kind === 'comp' ? '竞争性：直线绕纵截距旋转（V_max 不变，K_m 增大），加大底物浓度可解除抑制。' :
        kind === 'noncomp' ? '非竞争性：直线绕横截距旋转（K_m 不变，V_max 下降），加大底物浓度无效。' :
          kind === 'uncomp' ? '反竞争性：斜率不变、直线上移（V_max 与 K_m 同比例下降），两条直线平行。' :
            '无抑制：两条曲线与直线完全重合，作为对照。'));
  }

  /* ==================================================================
     ② Lotka–Volterra 捕食者—猎物（时间序列 + 相平面）
     ================================================================== */
  function drawLV() {
    var alpha = num('lv-alpha', 100) / 100, beta = num('lv-beta', 50) / 1000;
    var delta = num('lv-delta', 20) / 1000, gamma = num('lv-gamma', 60) / 100;
    var x0 = num('lv-x0', 30), y0 = num('lv-y0', 10);
    val('lv-av', fx(alpha, 2)); val('lv-bv', fx(beta, 3));
    val('lv-dv', fx(delta, 3)); val('lv-gv', fx(gamma, 2));
    val('lv-xv', String(x0)); val('lv-yv', String(y0));
    var dt = 0.02, T = 70, n = Math.round(T / dt);
    var ts = [], xs = [], ys = [], s = [x0, y0];
    for (var i = 0; i <= n; i++) {
      if (i % 4 === 0) { ts.push(i * dt); xs.push(s[0]); ys.push(s[1]); }
      s = rk4(s, dt, function (z) {
        return [alpha * z[0] - beta * z[0] * z[1], delta * z[0] * z[1] - gamma * z[1]];
      });
      s = [clamp(s[0], 0, 1e5), clamp(s[1], 0, 1e5)];
    }
    var xmax = Math.max.apply(null, xs) * 1.12 || 1;
    var ymax = Math.max.apply(null, ys) * 1.12 || 1;
    var ex = gamma / delta, ey = alpha / beta;
    var m = frame('lv-time', 250, 0, T, 0, Math.max(xmax, ymax));
    if (m) {
      var p1 = [], p2 = [];
      for (var k = 0; k < ts.length; k++) { p1.push([ts[k], xs[k]]); p2.push([ts[k], ys[k]]); }
      poly(m, p1, GRN, 2);
      poly(m, p2, RED, 2);
      note(m, '绿 = 猎物 x　红 = 捕食者 y');
      label(m, 1, Math.max(xmax, ymax) * 0.94, '时间 t（无量纲）', MUTED);
    }
    var m2 = frame('lv-phase', 250, 0, xmax, 0, ymax);
    if (m2) {
      var orbit = [];
      for (var j = 0; j < ts.length; j++) orbit.push([xs[j], ys[j]]);
      poly(m2, orbit, GRN2, 1.8);
      if (ex <= xmax && ey <= ymax) {
        cross(m2, ex, ey, GOLD);
        label(m2, ex + xmax * 0.02, ey + ymax * 0.03, '平衡点 (' + fx(ex, 1) + ', ' + fx(ey, 1) + ')', GOLD);
      }
      dot(m2, x0, y0, 4, RED);
      note(m2, '相平面闭合轨线　红点 = 初值');
      label(m2, xmax * 0.02, ymax * 0.94, '捕食者 y', MUTED);
      label(m2, xmax * 0.72, ymax * 0.02, '猎物 x →', MUTED);
    }
    /* 峰值与周期估计 */
    var peaks = [], mean = xs.reduce(function (a, b) { return a + b; }, 0) / xs.length;
    for (var z = 1; z < xs.length - 1; z++) {
      if (xs[z] > xs[z - 1] && xs[z] >= xs[z + 1] && xs[z] > mean * 1.05) peaks.push(ts[z]);
    }
    var period = null;
    if (peaks.length >= 2) period = (peaks[peaks.length - 1] - peaks[0]) / (peaks.length - 1);
    out('lv-out',
      '参数：α = ' + fx(alpha, 2) + '，β = ' + fx(beta, 3) + '，δ = ' + fx(delta, 3) + '，γ = ' + fx(gamma, 2) + '；初值 (x₀, y₀) = (' + x0 + ', ' + y0 + ')。\n' +
      '非零平衡点：(x*, y*) = (γ/δ, α/β) = (' + fx(ex, 2) + ', ' + fx(ey, 2) + ')。初值不在平衡点上时，轨线绕它闭合。\n' +
      '猎物峰值 ' + peaks.length + ' 个' + (period ? '，估计周期 ≈ ' + fx(period, 2) + '（线性化小振幅周期 ≈ ' + fx(2 * Math.PI / Math.sqrt(alpha * gamma), 2) + '）' : '，本次未形成明显周期') + '。\n' +
      '猎物峰值领先捕食者峰值约四分之一周期；加入 Logistic 自限项或功能反应后，闭合轨线会变成趋向稳定点的螺旋。');
  }

  /* ==================================================================
     ③ Hardy–Weinberg 与自然选择
     ================================================================== */
  function drawHW() {
    var p0 = num('hw-p', 30) / 100, s = num('hw-s', 40) / 100;
    var h = num('hw-h', 50) / 100, gen = Math.round(num('hw-gen', 60));
    val('hw-pv', fx(p0, 2)); val('hw-sv', fx(s, 2)); val('hw-hv', fx(h, 2)); val('hw-gv', String(gen));
    var w11 = 1, w12 = 1 - h * s, w22 = 1 - s;
    function wbar(p) {
      var q = 1 - p;
      return p * p * w11 + 2 * p * q * w12 + q * q * w22;
    }
    function next(p) {
      var q = 1 - p, W = wbar(p);
      return W > 1e-12 ? (p * p * w11 + p * q * w12) / W : p;
    }
    var m = frame('hw-geno', 240, 0, 1, 0, 1.05);
    if (m) {
      var aa = [], ab = [], bb = [];
      for (var i = 0; i <= 200; i++) {
        var p = i / 200, q = 1 - p;
        aa.push([p, p * p]); ab.push([p, 2 * p * q]); bb.push([p, q * q]);
      }
      poly(m, aa, GRN, 2); poly(m, ab, GOLD, 2); poly(m, bb, RED, 2);
      vline(m, p0, BLUE, 1, [3, 4]);
      dot(m, p0, 2 * p0 * (1 - p0), 4.5, BLUE);
      note(m, '绿 = AA(p²)　金 = Aa(2pq)　红 = aa(q²)');
      label(m, 0.02, 0.98, '基因型频率（HW 平衡）', MUTED);
      label(m, 0.72, 0.06, '等位基因频率 p →', MUTED);
    }
    var starts = [0.05, 0.30, 0.60, 0.95];
    var cols = [BLUE, VIO, GREEN2, RED];
    var m2 = frame('hw-evo', 250, 0, gen, 0, 1.02);
    if (m2) {
      starts.forEach(function (st, si) {
        var pts = [], p = st;
        for (var g = 0; g <= gen; g++) { pts.push([g, p]); p = next(p); }
        poly(m2, pts, cols[si], 1.6);
      });
      var mine = [], p = p0;
      for (var g2 = 0; g2 <= gen; g2++) { mine.push([g2, p]); p = next(p); }
      poly(m2, mine, GRN, 2.8);
      note(m2, '粗绿 = 当前 p₀　细线 = 其它初值');
      label(m2, 1, 0.96, '等位基因 A 的频率 p', MUTED);
      label(m2, gen * 0.72, 0.05, '世代数 →', MUTED);
    }
    var pCur = p0, dp1 = next(p0) - p0;
    for (var g3 = 0; g3 < gen; g3++) pCur = next(pCur);
    var best = 0, bestGap = 1e9;
    for (var u = 0; u <= 400; u++) {
      var pu = u / 400, gap = Math.abs(next(pu) - pu);
      if (gap < bestGap) { bestGap = gap; best = pu; }
    }
    out('hw-out',
      '适合度：w₁₁ = 1，w₁₂ = 1 − h·s = ' + fx(w12, 3) + '，w₂₂ = 1 − s = ' + fx(w22, 3) + '（s = ' + fx(s, 2) + '，h = ' + fx(h, 2) + '）。\n' +
      'p′ = (p²w₁₁ + pqw₁₂)/w̄，w̄ = p²w₁₁ + 2pqw₁₂ + q²w₂₂；当前 p₀ = ' + fx(p0, 2) + '，第一代 Δp = ' + fx(dp1, 5) + '，第 ' + gen + ' 代 p = ' + fx(pCur, 5) + '。\n' +
      '数值扫描到的稳定/边界平衡点 p* ≈ ' + fx(best, 3) + '（|p′−p| 最小 = ' + fx(bestGap, 5) + '）。\n' +
      (s === 0 ? 's = 0 时满足 HW 全部前提，基因频率代代不变，任意 p 都是平衡点——这就是零假设。' :
        '选择使 p 朝有利 allele 方向移动；h = 0 时隐性有害 allele 在低频时几乎不被选择「看见」，清除极慢。'));
  }

  /* ==================================================================
     ④ FitzHugh–Nagumo 动作电位
     ================================================================== */
  function drawFHN() {
    var I = num('fn-I', 60) / 100, a = num('fn-a', 70) / 100;
    var b = num('fn-b', 80) / 100, tau = num('fn-tau', 125) / 10;
    val('fn-iv', fx(I, 2)); val('fn-av', fx(a, 2)); val('fn-bv', fx(b, 2)); val('fn-tv', fx(tau, 1));
    var dt = 0.02, T = 120, n = Math.round(T / dt);
    var ts = [], vs = [], ws = [], st = [-1.0, 1.0];
    for (var i = 0; i <= n; i++) {
      if (i % 3 === 0) { ts.push(i * dt); vs.push(st[0]); ws.push(st[1]); }
      st = rk4(st, dt, function (z) {
        return [z[0] - z[0] * z[0] * z[0] / 3 - z[1] + I, (z[0] + a - b * z[1]) / tau];
      });
      st = [clamp(st[0], -6, 6), clamp(st[1], -6, 6)];
    }
    var m = frame('fn-vt', 250, 0, T, -2.6, 2.6);
    if (m) {
      var pts = [];
      for (var k = 0; k < ts.length; k++) pts.push([ts[k], vs[k]]);
      poly(m, pts, GRN, 1.8);
      hline(m, 0, MUTED, 1);
      note(m, '膜电位 v（无量纲）　尖峰 = 动作电位');
      label(m, 1, 2.3, 'V(t)', MUTED);
      label(m, T * 0.78, -2.35, '时间 t →', MUTED);
    }
    var m2 = frame('fn-phase', 250, -2.5, 2.5, -1.0, 2.2);
    if (m2) {
      var orb = [], nulV = [], nulW = [];
      for (var j = 0; j < ts.length; j++) orb.push([vs[j], ws[j]]);
      for (var q = 0; q <= 200; q++) {
        var v = -2.5 + q / 200 * 5;
        nulV.push([v, v - v * v * v / 3 + I]);
        nulW.push([v, (v + a) / b]);
      }
      poly(m2, nulV, GOLD, 1.4, [5, 4]);
      poly(m2, nulW, BLUE, 1.4, [5, 4]);
      poly(m2, orb, GRN2, 1.8);
      dot(m2, vs[0], ws[0], 4, RED);
      note(m2, '金虚线 = v 零倾线　蓝虚线 = w 零倾线　绿 = 轨线');
      label(m2, -2.35, 2.0, '恢复变量 w', MUTED);
      label(m2, 1.1, -0.85, '膜电位 v →', MUTED);
    }
    var spikes = [], vmin = Math.min.apply(null, vs), vmax = Math.max.apply(null, vs);
    for (var z = 1; z < vs.length - 1; z++) {
      if (vs[z] > vs[z - 1] && vs[z] >= vs[z + 1] && vs[z] > 1.0) spikes.push(ts[z]);
    }
    var freq = spikes.length >= 2 ? (spikes.length - 1) / (spikes[spikes.length - 1] - spikes[0]) : 0;
    out('fn-out',
      '参数：I = ' + fx(I, 2) + '，a = ' + fx(a, 2) + '，b = ' + fx(b, 2) + '，τ = ' + fx(tau, 1) + '；数值积分 dt = ' + fx(dt, 2) + '，时长 ' + T + '。\n' +
      '膜电位范围 v ∈ [' + fx(vmin, 2) + ', ' + fx(vmax, 2) + ']；检测到锋电位 ' + spikes.length + ' 个' +
      (freq > 0 ? '，发放频率 ≈ ' + fx(freq, 3) + '（单位时间）' : '，系统趋于稳定静息点，未持续发放') + '。\n' +
      'I 较小时两条零倾线交于 v 零倾线左支，系统稳定（静息）；I 增大越过阈值后交点移到中支并失稳，轨线收敛到极限环 → 周期发放。\n' +
      'FHN 是 HH 方程的二维降阶：把 Na⁺ 的快速激活与 K⁺ 的慢恢复压成 v / w 两个变量，保留「阈值 + 不应期 + 极限环」的定性结构。');
  }

  /* ==================================================================
     ⑤ Haldane 图距、LOD 曲线与 χ² 连锁检验
     ================================================================== */
  function drawLK() {
    var d = num('lk-d', 20), n = Math.round(num('lk-n', 200));
    val('lk-dv', String(d)); val('lk-nv', String(n));
    var dM = d / 100;
    function haldane(cm) { return (1 - Math.exp(-2 * cm / 100)) / 2; }
    var r = haldane(d);
    seed = 20261115 + n * 31 + d;
    var mRec = 0;
    for (var i = 0; i < n; i++) if (rnd() < r) mRec++;
    var thetaHat = mRec / n;
    function lod(th) {
      if (th <= 0 || th >= 0.5) return 0;
      return mRec * Math.log10(th / 0.5) + (n - mRec) * Math.log10((1 - th) / 0.5);
    }
    var lodMax = 0, thPeak = clamp(thetaHat, 0.001, 0.499);
    for (var q = 1; q <= 499; q++) {
      var th = q / 1000;
      if (lod(th) > lodMax) { lodMax = lod(th); thPeak = th; }
    }
    var chi = 4 * Math.pow(mRec - n / 2, 2) / n;

    var m = frame('lk-map', 240, 0, 100, 0, 0.55);
    if (m) {
      var hp = [], approx = [];
      for (var u = 0; u <= 200; u++) {
        var cm = u / 2;
        hp.push([cm, haldane(cm)]);
        approx.push([cm, Math.min(cm / 100, 0.5)]);
      }
      poly(m, hp, GRN, 2.2);
      poly(m, approx, MUTED, 1.4, [5, 4]);
      vline(m, d, GOLD, 1, [3, 4]);
      dot(m, d, r, 4.5, GOLD);
      hline(m, 0.5, RED, 1, [3, 4]);
      label(m, 42, 0.505, 'r → 0.5（远端趋于独立分配）', RED);
      note(m, '绿 = Haldane　灰虚线 = 近距离近似 r ≈ d');
      label(m, 1, 0.02, '图距 d (cM)', MUTED);
    }
    var ytop = Math.max(3.5, lodMax * 1.18);
    var m2 = frame('lk-lod', 240, 0, 0.5, 0, ytop);
    if (m2) {
      var lp = [];
      for (var v = 1; v <= 499; v++) {
        var th2 = v / 1000;
        lp.push([th2, clamp(lod(th2), 0, ytop)]);
      }
      poly(m2, lp, GRN2, 2);
      hline(m2, 3, GOLD, 1.2, [5, 4]);
      vline(m2, thPeak, RED, 1, [3, 4]);
      dot(m2, thPeak, Math.min(lodMax, ytop), 4.5, RED);
      label(m2, 0.26, 3.25, 'LOD = 3（连锁判据）', GOLD);
      note(m2, '峰值 θ̂ ≈ ' + fx(thetaHat, 3) + '　LOD_max = ' + fx(lodMax, 1));
      label(m2, 0.01, ytop * 0.94, 'LOD(θ)', MUTED);
      label(m2, 0.34, ytop * 0.04, '重组率 θ →', MUTED);
    }
    out('lk-out',
      '真实图距 d = ' + d + ' cM = ' + fx(dM, 2) + ' Morgan → Haldane 重组率 r = (1 − e^(−2d))/2 = ' + fx(r, 4) + '。\n' +
      '固定种子抽样 n = ' + n + ' 次减数分裂，观察到重组 m = ' + mRec + ' → θ̂ = m/n = ' + fx(thetaHat, 4) + '。\n' +
      'LOD(θ) = m·lg(θ/0.5) + (n−m)·lg((1−θ)/0.5)：峰值 θ ≈ ' + fx(thPeak, 3) + '，LOD_max = ' + fx(lodMax, 2) +
      (lodMax > 3 ? ' > 3 → 支持连锁' : ' ≤ 3 → 证据不足（样本量小或位点太远）') + '。\n' +
      '对「不连锁（r = 0.5）」的 χ² = ' + fx(chi, 2) + '（df = 1，临界值 3.841）→ ' +
      (chi > 3.841 ? '拒绝独立分配' : '不能拒绝独立分配') + '。\n' +
      '图距很大时 r 只能趋近 0.5 而不再上升，这是因为多次交换把连锁信息抹掉了；所以远位点要用三点测交分段作图。');
  }

  /* ---------- 事件绑定 ---------- */
  function redraw() { drawMM(); drawLV(); drawHW(); drawFHN(); drawLK(); }
  function bind() {
    var ids = ['mm-vmax', 'mm-km', 'mm-I', 'mm-kind',
      'lv-alpha', 'lv-beta', 'lv-delta', 'lv-gamma', 'lv-x0', 'lv-y0',
      'hw-p', 'hw-s', 'hw-h', 'hw-gen',
      'fn-I', 'fn-a', 'fn-b', 'fn-tau', 'lk-d', 'lk-n'];
    ids.forEach(function (id) {
      var e = $(id); if (!e) return;
      e.addEventListener('input', redraw);
      e.addEventListener('change', redraw);
    });
    window.addEventListener('resize', redraw);
  }
  function ready() { bind(); redraw(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
