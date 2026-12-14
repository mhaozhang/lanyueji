/* 化学站 · 大学可视化实验室
   五件纯 canvas 工具：酸碱滴定与分布分数 / 化学平衡与 van't Hoff /
   动力学与阿伦尼乌斯 / 类氢原子轨道与电子云 / 二元气液平衡 P-x-y
   复用 MathPlot 的 setup() 与 drawFrame()，零依赖、全本地计算、不上传数据。 */
(function () {
  'use strict';
  var MP = window.MathPlot;
  var VIO = '#b18ce0', VIO2 = '#d4b6f5', GOLD = '#caa14a', PAPER = '#c0b3d4',
      MUTED = '#887ba0', BLUE = '#7fb3c8', GREEN = '#8fbf9f', RED = '#d3705c';
  var FRAME_OPTS = { axis: '#43325e', grid: 'rgba(177,140,224,.10)', text: '#887ba0' };
  var R = 8.314, KW = 1e-14;

  function $(id) { return document.getElementById(id); }
  function out(id, txt) { var e = $(id); if (e) e.textContent = txt; }
  function val(id, txt) { var e = $(id); if (e) e.textContent = txt; }
  function fx(v, n) { return (Math.round(v * Math.pow(10, n)) / Math.pow(10, n)).toFixed(n); }
  function num(id, d) { var e = $(id); return e ? (parseFloat(e.value) || d) : d; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function sci(v) {
    if (!isFinite(v) || v === 0) return '0';
    var e = Math.floor(Math.log10(Math.abs(v)));
    return fx(v / Math.pow(10, e), 2) + ' × 10^' + e;
  }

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
  function fillArea(m, pts, color) {
    var ctx = m.ctx; ctx.save(); ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(m.sx(pts[0][0]), m.sy(m.ymin));
    pts.forEach(function (p) { ctx.lineTo(m.sx(p[0]), m.sy(p[1])); });
    ctx.lineTo(m.sx(pts[pts.length - 1][0]), m.sy(m.ymin));
    ctx.closePath(); ctx.fill(); ctx.restore();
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
  function band(m, y0, y1, color) {
    var ctx = m.ctx; ctx.save(); ctx.fillStyle = color;
    ctx.fillRect(0, m.sy(y1), m.W, Math.abs(m.sy(y0) - m.sy(y1)));
    ctx.restore();
  }
  /* 填两条曲线之间的区域（相图两相区） */
  function fillBetween(m, upper, lower, color) {
    var ctx = m.ctx; ctx.save(); ctx.fillStyle = color; ctx.beginPath();
    upper.forEach(function (p, i) { if (i === 0) ctx.moveTo(m.sx(p[0]), m.sy(p[1])); else ctx.lineTo(m.sx(p[0]), m.sy(p[1])); });
    for (var i = lower.length - 1; i >= 0; i--) ctx.lineTo(m.sx(lower[i][0]), m.sy(lower[i][1]));
    ctx.closePath(); ctx.fill(); ctx.restore();
  }

  /* ==================================================================
     ① 酸碱滴定曲线：对电荷平衡式二分求根，弱酸精确解
        C_Na + [H⁺] = C_a·Ka/(Ka+[H⁺]) + Kw/[H⁺]
     ================================================================== */
  function tiParams() {
    var pKa = num('ti-pka', 48) / 10;
    return {
      pKa: pKa, Ka: Math.pow(10, -pKa),
      Ca: clamp(num('ti-ca', 0.1), 1e-6, 10),
      Cb: clamp(num('ti-cb', 0.1), 1e-6, 10),
      V0: Math.max(1, num('ti-v0', 50))
    };
  }
  function tiPH(V, p) {
    var Cna = p.Cb * V / (p.V0 + V);
    var Ca = p.Ca * p.V0 / (p.V0 + V);
    var lo = 1e-14, hi = 1, mid, i;
    for (i = 0; i < 180; i++) {
      mid = Math.sqrt(lo * hi);
      var f = Cna + mid - Ca * p.Ka / (p.Ka + mid) - KW / mid;
      if (f < 0) lo = mid; else hi = mid;
    }
    return -Math.log10(clamp(Math.sqrt(lo * hi), 1e-14, 1));
  }
  function drawTI() {
    var p = tiParams();
    val('ti-pkav', fx(p.pKa, 1));
    var Ve = p.Ca * p.V0 / p.Cb;
    var Vmax = Math.max(2 * Ve, 2 * p.V0);
    var half = Ve / 2, pHhalf = tiPH(half, p), pHep = tiPH(Ve, p);
    var pHbefore = tiPH(Ve * 0.999, p), pHafter = tiPH(Ve * 1.001, p);

    var m = frame('ti-curve', 280, 0, Vmax, 0, 14);
    if (m) {
      band(m, 3.1, 4.4, 'rgba(211,112,92,.10)');
      band(m, 8.2, 10.0, 'rgba(143,191,159,.10)');
      var pts = [];
      for (var i = 0; i <= 500; i++) {
        var V = Vmax * i / 500;
        pts.push([V, tiPH(V, p)]);
      }
      poly(m, pts, VIO2, 2.2);
      vline(m, half, 'rgba(127,179,200,.45)', 1, [4, 4]);
      vline(m, Ve, 'rgba(202,161,74,.55)', 1, [4, 4]);
      dot(m, half, pHhalf, 4.5, BLUE); dot(m, Ve, pHep, 5, GOLD);
      label(m, half + Vmax * .012, pHhalf + .5, '半当量 pH = pKₐ', BLUE);
      label(m, Ve + Vmax * .012, pHep - 1.1, '等当点', GOLD);
      label(m, 0.02 * Vmax, 3.4, '甲基橙', RED);
      label(m, 0.02 * Vmax, 9.2, '酚酞', GREEN);
      note(m, 'pH–V 曲线（电荷平衡精确解）', PAPER);
    }

    /* 分布分数 α(HA)、α(A⁻) 随 pH */
    var a = frame('ti-alpha', 220, 0, 14, 0, 1.05);
    if (a) {
      var ha = [], am = [];
      for (var j = 0; j <= 280; j++) {
        var pH = 14 * j / 280, h = Math.pow(10, -pH);
        ha.push([pH, h / (p.Ka + h)]);
        am.push([pH, p.Ka / (p.Ka + h)]);
      }
      fillArea(a, ha, 'rgba(127,179,200,.10)');
      poly(a, ha, BLUE, 1.8); poly(a, am, VIO2, 1.8);
      vline(a, p.pKa, 'rgba(202,161,74,.5)', 1, [4, 4]);
      dot(a, p.pKa, 0.5, 4, GOLD);
      label(a, p.pKa + .25, .56, 'α = 0.5 → pH = pKₐ', GOLD);
      label(a, 0.4, .94, 'α(HA)', BLUE); label(a, 0.4, .12, 'α(A⁻)', VIO2);
      note(a, 'α(HA)=[H⁺]/(Ka+[H⁺])，α(A⁻)=Ka/(Ka+[H⁺])', PAPER);
    }

    out('ti-out',
      'pKₐ = ' + fx(p.pKa, 2) + '　Kₐ = ' + sci(p.Ka) + '　等当点体积 Vₑ = C₀V₀/C_b = ' + fx(Ve, 2) + ' mL\n' +
      '半当量点（V = ' + fx(half, 2) + ' mL）pH = ' + fx(pHhalf, 2) + '（理论值 pKₐ = ' + fx(p.pKa, 2) + '）\n' +
      '等当点 pH = ' + fx(pHep, 2) + '（弱酸滴定 > 7，因 A⁻ 水解）；±0.1% 突跃：' + fx(pHbefore, 2) + ' → ' + fx(pHafter, 2) +
      '，跨度 ' + fx(pHafter - pHbefore, 2) + ' pH\n' +
      '指示剂建议：' + (pHep > 7 ? '酚酞（8.2–10.0）落在突跃内；甲基橙会提前变色' : '按突跃范围选择') +
      '　酸越强突跃越宽、等当点 pH 越接近 7。');
  }

  /* ==================================================================
     ② 化学平衡与 van't Hoff：A(g) ⇌ 2B(g)，Δν = +1
        ΔG° = ΔH° − TΔS°；K = exp(−ΔG°/RT)
        K = 4α²/(1−α²)·(p/p°) ⇒ α = √[K/(4p/p° + K)]
     ================================================================== */
  function vhK(T, dHkJ, dSJ) {
    var dG = dHkJ * 1000 - T * dSJ;
    return Math.exp(clamp(-dG / (R * T), -700, 700));
  }
  function vhAlpha(K, pkPa) {
    var ratio = pkPa / 100;
    return Math.sqrt(K / (4 * ratio + K));
  }
  function drawVH() {
    var dH = num('vh-dH', 60), dS = num('vh-dS', 150);
    var T = num('vh-T', 500), pkPa = num('vh-P', 100);
    val('vh-dhv', (dH >= 0 ? '+' : '') + dH); val('vh-dsv', dS);
    val('vh-tv', T); val('vh-pv', pkPa);
    var K = vhK(T, dH, dS), a = vhAlpha(K, pkPa);
    var dG = dH * 1000 - T * dS;

    /* α 随 T：当前 p 与 p/2、2p 对比 */
    var m = frame('vh-alpha', 260, 200, 1000, 0, 1.02);
    if (m) {
      var curves = [
        { p: pkPa / 2, c: 'rgba(127,179,200,.65)', d: [3, 4], tag: 'p/2' },
        { p: pkPa, c: VIO2, d: null, tag: 'p' },
        { p: pkPa * 2, c: 'rgba(211,112,92,.65)', d: [3, 4], tag: '2p' }
      ];
      curves.forEach(function (cv) {
        var pts = [];
        for (var i = 0; i <= 300; i++) {
          var tt = 200 + 800 * i / 300;
          pts.push([tt, vhAlpha(vhK(tt, dH, dS), cv.p)]);
        }
        poly(m, pts, cv.c, cv.tag === 'p' ? 2.2 : 1.4, cv.d);
      });
      vline(m, T, 'rgba(202,161,74,.5)', 1, [4, 4]);
      dot(m, T, a, 5, GOLD);
      label(m, 220, .96, '解离度 α（蓝 = p/2，紫 = p，红 = 2p）', MUTED);
      note(m, '加压 → α 减小（向气体分子数少的一侧移动）', PAPER);
      label(m, 760, .05, '温度 T (K)', MUTED);
    }

    /* ln K 对 1000/T：直线斜率 −ΔH°/R */
    var x0 = 1000 / 1000, x1 = 1000 / 200; // 1 .. 5 (1000/T)
    var lnK = function (xx) { return dS / R - dH * 1000 / R * xx / 1000; };
    var y0 = lnK(x1), y1 = lnK(x0);
    var ylo = Math.min(y0, y1) - 2, yhi = Math.max(y0, y1) + 2;
    var m2 = frame('vh-lnk', 240, x0, x1, ylo, yhi);
    if (m2) {
      poly(m2, [[x0, y1], [x1, y0]], VIO2, 2);
      var xt = 1000 / T, yt = Math.log(K);
      vline(m2, xt, 'rgba(202,161,74,.45)', 1, [4, 4]);
      dot(m2, xt, yt, 5, GOLD);
      note(m2, 'ln K = ΔS°/R − ΔH°/(RT)　斜率 = −ΔH°/R = ' + fx(-dH * 1000 / R, 1), PAPER);
      label(m2, 3.4, ylo + (yhi - ylo) * .04, '1000 / T (K⁻¹)', MUTED);
    }

    var K2 = vhK(T + 10, dH, dS);
    out('vh-out',
      'ΔH° = ' + (dH >= 0 ? '+' : '') + dH + ' kJ/mol　ΔS° = ' + dS + ' J/(mol·K)　T = ' + T + ' K　p = ' + pkPa + ' kPa\n' +
      'ΔG° = ΔH° − TΔS° = ' + fx(dG / 1000, 2) + ' kJ/mol　ln K = −ΔG°/(RT) = ' + fx(Math.log(K), 3) + '　K = ' + sci(K) + '\n' +
      '平衡解离度 α = √[K/(4p/p° + K)] = ' + fx(a, 4) + '　平衡组成：A ' + fx((1 - a) / (1 + a), 3) + '，B ' + fx(2 * a / (1 + a), 3) + '（摩尔分数）\n' +
      'van\'t Hoff：d ln K/dT = ΔH°/(RT²) → 升温 10 K 时 K 变为 ' + sci(K2) + '（' + (K2 > K ? '增大，吸热反应正向移动' : '减小，放热反应逆向移动') + '）\n' +
      '压强效应只在 Δν ≠ 0 时出现：本反应 Δν = +1，加压使 α 下降；若 Δν = 0（如 A ⇌ B），改变压强不移动平衡。');
  }

  /* ==================================================================
     ③ 反应动力学与阿伦尼乌斯：k = A e^(−Ea/RT)，0/1/2 级积分式
     ================================================================== */
  var KI_A = 1e10; // 指前因子（任意单位，用于展示数量级）
  function kiK(T, EakJ) { return KI_A * Math.exp(-EakJ * 1000 / (R * T)); }
  function drawKI() {
    var Ea = num('ki-Ea', 60), T = num('ki-T', 300);
    var order = parseInt(($('ki-order') || {}).value || '1', 10);
    var c0 = clamp(num('ki-c0', 1), 1e-4, 10);
    val('ki-eav', Ea); val('ki-tv', T);
    var k = kiK(T, Ea);
    var tHalf = (order === 0) ? c0 / (2 * k) : (order === 1 ? Math.LN2 / k : 1 / (k * c0));
    var tmax = Math.max(tHalf * 5, 1e-12);
    var conc = function (t) {
      if (order === 0) return Math.max(0, c0 - k * t);
      if (order === 1) return c0 * Math.exp(-k * t);
      return c0 / (1 + k * c0 * t);
    };

    var m = frame('ki-ct', 250, 0, tmax, 0, c0 * 1.12);
    if (m) {
      var pts = [];
      for (var i = 0; i <= 300; i++) {
        var t = tmax * i / 300;
        pts.push([t, conc(t)]);
      }
      fillArea(m, pts, 'rgba(177,140,224,.10)');
      poly(m, pts, VIO2, 2.2);
      vline(m, tHalf, 'rgba(202,161,74,.55)', 1, [4, 4]);
      hline(m, c0 / 2, 'rgba(127,179,200,.40)', 1, [4, 4]);
      dot(m, tHalf, conc(tHalf), 5, GOLD);
      label(m, tHalf * 1.02, c0 * .95, 't½ = ' + sci(tHalf) + ' s', GOLD);
      note(m, ['零级 c=c₀−kt', '一级 c=c₀e^(−kt)', '二级 c=c₀/(1+kc₀t)'][order], PAPER);
      label(m, tmax * .55, c0 * .05, '时间 t (s)', MUTED);
    }

    /* 阿伦尼乌斯图：ln k vs 1000/T */
    var xa = 1000 / 650, xb = 1000 / 250;
    var lnAtX = function (xx) { return Math.log(KI_A) - Ea * 1000 / R * xx / 1000; };
    var ya = lnAtX(xb), yb = lnAtX(xa);
    var ylo = Math.min(ya, yb) - 2, yhi = Math.max(ya, yb) + 2;
    var m2 = frame('ki-arr', 230, xa, xb, ylo, yhi);
    if (m2) {
      poly(m2, [[xa, yb], [xb, ya]], VIO2, 2);
      var xt = 1000 / T, yt = Math.log(k);
      vline(m2, xt, 'rgba(202,161,74,.45)', 1, [4, 4]);
      dot(m2, xt, yt, 5, GOLD);
      note(m2, 'ln k = ln A − Eₐ/(RT)　斜率 = −Eₐ/R = ' + fx(-Ea * 1000 / R, 0), PAPER);
      label(m2, 3.1, ylo + (yhi - ylo) * .04, '1000 / T (K⁻¹)', MUTED);
    }

    var k10 = kiK(T + 10, Ea);
    var tHalfName = ['c₀/(2k)', 'ln2/k', '1/(kc₀)'][order];
    out('ki-out',
      'Eₐ = ' + Ea + ' kJ/mol　T = ' + T + ' K　反应级数 ' + order + '　c₀ = ' + fx(c0, 3) + ' mol/L\n' +
      'k = A e^(−Eₐ/RT) = ' + sci(k) + '（A 取 10¹⁰，单位为对应级数的速率常数单位）\n' +
      '半衰期 t½ = ' + tHalfName + ' = ' + sci(tHalf) + ' s；' + (order === 1 ? '一级反应半衰期与初始浓度无关' : (order === 0 ? '零级半衰期正比于 c₀' : '二级半衰期反比于 c₀')) + '\n' +
      '升温 10 K：k → ' + sci(k10) + '，速率变为 ' + fx(k10 / k, 2) + ' 倍（Eₐ 越大，这个倍数越大）\n' +
      '阿伦尼乌斯直线斜率 = −Eₐ/R：把 Eₐ 拉大，直线明显变陡，这就是「活化能高的反应对温度更敏感」。');
  }

  /* ==================================================================
     ④ 类氢原子轨道：缔合拉盖尔多项式 + 数值归一化 + 电子云截面
        R_nl(r) ∝ ρˡ L_{n−l−1}^{2l+1}(ρ) e^(−ρ/2)，ρ = 2Zr/(n a₀)
     ================================================================== */
  function comb(n, k) {
    if (k < 0 || k > n) return 0;
    var r = 1;
    for (var i = 1; i <= k; i++) r = r * (n - k + i) / i;
    return r;
  }
  function laguerre(k, alpha, x) {
    var s = 0;
    for (var i = 0; i <= k; i++) {
      var fact = 1;
      for (var j = 2; j <= i; j++) fact *= j;
      s += Math.pow(-1, i) * comb(k + alpha, k - i) * Math.pow(x, i) / fact;
    }
    return s;
  }
  function legendre(l, u) {
    if (l === 0) return 1;
    if (l === 1) return u;
    if (l === 2) return (3 * u * u - 1) / 2;
    return (5 * u * u * u - 3 * u) / 2;
  }
  function aoModel() {
    var n = parseInt(($('ao-n') || {}).value || '1', 10);
    var l = clamp(parseInt(($('ao-l') || {}).value || '0', 10), 0, n - 1);
    var Z = clamp(num('ao-Z', 1), 1, 6);
    return { n: n, l: l, Z: Z, k: n - l - 1, alpha: 2 * l + 1 };
  }
  function aoRaw(o, r) {
    var rho = 2 * o.Z * r / o.n;
    return Math.pow(rho, o.l) * laguerre(o.k, o.alpha, rho) * Math.exp(-rho / 2);
  }
  function aoBuild(o) {
    var rmax = 30 * o.n * o.n / o.Z, dr = rmax / 2400, norm = 0, i;
    var vals = [];
    for (i = 0; i <= 2400; i++) {
      var r = i * dr, Rv = aoRaw(o, r), d = Rv * Rv;
      vals.push(d);
      if (i > 0) norm += (vals[i - 1] * Math.pow((i - 1) * dr, 2) + d * r * r) / 2 * dr;
    }
    // ∫ R² r² dr = 1/4π，这里只做形状归一，常数不影响图像
    var scale = norm > 0 ? 1 / Math.sqrt(norm) : 1;
    return { rmax: rmax, dr: dr, vals: vals, scale: scale };
  }
  function aoDens(mod, r) {
    if (r > mod.rmax) return 0;
    var idx = clamp(Math.round(r / mod.dr), 0, mod.vals.length - 1);
    return mod.vals[idx] * mod.scale * mod.scale;
  }
  function aoRadialP(mod, r) { return r * r * aoDens(mod, r); }
  function drawAO() {
    var o = aoModel();
    if (parseInt(($('ao-l') || {}).value || '0', 10) > o.n - 1) {
      var sel = $('ao-l'); if (sel) { sel.value = String(o.n - 1); o.l = o.n - 1; o.k = o.n - o.l - 1; o.alpha = 2 * o.l + 1; }
    }
    val('ao-zv', o.Z);
    var mod = aoBuild(o);
    var pmax = 0, rpeak = 0, i, r, p;

    for (i = 0; i <= 600; i++) {
      r = mod.rmax * i / 600; p = aoRadialP(mod, r);
      if (p > pmax) { pmax = p; rpeak = r; }
    }
    if (pmax <= 0) pmax = 1;

    /* 径向概率密度（纵轴归一到 1，避免小数刻度被四舍五入成 0） */
    var m = frame('ao-radial', 250, 0, mod.rmax, 0, 1.18);
    if (m) {
      var pts = [];
      for (i = 0; i <= 500; i++) {
        r = mod.rmax * i / 500;
        pts.push([r, aoRadialP(mod, r) / pmax]);
      }
      fillArea(m, pts, 'rgba(177,140,224,.12)');
      poly(m, pts, VIO2, 2);
      vline(m, rpeak, 'rgba(202,161,74,.5)', 1, [4, 4]);
      dot(m, rpeak, 1, 4.5, GOLD);
      label(m, rpeak + mod.rmax * .015, 1.08, 'r_max ≈ ' + fx(rpeak, 2) + ' a₀', GOLD);
      label(m, mod.rmax * .02, .9, 'r²R²（按峰值归一）', MUTED);
      note(m, o.n + ['s','p','d','f'][o.l] + ' 径向概率分布', PAPER);
      label(m, mod.rmax * .55, .04, 'r / a₀（玻尔半径）', MUTED);
    }

    /* 电子云截面：逐像素密度渲染（2×2 块） */
    var c = $('ao-cloud');
    if (c && MP) {
      var s = MP.setup(c, 300);
      var ctx = s.ctx, PW = c.width, PH = c.height;
      var img = ctx.createImageData(PW, PH);
      var Rv = 6 * o.n * o.n / o.Z;
      var dmax = 0, j;
      // 先采样求密度最大值
      for (j = 0; j < 3000; j++) {
        var rr = Rv * j / 3000;
        var dd = aoDens(mod, rr);
        if (dd > dmax) dmax = dd;
      }
      if (dmax <= 0) dmax = 1;
      for (var py = 0; py < PH; py += 2) {
        for (var px = 0; px < PW; px += 2) {
          var x = (px / PW * 2 - 1) * Rv * (PW / PH) * 0.9;
          var z = (1 - py / PH * 2) * Rv;
          var rad = Math.sqrt(x * x + z * z);
          var u = rad > 1e-9 ? z / rad : 1;
          var dens = aoDens(mod, rad) * Math.pow(legendre(o.l, u), 2) / dmax;
          // 对数增强：1s 密度在核附近极高，线性归一会让外围全黑，抬升低密度才能看清云的形状
          var t = Math.log(1 + 80 * clamp(dens, 0, 1)) / Math.log(81);
          var cr = Math.round(11 + t * (222 - 11));
          var cg = Math.round(9 + t * (185 - 9));
          var cb = Math.round(18 + t * (110 - 18));
          for (var dy = 0; dy < 2 && py + dy < PH; dy++) {
            for (var dx = 0; dx < 2 && px + dx < PW; dx++) {
              var k = ((py + dy) * PW + (px + dx)) * 4;
              img.data[k] = cr; img.data[k + 1] = cg; img.data[k + 2] = cb; img.data[k + 3] = 255;
            }
          }
        }
      }
      ctx.putImageData(img, 0, 0);
      ctx.save(); ctx.font = '11px ui-monospace,monospace'; ctx.fillStyle = '#887ba0';
      ctx.fillText('|ψ|² 截面（z 为量子化轴，l=' + o.l + '）', 10, 18);
      ctx.fillText('亮 = 概率密度高', 10, 34);
      ctx.restore();
    }

    var En = -13.6 * o.Z * o.Z / (o.n * o.n);
    var lname = ['s', 'p', 'd'][o.l] || 'f';
    out('ao-out',
      '态 ' + o.n + lname + '（Z = ' + o.Z + '）　径向节点数 = n − l − 1 = ' + o.k + '　角节点数 = l = ' + o.l + '\n' +
      '能量 E_n = −13.6 Z²/n² = ' + fx(En, 3) + ' eV　最概然半径 r_max ≈ ' + fx(rpeak, 2) + ' a₀' +
      (o.n === 1 && o.l === 0 ? '（1s 的解析值正是 1/Z a₀ = ' + fx(1 / o.Z, 2) + '）' : '') + '\n' +
      'Z 增大 → 库仑吸引增强 → 整个轨道向原点收缩（r_max 按 1/Z 缩小，能量按 Z² 降低）。\n' +
      'n 越大、节点越多、电子云越向外铺；l 决定角度分布：s 球对称、p 哑铃形、d 四瓣形——这就是结构化学里「电子层」的量子力学版本。');
  }

  /* ==================================================================
     ⑤ 二元理想溶液气液平衡：苯(1)–甲苯(2)，Antoine + Raoult
        log₁₀ p* (mmHg) = A − B/(T+C)
        泡点线 p = x₁p₁* + (1−x₁)p₂*；露点线 p = 1/[y₁/p₁* + (1−y₁)/p₂*]
     ================================================================== */
  var ANT = { 1: { A: 6.90565, B: 1211.033, C: 220.79 }, 2: { A: 6.95464, B: 1344.8, C: 219.48 } };
  function psat(which, TC) {
    var a = ANT[which];
    return Math.pow(10, a.A - a.B / (TC + a.C)) * 0.133322; // mmHg → kPa
  }
  function drawVX() {
    var T = num('vx-T', 80), x1 = clamp(num('vx-x', 40) / 100, 0, 1);
    var z = clamp(num('vx-z', 50) / 100, 0, 1);
    val('vx-tv', T); val('vx-xv', fx(x1, 2)); val('vx-zv', fx(z, 2));
    var P1 = psat(1, T), P2 = psat(2, T);
    var pBub = P2 + x1 * (P1 - P2);
    var y1 = pBub > 0 ? x1 * P1 / pBub : 0;
    var ymax = Math.max(P1, P2) * 1.15;

    var m = frame('vx-canvas', 320, 0, 1, 0, ymax);
    if (m) {
      /* 泡点线（上）与露点线（下），两线之间填出两相区 */
      var region = [], bubbleLine = [];
      for (var i = 0; i <= 200; i++) {
        var u = i / 200;
        region.push([u, 1 / (u / P1 + (1 - u) / P2)]);
        bubbleLine.push([u, P2 + u * (P1 - P2)]);
      }
      fillBetween(m, bubbleLine, region, 'rgba(177,140,224,.14)');
      poly(m, bubbleLine, VIO2, 2.2);
      poly(m, region, BLUE, 2);
      // 当前联络线
      hline(m, pBub, 'rgba(202,161,74,.55)', 1, [4, 4]);
      dot(m, x1, pBub, 5, GOLD); dot(m, y1, pBub, 5, GREEN);
      label(m, x1 + .02, pBub - ymax * .05, 'x₁=' + fx(x1, 2), GOLD);
      label(m, y1 + .02, pBub + ymax * .04, 'y₁=' + fx(y1, 2), GREEN);
      if (z > Math.min(x1, y1) && z < Math.max(x1, y1)) {
        vline(m, z, 'rgba(240,240,247,.35)', 1, [2, 4]);
        label(m, z + .015, ymax * .12, '总组成 z', PAPER);
      }
      label(m, .03, ymax * .94, '紫 = 泡点线　蓝 = 露点线', MUTED);
      label(m, .03, .04 * ymax, '苯的摩尔分数 x₁ / y₁', MUTED);
      note(m, 'T = ' + T + ' ℃　p₁* = ' + fx(P1, 1) + '　p₂* = ' + fx(P2, 1) + ' kPa', PAPER);
    }

    var phase, lever;
    if (z <= Math.min(x1, y1)) { phase = '单一液相（未达泡点）'; lever = '—'; }
    else if (z >= Math.max(x1, y1)) { phase = '单一气相（超过露点）'; lever = '—'; }
    else {
      phase = '气液两相共存';
      var L = Math.abs(y1 - z) / Math.abs(y1 - x1), V = Math.abs(z - x1) / Math.abs(y1 - x1);
      lever = '液相 ' + fx(L * 100, 1) + '% ／ 气相 ' + fx(V * 100, 1) + '%（杠杆规则）';
    }
    out('vx-out',
      'T = ' + T + ' ℃：苯 p₁* = ' + fx(P1, 2) + ' kPa，甲苯 p₂* = ' + fx(P2, 2) + ' kPa（Antoine 方程，mmHg 换算而来）\n' +
      '液相组成 x₁ = ' + fx(x1, 3) + ' → 泡点压力 p = x₁p₁*+(1−x₁)p₂* = ' + fx(pBub, 2) + ' kPa\n' +
      '平衡气相组成 y₁ = x₁p₁*/p = ' + fx(y1, 3) + '：气相中更易挥发的苯被富集（y₁ > x₁）\n' +
      '总组成 z = ' + fx(z, 2) + ' → ' + phase + '　' + lever + '\n' +
      '两线之间即两相区：升高温度两线整体上移，降压或升温都会让体系从液相区跨入两相区再到气相区——这就是精馏与闪蒸的相图基础。');
  }

  /* ---------- 事件绑定 ---------- */
  function redraw() { drawTI(); drawVH(); drawKI(); drawAO(); drawVX(); }
  function bind() {
    var ids = ['ti-pka','ti-ca','ti-cb','ti-v0','vh-dH','vh-dS','vh-T','vh-P',
      'ki-Ea','ki-T','ki-order','ki-c0','ao-n','ao-l','ao-Z','vx-T','vx-x','vx-z'];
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
