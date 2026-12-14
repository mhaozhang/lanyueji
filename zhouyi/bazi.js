/* 八字排盘：四柱、藏干、十神、纳音、五行、日主强弱、大运。
   历法部分复用 calendar.js（农历/节气已与 cnlunar 逐日校验）；
   排盘规则按子平法通行做法，节气以「日」为界（不精确到交节时刻），页面上会如实说明。 */
(function (g) {
  'use strict';
  var Cal = g.YJCal;
  var GAN = Cal.GAN, ZHI = Cal.ZHI;
  var GAN_WX = Cal.GAN_WX, ZHI_WX = Cal.ZHI_WX, GAN_YY = Cal.GAN_YY;
  var WX_CYCLE = ['木', '火', '土', '金', '水'];

  var NAYIN = ['海中金', '炉中火', '大林木', '路旁土', '剑锋金', '山头火', '涧下水', '城头土', '白蜡金', '杨柳木',
               '泉中水', '屋上土', '霹雳火', '松柏木', '长流水', '沙中金', '山下火', '平地木', '壁上土', '金箔金',
               '覆灯火', '天河水', '大驿土', '钗钏金', '桑柘木', '大溪水', '沙中土', '天上火', '石榴木', '大海水'];

  var CANG = {
    '子': ['癸'], '丑': ['己', '癸', '辛'], '寅': ['甲', '丙', '戊'], '卯': ['乙'],
    '辰': ['戊', '乙', '癸'], '巳': ['丙', '庚', '戊'], '午': ['丁', '己'], '未': ['己', '丁', '乙'],
    '申': ['庚', '壬', '戊'], '酉': ['辛'], '戌': ['戊', '辛', '丁'], '亥': ['壬', '甲']
  };
  var CANG_W = { 1: [1], 2: [0.7, 0.3], 3: [0.6, 0.3, 0.1] };

  var SHISHEN = {
    '比肩': '与我同类、同阴阳，主自立、同伴、竞争。',
    '劫财': '与我同类而异阴阳，主魄力、分夺、朋友。',
    '食神': '我生而同阴阳，主才艺、口福、从容。',
    '伤官': '我生而异阴阳，主表达、锋芒、不受拘束。',
    '偏财': '我克而同阴阳，主流通之财、机缘、豪爽。',
    '正财': '我克而异阴阳，主勤力之财、稳健、务实。',
    '七杀': '克我而同阴阳，主压力、魄力、担当。',
    '正官': '克我而异阴阳，主规矩、名分、责任。',
    '偏印': '生我而同阴阳，主偏才、直觉、独处。',
    '正印': '生我而异阴阳，主庇护、学识、稳重。'
  };

  function wxIndex(wx) { return WX_CYCLE.indexOf(wx); }
  function relOf(dayGan, otherGan) {
    var d = wxIndex(GAN_WX[dayGan]), o = wxIndex(GAN_WX[otherGan]);
    var same = GAN_YY[dayGan] === GAN_YY[otherGan];
    if (d === o) return same ? '比肩' : '劫财';
    if ((d + 1) % 5 === o) return same ? '食神' : '伤官';
    if ((d + 2) % 5 === o) return same ? '偏财' : '正财';
    if ((o + 2) % 5 === d) return same ? '七杀' : '正官';
    return same ? '偏印' : '正印';
  }

  function nayin(gzIdx) { return NAYIN[Math.floor(gzIdx / 2)]; }

  function kongwang(dayIdx) {
    var xun = dayIdx - (dayIdx % 10);      /* 旬首 */
    var start = xun % 12;
    return [ZHI[(start + 10) % 12], ZHI[(start + 11) % 12]];
  }

  function pillar(ganIdx, zhiIdx, dayGanIdx) {
    var gan = GAN[ganIdx], zhi = ZHI[zhiIdx];
    var cang = CANG[zhi] || [];
    var w = CANG_W[cang.length] || [1];
    return {
      gan: gan, zhi: zhi, ganIdx: ganIdx, zhiIdx: zhiIdx,
      ganWx: GAN_WX[ganIdx], zhiWx: ZHI_WX[zhiIdx],
      ganShi: dayGanIdx == null ? null : relOf(dayGanIdx, ganIdx),
      cang: cang.map(function (c, i) {
        return { gan: c, wx: GAN_WX[GAN.indexOf(c)], shi: relOf(dayGanIdx, GAN.indexOf(c)), w: w[i] };
      }),
      nayin: NAYIN[Math.floor(gzIndexOf(ganIdx, zhiIdx) / 2)]
    };
  }
  /* 由天干、地支下标求六十甲子序（0=甲子） */
  function gzIndexOf(ganIdx, zhiIdx) {
    for (var i = 0; i < 60; i++) if (i % 10 === ganIdx && i % 12 === zhiIdx) return i;
    return 0;
  }

  /* 前后最近的「节」 */
  function jieAround(date) {
    var out = { prev: null, next: null };
    for (var y = date.getFullYear() - 1; y <= date.getFullYear() + 1; y++) {
      Cal.solarTerms(y).forEach(function (t) {
        if (!t.isJie) return;
        var diff = Math.round((t.date - date) / 86400000);
        if (diff <= 0 && (!out.prev || t.date > out.prev.date)) out.prev = { term: t, date: t.date, days: -diff };
        if (diff > 0 && (!out.next || t.date < out.next.date)) out.next = { term: t, date: t.date, days: diff };
      });
    }
    return out;
  }

  function chart(opts) {
    var y = opts.year, m = opts.month, d = opts.day, h = opts.hour == null ? 12 : opts.hour;
    var date = new Date(y, m - 1, d, h, 0, 0);

    var yIdx = Cal.yearGzIndex(date);           /* 立春为界 */
    var mg = Cal.monthGz(date);
    var dIdx = Cal.dayIndex(date);
    var hg = Cal.hourGz(date, dIdx % 10);

    var dayGanIdx = dIdx % 10;
    var yearPillar = pillar(yIdx % 10, yIdx % 12, dayGanIdx);
    var monthPillar = pillar(mg.gan, mg.zhi, dayGanIdx);
    var dayPillar = pillar(dayGanIdx, dIdx % 12, dayGanIdx);
    dayPillar.ganShi = '日主';
    var hourPillar = pillar(hg.gan, hg.zhi, dayGanIdx);

    /* 五行统计：天干各 1，地支按藏干权重计 2 */
    var score = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
    [yearPillar, monthPillar, hourPillar].forEach(function (p) { score[p.ganWx] += 1; });
    [yearPillar, monthPillar, dayPillar, hourPillar].forEach(function (p) {
      p.cang.forEach(function (c) { score[c.wx] += 2 * c.w; });
    });
    score[dayPillar.ganWx] += 1;   /* 日干本身 */
    var total = 0;
    Object.keys(score).forEach(function (k) { total += score[k]; });
    var pct = {};
    Object.keys(score).forEach(function (k) { pct[k] = Math.round(score[k] / total * 1000) / 10; });

    /* 日主强弱：同类（比劫 + 印）占比 */
    var me = dayPillar.ganWx;
    var shengMe = WX_CYCLE[(wxIndex(me) + 4) % 5];
    var same = score[me] + score[shengMe];
    var ratio = same / total;
    var strength = ratio >= 0.55 ? '偏强' : (ratio <= 0.42 ? '偏弱' : '中和');

    /* 大运：阳年男、阴年女顺排；阴年男、阳年女逆排 */
    var yangYear = yIdx % 2 === 0;
    var forward = (yangYear && opts.gender === 'male') || (!yangYear && opts.gender === 'female');
    var around = jieAround(date);
    var target = forward ? around.next : around.prev;
    var rawDays = target ? target.days : 0;
    var startAge = Math.floor(rawDays / 3);
    var restMonths = Math.round((rawDays % 3) * 4);
    var monthIdx = gzIndexOf(mg.gan, mg.zhi);
    var luck = [];
    for (var i = 1; i <= 9; i++) {
      var idx = ((monthIdx + (forward ? i : -i)) % 60 + 60) % 60;
      luck.push({
        age: startAge + (i - 1) * 10,
        gan: GAN[idx % 10], zhi: ZHI[idx % 12],
        ganWx: GAN_WX[idx % 10], zhiWx: ZHI_WX[idx % 12],
        shi: relOf(dayGanIdx, idx % 10),
        nayin: NAYIN[Math.floor(idx / 2)]
      });
    }

    return {
      date: date,
      solar: y + '-' + pad(m) + '-' + pad(d) + ' ' + pad(h) + ':00',
      lunar: Cal.lunarFromSolar(date),
      jie: mg.jie,
      pillars: { year: yearPillar, month: monthPillar, day: dayPillar, hour: hourPillar },
      dayMaster: dayPillar.gan,
      dayMasterWx: me,
      score: score, pct: pct, total: total,
      strength: strength, strengthRatio: Math.round(ratio * 100),
      kongwang: kongwang(dIdx),
      forward: forward,
      startAge: startAge, restMonths: restMonths,
      targetJie: target,
      luck: luck,
      note: '四柱按节气月排定，节气以「日」为界（未细分到交节时刻），出生于交节当日的临界时辰可能有一柱之差。'
    };
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  var api = { chart: chart, relOf: relOf, NAYIN: NAYIN, CANG: CANG, SHISHEN: SHISHEN, kongwang: kongwang, nayin: nayin };
  g.YJBazi = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
