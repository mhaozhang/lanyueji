/* 化学站 · 高中交互模拟
   四件纯前端工具：物质的量与溶液配制 / pH 与指示剂 / 化学平衡移动 / 元素周期表
   复用 MathPlot 的 setup() 与 drawFrame()，零依赖、全本地计算、不上传数据。 */
(function () {
  'use strict';
  var MP = window.MathPlot;
  var VIO = '#b18ce0', VIO2 = '#d4b6f5', GOLD = '#caa14a', PAPER = '#c0b3d4',
      MUTED = '#887ba0', BLUE = '#7fb3c8', GREEN = '#8fbf9f', RED = '#d3705c';
  var FRAME_OPTS = { axis: '#43325e', grid: 'rgba(177,140,224,.10)', text: '#887ba0' };
  var KW = 1e-14, KA_WA = Math.pow(10, -4.76), KB_WB = Math.pow(10, -4.75);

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
    ctx.strokeStyle = color; ctx.lineWidth = width || 1.5; ctx.lineJoin = 'round';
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
  function box(m, x0, x1, y0, y1, color) {
    var ctx = m.ctx; ctx.save(); ctx.fillStyle = color;
    ctx.fillRect(m.sx(Math.min(x0, x1)), m.sy(Math.max(y0, y1)),
      Math.abs(m.sx(x1) - m.sx(x0)), Math.abs(m.sy(y0) - m.sy(y1)));
    ctx.restore();
  }

  /* ==================================================================
     ① 物质的量与溶液配制：n = m/M，c(V) = n/V，稀释时 n 不变
     ================================================================== */
  function drawMole() {
    var M = num('ml-sub', 58.44);
    var m = Math.max(0, num('ml-m', 5.85));
    var V1 = Math.max(1, num('ml-v', 100));
    var V2 = Math.max(1, num('ml-v2', 500));
    var n = m / M;
    var c1 = n / (V1 / 1000), c2 = n / (V2 / 1000);
    var vmax = Math.max(V1, V2) * 1.25;
    var cmax = Math.max(c1, c2) * 1.25 || 1;

    var f = frame('ml-canvas', 250, 0, vmax, 0, cmax);
    if (f) {
      var pts = [];
      for (var i = 1; i <= 400; i++) {
        var V = vmax * i / 400;
        pts.push([V, n / (V / 1000)]);
      }
      poly(f, pts, VIO2, 2);
      vline(f, V1, 'rgba(127,179,200,.55)', 1, [4, 4]);
      vline(f, V2, 'rgba(202,161,74,.55)', 1, [4, 4]);
      dot(f, V1, c1, 5, BLUE); dot(f, V2, c2, 5, GOLD);
      label(f, V1 + vmax * .012, cmax * .93, 'V₁=' + fx(V1, 0) + ' mL', BLUE);
      label(f, V2 + vmax * .012, cmax * .82, 'V₂=' + fx(V2, 0) + ' mL', GOLD);
      note(f, 'c = n / V（稀释时 n 不变，c 与 V 成反比）', PAPER);
    }
    out('ml-out',
      'M = ' + fx(M, 2) + ' g/mol　n = m/M = ' + fx(n, 5) + ' mol　微粒数 N ≈ ' + sci(n * 6.022e23) + ' 个\n' +
      '定容 ' + fx(V1, 0) + ' mL：c₁ = ' + fx(c1, 5) + ' mol/L\n' +
      '稀释到 ' + fx(V2, 0) + ' mL：c₂ = ' + fx(c2, 5) + ' mol/L　需加水 ≈ ' + fx(Math.max(0, V2 - V1), 0) + ' mL\n' +
      '校验：c₁V₁ = ' + fx(c1 * V1, 4) + '，c₂V₂ = ' + fx(c2 * V2, 4) + '（两者相等即溶质守恒）');
  }

  /* ==================================================================
     ② pH 与指示剂：强/弱酸碱，含水的电离，二元电荷平衡二分求根
     ================================================================== */
  function solveH(c, kind) {
    var lo = 1e-14, hi = 1, mid, i;
    if (kind === 'sa') return (c + Math.sqrt(c * c + 4 * KW)) / 2;
    if (kind === 'sb') {
      var o = (c + Math.sqrt(c * c + 4 * KW)) / 2;
      return KW / o;
    }
    var K = (kind === 'wa') ? KA_WA : KB_WB;
    // 弱酸：f(h) = h − cK/(K+h) − Kw/h = 0；弱碱改用 [OH⁻] 求同一方程再换算
    for (i = 0; i < 160; i++) {
      mid = Math.sqrt(lo * hi); // 对数二分，跨 14 个数量级更稳
      var v = mid - c * K / (K + mid) - KW / mid;
      if (v < 0) lo = mid; else hi = mid;
    }
    var x = Math.sqrt(lo * hi);
    return (kind === 'wa') ? x : KW / x;
  }
  function pHof(c, kind) {
    var h = solveH(c, kind);
    return -Math.log10(clamp(h, 1e-14, 1));
  }
  function indicatorName(pH) {
    var a = [], mo = pH >= 3.1 && pH <= 4.4, li = pH >= 5.0 && pH <= 8.0, pp = pH >= 8.2 && pH <= 10.0;
    if (mo) a.push('甲基橙变色区'); if (li) a.push('石蕊变色区'); if (pp) a.push('酚酞变色区');
    if (!a.length) a.push(pH < 7 ? '酸性（指示剂多显酸色）' : '碱性（指示剂多显碱色）');
    return a.join('、');
  }
  function drawPH() {
    var kind = ($('ph-kind') || {}).value || 'wa';
    var c0 = clamp(num('ph-c', 0.1), 1e-8, 10);
    var d = Math.pow(10, num('ph-d', 0) / 100); // 1 .. 10^4
    val('ph-dv', d < 10 ? fx(d, 2) : (d < 1000 ? fx(d, 1) : Math.round(d)));
    var c = c0 / d, pH = pHof(c, kind);

    /* pH 随稀释倍数（log 轴） */
    var f = frame('ph-canvas', 240, 0, 4, 0, 14);
    if (f) {
      var pts = [];
      for (var i = 0; i <= 240; i++) {
        var lg = 4 * i / 240;
        pts.push([lg, pHof(c0 / Math.pow(10, lg), kind)]);
      }
      poly(f, pts, VIO2, 2);
      hline(f, 7, 'rgba(202,161,74,.35)', 1, [4, 4]);
      var lgNow = Math.log10(d);
      vline(f, lgNow, 'rgba(127,179,200,.6)', 1, [3, 4]);
      dot(f, lgNow, pH, 5, BLUE);
      label(f, 0.05, 13.2, 'pH', MUTED);
      label(f, 2.0, 0.5, '稀释倍数 10⁰ → 10⁴（横轴为 lg d）', MUTED);
      note(f, '极稀时任何溶液 pH → 7（水的电离不可忽略）', PAPER);
    }

    /* 指示剂色带：0–14 渐变 + 三个变色区间 + 当前 pH 竖线 */
    var band = $('ph-band');
    if (band && MP) {
      var s = MP.setup(band, 96), ctx = s.ctx, W = s.W, H = s.H;
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#0b0912'; ctx.fillRect(0, 0, W, H);
      var x0 = 30, x1 = W - 20, bw = x1 - x0, by = 22, bh = 26;
      for (var px = 0; px < bw; px++) {
        var p = px / bw * 14;
        var col;
        if (p < 3.1) col = '#c0534a'; else if (p < 4.4) col = '#d39a4e';
        else if (p < 5) col = '#c9bd58'; else if (p < 8) col = '#6fa86a';
        else if (p < 8.2) col = '#5aa1a0'; else if (p < 10) col = '#7f88c7'; else col = '#9a6ab5';
        ctx.fillStyle = col; ctx.fillRect(x0 + px, by, 1, bh);
      }
      ctx.font = '11px ui-monospace,monospace'; ctx.fillStyle = MUTED;
      ctx.textAlign = 'left'; ctx.fillText('0', x0, by + bh + 15);
      ctx.textAlign = 'center'; ctx.fillText('7', x0 + bw / 2, by + bh + 15);
      ctx.textAlign = 'right'; ctx.fillText('14', x1, by + bh + 15);
      ctx.fillStyle = PAPER; ctx.textAlign = 'left';
      ctx.fillText('甲基橙 3.1–4.4', x0 + bw * 3.1 / 14, by - 6);
      ctx.fillText('石蕊 5–8', x0 + bw * 5 / 14, by - 6);
      ctx.textAlign = 'right'; ctx.fillText('酚酞 8.2–10.0', x0 + bw * 10 / 14, by - 6);
      var cx = x0 + bw * pH / 14;
      ctx.strokeStyle = '#f2f0f7'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, by - 4); ctx.lineTo(cx, by + bh + 4); ctx.stroke();
      ctx.fillStyle = '#f2f0f7'; ctx.textAlign = cx > W - 90 ? 'right' : 'left';
      ctx.fillText('pH ' + fx(pH, 2), cx + (cx > W - 90 ? -6 : 6), by + bh + 32);
    }

    var names = { sa: '强酸 HCl', wa: '弱酸 CH₃COOH', sb: '强碱 NaOH', wb: '弱碱 NH₃·H₂O' };
    out('ph-out',
      names[kind] + '　初始浓度 ' + fx(c0, 5) + ' mol/L　稀释 ' + (d < 10 ? fx(d, 2) : Math.round(d)) + '× → ' + sci(c) + ' mol/L\n' +
      '[H⁺] ≈ ' + sci(Math.pow(10, -pH)) + ' mol/L　pH = ' + fx(pH, 2) + '　（25 ℃，K_w = 10⁻¹⁴）\n' +
      '指示剂：' + indicatorName(pH) + '\n' +
      (kind === 'wa' || kind === 'wb'
        ? '弱电解质近似 [H⁺] ≈ √(K·c) = ' + sci(Math.sqrt((kind === 'wa' ? KA_WA : KB_WB) * c)) + '，与精确解对比可见近似的适用条件。'
        : '强电解质完全电离，pH 可直接由浓度求；极稀时必须计入水电离，否则会算出 pH > 7 的酸。'));
  }

  /* ==================================================================
     ③ 化学平衡移动：A + B ⇌ C，Q 与 K 比较 + 松弛动力学 c−t 曲线
     ================================================================== */
  function drawEq() {
    var K = Math.max(0.05, num('eq-K', 40) / 10);
    var vol = clamp(num('eq-vol', 100), 50, 200);
    var fac = 100 / vol;
    var A = Math.max(0, num('eq-a', 1)) * fac;
    var B = Math.max(0, num('eq-b', 1)) * fac;
    var C = Math.max(0, num('eq-c', 0)) * fac;
    val('eq-kv', fx(K, 1)); val('eq-vv', Math.round(vol));

    // 求平衡进度 ξ：f(ξ) = (C+ξ) − K(A−ξ)(B−ξ) = 0，在 (−C, min(A,B)) 内单调
    var lo = -C + 1e-9, hi = Math.min(A, B) - 1e-9, mid, i;
    for (i = 0; i < 200; i++) {
      mid = (lo + hi) / 2;
      var v = (C + mid) - K * (A - mid) * (B - mid);
      if (v > 0) hi = mid; else lo = mid;
    }
    var xi = (lo + hi) / 2;
    var eA = A - xi, eB = B - xi, eC = C + xi;
    var Q0 = (A * B > 0) ? C / (A * B) : Infinity;
    var dir = Math.abs(Q0 - K) < 1e-6 ? '恰处于平衡' : (Q0 < K ? '正向（生成 C）' : '逆向（生成 A、B）');

    // 松弛动力学：dξ/dt = k[(A−ξ)(B−ξ) − (C+ξ)/K]
    var series = { A: [], B: [], C: [] }, tmax = 8, dt = 0.008, x = 0;
    for (i = 0; i <= Math.round(tmax / dt); i++) {
      var t = i * dt;
      series.A.push([t, Math.max(0, A - x)]);
      series.B.push([t, Math.max(0, B - x)]);
      series.C.push([t, Math.max(0, C + x)]);
      var rate = 2 * ((A - x) * (B - x) - (C + x) / K);
      x = clamp(x + rate * dt, -C + 1e-9, Math.min(A, B) - 1e-9);
    }
    var ymax = Math.max(A, B, C, eA, eB, eC) * 1.2 || 1;
    var f2 = frame('eq-canvas', 270, 0, tmax, 0, ymax);
    if (f2) {
      poly(f2, series.A, RED, 1.8);
      poly(f2, series.B, BLUE, 1.8);
      poly(f2, series.C, VIO2, 2.2);
      hline(f2, eC, 'rgba(212,182,245,.30)', 1, [5, 5]);
      label(f2, 0.12, ymax * .93, '[A]', RED);
      label(f2, 0.12, ymax * .86, '[B]', BLUE);
      label(f2, 0.12, ymax * .79, '[C]', VIO2);
      note(f2, 'Q = [C]/([A][B])　K = ' + fx(K, 2), PAPER);
      label(f2, tmax * .6, ymax * .05, '时间（任意单位）', MUTED);
    }
    out('eq-out',
      '初始 Q = ' + (isFinite(Q0) ? fx(Q0, 3) : '∞（缺反应物）') + '　K = ' + fx(K, 2) + '　→ 平衡' + dir + '\n' +
      '平衡浓度：[A] = ' + fx(eA, 4) + '　[B] = ' + fx(eB, 4) + '　[C] = ' + fx(eC, 4) + ' mol/L\n' +
      'A 的转化率 ≈ ' + fx(A > 0 ? xi / A * 100 : 0, 1) + '%　容器体积 ' + Math.round(vol) + '%（浓度按 ' + fx(fac, 2) + '× 缩放）\n' +
      '本反应 Δn(气) = −1：压缩（体积减小、各浓度增大）使 Q 变小，平衡正向移动；这正是勒夏特列原理的定量解释。');
  }

  /* ==================================================================
     ④ 元素周期表（前 36 号）与性质递变
     ================================================================== */
  var CAT_COLORS = {
    '非金属': 'rgba(143,191,159,.24)', '稀有气体': 'rgba(127,179,200,.22)',
    '碱金属': 'rgba(211,112,92,.26)', '碱土金属': 'rgba(202,161,74,.22)',
    '类金属': 'rgba(177,140,224,.22)', '主族金属': 'rgba(176,160,200,.20)',
    '过渡金属': 'rgba(212,182,245,.14)', '卤素': 'rgba(111,190,180,.24)'
  };
  // [Z, 符号, 中文, 族列, 周期行, 半径 pm, 电负性, 电子排布, 类别]
  var ELEMENTS = [
    [1,'H','氢',1,1,37,2.20,'1s¹','非金属'], [2,'He','氦',18,1,32,null,'1s²','稀有气体'],
    [3,'Li','锂',1,2,152,0.98,'[He]2s¹','碱金属'], [4,'Be','铍',2,2,112,1.57,'[He]2s²','碱土金属'],
    [5,'B','硼',13,2,85,2.04,'[He]2s²2p¹','类金属'], [6,'C','碳',14,2,77,2.55,'[He]2s²2p²','非金属'],
    [7,'N','氮',15,2,75,3.04,'[He]2s²2p³','非金属'], [8,'O','氧',16,2,73,3.44,'[He]2s²2p⁴','非金属'],
    [9,'F','氟',17,2,72,3.98,'[He]2s²2p⁵','卤素'], [10,'Ne','氖',18,2,71,null,'[He]2s²2p⁶','稀有气体'],
    [11,'Na','钠',1,3,186,0.93,'[Ne]3s¹','碱金属'], [12,'Mg','镁',2,3,160,1.31,'[Ne]3s²','碱土金属'],
    [13,'Al','铝',13,3,143,1.61,'[Ne]3s²3p¹','主族金属'], [14,'Si','硅',14,3,118,1.90,'[Ne]3s²3p²','类金属'],
    [15,'P','磷',15,3,110,2.19,'[Ne]3s²3p³','非金属'], [16,'S','硫',16,3,103,2.58,'[Ne]3s²3p⁴','非金属'],
    [17,'Cl','氯',17,3,99,3.16,'[Ne]3s²3p⁵','卤素'], [18,'Ar','氩',18,3,98,null,'[Ne]3s²3p⁶','稀有气体'],
    [19,'K','钾',1,4,227,0.82,'[Ar]4s¹','碱金属'], [20,'Ca','钙',2,4,197,1.00,'[Ar]4s²','碱土金属'],
    [21,'Sc','钪',3,4,162,1.36,'[Ar]3d¹4s²','过渡金属'], [22,'Ti','钛',4,4,147,1.54,'[Ar]3d²4s²','过渡金属'],
    [23,'V','钒',5,4,134,1.63,'[Ar]3d³4s²','过渡金属'], [24,'Cr','铬',6,4,128,1.66,'[Ar]3d⁵4s¹','过渡金属'],
    [25,'Mn','锰',7,4,127,1.55,'[Ar]3d⁵4s²','过渡金属'], [26,'Fe','铁',8,4,126,1.83,'[Ar]3d⁶4s²','过渡金属'],
    [27,'Co','钴',9,4,125,1.88,'[Ar]3d⁷4s²','过渡金属'], [28,'Ni','镍',10,4,124,1.91,'[Ar]3d⁸4s²','过渡金属'],
    [29,'Cu','铜',11,4,128,1.90,'[Ar]3d¹⁰4s¹','过渡金属'], [30,'Zn','锌',12,4,134,1.65,'[Ar]3d¹⁰4s²','过渡金属'],
    [31,'Ga','镓',13,4,135,1.81,'[Ar]3d¹⁰4s²4p¹','主族金属'], [32,'Ge','锗',14,4,122,2.01,'[Ar]3d¹⁰4s²4p²','类金属'],
    [33,'As','砷',15,4,120,2.18,'[Ar]3d¹⁰4s²4p³','类金属'], [34,'Se','硒',16,4,119,2.55,'[Ar]3d¹⁰4s²4p⁴','非金属'],
    [35,'Br','溴',17,4,114,2.96,'[Ar]3d¹⁰4s²4p⁵','卤素'], [36,'Kr','氪',18,4,110,null,'[Ar]3d¹⁰4s²4p⁶','稀有气体']
  ];
  var selected = 5; // 默认碳

  function colorFor(e, mode) {
    if (mode === 'cat') return CAT_COLORS[e[8]] || 'rgba(177,140,224,.14)';
    if (mode === 'radius') {
      var t = clamp((e[5] - 32) / (227 - 32), 0, 1);
      return 'rgba(177,140,224,' + (0.10 + 0.48 * t).toFixed(2) + ')';
    }
    if (e[6] == null) return 'rgba(127,179,200,.10)';
    var u = clamp((e[6] - 0.8) / (4.0 - 0.8), 0, 1);
    return 'rgba(143,191,159,' + (0.10 + 0.48 * u).toFixed(2) + ')';
  }
  function renderTable() {
    var host = $('ptable'); if (!host) return;
    var mode = ($('pt-mode') || {}).value || 'cat';
    host.innerHTML = '';
    ELEMENTS.forEach(function (e) {
      var cell = document.createElement('button');
      cell.type = 'button'; cell.className = 'pt-cell' + (e[0] === selected ? ' on' : '');
      cell.style.gridColumn = String(e[3]); cell.style.gridRow = String(e[4]);
      cell.style.background = colorFor(e, mode);
      cell.innerHTML = '<span class="pt-z">' + e[0] + '</span><b>' + e[1] + '</b><small>' + e[2] + '</small>';
      cell.title = e[0] + ' ' + e[2] + '（' + e[1] + '）';
      cell.addEventListener('click', function () { selected = e[0]; drawPT(); });
      host.appendChild(cell);
    });
  }
  function drawPT() {
    renderTable();
    var e = ELEMENTS[selected - 1];
    var info = $('pt-info');
    if (info) {
      var roman = ['Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ','Ⅵ','Ⅶ','Ⅷ'];
      var group = e[3] <= 2 ? (roman[e[3] - 1] + 'A 族')
        : (e[3] >= 13 ? (roman[e[3] - 13] + 'A 族') : '第 ' + e[3] + ' 列（副族 / Ⅷ 族）');
      info.innerHTML = '<b>' + e[0] + ' · ' + e[2] + ' ' + e[1] + '</b><span>第 ' + e[4] + ' 周期 · 第 ' +
        e[3] + ' 列 · ' + group + '</span>' +
        '<span>电子排布 ' + e[7] + '</span><span>原子半径 ≈ ' + e[5] + ' pm</span>' +
        '<span>电负性 ' + (e[6] == null ? '未定义（稀有气体）' : fx(e[6], 2)) + '</span><span>类别：' + e[8] + '</span>';
    }
    var curveMode = ($('pt-curve') || {}).value || 'both';
    var f = frame('pt-canvas', 290, 1, 36, 0, 1);
    if (f) {
      [2, 10, 18, 36].forEach(function (z) { vline(f, z, 'rgba(202,161,74,.22)', 1, [3, 5]); });
      var pr = [], pe = [];
      ELEMENTS.forEach(function (x) {
        pr.push([x[0], clamp(x[5] / 250, 0, 1)]);
        if (x[6] != null) pe.push([x[0], clamp(x[6] / 4.2, 0, 1)]);
        else pe.push([x[0], NaN]);
      });
      if (curveMode !== 'en') poly(f, pr, BLUE, 1.8);
      if (curveMode !== 'radius') poly(f, pe, VIO2, 1.8);
      var er = clamp(e[5] / 250, 0, 1), ee = e[6] == null ? NaN : clamp(e[6] / 4.2, 0, 1);
      vline(f, e[0], 'rgba(240,240,247,.35)', 1);
      if (curveMode !== 'en') dot(f, e[0], er, 4.5, BLUE);
      if (curveMode !== 'radius' && isFinite(ee)) dot(f, e[0], ee, 4.5, VIO2);
      label(f, 2.5, .94, '蓝 = 原子半径（0–250 pm 归一）', BLUE);
      label(f, 2.5, .87, '紫 = 电负性（0–4.2 归一）', VIO2);
      label(f, 2.5, .06, '原子序数 Z　竖虚线 = 周期边界（2 / 10 / 18 / 36）', MUTED);
    }
    out('pt-out',
      '当前选中：' + e[0] + ' ' + e[2] + '（' + e[1] + '）　电子排布 ' + e[7] + '　半径 ≈ ' + e[5] + ' pm　电负性 ' +
      (e[6] == null ? '未定义' : fx(e[6], 2)) + '\n' +
      '同周期（横向）：核电荷增大而电子层数不变 → 半径减小、电负性与非金属性增强。\n' +
      '同主族（纵向）：电子层增多 → 半径增大、电负性减弱、金属性增强。稀有气体因满壳层，电负性通常不定义。\n' +
      '曲线在每个周期开头（Li、Na、K）出现半径尖峰，正是「新加一层电子」的证据。');
  }

  /* ---------- 事件绑定 ---------- */
  function redraw() { drawMole(); drawPH(); drawEq(); drawPT(); }
  function bind() {
    var ids = ['ml-sub','ml-m','ml-v','ml-v2','ph-kind','ph-c','ph-d','eq-K','eq-a','eq-b','eq-c',
      'eq-vol','pt-mode','pt-curve'];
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
