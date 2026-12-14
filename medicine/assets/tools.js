/* 临床医学站 · 临床技能模拟（纯前端，零依赖）
   五件工具：心电图波形与间期 / 动脉血气与酸碱平衡 / 一室 PK 多次给药 /
   氧解离曲线与氧输送链 / 肺功能与流量-容积环。
   复用 MathPlot 的 setup() 与 drawFrame()，全部为教学近似模型，不用于临床决策。 */
(function () {
  'use strict';
  var MP = window.MathPlot;
  var BLUE = '#6fa8dc', BLUE2 = '#a8d0ee', GOLD = '#caa14a', PAPER = '#b2cbe8',
      MUTED = '#7f93ad', CYAN = '#7fb3c8', RED = '#d3705c';
  var FRAME_OPTS = { axis: '#274a6b', grid: 'rgba(111,168,220,.10)', text: '#7f93ad' };

  function $(id) { return document.getElementById(id); }
  function out(id, txt) { var e = $(id); if (e) e.textContent = txt; }
  function val(id, txt) { var e = $(id); if (e) e.textContent = txt; }
  function fx(v, n) { return (Math.round(v * Math.pow(10, n)) / Math.pow(10, n)).toFixed(n); }
  function num(id, d) { var e = $(id); return e ? (parseFloat(e.value) || d) : d; }
  function sel(id, d) { var e = $(id); return e ? e.value : d; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  /* ---------- 绘图基元 ---------- */
  function frame(id, h, xmin, xmax, ymin, ymax) {
    var c = $(id); if (!c || !MP) return null;
    var s = MP.setup(c, h);
    var m = MP.drawFrame(s.ctx, s.W, s.H, xmin, xmax, ymin, ymax, FRAME_OPTS);
    m.ctx = s.ctx; m.W = s.W; m.H = s.H;
    m.xmin = xmin; m.xmax = xmax; m.ymin = ymin; m.ymax = ymax;
    return m;
  }
  function poly(m, pts, color, width, dash) {
    if (!m) return;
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
    if (!m) return;
    var c = m.ctx; c.save(); c.strokeStyle = color; c.lineWidth = width || 1;
    if (dash) c.setLineDash(dash);
    c.beginPath(); c.moveTo(m.sx(x), 0); c.lineTo(m.sx(x), m.H); c.stroke(); c.restore();
  }
  function hline(m, y, color, width, dash) {
    if (!m) return;
    var c = m.ctx; c.save(); c.strokeStyle = color; c.lineWidth = width || 1;
    if (dash) c.setLineDash(dash);
    c.beginPath(); c.moveTo(0, m.sy(y)); c.lineTo(m.W, m.sy(y)); c.stroke(); c.restore();
  }
  function dot(m, x, y, r, color) {
    if (!m || !isFinite(x) || !isFinite(y)) return;
    var c = m.ctx; c.fillStyle = color;
    c.beginPath(); c.arc(m.sx(x), m.sy(y), r || 4, 0, 7); c.fill();
  }
  function label(m, x, y, txt, color, align) {
    if (!m) return;
    var c = m.ctx; c.save(); c.font = '11px ui-monospace,monospace';
    c.fillStyle = color || MUTED; c.textAlign = align || 'left';
    c.fillText(txt, m.sx(x), m.sy(y)); c.restore();
  }
  function note(m, txt, color) {
    if (!m) return;
    var c = m.ctx; c.save(); c.font = '11px ui-monospace,monospace';
    c.fillStyle = color || MUTED; c.textAlign = 'right';
    c.fillText(txt, m.W - 10, 16); c.restore();
  }
  function box(m, x0, x1, y0, y1, color) {
    if (!m) return;
    var c = m.ctx; c.save(); c.fillStyle = color;
    c.fillRect(m.sx(Math.min(x0, x1)), m.sy(Math.max(y0, y1)),
      Math.abs(m.sx(x1) - m.sx(x0)), Math.abs(m.sy(y0) - m.sy(y1)));
    c.restore();
  }
  /* 固定种子伪随机：截图与复核可复现 */
  var seed = 20261115;
  function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }

  /* 控件读数 → 显示值（含 HTML 里 slider 的缩放换算） */
  var SCALE = {
    'ecg-hr': function (v) { return String(Math.round(v)); },
    'ecg-pr': function (v) { return String(Math.round(v)); },
    'ecg-qrs': function (v) { return String(Math.round(v)); },
    'ecg-qt': function (v) { return String(Math.round(v)); },
    'ecg-st': function (v) { return fx(v / 100, 2); },
    'abg-ph': function (v) { return fx(v / 100, 2); },
    'abg-co2': 1, 'abg-hco3': 1, 'abg-na': 1, 'abg-cl': 1, 'abg-alb': 1,
    'pk-dose': 1, 'pk-tau': 1, 'pk-vd': 1,
    'pk-cl': function (v) { return fx(v / 10, 1); },
    'pk-f': function (v) { return fx(v / 100, 2); },
    'pk-n': 1,
    'oxy-ph': function (v) { return fx(v / 100, 2); },
    'oxy-t': 1,
    'oxy-dpg': function (v) { return fx(v / 100, 2); },
    'oxy-fio2': 1, 'oxy-paco2': 1, 'oxy-pao2': 1, 'oxy-hb': 1,
    'oxy-co': function (v) { return fx(v / 10, 1); },
    'pft-fvc': function (v) { return fx(v / 10, 1); },
    'pft-fev1': function (v) { return fx(v / 10, 1); },
    'pft-pef': function (v) { return fx(v / 10, 1); },
    'pft-age': 1
  };
  function syncVals() {
    Object.keys(SCALE).forEach(function (id) {
      var e = $(id); if (!e) return;
      var v = parseFloat(e.value);
      var f = SCALE[id];
      val(id + '-v', f === 1 ? String(Math.round(v)) : f(v));
    });
  }

  /* ================= ① 心电图波形与间期 ================= */
  function gauss(x, mu, sd) { var z = (x - mu) / sd; return Math.exp(-0.5 * z * z); }

  /* 单个心搏的教学波形：t 为该搏 R 峰后的秒数，返回 mV（相对幅度） */
  function beatShape(t, p) {
    var pr = p.pr / 1000, qrs = p.qrs / 1000, qt = p.qt / 1000;
    var v = 0;
    if (!p.noP) v += 0.13 * gauss(t, -pr * 0.62, 0.022);            // P 波
    var w = qrs / 2.6;
    v += -0.10 * gauss(t, -w * 1.5, w * 0.55);                       // Q
    v += (p.wide ? 0.75 : 1.05) * gauss(t, 0, w * 0.62);              // R
    v += (p.wide ? -0.42 : -0.24) * gauss(t, w * 1.6, w * 0.75);      // S
    if (t > qrs * 0.6 && t < qt * 0.55) v += p.st;                      // ST 段平台
    var tCenter = (p.wide ? 0.20 : 0.14) + qt * 0.42;
    v += (p.wide ? -0.22 : 0.28) * gauss(t, tCenter, 0.048);          // T 波
    return v;
  }

  function drawECG() {
    var rhythm = sel('ecg-rhythm', 'sinus'), hr = num('ecg-hr', 75);
    var pr = num('ecg-pr', 160), qrs = num('ecg-qrs', 90), qt = num('ecg-qt', 380);
    var st = num('ecg-st', 0) / 100;
    var T = 60 / hr, span = 6.0, beats = [], t = 0.12, i = 0;
    seed = 20261115;
    var ventT = 60 / 42;
    if (rhythm === 'mobitz1') {
      while (t < span) {
        var drop = (i % 4 === 3);
        beats.push({ t: t, pr: pr * (1 + 0.22 * (i % 4)), drop: drop, noP: false });
        t += T * (drop ? 1.9 : 1); i++;
      }
    } else if (rhythm === 'avblock3') {
      var ta = 0.10, tv = 0.18;
      while (tv < span) { beats.push({ t: tv, pr: pr, wide: true }); tv += ventT; }
      while (ta < span) { beats.push({ t: ta, pOnly: true }); ta += T; }
    } else {
      while (t < span) {
        var pvc = (rhythm === 'pvc' && i % 4 === 2);
        var rr = T;
        if (rhythm === 'af') rr = T * (0.62 + 0.78 * rnd());
        if (pvc) rr = T * 1.45;
        beats.push({ t: t, pr: pr, noP: pvc || rhythm === 'af', wide: pvc });
        t += rr; i++;
      }
    }
    var pts = [], N = 900;
    for (var k = 0; k <= N; k++) {
      var x = k / N * span, y = 0;
      beats.forEach(function (b) {
        if (b.pOnly) { y += 0.11 * gauss(x, b.t + 0.04, 0.024); return; }
        if (b.drop) return;
        y += beatShape(x - b.t, { pr: b.pr, qrs: qrs, qt: qt, st: st, noP: b.noP, wide: b.wide });
      });
      if (rhythm === 'af') y += 0.025 * Math.sin(2 * Math.PI * 7.3 * x) + 0.018 * Math.sin(2 * Math.PI * 11.7 * x);
      pts.push([x, y]);
    }
    var m = frame('ecg-strip', 250, 0, span, -0.55, 1.35);
    if (m) {
      hline(m, 0, MUTED, 1, [3, 4]);
      poly(m, pts, BLUE2, 1.9);
      note(m, rhythm === 'af' ? '房颤 · 无 P 波 · RR 绝对不齐' :
        rhythm === 'pvc' ? '每 4 搏一次室早 · 宽大畸形 + 代偿间歇' :
        rhythm === 'mobitz1' ? '文氏 · PR 逐搏延长直至脱落' :
        rhythm === 'avblock3' ? '三度 AVB · 房室分离 · 室性逸搏' : '窦性心律 · 走纸示意', CYAN);
      label(m, 0.08, 1.18, 'mV', MUTED);
    }
    var beatMs = T * 1000;
    var m2 = frame('ecg-interval', 190, 0, Math.max(beatMs, qt + 120), -0.6, 1.6);
    if (m2) {
      box(m2, 0, pr, 0.2, 0.95, 'rgba(111,168,220,.28)');
      box(m2, pr, pr + qrs, 0.2, 0.95, 'rgba(202,161,74,.45)');
      box(m2, pr, pr + qt, 1.05, 1.42, 'rgba(143,181,220,.26)');
      hline(m2, 0, MUTED, 1);
      label(m2, pr * 0.5, 0.55, 'PR ' + Math.round(pr), BLUE2, 'center');
      label(m2, pr + qrs * 0.5, 0.55, 'QRS', GOLD, 'center');
      label(m2, pr + qt * 0.5, 1.23, 'QT ' + Math.round(qt), PAPER, 'center');
      vline(m2, beatMs, RED, 1.2, [4, 4]);
      label(m2, beatMs * 0.99, -0.35, 'RR ' + Math.round(beatMs) + ' ms', RED, 'right');
      note(m2, '一个心动周期内的间期分解（教学示意）');
    }
    var qtc = qt / Math.sqrt(T);
    var qtFlag = qtc > 500 ? '明显延长（>500 ms，尖端扭转型室速风险显著上升）' :
      qtc > 440 ? '延长（男 >450 / 女 >460 ms 需复查电解质与用药）' : '在正常范围';
    var rhythmTxt = {
      sinus: '窦性心律：每个 QRS 前有同源 P 波，PR 固定，RR 整齐。',
      af: '心房颤动：P 波消失代以 f 波，RR 绝对不齐；心室率取决于房室结传导与药物。',
      pvc: '室性早搏：提前出现宽大畸形 QRS、其前无相关 P 波、T 波与主波方向相反，其后多为完全代偿间歇。',
      mobitz1: '二度 I 型（文氏）：PR 逐搏延长直至一次 QRS 脱落，阻滞多在房室结，常为良性。',
      avblock3: '三度房室阻滞：P 与 QRS 各自规律但互不相关，心房率快于心室率，心室由逸搏点驱动，需评估起搏指征。'
    }[rhythm];
    out('ecg-out',
      '节律：' + rhythmTxt + '\n' +
      'RR = 60 / HR = ' + fx(T, 3) + ' s（' + Math.round(beatMs) + ' ms）　HR = ' + Math.round(hr) + ' bpm。\n' +
      'Bazett 校正 QTc = QT / √RR = ' + Math.round(qt) + ' / √' + fx(T, 3) + ' ≈ ' + Math.round(qtc) + ' ms → ' + qtFlag + '。\n' +
      'PR = ' + Math.round(pr) + ' ms　QRS = ' + Math.round(qrs) + ' ms（>120 ms 提示室内传导延迟）　QT = ' + Math.round(qt) + ' ms　ST 偏移 = ' + fx(st, 2) + ' mV。\n' +
      '注意：心率越快 RR 越短，未校正的 QT 会「看起来变短」，所以必须报 QTc；Bazett 在 HR <60 或 >100 时会系统性偏倚，此时宜用 Fridericia 或 Framingham 公式。本波形为高斯叠加的教学示意，不可用于判读训练。');
  }

  /* ================= ② 动脉血气与酸碱平衡 ================= */
  function drawABG() {
    var kind = sel('abg-kind', 'mac'), pH = num('abg-ph', 725) / 100;
    var co2 = num('abg-co2', 32), hco3 = num('abg-hco3', 14);
    var na = num('abg-na', 140), cl = num('abg-cl', 108), alb = num('abg-alb', 40);
    var ag = na - cl - hco3, agCorr = ag + 2.5 * (4.0 - alb / 10);
    var pHcalc = 6.1 + Math.log10(Math.max(hco3, 0.1) / (0.03 * co2));
    var expected = kind === 'mac' ? 1.5 * hco3 + 8 :
      kind === 'malk' ? 0.7 * (hco3 - 24) + 40 :
      kind === 'rac' ? 40 + (hco3 - 24) / 4 : 40 - (24 - hco3) / 2;
    var delta = co2 - expected;
    var m = frame('abg-davenport', 250, 6.9, 7.7, 0, 48);
    if (m) {
      [20, 40, 60, 80].forEach(function (pco2) {
        var pts = [];
        for (var i2 = 0; i2 <= 120; i2++) {
          var x = 6.9 + i2 / 120 * 0.8;
          var y = 0.03 * pco2 * Math.pow(10, x - 6.1);
          if (y <= 48) pts.push([x, y]);
        }
        poly(m, pts, 'rgba(143,181,220,.35)', 1.2);
        var px = 6.1 + Math.log10(Math.max(24 / (0.03 * pco2), 0.001));
        if (px > 6.9 && px < 7.7) label(m, px + 0.005, 24, 'PCO₂ ' + pco2, MUTED);
      });
      box(m, 7.36, 7.44, 22, 26, 'rgba(111,168,220,.13)');
      hline(m, 24, MUTED, 1, [3, 4]);
      vline(m, 7.40, MUTED, 1, [3, 4]);
      dot(m, 7.40, 24, 4, CYAN);
      dot(m, pH, hco3, 6, GOLD);
      label(m, pH + 0.008, hco3 + 2.4, '当前 (' + fx(pH, 2) + ', ' + hco3 + ')', GOLD);
      note(m, 'Davenport 图 · 灰线 = 等 PaCO₂ 线 · 蓝带 = 正常');
    }
    var m2 = frame('abg-comp', 220, 0, 5.2, 0, 165);
    if (m2) {
      var bars = [
        { x: 0.55, v: na, c: BLUE2, n: 'Na⁺' },
        { x: 1.65, v: cl, c: CYAN, n: 'Cl⁻' },
        { x: 2.75, v: hco3, c: GOLD, n: 'HCO₃⁻' },
        { x: 3.85, v: Math.max(ag, 0), c: RED, n: 'AG' },
        { x: 4.75, v: Math.max(agCorr, 0), c: '#dd8a6c', n: 'AG校' }
      ];
      bars.forEach(function (b) {
        box(m2, b.x - 0.3, b.x + 0.3, 0, b.v, b.c);
        label(m2, b.x, b.v + 5, Math.round(b.v * 10) / 10, PAPER, 'center');
        label(m2, b.x, -9, b.n, MUTED, 'center');
      });
      hline(m2, 12, RED, 1, [4, 4]);
      label(m2, 0.1, 14, 'AG 上限 12', RED);
      note(m2, 'AG = Na⁺ − Cl⁻ − HCO₃⁻；低白蛋白需校正');
    }
    var kindTxt = {
      mac: '代谢性酸中毒：原发 HCO₃⁻↓，Winter 公式预期 PaCO₂ = 1.5×HCO₃⁻ + 8 ± 2。',
      malk: '代谢性碱中毒：原发 HCO₃⁻↑，预期 PaCO₂ ≈ 0.7×(HCO₃⁻−24) + 40 ± 5。',
      rac: '呼吸性酸中毒：原发 PaCO₂↑，急性每 +10 mmHg HCO₃⁻ 升约 1，慢性升约 4 mmol/L。',
      ralk: '呼吸性碱中毒：原发 PaCO₂↓，急性每 −10 mmHg HCO₃⁻ 降约 2，慢性降约 4–5 mmol/L。'
    }[kind];
    var compTxt = Math.abs(delta) <= 3 ? '实测 PaCO₂ 落在预期代偿带内 → 单纯性紊乱' :
      delta > 0 ? '实测 PaCO₂ 高于预期 → 合并呼吸性酸中毒（代偿不足）' :
        '实测 PaCO₂ 低于预期 → 合并呼吸性碱中毒（过度代偿）';
    var dr = (24 - hco3) !== 0 ? (ag - 12) / (24 - hco3) : 0;
    out('abg-out',
      kindTxt + '\n' +
      'Henderson–Hasselbalch 校验：由 HCO₃⁻ = ' + hco3 + '、PaCO₂ = ' + co2 + ' 反推 pH = ' + fx(pHcalc, 3) +
      '，设定 pH = ' + fx(pH, 2) + '，偏差 ' + fx(Math.abs(pHcalc - pH), 3) +
      '（>0.05 提示三项参数互不自洽，实际报告不会这样出现）。\n' +
      '阴离子间隙 AG = ' + na + ' − ' + cl + ' − ' + hco3 + ' = ' + ag +
      '；白蛋白 ' + alb + ' g/L 校正后 AG ≈ ' + fx(agCorr, 1) +
      '（白蛋白每低于 40 g/L 10 g/L，AG 约低估 2.5）。\n' +
      '预期 PaCO₂ ≈ ' + fx(expected, 1) + ' mmHg，实测 ' + co2 + ' → ' + compTxt + '。\n' +
      'Delta ratio = (AG−12)/(24−HCO₃⁻) ≈ ' + fx(dr, 2) + '：<0.4 提示合并正常 AG 代酸，>2 提示合并代碱（仅在高 AG 代酸时有意义）。\n' +
      '所有代偿公式均为人群回归近似，真实判读须结合病史、乳酸/酮体、肾功能、用药与本院参考区间。');
  }

  /* ================= ③ 一室 PK 多次给药 ================= */
  function singleC(t, route, p) {
    if (t < 0) return 0;
    var k = p.cl / p.vd, ka = 1.15, D = p.dose * p.f;
    if (route === 'iv') return D / p.vd * Math.exp(-k * t);
    if (route === 'oral') {
      if (Math.abs(ka - k) < 1e-6) return D / p.vd * ka * t * Math.exp(-k * t);
      return D * ka / (p.vd * (ka - k)) * (Math.exp(-k * t) - Math.exp(-ka * t));
    }
    var Tin = Math.min(p.tau / 2, 4), R0 = D / Tin;
    if (t <= Tin) return R0 / p.cl * (1 - Math.exp(-k * t));
    return R0 / p.cl * (1 - Math.exp(-k * Tin)) * Math.exp(-k * (t - Tin));
  }
  function drawPK() {
    var route = sel('pk-route', 'iv');
    var p = {
      dose: num('pk-dose', 500), tau: num('pk-tau', 8), vd: num('pk-vd', 50),
      cl: num('pk-cl', 40) / 10, f: num('pk-f', 100) / 100, n: Math.round(num('pk-n', 6))
    };
    var k = p.cl / p.vd, thalf = Math.LN2 / k;
    var span = p.tau * p.n, pts = [], N = 700, peak = 0;
    for (var i = 0; i <= N; i++) {
      var t = i / N * span, c = 0;
      for (var j = 0; j < p.n; j++) c += singleC(t - j * p.tau, route, p);
      pts.push([t, c]);
      if (c > peak) peak = c;
    }
    var r = Math.exp(-k * p.tau), accum = 1 / (1 - Math.max(r, 1e-9));
    var cavg = p.f * p.dose / (p.cl * p.tau);
    var m = frame('pk-curve', 250, 0, span, -peak * 0.04, peak * 1.12);
    if (m) {
      hline(m, cavg, GOLD, 1.2, [5, 4]);
      poly(m, pts, BLUE2, 2);
      for (var j2 = 0; j2 < p.n; j2++) vline(m, j2 * p.tau, 'rgba(202,161,74,.22)', 1, [2, 4]);
      label(m, span * 0.02, cavg * 1.06, 'Css,avg = ' + fx(cavg, 2) + ' mg/L', GOLD);
      note(m, '一室模型 · ' + p.n + ' 次给药 · 虚线 = 平均稳态浓度');
    }
    var m2 = frame('pk-steady', 220, 4, 24, 0, Math.max(peak * 1.25, cavg * 2.2));
    if (m2) {
      var pmax = [], pmin = [], pavg = [];
      for (var tt = 4; tt <= 24; tt += 0.25) {
        var rr = Math.exp(-k * tt), cmax = p.f * p.dose / p.vd / (1 - Math.max(rr, 1e-9));
        pmax.push([tt, cmax]); pmin.push([tt, cmax * rr]); pavg.push([tt, p.f * p.dose / (p.cl * tt)]);
      }
      poly(m2, pmax, RED, 1.8); poly(m2, pavg, GOLD, 1.6, [5, 4]); poly(m2, pmin, CYAN, 1.8);
      vline(m2, p.tau, BLUE2, 1.3, [3, 4]);
      dot(m2, p.tau, p.f * p.dose / p.vd / (1 - Math.max(r, 1e-9)), 4.5, RED);
      note(m2, '红 = 稳态峰　蓝 = 稳态谷　金虚线 = Css,avg　竖线 = 当前 τ');
      label(m2, 4.2, Math.max(peak * 1.25, cavg * 2.2) * 0.94, 'mg/L', MUTED);
    }
    var n95 = Math.ceil(Math.log(0.05) / Math.log(Math.max(r, 1e-9)));
    out('pk-out',
      '一室模型：k = CL/Vd = ' + fx(p.cl, 2) + ' / ' + fx(p.vd, 1) + ' = ' + fx(k, 4) + ' h⁻¹，' +
      't½ = 0.693/k = ' + fx(thalf, 2) + ' h，τ = ' + p.tau + ' h（τ/t½ = ' + fx(p.tau / thalf, 2) + '）。\n' +
      '稳态平均浓度 Css,avg = F·D/(CL·τ) = ' + fx(cavg, 2) + ' mg/L；蓄积比 R = 1/(1−e^(−kτ)) = ' + fx(accum, 2) +
      '，约 ' + n95 + ' 次给药（≈ ' + fx(n95 * p.tau, 1) + ' h）达 95% 稳态，一般需 4~5 个半衰期 ≈ ' + fx(4.3 * thalf, 1) + ' h。\n' +
      '给药途径：' + (route === 'iv' ? '静脉推注，瞬时达峰 C₀ = F·D/Vd' :
        route === 'oral' ? '口服一级吸收（示意 ka = 1.15 h⁻¹），有吸收相与明显峰延迟，F = ' + fx(p.f, 2) :
        '静脉恒速输注（示意输注时长 min(τ/2, 4 h)），无瞬时峰，浓度上升更平缓') + '。\n' +
      '负荷剂量 D_L ≈ C_target·Vd/F，维持剂量 D_M ≈ C_target·CL·τ/F；肾功能下降时 CL↓ → t½↑ → 必须延长 τ 或减量，而非只减单次剂量。\n' +
      '本模型忽略蛋白结合、组织分布相、非线性消除与肝肠循环，真实给药请以治疗药物监测（TDM）为准。');
  }

  /* ================= ④ 氧解离与氧输送链 ================= */
  function so2(po2, p50) {
    var n = 2.7, v = Math.pow(Math.max(po2, 0), n);
    return 100 * v / (Math.pow(p50, n) + v);
  }
  function drawOxy() {
    var pH = num('oxy-ph', 740) / 100, T = num('oxy-t', 37), dpg = num('oxy-dpg', 100) / 100;
    var fio2 = num('oxy-fio2', 21) / 100, paco2 = num('oxy-paco2', 40), pao2 = num('oxy-pao2', 95);
    var hb = num('oxy-hb', 15), co = num('oxy-co', 50) / 10;
    var p50 = 26.8 * Math.pow(10, 0.48 * (7.40 - pH)) * (1 + 0.015 * (T - 37)) * (1 + 0.30 * (dpg - 1));
    p50 = clamp(p50, 12, 55);
    var pao = fio2 * (760 - 47) - paco2 / 0.8;
    var aa = pao - pao2, sa = so2(pao2, p50);
    var cao2 = 1.34 * hb * sa / 100 + 0.003 * pao2;
    var do2 = cao2 * co * 10;
    var m = frame('oxy-curve', 250, 0, 120, 0, 105);
    if (m) {
      var cur = [], std = [];
      for (var i = 0; i <= 160; i++) { var x = i * 0.75; cur.push([x, so2(x, p50)]); std.push([x, so2(x, 26.8)]); }
      poly(m, std, MUTED, 1.5, [5, 4]);
      poly(m, cur, BLUE2, 2.3);
      vline(m, pao2, GOLD, 1.1, [3, 4]);
      hline(m, sa, GOLD, 1, [3, 4]);
      dot(m, pao2, sa, 5.5, GOLD);
      dot(m, p50, 50, 4, RED);
      label(m, p50 + 1.5, 46, 'P₅₀ ' + fx(p50, 1), RED);
      label(m, pao2 + 1.5, sa - 6, 'SaO₂ ' + fx(sa, 1) + '%', GOLD);
      note(m, '灰虚线 = 标准 P₅₀ 26.8　蓝线 = 当前');
    }
    var m2 = frame('oxy-chain', 220, 0, 4.2, 0, Math.max(pao + 20, 180));
    if (m2) {
      var chain = [
        ['吸入 PO₂', fio2 * (760 - 47)], ['肺泡 PAO₂', pao],
        ['动脉 PaO₂', pao2], ['混合静脉 PvO₂', clamp(40 - aa * 0.25, 15, 55)]
      ];
      var cpts = chain.map(function (c, i2) { return [0.6 + i2 * 1.05, c[1]]; });
      poly(m2, cpts, CYAN, 2.2);
      cpts.forEach(function (p, i2) {
        dot(m2, p[0], p[1], 4.5, GOLD);
        label(m2, p[0], p[1] + 8, fx(p[1], 0), GOLD, 'center');
        label(m2, p[0], -12, chain[i2][0], MUTED, 'center');
      });
      note(m2, '氧级联 · 单位 mmHg · A–a gradient = ' + fx(aa, 1), CYAN);
    }
    var shift = p50 > 27.8 ? '右移（pH↓ / 温度↑ / 2,3-DPG↑）：同 PO₂ 下 SaO₂ 下降，利于组织卸氧' :
      p50 < 25.8 ? '左移（pH↑ / 温度↓ / 2,3-DPG↓ / CO / 胎儿 Hb）：SaO₂ 升高但组织卸氧减少' :
      '接近标准位置';
    out('oxy-out',
      '肺泡气方程 PAO₂ = FiO₂·(P_B − P_H₂O) − PaCO₂/RQ = ' + fx(fio2, 2) + '×713 − ' + paco2 + '/0.8 = ' + fx(pao, 1) + ' mmHg。\n' +
      'A–a gradient = PAO₂ − PaO₂ = ' + fx(aa, 1) + ' mmHg（青年室内空气正常约 5–15，随年龄约 +年龄/4）；显著升高提示 V/Q 失调、分流或弥散障碍，单纯低通气时 A–a 正常。\n' +
      '当前 P₅₀ ≈ ' + fx(p50, 1) + ' mmHg → 曲线' + shift + '。\n' +
      'SaO₂(由解离曲线) ≈ ' + fx(sa, 1) + '%　CaO₂ = 1.34·Hb·SaO₂ + 0.003·PaO₂ = ' + fx(cao2, 2) + ' mL O₂/dL。\n' +
      'DO₂ = CaO₂ × CO × 10 = ' + fx(do2, 0) + ' mL/min；按 25% 摄氧率估算 VO₂ ≈ ' + fx(do2 * 0.25, 0) +
      ' mL/min。注意：贫血（Hb↓）与低氧（SaO₂↓）对 CaO₂ 的影响远大于溶解氧那 0.003 项，提高 FiO₂ 的边际收益有限。\n' +
      '解离曲线用 Hill 近似（n = 2.7），未纳入 COHb / MetHb / 胎儿 Hb；肺泡气方程取海平面 P_B = 760、P_H₂O = 47、RQ = 0.8。');
  }

  /* ================= ⑤ 肺功能与流量-容积环 ================= */
  function drawPFT() {
    var kind = sel('pft-kind', 'normal');
    var fvc = num('pft-fvc', 45) / 10, fev1 = num('pft-fev1', 36) / 10;
    var pef = num('pft-pef', 90) / 10, age = num('pft-age', 40);
    var ratio = fev1 / Math.max(fvc, 0.01);
    var predFVC = 5.1 - 0.028 * (age - 25), predFEV1 = 4.0 - 0.031 * (age - 25);
    var fvcPct = 100 * fvc / predFVC, fev1Pct = 100 * fev1 / predFEV1;
    var pefrPred = 9.6 - 0.042 * (age - 25), pefPct = 100 * pef / pefrPred;
    var m = frame('pft-loop', 250, -0.3, Math.max(fvc, 1.2) * 1.15, -pef * 1.25, pef * 1.3);
    if (m) {
      var up = [], dn = [];
      for (var i = 0; i <= 200; i++) {
        var u = i / 200, vol = u * fvc, flow;
        if (kind === 'uao') flow = Math.min(pef * 0.42, pef * (1 - u) * 2.2);
        else if (kind === 'obstruct') flow = pef * Math.min(1, (1 - u) / 0.12) * Math.pow(1 - u, 1.85) * 0.9;
        else if (kind === 'restrict') flow = pef * 1.05 * Math.pow(1 - u, 0.55);
        else flow = pef * Math.min(1, (1 - u) / 0.08) * Math.pow(1 - u, 0.72);
        up.push([vol, flow]);
        var insp = -pef * 0.62 * Math.sin(Math.PI * u);
        if (kind === 'uao') insp = -pef * 0.38;
        dn.push([vol, insp]);
      }
      hline(m, 0, MUTED, 1);
      poly(m, up, BLUE2, 2.2); poly(m, dn, CYAN, 2);
      vline(m, fev1, GOLD, 1.1, [4, 4]);
      label(m, fev1 + 0.03, pef * 1.12, 'FEV₁', GOLD);
      note(m, '上 = 呼气　下 = 吸气　横轴 = 容积 (L)　纵轴 = 流量 (L/s)');
      label(m, 0.02, -pef * 1.12, kind === 'uao' ? '固定上气道梗阻：双相平台' :
        kind === 'obstruct' ? '阻塞：呼气下降支凹陷（scooping）' :
        kind === 'restrict' ? '限制：环窄而高、FVC 小' : '正常环', PAPER);
    }
    var frac = clamp(fev1 / Math.max(fvc, 0.01), 0.05, 0.98);
    var tau = -1 / Math.log(1 - frac);
    var m2 = frame('pft-time', 220, 0, 6, 0, fvc * 1.12);
    if (m2) {
      var vt = [], flowT = [];
      for (var j = 0; j <= 240; j++) {
        var t2 = j / 240 * 6;
        vt.push([t2, fvc * (1 - Math.exp(-t2 / tau))]);
        flowT.push([t2, fvc / tau * Math.exp(-t2 / tau) * 2]);
      }
      poly(m2, vt, BLUE2, 2.2); poly(m2, flowT, GOLD, 1.4, [5, 4]);
      vline(m2, 1, RED, 1.3, [4, 4]);
      hline(m2, fev1, RED, 1, [3, 4]);
      dot(m2, 1, fev1, 5, GOLD);
      label(m2, 1.06, fev1 + fvc * 0.05, 'FEV₁ = ' + fx(fev1, 2) + ' L @ 1 s', GOLD);
      note(m2, '蓝 = 累积呼气容积　金虚线 = 瞬时流量（放大 2×）');
    }
    var interp = ratio < 0.70 ? 'FEV₁/FVC < 0.70 → 阻塞性通气功能障碍（GOLD 用固定比而非预计下限）' :
      (fvcPct < 80 && ratio >= 0.70 ? 'FEV₁/FVC 正常或偏高且 FVC 下降 → 提示限制性，需 TLC / DLCO 证实' :
        'FEV₁/FVC ≥ 0.70 且 FVC 在正常范围 → 未见明显通气障碍');
    var gold = fev1Pct >= 80 ? 'GOLD 1（轻度，FEV₁≥80% 预计）' :
      fev1Pct >= 50 ? 'GOLD 2（中度）' : fev1Pct >= 30 ? 'GOLD 3（重度）' : 'GOLD 4（极重度）';
    out('pft-out',
      'FEV₁/FVC（Tiffeneau 指数）= ' + fx(fev1, 2) + ' / ' + fx(fvc, 2) + ' = ' + fx(ratio, 3) + ' → ' + interp + '。\n' +
      '按年龄简化预计值：FVC ≈ ' + fx(predFVC, 2) + ' L（实测占预计 ' + fx(fvcPct, 0) + '%）、FEV₁ ≈ ' +
      fx(predFEV1, 2) + ' L（占预计 ' + fx(fev1Pct, 0) + '%）、PEF ≈ ' + fx(pefrPred, 2) + ' L/s（占预计 ' + fx(pefPct, 0) + '%）。\n' +
      (ratio < 0.7 ? '若按 COPD 分级：' + gold + '；支气管舒张剂后 FEV₁/FVC 仍 <0.7 方可确立持续气流受限。\n' : '') +
      '类型判定：' + (kind === 'obstruct' ? '阻塞（COPD/哮喘）：PEF↓、呼气相凹陷、FVC 可因气体陷闭而下降。' :
        kind === 'restrict' ? '限制（间质病/胸壁）：FVC↓、FEV₁ 同比↓、比值正常或偏高，环窄而陡。' :
        kind === 'uao' ? '固定上气道梗阻：呼、吸双相均出现流量平台，环呈「箱形」，易误诊为哮喘。' :
        '正常：呼气快速达峰后近似线性下降，吸气相为对称半椭圆。') + '\n' +
      '预计值公式为年龄的线性教学近似，真实肺功能必须用含身高、性别、族群与海拔的 GLI / ECSC 方程；支气管舒张试验、DLCO 与肺容积测定是鉴别阻塞与限制的关键。');
  }

  /* ---------- 事件绑定与初始化 ---------- */
  function redraw() {
    syncVals();
    drawECG(); drawABG(); drawPK(); drawOxy(); drawPFT();
  }
  function bind() {
    var ids = Object.keys(SCALE).concat(['ecg-rhythm', 'abg-kind', 'pk-route', 'pft-kind']);
    ids.forEach(function (id) {
      var e = $(id); if (!e) return;
      e.addEventListener('input', redraw);
      e.addEventListener('change', redraw);
    });
    window.addEventListener('resize', redraw);
  }
  function initFade() {
    var els = document.querySelectorAll('.fade');
    if (!els.length) return;
    document.documentElement.classList.add('js-anim');
    var all = function () { Array.prototype.forEach.call(els, function (e) { e.classList.add('in'); }); };
    if (!('IntersectionObserver' in window)) { all(); return; }
    setTimeout(all, 400);
    var io = new IntersectionObserver(function (ens) {
      ens.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.04 });
    Array.prototype.forEach.call(els, function (e) { io.observe(e); });
  }
  function initNav() {
    var path = location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.topnav a[href]').forEach(function (a) {
      if (a.getAttribute('href') === path) a.classList.add('on');
    });
  }
  function ready() { bind(); redraw(); initFade(); initNav(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
