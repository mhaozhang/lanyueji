/* 生物站 · 高中交互模拟
   四件纯前端工具：孟德尔遗传棋盘与 χ² / J 型与 S 型种群增长 /
   酶活性与抑制 / 光合作用光响应曲线
   复用 MathPlot 的 setup() 与 drawFrame()，零依赖、全本地计算、不上传数据。 */
(function () {
  'use strict';
  var MP = window.MathPlot;
  var GRN = '#6fbf8b', GRN2 = '#a8e6bf', GOLD = '#caa14a', PAPER = '#b2d3bd',
      MUTED = '#7f9c89', BLUE = '#7fb3c8', GREEN2 = '#8fbf9f', RED = '#d3705c';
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
  /* 固定种子伪随机：保证截图与复核时可复现 */
  var seed = 20261115;
  function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }

  /* ==================================================================
     ① 孟德尔遗传棋盘与 χ² 检验
     ================================================================== */
  var CROSSES = {
    dihybrid: { p: ['AaBb', 'AaBb'], names: ['A_B_', 'A_bb', 'aaB_', 'aabb'] },
    testcross: { p: ['AaBb', 'aabb'], names: ['A_B_', 'A_bb', 'aaB_', 'aabb'] },
    mono: { p: ['Aa', 'Aa'], names: ['A_', 'aa'] },
    monotest: { p: ['Aa', 'aa'], names: ['A_', 'aa'] }
  };
  function gametes(geno) {
    var list = [''];
    for (var i = 0; i < geno.length; i += 2) {
      var a = geno[i], b = geno[i + 1], next = [];
      list.forEach(function (pre) {
        next.push(pre + a);
        if (b !== a) next.push(pre + b);
      });
      list = next;
    }
    return list;
  }
  function ord(c) { return c === c.toUpperCase() ? 0 : 1; }
  function combine(g1, g2, nLoci) {
    var s = '';
    for (var i = 0; i < nLoci; i++) {
      var pair = [g1[i], g2[i]].sort(function (a, b) { return ord(a) - ord(b); });
      s += pair[0] + pair[1];
    }
    return s;
  }
  function pheno(g, nLoci) {
    if (nLoci === 1) return /A/.test(g) ? 0 : 1;
    var a = /A/.test(g.slice(0, 2)), b = /B/.test(g.slice(2, 4));
    return a ? (b ? 0 : 1) : (b ? 2 : 3);
  }
  function drawMendel() {
    var key = ($('md-cross') || {}).value || 'dihybrid';
    var cfg = CROSSES[key] || CROSSES.dihybrid;
    var gm = gametes(cfg.p[0]), gf = gametes(cfg.p[1]);
    var nLoci = cfg.p[0].length / 2;
    var n = Math.round(num('md-n', 400));
    val('md-nv', String(n));

    /* 棋盘 DOM */
    var grid = $('md-grid');
    if (grid) {
      grid.style.gridTemplateColumns = 'repeat(' + (gf.length + 1) + ',minmax(48px,1fr))';
      var html = '<div class="pn-cell head">♀ \\ ♂</div>';
      gf.forEach(function (g) { html += '<div class="pn-cell head">' + g + '</div>'; });
      var counts = cfg.names.map(function () { return 0; });
      gm.forEach(function (m) {
        html += '<div class="pn-cell head">' + m + '</div>';
        gf.forEach(function (f) {
          var g = combine(m, f, nLoci), pi = pheno(g, nLoci);
          counts[pi]++;
          html += '<div class="pn-cell g' + pi + '">' + g + '</div>';
        });
      });
      grid.innerHTML = html;
    }
    var total = gm.length * gf.length;
    var probs = counts.map(function (c) { return c / total; });

    /* 固定种子模拟抽样 */
    seed = 20261115 + n;
    var obs = probs.map(function () { return 0; });
    for (var i = 0; i < n; i++) {
      var u = rnd(), acc = 0, pick = obs.length - 1;
      for (var j = 0; j < probs.length; j++) { acc += probs[j]; if (u <= acc) { pick = j; break; } }
      obs[pick]++;
    }
    var exp = probs.map(function (p) { return n * p; });
    var chi = 0;
    for (var k = 0; k < exp.length; k++) if (exp[k] > 0) chi += Math.pow(obs[k] - exp[k], 2) / exp[k];
    var df = cfg.names.length - 1, crit = df === 3 ? 7.815 : 3.841;

    /* 柱状图 */
    var peak = Math.max.apply(null, exp.concat(obs)) * 1.25 || 1;
    var m = frame('md-canvas', 250, -0.6, cfg.names.length - 0.4, 0, peak);
    if (m) {
      exp.forEach(function (e, i2) {
        box(m, i2 - 0.30, i2 - 0.02, 0, e, BLUE);
        box(m, i2 + 0.02, i2 + 0.30, 0, obs[i2], GRN);
        label(m, i2, peak * 0.93, cfg.names[i2], MUTED, 'center');
      });
      note(m, '蓝 = 理论期望 E　绿 = 模拟观测 O');
      label(m, -0.55, peak * 0.06, '子代数', MUTED);
    }
    var ratio = counts.join(' : ');
    var chiTxt = 'χ² = ' + fx(chi, 3) + '（df = ' + df + '，α=0.05 临界值 ' + fx(crit, 3) + '）→ ' +
      (chi > crit ? '偏离显著，需检查抽样误差以外的因素' : '与理论比相符，不能拒绝零假设');
    out('md-out',
      '杂交：' + cfg.p[0] + ' × ' + cfg.p[1] + '　配子：♀ ' + gm.join(' / ') + '　♂ ' + gf.join(' / ') + '\n' +
      '棋盘共 ' + total + ' 格，理论表型比 ' + ratio + '　（' + cfg.names.join(' / ') + '）\n' +
      '模拟 n = ' + n + '：理论期望 [' + exp.map(function (e) { return fx(e, 1); }).join(', ') + ']　观测 [' + obs.join(', ') + ']\n' +
      chiTxt + '\n' +
      '注意：χ² 检验只能判断「是否偏离」，不能证明「符合」；样本量越大，微小偏差越容易显著。');
  }

  /* ==================================================================
     ② J 型与 S 型种群增长
     ================================================================== */
  function drawPop() {
    var r = num('pop-r', 30) / 100;
    var K = num('pop-K', 1000), N0 = num('pop-n0', 20);
    val('pop-rv', fx(r, 2)); val('pop-kv', String(K)); val('pop-nv', String(N0));
    var B = (K - N0) / N0;
    function S(t) { return K / (1 + B * Math.exp(-r * t)); }
    function J(t) { return N0 * Math.exp(r * t); }
    var T = 40, ymax = K * 1.25;
    var sPts = [], jPts = [];
    for (var i = 0; i <= 400; i++) {
      var t = i / 10;
      sPts.push([t, S(t)]);
      jPts.push([t, Math.min(J(t), ymax * 1.2)]);
    }
    var tHalf = Math.log(B) / r;
    var m = frame('pop-canvas', 260, 0, T, 0, ymax);
    if (m) {
      hline(m, K, MUTED, 1, [5, 4]);
      hline(m, K / 2, RED, 1, [3, 4]);
      poly(m, jPts, GOLD, 1.6, [6, 4]);
      poly(m, sPts, GRN, 2.4);
      if (tHalf > 0 && tHalf < T) vline(m, tHalf, BLUE, 1, [3, 4]);
      dot(m, tHalf > 0 ? tHalf : 0, K / 2, 4.5, BLUE);
      label(m, T * 0.62, K * 1.06, 'K = ' + K, MUTED);
      label(m, T * 0.62, K * 0.53, 'K/2（增长最快）', RED);
      note(m, '绿 = S 型（Logistic）　金虚线 = J 型（指数）');
      label(m, 0.5, K * 0.04, '时间 t　竖虚线 = 达到 K/2 的时刻', MUTED);
    }
    var m2 = frame('pop-rate', 220, 0, K, 0, r * K / 4 * 1.35);
    if (m2) {
      var pts = [];
      for (var q = 0; q <= 200; q++) { var N = q / 200 * K; pts.push([N, r * N * (1 - N / K)]); }
      poly(m2, pts, GRN2, 2.2);
      vline(m2, K / 2, RED, 1, [3, 4]);
      dot(m2, K / 2, r * K / 4, 4.5, RED);
      note(m2, 'dN/dt = rN(1 − N/K)，顶点在 N = K/2');
      label(m2, K * 0.02, r * K / 4 * 1.18, '增长速率 dN/dt', MUTED);
    }
    out('pop-out',
      'S 型解析解：N(t) = K / [1 + ' + fx(B, 2) + '·e^(−' + fx(r, 2) + 't)]；J 型：N(t) = ' + N0 + '·e^(' + fx(r, 2) + 't)。\n' +
      '达到 K/2 的时刻 t = ln((K−N₀)/N₀)/r = ' + fx(Math.max(tHalf, 0), 2) + '，此时增长速率最大 = rK/4 = ' + fx(r * K / 4, 1) + ' 个体/单位时间。\n' +
      't = 20 时：S 型 N = ' + fx(S(20), 1) + '，J 型 N = ' + fx(Math.min(J(20), 1e12), 1) + '（指数增长在资源无限时才成立）。\n' +
      'K 是环境容纳量而非固定常数：改善环境会抬高 K，捕捞应让捕后种群维持在 K/2 以上。');
  }

  /* ==================================================================
     ③ 酶活性：温度 / pH / 底物浓度与抑制
     ================================================================== */
  function envT(T) { return Math.exp(-Math.pow((T - 37) / (T <= 37 ? 22 : 7), 2)); }
  function envP(pH) { return Math.exp(-Math.pow((pH - 7) / 1.8, 2)); }
  function drawEnz() {
    var T = num('en-T', 37), pH = num('en-pH', 70) / 10, S = num('en-S', 20);
    var kind = ($('en-kind') || {}).value || 'none';
    var I = num('en-I', 20) / 10, alpha = 1 + I;
    val('en-tv', String(T)); val('en-pv', fx(pH, 1)); val('en-sv', String(S)); val('en-iv', fx(I, 1));
    var fT = envT(T), fP = envP(pH), Vmax = 100 * fT * fP, Km = 15;
    function rate(s, V, K) { return V * s / (K + s); }
    var Vapp = Vmax, Kapp = Km;
    if (kind === 'comp') Kapp = Km * alpha;
    if (kind === 'noncomp') Vapp = Vmax / alpha;
    var ctrl = [], now = [];
    for (var i = 0; i <= 200; i++) {
      var s = i / 2;
      ctrl.push([s, rate(s, Vmax, Km)]);
      now.push([s, rate(s, Vapp, Kapp)]);
    }
    var m = frame('en-canvas', 260, 0, 100, 0, 112);
    if (m) {
      poly(m, ctrl, BLUE, 1.6, [6, 4]);
      poly(m, now, GRN, 2.4);
      vline(m, S, GOLD, 1, [3, 4]);
      dot(m, S, rate(S, Vapp, Kapp), 4.5, GOLD);
      label(m, 52, Vmax > 8 ? Vmax * 0.98 : 8, 'V_max = ' + fx(Vmax, 1), MUTED);
      note(m, '蓝虚线 = 无抑制对照　绿 = 当前条件');
      label(m, 1, 3, '底物浓度 [S] (mmol/L)', MUTED);
    }
    var m2 = frame('en-env', 240, 0, 100, 0, 1.08);
    if (m2) {
      var tPts = [], pPts = [];
      for (var q = 0; q <= 200; q++) {
        var x = q / 2;
        tPts.push([x, envT(x / 100 * 80)]);
        pPts.push([x, envP(2 + x / 100 * 10)]);
      }
      poly(m2, tPts, GOLD, 2);
      poly(m2, pPts, BLUE, 2);
      var tx = T / 80 * 100, px = (pH - 2) / 10 * 100;
      vline(m2, tx, GOLD, 1, [3, 4]); dot(m2, tx, fT, 4.5, GOLD);
      vline(m2, px, BLUE, 1, [2, 5]); dot(m2, px, fP, 4.5, BLUE);
      note(m2, '金 = 温度活性（0–80 ℃ 归一）　蓝 = pH 活性（2–12 归一）');
      label(m2, 1, 0.04, '横轴为各自量程归一化后的刻度', MUTED);
    }
    var kindName = kind === 'comp' ? '竞争性' : (kind === 'noncomp' ? '非竞争性' : '无');
    out('en-out',
      '当前环境：T = ' + T + ' ℃（活性系数 ' + fx(fT, 3) + '）　pH = ' + fx(pH, 1) + '（系数 ' + fx(fP, 3) + '）→ 有效 V_max = ' + fx(Vmax, 2) + '。\n' +
      '抑制剂：' + kindName + '，[I]/Kᵢ = ' + fx(I, 1) + '，α = 1 + [I]/Kᵢ = ' + fx(alpha, 2) + '。\n' +
      '表观参数：K_m,app = ' + fx(Kapp, 2) + ' mmol/L　V_max,app = ' + fx(Vapp, 2) + '　（K_m = ' + Km + '）。\n' +
      '当前 [S] = ' + S + ' mmol/L 时 v = ' + fx(rate(S, Vapp, Kapp), 2) + '；无抑制对照 v = ' + fx(rate(S, Vmax, Km), 2) + '。\n' +
      (kind === 'comp' ? '竞争性抑制只抬高表观 K_m，增大底物浓度可以竞争掉抑制剂。' :
        kind === 'noncomp' ? '非竞争性抑制压低 V_max，增大底物浓度也无法恢复。' :
          '低温只抑制活性且可恢复；高温与极端 pH 会破坏酶的空间结构，属不可逆失活。'));
  }

  /* ==================================================================
     ④ 光合作用光响应曲线（非直角双曲线）
     ================================================================== */
  function gross(I, Amax, phi, theta) {
    var a = phi * I + Amax;
    var disc = Math.max(0, a * a - 4 * theta * phi * I * Amax);
    return (a - Math.sqrt(disc)) / (2 * theta);
  }
  function solveI(target, fn) {
    var lo = 0, hi = 4000;
    if (fn(hi) < target) return hi;
    for (var i = 0; i < 80; i++) {
      var mid = (lo + hi) / 2;
      if (fn(mid) < target) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }
  function drawPS() {
    var Amax0 = num('ps-amax', 240) / 10, phi = num('ps-phi', 60) / 1000;
    var Rd = num('ps-rd', 20) / 10, co2 = num('ps-co2', 100) / 100, I0 = num('ps-I', 600);
    val('ps-av', fx(Amax0, 1)); val('ps-pv', fx(phi, 3)); val('ps-rv', fx(Rd, 1));
    val('ps-cv', String(Math.round(co2 * 100))); val('ps-iv', String(I0));
    var theta = 0.7;
    var Amax = Amax0 * (0.5 + 0.5 * co2);
    var AmaxLow = Amax0 * (0.5 + 0.5 * 0.5);
    function G(I, A) { return gross(I, A, phi, theta); }
    function N(I, A) { return G(I, A) - Rd; }
    var Ic = solveI(0, function (x) { return N(x, Amax); });
    var Isat = solveI(0.9 * (Amax - Rd), function (x) { return N(x, Amax); });
    var pts = [], low = [], gr = [];
    for (var i = 0; i <= 400; i++) {
      var I = i * 5;
      pts.push([I, N(I, Amax)]);
      low.push([I, N(I, AmaxLow)]);
      gr.push([I, G(I, Amax)]);
    }
    var m = frame('ps-canvas', 260, 0, 2000, -Rd * 2, Amax * 1.1);
    if (m) {
      hline(m, 0, MUTED, 1.2);
      poly(m, low, BLUE, 1.6, [6, 4]);
      poly(m, pts, GRN, 2.4);
      vline(m, I0, GOLD, 1, [3, 4]);
      dot(m, I0, N(I0, Amax), 4.5, GOLD);
      dot(m, Ic, 0, 4, RED);
      label(m, Ic + 40, Amax * 0.12, '补偿点 ' + fx(Ic, 0), RED);
      vline(m, Math.min(Isat, 2000), RED, 1, [2, 5]);
      note(m, '绿 = 当前 CO₂　蓝虚线 = 低 CO₂ 对照');
      label(m, 20, -Rd * 1.5, '光强 I (μmol·m⁻²·s⁻¹)　纵轴 = 净光合速率', MUTED);
    }
    var m2 = frame('ps-gross', 220, 0, 2000, 0, Amax * 1.1);
    if (m2) {
      poly(m2, gr, GOLD, 2);
      poly(m2, pts, GRN, 2);
      hline(m2, Rd, MUTED, 1, [4, 4]);
      note(m2, '金 = 总光合　绿 = 净光合　虚线 = 呼吸 R_d');
      label(m2, 20, Amax * 1.02, '总光合 − 呼吸 = 净光合', MUTED);
    }
    out('ps-out',
      '参数：A_max = ' + fx(Amax, 2) + '（CO₂ 校正后）　φ = ' + fx(phi, 3) + '　θ = ' + fx(theta, 2) + '　R_d = ' + fx(Rd, 2) + '。\n' +
      '光补偿点 I_c ≈ ' + fx(Ic, 1) + '：此处总光合恰等于呼吸，净光合为 0；光饱和点（净光合达 90% 上限）≈ ' + fx(Isat, 1) + '。\n' +
      '当前 I = ' + I0 + '：总光合 = ' + fx(G(I0, Amax), 2) + '　呼吸 = ' + fx(Rd, 2) + '　净光合 = ' + fx(N(I0, Amax), 2) + '。\n' +
      '光强很低时曲线斜率≈φ（光是限制因素）；饱和后 CO₂ 浓度与温度成为限制因素，此时再增光几乎无效。低 CO₂ 对照曲线显示的是上限下移，而非初始斜率改变。');
  }

  /* ---------- 事件绑定 ---------- */
  function redraw() { drawMendel(); drawPop(); drawEnz(); drawPS(); }
  function bind() {
    var ids = ['md-cross', 'md-n', 'pop-r', 'pop-K', 'pop-n0', 'en-T', 'en-pH', 'en-S',
      'en-kind', 'en-I', 'ps-amax', 'ps-phi', 'ps-rd', 'ps-co2', 'ps-I'];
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
