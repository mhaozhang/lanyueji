/* 临床医学站 · 临床定量实验室（纯前端，零依赖）
   七件工具：ROC 与似然比 / Frank–Starling 与血流动力学 / eGFR 与肌酐清除率 /
   钠纠正速率与 ODS / Nernst–Goldman 静息膜电位 / 量效曲线与治疗窗 / 抗菌药物 PK-PD 指数。
   复用 MathPlot 的 setup() 与 drawFrame()，全部为教学近似模型，不用于临床决策。 */
(function () {
  'use strict';
  var MP = window.MathPlot;
  var BLUE = '#6fa8dc', BLUE2 = '#a8d0ee', GOLD = '#caa14a', PAPER = '#b2cbe8',
      MUTED = '#7f93ad', CYAN = '#7fb3c8', RED = '#d3705c', GREEN = '#8fb5dc';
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
    return m;
  }
  function poly(m, pts, color, width, dash) {
    if (!m) return;
    var c = m.ctx; c.save();
    c.strokeStyle = color; c.lineWidth = width || 1.6; c.lineJoin = 'round';
    if (dash) c.setLineDash(dash);
    c.beginPath(); var started = false;
    pts.forEach(function (p) {
      if (!isFinite(p[0]) || !isFinite(p[1])) { started = false; return; }
      if (!started) { c.moveTo(m.sx(p[0]), m.sy(p[1])); started = true; }
      else c.lineTo(m.sx(p[0]), m.sy(p[1]));
    });
    c.stroke(); c.restore();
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

  var SCALE = {
    'roc-se': function (v) { return fx(v / 100, 2); },
    'roc-sp': function (v) { return fx(v / 100, 2); },
    'roc-prev': function (v) { return String(Math.round(v / 10)); },
    'roc-d': function (v) { return fx(v / 10, 1); },
    'roc-cut': function (v) { return fx(v / 10, 2); },
    'fs-pre': 1,
    'fs-con': function (v) { return fx(v / 100, 2); },
    'fs-hr': 1, 'fs-svr': 1,
    'fs-af': function (v) { return fx(v / 100, 2); },
    'egfr-age': 1, 'egfr-wt': 1,
    'egfr-scr': function (v) { return fx(v / 10, 1); },
    'na-na': 1, 'na-wt': 1, 'na-rate': 1, 'na-glu': 1,
    'ghk-ko': function (v) { return fx(v, 1); },
    'ghk-ki': 1, 'ghk-nao': 1, 'ghk-nai': 1,
    'ghk-ratio': function (v) { return fx(v / 100, 2); },
    'ghk-t': 1,
    'pd-emax': 1, 'pd-ec50': 1,
    'pd-hill': function (v) { return fx(v / 10, 1); },
    'pd-i': function (v) { return fx(v / 10, 1); },
    'pd-mec': 1, 'pd-mtc': 1,
    'pkpd-dose': 1,
    'pkpd-thalf': function (v) { return fx(v / 10, 1); },
    'pkpd-tau': 1,
    'pkpd-mic': function (v) { return fx(v / 10, 1); },
    'pkpd-pb': 1, 'pkpd-vd': 1
  };
  function syncVals() {
    Object.keys(SCALE).forEach(function (id) {
      var e = $(id); if (!e) return;
      var v = parseFloat(e.value), f = SCALE[id];
      val(id + '-v', f === 1 ? String(Math.round(v)) : f(v));
    });
  }

  /* 标准正态：erf 近似 + 二分求逆，避免外部依赖 */
  function erf(x) {
    var s = x < 0 ? -1 : 1; x = Math.abs(x);
    var t = 1 / (1 + 0.3275911 * x);
    var y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return s * y;
  }
  function phi(x) { return 0.5 * (1 + erf(x / Math.SQRT2)); }
  function probit(p) {
    p = clamp(p, 1e-5, 1 - 1e-5);
    var lo = -8, hi = 8;
    for (var i = 0; i < 60; i++) { var mid = (lo + hi) / 2; if (phi(mid) < p) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }

  /* ================= ① 诊断试验评价与 ROC ================= */
  function drawROC() {
    var se = num('roc-se', 90) / 100, sp = num('roc-sp', 90) / 100;
    var prev = num('roc-prev', 100) / 1000, d = num('roc-d', 20) / 10, cut = num('roc-cut', 0) / 10;
    var lrPos = se / Math.max(1 - sp, 1e-6), lrNeg = (1 - se) / Math.max(sp, 1e-6);
    var odds0 = prev / Math.max(1 - prev, 1e-9);
    var ppv = odds0 * lrPos / (1 + odds0 * lrPos);
    var npv = 1 / (1 + odds0 * lrNeg);
    var auc = phi(d / Math.SQRT2);
    var seC = 1 - phi(cut - d / 2), spC = phi(cut + d / 2);
    var m = frame('roc-curve', 250, 0, 1, 0, 1);
    if (m) {
      var curve = [];
      for (var i = 0; i <= 200; i++) {
        var fpr = i / 200;
        curve.push([fpr, clamp(phi(probit(fpr) + d), 0, 1)]);
      }
      poly(m, [[0, 0], [1, 1]], MUTED, 1.2, [5, 4]);
      poly(m, curve, BLUE2, 2.2);
      dot(m, 1 - sp, se, 5.5, GOLD);
      dot(m, 1 - spC, seC, 4, RED);
      label(m, 1 - sp + 0.015, se - 0.03, '操作点 (Se,Sp)', GOLD);
      label(m, 1 - spC + 0.015, seC + 0.045, '阈值推得', RED);
      label(m, 0.02, 0.94, 'AUC ≈ ' + fx(auc, 3), PAPER);
      note(m, '横轴 = 1 − 特异度　纵轴 = 敏感度');
    }
    var m2 = frame('roc-prob', 220, 0, 1, 0, 1);
    if (m2) {
      var pos = [], neg = [];
      for (var j = 0; j <= 200; j++) {
        var p = j / 200, o = p / Math.max(1 - p, 1e-9);
        pos.push([p, o * lrPos / (1 + o * lrPos)]);
        neg.push([p, 1 / (1 + o * lrNeg)]);
      }
      poly(m2, [[0, 0], [1, 1]], MUTED, 1, [4, 4]);
      poly(m2, pos, RED, 2.1); poly(m2, neg, CYAN, 2.1);
      vline(m2, prev, GOLD, 1.2, [3, 4]);
      dot(m2, prev, ppv, 5, GOLD);
      dot(m2, prev, npv, 4, CYAN);
      label(m2, prev + 0.015, ppv + 0.05, 'PPV ' + fx(ppv * 100, 1) + '%', RED);
      label(m2, prev + 0.015, npv - 0.07, '1−NPV ' + fx((1 - npv) * 100, 1) + '%', CYAN);
      note(m2, '红 = 阳性后概率　蓝 = 阴性后患病概率');
    }
    out('roc-out',
      '当前操作点：Se = ' + fx(se, 2) + '　Sp = ' + fx(sp, 2) + '　验前概率 = ' + fx(prev * 100, 1) + '%。\n' +
      '似然比 LR+ = Se/(1−Sp) = ' + fx(lrPos, 2) + '，LR− = (1−Se)/Sp = ' + fx(lrNeg, 2) +
      '（LR+ >10 或 LR− <0.1 才有较强的排除/确认能力）。\n' +
      '验前 odds = ' + fx(odds0, 4) + ' → 阳性后 odds = ' + fx(odds0 * lrPos, 4) + ' → PPV = ' + fx(ppv * 100, 1) +
      '%；阴性后 1−NPV = ' + fx((1 - npv) * 100, 2) + '%（NPV = ' + fx(npv * 100, 2) + '%）。\n' +
      '双正态模型 d′ = ' + fx(d, 2) + ' 对应 AUC = Φ(d′/√2) = ' + fx(auc, 3) +
      '；阈值 c = ' + fx(cut, 2) + ' 推得 Se = ' + fx(seC, 3) + '、Sp = ' + fx(spC, 3) +
      '（红点）。蓝点由上方 Se/Sp 滑块直接设定，二者可对照 d′ 是否自洽。\n' +
      '关键直觉：患病率改变时 Se/Sp 不变，但 PPV 剧烈变化——低患病率人群筛查即使特异度很高也会出现大量假阳性；阈值左移提高 Se 必然牺牲 Sp。');
  }

  /* ================= ② Frank–Starling 与血流动力学 ================= */
  function starlingSV(pre, con, af, svmax) {
    return svmax * con / af * (pre / (pre + 8));
  }
  function drawStarling() {
    var pre = num('fs-pre', 10), con = num('fs-con', 100) / 100, hr = num('fs-hr', 75);
    var svr = num('fs-svr', 1200), af = num('fs-af', 100) / 100;
    var sv = starlingSV(pre, con, af, 105);
    var coL = sv * hr / 1000;
    var map = coL * svr / 80 + 5;
    var m = frame('fs-starling', 250, 0, 30, 0, 135);
    if (m) {
      [0.6, 1.0, 1.5].forEach(function (mult, idx) {
        var pts = [];
        for (var i = 0; i <= 150; i++) {
          var x = i * 0.2;
          pts.push([x, starlingSV(x, con * mult, af, 105)]);
        }
        poly(m, pts, idx === 1 ? BLUE2 : (idx === 0 ? RED : GREEN), idx === 1 ? 2.4 : 1.5, idx === 1 ? null : [5, 4]);
      });
      vline(m, pre, GOLD, 1.2, [3, 4]);
      dot(m, pre, sv, 5.5, GOLD);
      label(m, pre + 0.4, sv + 7, 'SV = ' + fx(sv, 1) + ' mL', GOLD);
      label(m, 0.6, 128, '红 = 收缩力↓　蓝 = 当前　绿 = 收缩力↑', MUTED);
      note(m, '饱和型 Starling 曲线 · 横轴 = LVEDP (mmHg) · 纵轴 = 每搏量 (mL)');
    }
    var m2 = frame('fs-map', 220, 600, 2200, 20, clamp(map * 1.5, 130, 220));
    if (m2) {
      box(m2, 600, 2200, 65, 90, 'rgba(111,168,220,.13)');
      var pts2 = [];
      for (var j = 600; j <= 2200; j += 10) pts2.push([j, coL * j / 80 + 5]);
      poly(m2, pts2, RED, 2.1);
      vline(m2, svr, GOLD, 1.2, [3, 4]);
      dot(m2, svr, map, 5, GOLD);
      label(m2, svr + 25, map + 6, 'MAP = ' + fx(map, 1) + ' mmHg', GOLD);
      hline(m2, 65, MUTED, 1, [4, 4]);
      label(m2, 620, 68, 'MAP 目标下限 65', MUTED);
      note(m2, 'MAP = CO × SVR / 80 + CVP（教学式，忽略闭环反馈）');
    }
    out('fs-out',
      '前负荷 LVEDP = ' + pre + ' mmHg、收缩力 ' + fx(con, 2) + '×、后负荷 ' + fx(af, 2) + '× → ' +
      '每搏量 SV = SVmax·(收缩力/后负荷)·[LVEDP/(LVEDP+8)] = ' + fx(sv, 1) + ' mL。\n' +
      'CO = SV × HR / 1000 = ' + fx(coL, 2) + ' L/min（按体表面积 1.7 m² 估 CI ≈ ' + fx(coL / 1.7, 2) + ' L/min/m²）。\n' +
      'MAP = CO × SVR / 80 + CVP(5) = ' + fx(map, 1) + ' mmHg（SVR = ' + svr + ' dyn·s·cm⁻⁵）。\n' +
      'Starling 机制：前负荷升高使肌节初长度增加、钙敏感性上升，SV 增大但趋于平台；心衰时整条曲线下移且平台提前，此时继续扩容只会抬高充盈压而不增加 CO。\n' +
      '三条干预方向：扩容沿曲线右移（对低前负荷有效）、正性肌力药把曲线整体上移、扩血管降低后负荷并提高 SV；真实循环存在压力感受器反射与静脉回流曲线耦合，此处为开环教学近似。');
  }

  /* ================= ③ eGFR 与肌酐清除率 ================= */
  function egfr(scr, age, female) {
    var k = female ? 0.7 : 0.9, a = female ? -0.241 : -0.302;
    var r = Math.min(scr / k, 1), r2 = Math.max(scr / k, 1);
    return 142 * Math.pow(r, a) * Math.pow(r2, -1.200) * Math.pow(0.9938, age) * (female ? 1.012 : 1);
  }
  function drawEGFR() {
    var female = sel('egfr-sex', 'm') === 'f';
    var age = num('egfr-age', 55), wt = num('egfr-wt', 70), scr = num('egfr-scr', 10) / 10;
    var e = egfr(scr, age, female);
    var cg = (140 - age) * wt / (72 * scr) * (female ? 0.85 : 1);
    var stage = e >= 90 ? (e >= 120 ? 'G1（≥90，注意 ≥120 已超出「正常」的旧上限）' : 'G1（eGFR ≥90）') :
      e >= 60 ? 'G2（60–89，轻度下降）' : e >= 45 ? 'G3a（45–59，轻中度）' :
      e >= 30 ? 'G3b（30–44，中重度）' : e >= 15 ? 'G4（15–29，重度）' : 'G5（<15，肾衰竭）';
    var m = frame('egfr-age-plot', 250, 18, 90, 0, 140);
    if (m) {
      [90, 60, 45, 30, 15].forEach(function (y) { hline(m, y, 'rgba(111,168,220,.18)', 1, [3, 4]); });
      var a1 = [], a2 = [];
      for (var i = 18; i <= 90; i++) {
        a1.push([i, egfr(scr, i, female)]);
        a2.push([i, egfr(scr * 2, i, female)]);
      }
      poly(m, a1, BLUE2, 2.2); poly(m, a2, RED, 1.6, [5, 4]);
      vline(m, age, GOLD, 1.2, [3, 4]);
      dot(m, age, e, 5.5, GOLD);
      label(m, age + 1, e + 6, fx(e, 1), GOLD);
      note(m, '蓝 = 当前 Scr　红虚线 = Scr 翻倍　横线 = CKD 分期阈值');
    }
    var m2 = frame('egfr-scr-plot', 220, 0.3, 6, 0, 140);
    if (m2) {
      var b1 = [], b2 = [];
      for (var j = 0.3; j <= 6; j += 0.03) {
        b1.push([j, egfr(j, age, female)]);
        b2.push([j, egfr(j, Math.min(age + 25, 90), female)]);
      }
      poly(m2, b1, BLUE2, 2.2); poly(m2, b2, CYAN, 1.5, [5, 4]);
      vline(m2, scr, GOLD, 1.2, [3, 4]);
      dot(m2, scr, e, 5.5, GOLD);
      label(m2, scr + 0.06, e + 6, 'Scr ' + fx(scr, 1) + ' → ' + fx(e, 1), GOLD);
      note(m2, '蓝 = 当前年龄　青虚线 = 年龄 +25 岁');
    }
    out('egfr-out',
      'CKD-EPI 2021（无种族系数）：eGFR = 142 × min(Scr/κ,1)^α × max(Scr/κ,1)^−1.200 × 0.9938^年龄 × (女性 1.012)，κ = ' +
      (female ? '0.7' : '0.9') + '、α = ' + (female ? '−0.241' : '−0.302') + '。\n' +
      'Scr = ' + fx(scr, 1) + ' mg/dL、' + age + ' 岁、' + (female ? '女' : '男') + ' → eGFR ≈ ' + fx(e, 1) +
      ' mL/min/1.73 m² → ' + stage + '。\n' +
      'Cockcroft–Gault 肌酐清除率 CrCl = (140−年龄)×体重/(72×Scr)×(女性 0.85) ≈ ' + fx(cg, 1) +
      ' mL/min；它含体重、不含体表面积标准化，老旧药物剂量表多基于它，与 eGFR 不可互换。\n' +
      '注意：Scr 与 eGFR 是「双曲线」关系——Scr 从 1.0 升到 2.0 时 GFR 近乎腰斩，而从 4.0 升到 5.0 时变化很小；肌肉量、饮食、容量状态与肾小管分泌抑制剂（甲氧苄啶、西咪替丁）都会干扰 Scr。\n' +
      '急性肾损伤、极端体重、截肢、妊娠时稳态假设不成立，eGFR 公式不适用；CKD 诊断还需重复 ≥3 个月并联合尿白蛋白/肌酐比分期。');
  }

  /* ================= ④ 钠纠正速率与渗透性脱髓鞘 ================= */
  function drawNa() {
    var kind = sel('na-kind', 'hyper'), female = sel('na-sex', 'm') === 'f';
    var nase = num('na-na', 158), wt = num('na-wt', 70), rate = num('na-rate', 8), glu = num('na-glu', 100);
    var corr = nase + 0.016 * (glu - 100);
    var osm = 2 * corr + glu / 18;
    var tbw = wt * (female ? 0.5 : 0.6);
    var deficit = kind === 'hyper' ? tbw * (corr / 140 - 1) : tbw * (140 - corr);
    var gap = Math.abs(140 - corr), days = gap / Math.max(rate, 0.5);
    var m = frame('na-course', 250, 0, Math.max(days, 1) * 1.15, 110, 175);
    if (m) {
      box(m, 0, Math.max(days, 1) * 1.15, 135, 145, 'rgba(111,168,220,.12)');
      hline(m, 140, MUTED, 1, [4, 4]);
      var pts = [];
      for (var i = 0; i <= 200; i++) {
        var t = i / 200 * Math.max(days, 1) * 1.15;
        var move = Math.min(gap, rate * t);
        pts.push([t, corr + (140 > corr ? 1 : -1) * move]);
      }
      poly(m, pts, BLUE2, 2.3);
      // 每日阶梯安全带
      for (var d = 1; d <= Math.min(Math.ceil(days), 12); d++) {
        vline(m, d, 'rgba(202,161,74,.22)', 1, [2, 4]);
      }
      dot(m, 0, corr, 5, GOLD);
      dot(m, days, 140, 5, GREEN);
      label(m, 0.05, corr + (140 > corr ? -4 : 4), '起始 ' + fx(corr, 1), GOLD);
      label(m, days * 0.98, 142, '目标 140', GREEN, 'right');
      note(m, '蓝 = 按设定速率纠正　蓝带 = 135–145 正常区间');
    }
    var m2 = frame('na-risk', 220, 0, 16, 0, 110);
    if (m2) {
      var ods = [], edema = [];
      for (var r = 0; r <= 16; r += 0.1) {
        ods.push([r, clamp(100 / (1 + Math.exp(-0.75 * (r - 9))), 0, 100)]);
        edema.push([r, clamp(100 / (1 + Math.exp(-0.65 * (r - 13))), 0, 100)]);
      }
      poly(m2, ods, RED, 2.1);
      poly(m2, edema, CYAN, 2.1);
      vline(m2, 8, GOLD, 1.2, [4, 4]);
      vline(m2, rate, BLUE2, 1.6, [3, 3]);
      dot(m2, rate, clamp(100 / (1 + Math.exp(-0.75 * (rate - 9))), 0, 100), 5, GOLD);
      label(m2, 0.3, 103, '红 = 慢性低钠纠正过快 → ODS　青 = 高钠纠正过快 → 脑水肿', MUTED);
      label(m2, 8.2, 12, '常用上限 8', GOLD);
      note(m2, '风险为示意 Sigmoid，非真实发生率');
    }
    var riskTxt = kind === 'hypo' ?
      (rate > 8 ? '低钠纠正速率 ' + rate + ' mmol/L/24h 已超过常用的 8 mmol/L 上限：慢性低钠过快纠正可致渗透性脱髓鞘综合征（ODS），高危（酒精、营养不良、肝移植、低钾）建议 ≤4–6。' :
        '低钠纠正速率 ' + rate + ' mmol/L/24h 在常用 8 mmol/L 上限内；有明显症状（抽搐、意识障碍）时先用 3% 盐水把 Na 提高 4–6 mmol/L 止抽，再回到慢速纠正。') :
      (rate > 12 ? '高钠纠正速率 ' + rate + ' mmol/L/24h 偏快：慢性高钠过快降低渗透压可致脑水肿，一般建议 ≤10–12 mmol/L/24h。' :
        '高钠纠正速率 ' + rate + ' mmol/L/24h 相对稳妥；低血容量性休克时仍应先用等渗液恢复灌注，再逐步补自由水。');
    out('na-out',
      '高血糖校正：Na_校正 = ' + nase + ' + 0.016×(' + glu + ' − 100) = ' + fx(corr, 1) +
      ' mmol/L（血糖每升高 100 mg/dL，血钠约稀释性下降 1.6）；有效渗透压 ≈ 2×Na + 血糖/18 = ' + fx(osm, 1) + ' mOsm/kg。\n' +
      '总体水 TBW = 体重 × ' + (female ? '0.5（女）' : '0.6（男）') + ' = ' + fx(tbw, 1) + ' L；' +
      (kind === 'hyper' ? '自由水缺失 ≈ TBW×(Na/140 − 1) = ' + fx(deficit, 2) + ' L。' :
        '钠缺失 ≈ TBW×(140 − Na) = ' + fx(deficit, 0) + ' mmol（仅示意，真实处置须先判断容量状态与尿渗透压）。') + '\n' +
      '按 ' + rate + ' mmol/L/24h 从 ' + fx(corr, 1) + ' 纠正到 140 需 ' + fx(days, 1) + ' 天（每日分次复查血钠，尿量突增提示水利尿需减速）。\n' +
      riskTxt + '\n' +
      '本工具不区分低/高/等容量性低钠，也不含 ADH、尿钠、尿渗透压与 SIADH 鉴别流程，不能用于制定补液处方。');
  }

  /* ================= ⑤ Nernst / Goldman 静息膜电位 ================= */
  function drawGHK() {
    var ko = num('ghk-ko', 4), ki = num('ghk-ki', 140), nao = num('ghk-nao', 145), nai = num('ghk-nai', 12);
    var ratio = num('ghk-ratio', 4) / 100, tc = num('ghk-t', 37);
    var RT_F = 8.314 * (tc + 273.15) / 96485 * 1000;   // mV
    var ek = RT_F * Math.log(ko / ki), ena = RT_F * Math.log(nao / nai);
    var vm = RT_F * Math.log((ko + ratio * nao) / (ki + ratio * nai));
    var m = frame('ghk-nernst', 250, 0.5, 12, -110, 80);
    if (m) {
      var ekC = [], vmC = [];
      for (var i = 0.5; i <= 12; i += 0.05) {
        ekC.push([i, RT_F * Math.log(i / ki)]);
        vmC.push([i, RT_F * Math.log((i + ratio * nao) / (ki + ratio * nai))]);
      }
      poly(m, ekC, CYAN, 2);
      poly(m, vmC, BLUE2, 2.2);
      hline(m, 0, MUTED, 1, [3, 4]);
      hline(m, ena, RED, 1.2, [5, 4]);
      vline(m, ko, GOLD, 1.2, [3, 4]);
      dot(m, ko, ek, 5, CYAN); dot(m, ko, vm, 5, GOLD);
      label(m, 0.7, ena - 6, 'E_Na = ' + fx(ena, 1) + ' mV', RED);
      label(m, 0.7, -100, '青 = E_K　蓝 = GHK Vm　红虚线 = E_Na', MUTED);
      note(m, '横轴 = 细胞外 K⁺ (mmol/L) · 纵轴 = 电位 (mV)');
    }
    var m2 = frame('ghk-bar', 220, 0, 4.8, -110, 80);
    if (m2) {
      hline(m2, 0, MUTED, 1);
      var bars = [
        { x: 0.7, v: ek, c: CYAN, n: 'E_K' },
        { x: 2.1, v: vm, c: GOLD, n: 'V_m' },
        { x: 3.5, v: ena, c: RED, n: 'E_Na' }
      ];
      bars.forEach(function (b) {
        box(m2, b.x - 0.35, b.x + 0.35, 0, b.v, b.c);
        label(m2, b.x, b.v + (b.v >= 0 ? 7 : -7), fx(b.v, 1), b.c, 'center');
        label(m2, b.x, -104, b.n, MUTED, 'center');
      });
      note(m2, 'RT/F = ' + fx(RT_F, 2) + ' mV　P_Na/P_K = ' + fx(ratio, 3));
    }
    var hyperK = ko > 5.5 ? '细胞外 K⁺ 升高使 E_K 去极化（变得不那么负），静息电位上移；显著高钾时钠通道失活、传导减慢，可出现帐篷状 T 波、QRS 增宽乃至心脏停搏。' :
      ko < 3.5 ? '细胞外 K⁺ 降低使 E_K 更负（超极化），肌细胞兴奋性下降，可出现乏力、U 波与心律失常。' :
      '细胞外 K⁺ 在正常范围，静息电位主要由 K⁺ 梯度决定。';
    out('ghk-out',
      'RT/F = 8.314 × ' + (tc + 273.15) + ' / 96485 × 1000 = ' + fx(RT_F, 2) +
      ' mV（37 °C 时约 26.7 mV，换算成 log₁₀ 即 61.5 mV/十倍浓度）。\n' +
      'Nernst：E_K = (RT/F)·ln([K⁺]o/[K⁺]i) = ' + fx(ek, 1) + ' mV；E_Na = ' + fx(ena, 1) + ' mV。\n' +
      'Goldman（忽略 Cl⁻，设 P_K = 1、P_Na/P_K = ' + fx(ratio, 3) + '）：Vm = (RT/F)·ln(([K⁺]o + r[Na⁺]o)/([K⁺]i + r[Na⁺]i)) = ' + fx(vm, 1) + ' mV。\n' +
      '把 P_Na/P_K 调大（如 0.1 以上），Vm 会被拉向 E_Na；安静细胞 P_K ≫ P_Na，所以 Vm 贴近 E_K 而不等于它——这正是 Na⁺/K⁺-ATP 酶维持梯度、少量 Na⁺ 漏入造成的稳态偏离。\n' +
      hyperK + '\n' +
      'GHK 此处简化为 K⁺/Na⁺ 双离子且忽略 Cl⁻ 与电中性约束，真实动作电位需 Hodgkin–Huxley 的门控电导模型。');
  }

  /* ================= ⑥ 量效曲线与治疗窗 ================= */
  function effect(c, emax, ec50, n) {
    var cn = Math.pow(Math.max(c, 0), n);
    return emax * cn / (Math.pow(ec50, n) + cn);
  }
  function drawPD() {
    var ant = sel('pd-ant', 'none');
    var emax = num('pd-emax', 100), ec50 = num('pd-ec50', 20), n = num('pd-hill', 10) / 10;
    var I = num('pd-i', 10) / 10, mec = num('pd-mec', 15), mtc = num('pd-mtc', 70);
    var ec50p = ec50 * (1 + I), emaxp = emax / (1 + I);
    var curEmax = ant === 'noncomp' ? emaxp : emax;
    var curEc50 = ant === 'comp' ? ec50p : ec50;
    var m = frame('pd-curve', 250, 0, 150, 0, 112);
    if (m) {
      var base = [], now = [], alt = [];
      for (var i = 0; i <= 300; i++) {
        var c = i * 0.5;
        base.push([c, effect(c, emax, ec50, n)]);
        now.push([c, effect(c, curEmax, curEc50, n)]);
        alt.push([c, effect(c, emaxp, ec50p, n)]);
      }
      poly(m, base, MUTED, 1.6, [5, 4]);
      if (ant !== 'none') poly(m, alt, CYAN, 1.3, [2, 4]);
      poly(m, now, BLUE2, 2.3);
      vline(m, ec50, GOLD, 1.1, [3, 4]);
      vline(m, curEc50, RED, 1.1, [4, 4]);
      hline(m, curEmax / 2, GOLD, 1, [3, 4]);
      dot(m, curEc50, curEmax / 2, 5, GOLD);
      label(m, curEc50 + 2, curEmax / 2 + 6, 'EC₅₀′ = ' + fx(curEc50, 1), GOLD);
      note(m, '灰虚线 = 无拮抗　蓝 = 当前　青点线 = 另一种拮抗对照');
    }
    var m2 = frame('pd-window', 220, 0, 150, 0, 112);
    if (m2) {
      box(m2, mec, mtc, 0, 112, 'rgba(143,181,220,.10)');
      vline(m2, mec, GREEN, 1.4, [4, 4]);
      vline(m2, mtc, RED, 1.4, [4, 4]);
      var w = [];
      for (var j = 0; j <= 300; j++) { var c2 = j * 0.5; w.push([c2, effect(c2, curEmax, curEc50, n)]); }
      poly(m2, w, BLUE2, 2.2);
      label(m2, mec + 2, 104, 'MEC ' + mec, GREEN);
      label(m2, mtc + 2, 104, 'MTC ' + mtc, RED);
      note(m2, '蓝带 = 治疗窗　TI = MTC/MEC = ' + fx(mtc / Math.max(mec, 1), 2));
    }
    var antTxt = ant === 'comp' ? '竞争性拮抗：EC₅₀ 右移为 EC₅₀(1 + [I]/Kᵢ) = ' + fx(curEc50, 1) +
      ' mg/L，Emax 不变——增加激动剂浓度可以克服，曲线平行右移。' :
      ant === 'noncomp' ? '非竞争性拮抗：Emax 压低为 Emax/(1 + [I]/Kᵢ) = ' + fx(curEmax, 1) +
      '%，EC₅₀ 基本不变——增加激动剂浓度无法完全克服。' :
      '无拮抗剂：基准 Hill 量效曲线，EC₅₀ = ' + fx(ec50, 1) + ' mg/L、Emax = ' + emax + '%。';
    var cMec = curEc50 * Math.pow(mec / Math.max(curEmax - mec, 1e-6), 1 / n);
    out('pd-out',
      antTxt + '\n' +
      'Hill 系数 n = ' + fx(n, 1) + '：n >1 曲线更陡（效应在窄浓度区间内从近 0 跳到近 Emax，治疗窗随之变窄），n = 1 即经典 Emax 模型。\n' +
      '达到最低有效浓度 MEC = ' + mec + ' mg/L 所需浓度 ≈ ' + fx(cMec, 1) +
      ' mg/L（由 Hill 式反解）；MTC = ' + mtc + ' mg/L → 治疗指数 TI = MTC/MEC = ' + fx(mtc / Math.max(mec, 1), 2) +
      '，治疗窗宽度 = ' + (mtc - mec) + ' mg/L。\n' +
      'TI 只是粗略安全指标：真正的「安全范围」应比较 ED₅₀/TD₅₀ 的人群分布（ED₉₅ 与 TD₅），并考虑个体间 PK 变异、器官功能与合并用药；窄治疗窗药物（华法林、地高辛、锂盐、氨基糖苷）必须做 TDM。\n' +
      '本模型把浓度直接当自变量，忽略受体储备、部分激动剂、反向激动、脱敏与效应室延迟。');
  }

  /* ================= ⑦ 抗菌药物 PK/PD 指数 ================= */
  function drawPKPD() {
    var drug = sel('pkpd-drug', 'beta');
    var dose = num('pkpd-dose', 1000), thalf = num('pkpd-thalf', 20) / 10, tau = num('pkpd-tau', 8);
    var mic = num('pkpd-mic', 20) / 10, pb = num('pkpd-pb', 30), vd = num('pkpd-vd', 25);
    var k = Math.LN2 / thalf, cl = k * vd, fu = 1 - pb / 100;
    var c0 = dose / vd, c0f = c0 * fu;
    var tAbove = clamp(Math.log(Math.max(c0f / Math.max(mic, 1e-6), 1e-6)) / k, 0, tau);
    var pctT = 100 * tAbove / tau;
    var peakMic = c0f / Math.max(mic, 1e-6);
    var aucTau = dose * fu / Math.max(cl, 1e-6), auc24 = aucTau * 24 / tau;
    var aucMic = auc24 / Math.max(mic, 1e-6);
    var targets = { beta: { key: '%T>MIC', v: pctT, goal: 50, unit: '%' },
      amino: { key: 'Cmax/MIC', v: peakMic, goal: 10, unit: '×' },
      glyco: { key: 'AUC₂₄/MIC', v: aucMic, goal: 400, unit: '' } }[drug];
    var m = frame('pkpd-curve', 250, 0, tau * 5, 0, Math.max(c0 * 1.15, 8));
    if (m) {
      var tot = [], free = [];
      for (var i = 0; i <= 600; i++) {
        var t = i / 600 * tau * 5, c = 0;
        for (var j = 0; j < 5; j++) if (t >= j * tau) c += c0 * Math.exp(-k * (t - j * tau));
        tot.push([t, c]); free.push([t, c * fu]);
      }
      poly(m, tot, MUTED, 1.5, [5, 4]);
      poly(m, free, BLUE2, 2.2);
      hline(m, mic / Math.max(fu, 1e-6), RED, 1.3, [5, 4]);
      label(m, 0.3, mic / Math.max(fu, 1e-6) + 0.5, 'MIC 总浓度等效线', RED);
      for (var j2 = 0; j2 < 5; j2++) {
        if (tAbove > 0) box(m, j2 * tau, j2 * tau + Math.min(tAbove, tau), 0, Math.max(c0 * 1.15, 8), 'rgba(111,168,220,.10)');
        vline(m, j2 * tau, 'rgba(202,161,74,.20)', 1, [2, 4]);
      }
      note(m, '灰虚线 = 总浓度　蓝 = 游离浓度　蓝带 = fT>MIC');
    }
    var items = [
      { n: '%T>MIC', v: pctT, g: 50, lab: 'β-内酰胺' },
      { n: 'Cmax/MIC', v: peakMic, g: 10, lab: '氨基糖苷' },
      { n: 'AUC/MIC', v: aucMic / 4, g: 100, lab: '糖肽(÷4)' }
    ];
    var m2 = frame('pkpd-index', 220, 0, 3.6, 0, 170);
    if (m2) {
      items.forEach(function (it, idx) {
        var h = clamp(100 * it.v / it.g, 0, 160);
        var x = 0.6 + idx * 1.1;
        box(m2, x - 0.3, x + 0.3, 0, h, idx === (drug === 'beta' ? 0 : drug === 'amino' ? 1 : 2) ? BLUE2 : 'rgba(143,181,220,.35)');
        label(m2, x, h + 6, fx(h, 0) + '%', PAPER, 'center');
        label(m2, x, -9, it.n, MUTED, 'center');
      });
      hline(m2, 100, GOLD, 1.4, [5, 4]);
      label(m2, 0.1, 104, '100% = 达标目标', GOLD);
      note(m2, '柱高 = 实测 / 目标 × 100%（截断 160%）');
    }
    var drugTxt = drug === 'beta' ? 'β-内酰胺类为时间依赖、几乎无浓度依赖杀菌且 PAE 短：目标是游离药物浓度超过 MIC 的时间占比 %fT>MIC ≥40–50%（重症/耐药菌建议 100%，可用延长或持续输注）。' :
      drug === 'amino' ? '氨基糖苷类为浓度依赖并有较长抗生素后效应：目标是 Cmax/MIC ≥8–10，一次大剂量日给药优于多次小剂量，同时监测谷浓度防肾毒性与耳毒性。' :
      '糖肽/万古霉素属 AUC 依赖：目标是 AUC₂₄/MIC ≥400（MRSA，MIC≤1），需按肾功能与谷浓度做 Bayesian 剂量调整，避免只盯谷浓度 15–20 mg/L 而忽略肾损伤风险。';
    out('pkpd-out',
      drugTxt + '\n' +
      '一室参数：t½ = ' + fx(thalf, 1) + ' h → k = ' + fx(k, 3) + ' h⁻¹，CL = k·Vd = ' + fx(cl, 2) +
      ' L/h；C₀,总 = D/Vd = ' + fx(c0, 2) + ' mg/L，蛋白结合 ' + pb + '% → 游离分数 fᵤ = ' + fx(fu, 2) +
      ' → C₀,游离 = ' + fx(c0f, 2) + ' mg/L。\n' +
      'MIC = ' + fx(mic, 1) + ' mg/L、τ = ' + tau + ' h：%fT>MIC = ' + fx(pctT, 1) + '%（单次超出时长 ' + fx(tAbove, 2) +
      ' h）；Cmax,free/MIC = ' + fx(peakMic, 2) + '×；AUC₂₄,free/MIC = ' + fx(aucMic, 0) + '。\n' +
      '当前药物类别对应主指标 ' + targets.key + ' = ' + fx(targets.v, 1) + targets.unit + '，目标 ≥' + targets.goal + targets.unit +
      ' → ' + (targets.v >= targets.goal ? '达标' : '未达标') + '。\n' +
      '调整方向：时间依赖药优先缩短 τ 或延长输注时间；浓度依赖药优先提高单次剂量；AUC 依赖药按肾功能调整总日剂量。MIC 每翻倍，达标难度近似翻倍——所以送检药敏比盲目加量更重要。');
  }

  /* ---------- 事件绑定与初始化 ---------- */
  function redraw() {
    syncVals();
    drawROC(); drawStarling(); drawEGFR(); drawNa(); drawGHK(); drawPD(); drawPKPD();
  }
  function bind() {
    var ids = Object.keys(SCALE).concat([
      'egfr-sex', 'na-kind', 'na-sex', 'pd-ant', 'pkpd-drug'
    ]);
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
