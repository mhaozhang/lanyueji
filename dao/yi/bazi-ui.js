/* 八字排盘界面：公历/农历双入口，四柱、藏干十神、五行分布、日主强弱、大运。 */
(function (g) {
  'use strict';
  var Cal = g.YJCal, B = g.YJBazi;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var WX_CLASS = { 木: 'wx-mu', 火: 'wx-huo', 土: 'wx-tu', 金: 'wx-jin', 水: 'wx-shui' };
  var SHICHEN = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var SHICHEN_HINT = ['23–1', '1–3', '3–5', '5–7', '7–9', '9–11', '11–13', '13–15', '15–17', '17–19', '19–21', '21–23'];

  var state = { mode: 'solar', gender: 'male', hour: 12 };

  function buildLunarSelects(y) {
    var realLeap = leapMonthOf(y);
    var opts = '';
    for (var i = 1; i <= 12; i++) {
      opts += '<option value="' + i + '">' + Cal.MONTH_CN[i - 1] + '月</option>';
      if (realLeap === i) opts += '<option value="' + i + 'L">闰' + Cal.MONTH_CN[i - 1] + '月</option>';
    }
    $('#bz-month').innerHTML = opts;
    buildDays();
  }
  function leapMonthOf(y) {
    var d = Cal.lunarFromSolar(new Date(y, 0, 1));
    /* 逐月试探：从正月初一往后找带闰标记的月份 */
    var start = Cal.solarFromLunar(y, 1, 1, false);
    if (!start) return 0;
    var probe = new Date(start);
    for (var i = 0; i < 400; i++) {
      var l = Cal.lunarFromSolar(probe);
      if (l.leap) return l.month;
      probe.setDate(probe.getDate() + 15);
    }
    return 0;
  }
  function buildDays() {
    var sel = $('#bz-day'), v = sel.value || '1', out = '';
    for (var i = 1; i <= 30; i++) out += '<option value="' + i + '">' + Cal.DAY_CN[i - 1] + '</option>';
    sel.innerHTML = out;
    sel.value = v;
  }

  function collect() {
    if (state.mode === 'solar') {
      var dv = $('#bz-date').value;
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dv);
      if (!m) return { error: '请选择公历日期。' };
      var y = +m[1], mo = +m[2], d = +m[3];
      if (y < 1901 || y > 2099) return { error: '支持 1901–2099 年。' };
      return { year: y, month: mo, day: d, hour: state.hour };
    }
    var ly = parseInt($('#bz-lyear').value, 10);
    if (!(ly >= 1901 && ly <= 2099)) return { error: '农历年份支持 1901–2099。' };
    var mv = $('#bz-month').value, leap = /L$/.test(mv), lm = parseInt(mv, 10);
    var ld = parseInt($('#bz-day').value, 10);
    var solar = Cal.solarFromLunar(ly, lm, ld, leap);
    if (!solar) return { error: '这个农历日期不存在，换个日子试试。' };
    var check = Cal.lunarFromSolar(solar);
    if (check.month !== lm || check.day !== ld || !!check.leap !== leap) {
      return { error: '这个月没有「' + Cal.DAY_CN[ld - 1] + '」，请调整日期。' };
    }
    return { year: solar.getFullYear(), month: solar.getMonth() + 1, day: solar.getDate(), hour: state.hour };
  }

  function render() {
    var c0 = collect();
    var out = $('#bz-out');
    if (c0.error) { out.innerHTML = '<p class="bz-error">' + esc(c0.error) + '</p>'; return; }
    var c = B.chart({ year: c0.year, month: c0.month, day: c0.day, hour: c0.hour, gender: state.gender });
    var p = c.pillars;
    var order = [['year', '年柱'], ['month', '月柱'], ['day', '日柱'], ['hour', '时柱']];

    var html = '<div class="bz-head"><div class="bz-title">四柱 · ' + esc(c.solar) + '</div>' +
      '<div class="bz-sub">' + c.lunar.year + ' 年 ' + esc(c.lunar.monthCn) + esc(c.lunar.dayCn) +
      '（属' + esc(c.lunar.zodiac) + '）· ' + (state.gender === 'male' ? '男' : '女') + '命 · 月建以「' +
      esc(c.jie ? c.jie.name : '节气') + '」为界</div></div>';

    html += '<table class="bz-table"><thead><tr><th></th>' +
      order.map(function (o) { return '<th>' + o[1] + '</th>'; }).join('') + '</tr></thead><tbody>';

    html += '<tr><td class="bt-k">十神</td>' + order.map(function (o) {
      var pl = p[o[0]];
      return '<td class="bt-shi">' + esc(pl.ganShi || '') + '</td>';
    }).join('') + '</tr>';

    html += '<tr><td class="bt-k">天干</td>' + order.map(function (o) {
      var pl = p[o[0]];
      return '<td><div class="bt-gan ' + WX_CLASS[pl.ganWx] + '">' + esc(pl.gan) + '</div>' +
        '<div class="bt-wx">' + esc(pl.ganWx) + '</div></td>';
    }).join('') + '</tr>';

    html += '<tr><td class="bt-k">地支</td>' + order.map(function (o) {
      var pl = p[o[0]];
      return '<td><div class="bt-zhi ' + WX_CLASS[pl.zhiWx] + '">' + esc(pl.zhi) + '</div>' +
        '<div class="bt-wx">' + esc(pl.zhiWx) + '</div></td>';
    }).join('') + '</tr>';

    html += '<tr><td class="bt-k">藏干</td>' + order.map(function (o) {
      var pl = p[o[0]];
      return '<td><div class="bt-cang">' + pl.cang.map(function (x) {
        return '<span class="' + WX_CLASS[x.wx] + '">' + esc(x.gan) + '<i>' + esc(x.shi) + '</i></span>';
      }).join('') + '</div></td>';
    }).join('') + '</tr>';

    html += '<tr><td class="bt-k">纳音</td>' + order.map(function (o) {
      return '<td class="bt-nayin">' + esc(p[o[0]].nayin) + '</td>';
    }).join('') + '</tr>';
    html += '</tbody></table>';

    /* 五行分布 */
    html += '<div class="bz-wx"><h4>五行分布</h4><div class="wx-bars">';
    ['木', '火', '土', '金', '水'].forEach(function (w) {
      html += '<div class="wb"><span class="wb-k ' + WX_CLASS[w] + '">' + w + '</span>' +
        '<span class="wb-track"><i class="' + WX_CLASS[w] + '" style="width:' + Math.max(3, c.pct[w] * 2.4) + '%"></i></span>' +
        '<span class="wb-n">' + c.pct[w] + '%</span></div>';
    });
    html += '</div><p class="muted">统计含天干、地支藏干（按月令与中气加权），只是把八个字折算成比例，' +
      '并不代表五行「缺什么就补什么」——真正的取用要看节气深浅与整盘结构。</p></div>';

    /* 结论 */
    html += '<div class="bz-summary">' +
      '<div class="bs-item"><i>日主</i><b class="' + WX_CLASS[c.dayMasterWx] + '">' + esc(c.dayMaster) + '（' + esc(c.dayMasterWx) + '）</b></div>' +
      '<div class="bs-item"><i>强弱</i><b>' + esc(c.strength) + '</b><span>同类约占 ' + c.strengthRatio + '%</span></div>' +
      '<div class="bs-item"><i>空亡</i><b>' + esc(c.kongwang.join('')) + '</b><span>以日柱旬空取</span></div>' +
      '<div class="bs-item"><i>起运</i><b>' + c.startAge + ' 岁' + (c.restMonths ? ' ' + c.restMonths + ' 个月' : '') + '</b>' +
      '<span>' + (c.forward ? '阳年顺行' : '阴年逆行') + '</span></div>' +
      '</div>';

    html += '<p class="bz-read">日主为 <b>' + esc(c.dayMaster) + esc(c.dayMasterWx) + '</b>，' +
      (c.strength === '偏强' ? '同类偏旺，传统上喜「泄」与「克」——把力气用出去、接受约束，往往比一味加码更顺。'
        : c.strength === '偏弱' ? '同类偏轻，传统上喜「生」与「扶」——先把根基与支持系统做厚，再谈扩张。'
        : '同类与异类大致相当，属较平衡的结构，行运的影响会比原局更明显。') +
      '这几句只讲结构倾向，不是性格评语，更不是人生结论。</p>';

    /* 大运 */
    html += '<h4 class="bz-luck-title">大运（每步十年）</h4><div class="bz-luck">' +
      c.luck.map(function (l, i) {
        return '<div class="bl' + (i === 0 ? ' first' : '') + '">' +
          '<div class="bl-age">' + l.age + ' 岁</div>' +
          '<div class="bl-gz"><b class="' + WX_CLASS[l.ganWx] + '">' + esc(l.gan) + '</b>' +
          '<b class="' + WX_CLASS[l.zhiWx] + '">' + esc(l.zhi) + '</b></div>' +
          '<div class="bl-shi">' + esc(l.shi) + '</div>' +
          '<div class="bl-ny">' + esc(l.nayin) + '</div></div>';
      }).join('') + '</div>';

    html += '<p class="honest-note">' + esc(c.note) + ' 排盘结果为规则计算，不含吉凶断语；' +
      '同一个八字在现实中会走出完全不同的人生——时代、家庭、选择的分量，远大于命盘本身。' +
      '若想认真研究，建议读原典与正规命理著作，别把任何单一结论当成定论。</p>';

    out.innerHTML = html;
    $('#bz-caption').textContent = c.solar + ' · ' + c.pillars.day.gan + c.pillars.day.zhi + '日';
  }

  function init() {
    if (!$('#bz-out')) return;
    var today = new Date();
    $('#bz-date').value = (today.getFullYear() - 30) + '-01-01';
    $('#bz-lyear').value = String(today.getFullYear() - 30);
    buildLunarSelects(today.getFullYear() - 30);
    $('#bz-hour').innerHTML = SHICHEN.map(function (z, i) {
      return '<option value="' + i + '">' + z + '时（' + SHICHEN_HINT[i] + '）</option>';
    }).join('');
    $('#bz-hour').value = '6';

    $$('#bz-cal button').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('#bz-cal button').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        state.mode = b.dataset.cal;
        $('#bz-solar').hidden = state.mode !== 'solar';
        $('#bz-lunar').hidden = state.mode !== 'lunar';
      });
    });
    $$('#bz-gender button').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('#bz-gender button').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        state.gender = b.dataset.gender;
      });
    });
    $('#bz-hour').addEventListener('change', function () {
      var i = parseInt(this.value, 10);
      state.hour = i === 0 ? 0 : i * 2 - 1;
    });
    $('#bz-hour').value = '6';
    state.hour = 11;
    $('#bz-lyear').addEventListener('change', function () {
      var y = parseInt(this.value, 10);
      if (y >= 1901 && y <= 2099) buildLunarSelects(y);
    });
    $('#bz-submit').addEventListener('click', render);
    state.mode = 'solar';
    render();
  }

  g.YJBaziUI = { init: init, render: render };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : globalThis);
