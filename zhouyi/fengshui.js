/* 风水：八宅命卦、八方吉凶、流年九宫飞星。
   命卦与飞星都是可复算的规则，不含任何「断吉凶」的绝对化结论；
   房屋风水涉及实地形势，页面只做常识性建议。 */
(function (g) {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* 后天八卦方位（顺时针，自正北起） */
  var PALACES = [
    { gua: '坎', num: 1, dir: '正北', deg: '0°', wx: '水', person: '中男' },
    { gua: '艮', num: 8, dir: '东北', deg: '45°', wx: '土', person: '少男' },
    { gua: '震', num: 3, dir: '正东', deg: '90°', wx: '木', person: '长男' },
    { gua: '巽', num: 4, dir: '东南', deg: '135°', wx: '木', person: '长女' },
    { gua: '离', num: 9, dir: '正南', deg: '180°', wx: '火', person: '中女' },
    { gua: '坤', num: 2, dir: '西南', deg: '225°', wx: '土', person: '老母' },
    { gua: '兑', num: 7, dir: '正西', deg: '270°', wx: '金', person: '少女' },
    { gua: '乾', num: 6, dir: '西北', deg: '315°', wx: '金', person: '老父' }
  ];
  var GUA_NUM = { 坎: 1, 坤: 2, 震: 3, 巽: 4, 乾: 6, 兑: 7, 艮: 8, 离: 9 };

  /* 大游年歌：自本宅卦位起，按后天八卦顺时针的七宫依次为下列七星 */
  var YOU_NIAN = {
    乾: ['六煞', '天医', '五鬼', '祸害', '绝命', '延年', '生气'],
    坎: ['五鬼', '天医', '生气', '延年', '绝命', '祸害', '六煞'],
    艮: ['六煞', '绝命', '祸害', '生气', '延年', '天医', '五鬼'],
    震: ['延年', '生气', '祸害', '绝命', '五鬼', '天医', '六煞'],
    巽: ['天医', '五鬼', '六煞', '祸害', '生气', '绝命', '延年'],
    离: ['六煞', '五鬼', '绝命', '延年', '祸害', '生气', '天医'],
    坤: ['天医', '延年', '绝命', '生气', '祸害', '五鬼', '六煞'],
    兑: ['生气', '祸害', '延年', '绝命', '六煞', '五鬼', '天医']
  };
  var STAR = {
    生气: { luck: '大吉', wx: '木', tone: 'up', use: '宜主卧、书房、入户门、客厅主位——主人常待之处，取其生发之气。' },
    天医: { luck: '吉', wx: '土', tone: 'up', use: '宜卧室、老人房、餐桌。身体不适时，把休息的位置安在此方更合传统讲究。' },
    延年: { luck: '吉', wx: '金', tone: 'up', use: '宜卧室、客厅、夫妻房。主和合长久，也宜作为全家聚集之处。' },
    伏位: { luck: '小吉', wx: '木', tone: 'flat', use: '宜卧室、静室、书房。气场平稳，适合休息与专注，不宜过于喧闹。' },
    祸害: { luck: '小凶', wx: '土', tone: 'down', use: '宜储物间、走廊、卫生间。若作卧室，可用暖色、木器与常通风来调和。' },
    六煞: { luck: '凶', wx: '水', tone: 'down', use: '宜卫生间、洗衣区、储物。传统认为此方易生情绪起伏，宜静不宜动。' },
    五鬼: { luck: '凶', wx: '火', tone: 'down', use: '宜厨房、储物、设备间。不宜作卧床与书桌，避免久坐久卧。' },
    绝命: { luck: '大凶', wx: '金', tone: 'down', use: '宜卫生间、杂物间、封闭储柜。不可作卧室；保持整洁通透最为要紧。' }
  };

  /* ---------------- 命卦 ---------------- */
  /* 用「年数根」推算：男命逐年退一位、女命逐年进一位，跨 2000 年也不会错位。
     等价于常见的「男 (100-年后两位)%9、女 (年后两位-4)%9」，但后者在 2000 年整数位上会跳格。 */
  function mingGua(year, gender) {
    var root = String(year).split('').reduce(function (a, b) { return a + Number(b); }, 0);
    while (root > 9) root = String(root).split('').reduce(function (a, b) { return a + Number(b); }, 0);
    var n = gender === 'male' ? 11 - root : 4 + root;
    while (n > 9) n -= 9;
    while (n < 1) n += 9;
    var gua;
    if (n === 5) gua = gender === 'male' ? '坤' : '艮';
    else gua = { 1: '坎', 2: '坤', 3: '震', 4: '巽', 6: '乾', 7: '兑', 8: '艮', 9: '离' }[n];
    var group = ['坎', '震', '巽', '离'].indexOf(gua) !== -1 ? '东四命' : '西四命';
    return { gua: gua, num: GUA_NUM[gua], group: group,
             wx: (PALACES.filter(function (p) { return p.gua === gua; })[0] || {}).wx };
  }

  function bazhai(gua) {
    var order = ['坎', '艮', '震', '巽', '离', '坤', '兑', '乾'];
    var start = order.indexOf(gua);
    var list = [{ gua: gua, star: '伏位' }];
    for (var i = 1; i < 8; i++) {
      list.push({ gua: order[(start + i) % 8], star: YOU_NIAN[gua][i - 1] });
    }
    return list.map(function (x) {
      var p = PALACES.filter(function (q) { return q.gua === x.gua; })[0];
      var s = STAR[x.star];
      return { gua: x.gua, num: p.num, dir: p.dir, deg: p.deg, wx: p.wx, star: x.star,
               luck: s.luck, tone: s.tone, use: s.use, starWx: s.wx };
    });
  }

  /* ---------------- 流年九宫飞星 ---------------- */
  var FLY_ORDER = ['中', '乾', '兑', '艮', '离', '坎', '坤', '震', '巽'];
  var FLY_POS = { 中: '中宫', 乾: '西北', 兑: '正西', 艮: '东北', 离: '正南', 坎: '正北', 坤: '西南', 震: '正东', 巽: '东南' };
  var FLY_STAR = {
    1: { name: '一白贪狼', wx: '水', luck: '吉', key: '人缘 · 文昌 · 远行', tone: 'up',
         tip: '利求学、升迁与人际往来。宜作书房、常走动；忌堆杂物、光线昏暗。' },
    2: { name: '二黑巨门', wx: '土', luck: '凶', key: '病符 · 迟滞', tone: 'down',
         tip: '传统视为病符方。宜安静、通风、少放电器；若为卧室，多开窗、少潮湿。' },
    3: { name: '三碧禄存', wx: '木', luck: '小凶', key: '口舌 · 是非', tone: 'down',
         tip: '易起争执。此方少放扩音、金属摆件；宜用柔和色调，忌久坐争吵。' },
    4: { name: '四绿文曲', wx: '木', luck: '吉', key: '文昌 · 学业 · 考试', tone: 'up',
         tip: '利读书写作。宜书桌、绿植、明亮；考生尤宜在此方温书。' },
    5: { name: '五黄廉贞', wx: '土', luck: '大凶', key: '灾煞 · 动土宜避', tone: 'down',
         tip: '最忌在此方大兴土木。宜静、宜净，避免床位与常坐之位，动工前先避开。' },
    6: { name: '六白武曲', wx: '金', luck: '吉', key: '权柄 · 偏财 · 贵气', tone: 'up',
         tip: '利事业与领导之位。宜作办公、会客；金属摆件相宜，忌杂乱破旧。' },
    7: { name: '七赤破军', wx: '金', luck: '小凶', key: '口舌 · 破财', tone: 'down',
         tip: '易有是非与损耗。此方不宜放刀剑利器、镜子对床；宜收敛、忌张扬。' },
    8: { name: '八白左辅', wx: '土', luck: '大吉', key: '财帛 · 置业', tone: 'up',
         tip: '当运财星。宜作客厅、入户、收银；可置暖色、陶土器物以助其厚。' },
    9: { name: '九紫右弼', wx: '火', luck: '吉', key: '喜庆 · 姻缘 · 人缘', tone: 'up',
         tip: '主喜事与热闹。宜会客、聚餐、摆红品；忌在此方久置暗色与积水。' }
  };

  function flyYear(year) {
    var sum = String(year).split('').reduce(function (a, b) { return a + Number(b); }, 0);
    while (sum > 9) sum = String(sum).split('').reduce(function (a, b) { return a + Number(b); }, 0);
    var center = (11 - sum) % 9;
    if (center === 0) center = 9;
    return FLY_ORDER.map(function (pos, i) {
      var n = center - i;
      while (n < 1) n += 9;
      return { pos: pos, dir: FLY_POS[pos], star: n, info: FLY_STAR[n] };
    });
  }

  /* ---------------- 渲染 ---------------- */
  var GRID_POS = [
    { key: '巽', cell: 1 }, { key: '离', cell: 2 }, { key: '坤', cell: 3 },
    { key: '震', cell: 4 }, { key: '中', cell: 5 }, { key: '兑', cell: 6 },
    { key: '艮', cell: 7 }, { key: '坎', cell: 8 }, { key: '乾', cell: 9 }
  ];
  var NUM2GUA = { 1: '坎', 2: '坤', 3: '震', 4: '巽', 5: '中', 6: '乾', 7: '兑', 8: '艮', 9: '离' };

  function renderBazhai(gender, year) {
    var box = $('#fs-bazhai-out');
    if (!box) return;
    var mg = mingGua(year, gender);
    var cells = bazhai(mg.gua);
    var map = {};
    cells.forEach(function (c) { map[c.gua] = c; });
    var html = '<div class="fs-head">' +
      '<div class="fs-gua"><b>' + esc(mg.gua) + '</b><span>' + mg.num + '</span></div>' +
      '<div><div class="fs-title">' + (gender === 'male' ? '男' : '女') + '命 · ' + esc(mg.gua) + '卦 · ' + esc(mg.group) + '</div>' +
      '<p class="fs-sub">' + year + ' 年生，命卦五行属' + esc(mg.wx) + '。' +
      (mg.group === '东四命' ? '宜住坐东、东南、南、北之宅，门向亦以此四方为顺。' : '宜住坐西、西南、西北、东北之宅，门向亦以此四方为顺。') +
      '</p></div></div>';

    html += '<div class="fs-grid">';
    GRID_POS.forEach(function (p) {
      if (p.key === '中') {
        html += '<div class="fs-cell center"><b>中宫</b><span>' + esc(mg.gua) + '命</span></div>';
        return;
      }
      var c = map[p.key];
      html += '<div class="fs-cell ' + c.tone + '" data-gua="' + esc(p.key) + '">' +
        '<div class="fc-dir">' + esc(c.dir) + '</div>' +
        '<div class="fc-gua">' + esc(c.gua) + '宫</div>' +
        '<div class="fc-star">' + esc(c.star) + '</div>' +
        '<div class="fc-luck">' + esc(c.luck) + '</div></div>';
    });
    html += '</div>';

    var good = cells.filter(function (c) { return c.tone !== 'down'; });
    html += '<div class="fs-tips"><h4>吉方（生气 · 天医 · 延年 · 伏位）</h4><ul>';
    good.forEach(function (c) {
      html += '<li><b>' + esc(c.dir) + ' · ' + esc(c.star) + '</b>（' + esc(c.luck) + '）—— ' + esc(c.use) + '</li>';
    });
    html += '</ul><p class="honest-note">命卦由出生年与性别推算（' + year + ' 年' +
      (gender === 'male' ? '男' : '女') + ' → ' + esc(mg.gua) + '卦）。八宅法只是一种传统框架，' +
      '实际居住更该看采光、通风、动线与家人习惯；老人小孩的房间尤其别为了「方位」牺牲舒适。</p></div>';
    box.innerHTML = html;

    box.querySelectorAll('.fs-cell[data-gua]').forEach(function (el) {
      el.addEventListener('click', function () {
        var c = map[el.dataset.gua];
        var d = $('#fs-detail');
        d.hidden = false;
        d.innerHTML = '<b>' + esc(c.dir) + ' · ' + esc(c.gua) + '宫 · ' + esc(c.star) + '</b>' +
          '<span class="tag ' + (c.tone === 'down' ? 'steady' : c.tone) + '">' + esc(c.luck) + '</span>' +
          '<p>' + esc(c.use) + '</p>' +
          '<p class="muted">此方五行属' + esc(c.wx) + '，' + esc(c.star) + '星属' + esc(c.starWx) + '。</p>';
      });
    });
  }

  function renderFly(year) {
    var box = $('#fs-fly-out');
    if (!box) return;
    var cells = flyYear(year);
    var map = {};
    cells.forEach(function (c) { map[c.pos] = c; });
    var center = map['中'];
    var html = '<p class="fs-sub">' + year + ' 年 · ' + esc(center.info.name) + '入中宫。' +
      '九星每年按洛书轨迹飞布，各方的吉凶随之轮转——这也是同一间屋子年年说法不同的原因。</p>';
    html += '<div class="fs-grid fly">';
    ['巽', '离', '坤', '震', '中', '兑', '艮', '坎', '乾'].forEach(function (pos) {
      var c = map[pos];
      var cls = pos === '中' ? 'center' : c.info.tone;
      html += '<div class="fs-cell ' + cls + '">' +
        '<div class="fc-dir">' + (pos === '中' ? '中宫' : esc(c.dir)) + '</div>' +
        '<div class="fc-gua">' + esc(c.info.name.split(' ')[0]) + '</div>' +
        '<div class="fc-star">' + esc(c.info.key) + '</div>' +
        '<div class="fc-luck">' + esc(c.info.luck) + '</div></div>';
    });
    html += '</div><div class="fs-tips"><h4>今年值得留意的三方</h4><ul>';
    cells.filter(function (c) { return c.star === 8 || c.star === 9 || c.star === 5; }).forEach(function (c) {
      html += '<li><b>' + esc(c.dir) + ' · ' + esc(c.info.name) + '</b> —— ' + esc(c.info.tip) + '</li>';
    });
    html += '</ul><p class="honest-note">飞星是时间维度的推演，与房屋本身的坐向、形峦无关；' +
      '真要动工装修，先看承重、水电与安全规范，这些比方位重要得多。</p></div>';
    box.innerHTML = html;
  }

  /* ---------------- 初始化 ---------------- */
  function init() {
    var genderBtns = $$('#fs-gender button');
    var yearInput = $('#fs-year');
    var state = { gender: 'male', year: 1990 };
    function draw() { renderBazhai(state.gender, state.year); }
    genderBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        genderBtns.forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        state.gender = b.dataset.gender;
        draw();
      });
    });
    if (yearInput) {
      yearInput.addEventListener('change', function () {
        var v = parseInt(yearInput.value, 10);
        if (v >= 1900 && v <= 2099) { state.year = v; draw(); }
      });
    }
    var flySel = $('#fs-fly-year');
    if (flySel) {
      var nowY = new Date().getFullYear(), opts = '';
      for (var i = nowY - 3; i <= nowY + 6; i++) opts += '<option value="' + i + '">' + i + ' 年</option>';
      flySel.innerHTML = opts;
      flySel.value = String(nowY);
      flySel.addEventListener('change', function () { renderFly(parseInt(flySel.value, 10)); });
    }
    draw();
    renderFly(new Date().getFullYear());
  }

  g.YJFengShui = { mingGua: mingGua, bazhai: bazhai, flyYear: flyYear, FLY_STAR: FLY_STAR, STAR: STAR, init: init };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : globalThis);
