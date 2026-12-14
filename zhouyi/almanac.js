/* 黄历 + 每日运势。
   黄历全部字段来自 calendar.js 的规则计算（农历、干支、建除、黄黑道、冲煞、胎神、时辰）；
   运势只做「当日地支与本命生肖」的合冲关系和固定模板组合，属娱乐向，不预测具体事件。 */
(function (g) {
  'use strict';
  var Cal = g.YJCal;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseYmd(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return isNaN(d.getTime()) ? null : d;
  }

  /* ================= 黄历 ================= */
  function renderAlmanac(date) {
    var a = Cal.almanac(date);
    var L = a.lunar;
    var t = a.terms.today;
    var nx = a.terms.next;

    var html = '<div class="alm-hero">' +
      '<div class="alm-day"><b>' + date.getDate() + '</b>' +
      '<span>' + (date.getMonth() + 1) + ' 月 · 周' + a.weekday + '</span></div>' +
      '<div class="alm-lunar">' +
      '<div class="al-lunar">农历 ' + esc(L.yearCn) + '年 ' + esc(L.monthCn) + esc(L.dayCn) + '</div>' +
      '<div class="al-gz"><span>' + esc(a.ganzhi.year) + '年</span><span>' + esc(a.ganzhi.month) + '月</span>' +
      '<span class="hl">' + esc(a.ganzhi.day) + '日</span><span>属' + esc(L.zodiac) + '</span></div>' +
      '<div class="al-tags">' +
      '<span class="tag ' + (a.god.huangdao ? 'up' : 'steady') + '">' + esc(a.god.name) + ' · ' + (a.god.huangdao ? '黄道日' : '黑道日') + '</span>' +
      '<span class="tag flat">建除 · ' + esc(a.officer) + '日</span>' +
      '<span class="tag flat">煞' + esc(a.chong.sha) + '</span>' +
      (t ? '<span class="tag up">今日 ' + esc(t.name) + '</span>' : '') +
      '</div>' +
      (t ? '<p class="al-term">' + esc(t.name) + '：' + esc(t.note || '') + '</p>'
         : (nx ? '<p class="al-term">下一个节气 ' + esc(nx.term.name) + '，还有 ' + nx.days + ' 天。</p>' : '')) +
      '</div></div>';

    html += '<div class="alm-yiji">' +
      '<div class="yiji yi"><h4>宜</h4><div class="yiji-tags">' +
      a.yi.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div></div>' +
      '<div class="yiji ji"><h4>忌</h4><div class="yiji-tags">' +
      a.ji.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div></div>' +
      '</div>';

    var cells = [
      ['值神', a.god.name + '（' + (a.god.huangdao ? '黄道' : '黑道') + '）', a.god.mean],
      ['建除', a.officer + '日', a.officerMean],
      ['冲煞', a.chong.text, '当日地支与「' + a.chong.zodiac + '」相冲，属' + a.chong.zodiac + '者宜少动大事。'],
      ['胎神', a.fetal, '传统说法中胎神所在方位，孕妇家中动土、挪床可略作回避。'],
      ['彭祖百忌', a.peng.join('，'), '彭祖百忌以日干、日支取象，属旧时行事提醒。'],
      ['廿八宿', a.star28, '二十八宿轮流值日，古人以此参看宜忌。'],
      ['今日五行', a.dayWx, '日干属' + a.dayWx[0] + '、日支属' + a.dayWx[1] + '。'],
      ['节气月建', a.ganzhi.month + '月（' + (a.jie ? a.jie.name + '后' : '') + '）', '八字与黄历的月份以节气为界，不以初一为界。']
    ];
    html += '<div class="alm-meta">' + cells.map(function (c) {
      return '<div class="am-item"><div class="am-k">' + esc(c[0]) + '</div>' +
        '<div class="am-v">' + esc(c[1]) + '</div>' +
        '<div class="am-n">' + esc(c[2]) + '</div></div>';
    }).join('') + '</div>';

    html += '<div class="alm-lucky"><b>吉神方位</b>' + a.lucky.map(function (x) {
      return '<span><i>' + esc(x.name) + '</i>' + esc(x.dir) + '</span>';
    }).join('') + '</div>';

    html += '<h4 class="alm-hours-title">十二时辰吉凶</h4><div class="alm-hours">' +
      a.hours.map(function (h) {
        return '<div class="ah ' + (h.luck === '吉' ? 'good' : 'bad') + '">' +
          '<b>' + esc(h.name) + '</b><span>' + esc(h.range) + '</span>' +
          '<em>' + esc(h.god) + ' · ' + esc(h.luck) + '</em></div>';
      }).join('') + '</div>';

    html += '<p class="honest-note">宜忌以「建除十二神」为纲，参照黄黑道与冲煞整理，属通书里的常见说法；' +
      '不同通书流派各有取舍，遇到分歧以自家习惯与实际情况为准。真正要紧的事——就医、签约、出行安全——' +
      '请按专业意见与实际条件安排，不必为一行小字改计划。</p>';

    $('#alm-body').innerHTML = html;
    var input = $('#alm-date');
    if (input) input.value = ymd(date);
    $('#alm-caption').textContent = ymd(date) + ' · 周' + a.weekday;
  }

  /* ================= 每日运势 ================= */
  var LIUHE = { 子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯', 辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午' };
  var SANHE = [['申', '子', '辰'], ['亥', '卯', '未'], ['寅', '午', '戌'], ['巳', '酉', '丑']];
  var LIUHAI = { 子: '未', 未: '子', 丑: '午', 午: '丑', 寅: '巳', 巳: '寅', 卯: '辰', 辰: '卯', 申: '亥', 亥: '申', 酉: '戌', 戌: '酉' };
  var ZIXING = ['辰', '午', '酉', '亥'];

  var ZODIAC_WX = { 鼠: '水', 牛: '土', 虎: '木', 兔: '木', 龙: '土', 蛇: '火', 马: '火', 羊: '土', 猴: '金', 鸡: '金', 狗: '土', 猪: '水' };
  var WX_COLOR = {
    木: ['青', '碧', '松绿'], 火: ['赤', '绛', '暖橙'], 土: ['米黄', '赭石', '驼'],
    金: ['素白', '银灰', '香槟'], 水: ['藏青', '墨蓝', '鸦青']
  };
  var WX_DIR = { 木: '正东', 火: '正南', 土: '中宫 / 西南', 金: '正西', 水: '正北' };

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul ? Math.imul(h, 16777619) : (h * 16777619) | 0;
    }
    return Math.abs(h);
  }

  function relationOf(dayZhi, zodiac) {
    var z = Cal.ZHI[Cal.ZODIAC.indexOf(zodiac)];
    if (z === dayZhi) return { key: 'tong', score: 4, text: '今日与你的生肖同支，气场相叠，容易「照见自己」——情绪起伏会比平时明显一些。' };
    if (LIUHE[dayZhi] === z) return { key: 'he', score: 16, text: '今日地支与你六合，是容易被搭把手的一天，开口求助往往有人接。' };
    if (SANHE.some(function (t) { return t.indexOf(dayZhi) !== -1 && t.indexOf(z) !== -1; })) {
      return { key: 'sanhe', score: 11, text: '今日与你三合，做事容易成组、成势，适合把需要配合的事往前推。' };
    }
    if (Cal.ZHI[(Cal.ZHI.indexOf(dayZhi) + 6) % 12] === z) {
      return { key: 'chong', score: -18, text: '今日地支与你相冲，节奏容易被外力打断：行程留余量，话到嘴边先停半拍。' };
    }
    if (LIUHAI[dayZhi] === z) return { key: 'hai', score: -9, text: '今日与你相害，容易在细节上被误解，重要的事尽量落到文字。' };
    if (ZIXING.indexOf(dayZhi) !== -1 && z === dayZhi) return { key: 'xing', score: -6, text: '今日与你自刑，容易和自己较劲，别把标准定得太苛。' };
    if ((dayZhi === '寅' && z === '巳') || (dayZhi === '巳' && z === '寅') ||
        (dayZhi === '巳' && z === '申') || (dayZhi === '申' && z === '巳') ||
        (dayZhi === '申' && z === '寅') || (dayZhi === '寅' && z === '申')) {
      return { key: 'xing', score: -7, text: '今日与你相刑，容易因小事起摩擦，退一步反而快。' };
    }
    return { key: 'ping', score: 0, text: '今日与你无刑无冲，是个可以按自己节奏走的平常日。' };
  }

  var TIERS = [
    { min: 78, name: '顺', stars: 5 },
    { min: 62, name: '平顺', stars: 4 },
    { min: 48, name: '守', stars: 3 },
    { min: 0, name: '缓', stars: 2 }
  ];
  var FIELD_TEXT = {
    事业: {
      顺: ['推进中的事有人点头，趁势把下一步定下来。', '适合主动争取：把想法讲清楚，比等安排更有效。', '合作方容易松动，把关键条款谈在明处。'],
      平顺: ['按部就班最稳，先把手上这件事收尾。', '适合整理与复盘，把流程写成能复用的样子。', '不必抢功，把该做的做扎实，自然有人看见。'],
      守: ['别急着拍板，多问一句常能少走一步弯路。', '把今天当成准备日：材料齐了，机会来时接得住。', '遇到分歧先听完，不必急着证明自己。'],
      缓: ['少揽事、少表态，把力气留给真正要紧的那一件。', '容易在沟通上卡壳，重要的话留到明天说。', '与其推进，不如检查一遍已经做完的部分。']
    },
    财运: {
      顺: ['适合把拖欠的账目理清，进出都记一笔。', '有小额进项的机会，见好就收比追高稳。', '谈钱不伤感情，前提是把话说在前面。'],
      平顺: ['收支平稳，适合做下个月的计划表。', '把固定开支过一遍，砍掉不再用的订阅。', '可以买那件想了很久的东西，但别为情绪买单。'],
      守: ['大额支出往后放几天，冲动会自己降温。', '别替人担保、别碰不熟悉的项目。', '先留出应急的余量，再谈其他安排。'],
      缓: ['今天不适合做钱的决定，合同条款逐字看。', '留意小额重复扣费，账单值得核对一遍。', '守住本金就是赢，别被「机会难得」推着走。']
    },
    感情: {
      顺: ['适合把心里的话说出口，语气放软就很好。', '相处轻松，安排一点不赶时间的小事。', '旧关系里有暖意，主动问候一句不会错。'],
      平顺: ['平常心相处，不必非要一个答案。', '多听少评，对方的情绪先接住再说。', '一起做顿饭、走段路，比讲道理有用。'],
      守: ['容易想多，别把猜测当事实去质问。', '给彼此一点空间，比追问更靠近。', '把期待说清楚，别让对方猜。'],
      缓: ['今天火气容易上头，先离开现场十分钟。', '重要的话改天再谈，别在情绪里定结论。', '若在纠结，先照顾好自己，答案会浮出来。']
    },
    健康: {
      顺: ['状态不错，适合把运动排进日程。', '睡得好是今天的底气，早点收手机。', '胃口平稳，吃得清淡些更舒服。'],
      平顺: ['久坐之后起来走走，肩颈会感谢你。', '多喝水、少熬夜，是最划算的保养。', '按平时的节奏就好，别突然加量。'],
      守: ['容易疲惫，把不必要的事推掉一件。', '注意保暖与饮食规律，别空腹喝咖啡。', '情绪会落在身体上，找个人说说话。'],
      缓: ['今天以休息为主，别硬撑。', '身体有信号就去看医生，不要拖。', '少熬夜、少饮酒，给身体一个缓冲。']
    }
  };

  function fieldScore(base, seed, i) {
    var v = base + ((seed >> (i * 3)) % 17) - 8;
    return Math.max(20, Math.min(98, v));
  }
  function tierOf(score) {
    for (var i = 0; i < TIERS.length; i++) if (score >= TIERS[i].min) return TIERS[i];
    return TIERS[TIERS.length - 1];
  }

  function renderLuck(date, zodiac) {
    var a = Cal.almanac(date);
    var rel = relationOf(Cal.ZHI[a.ganzhi.dayZhi], zodiac);
    var seed = hash(ymd(date) + zodiac);
    var base = Math.max(30, Math.min(92, 62 + rel.score));
    var fields = ['事业', '财运', '感情', '健康'];
    var scores = fields.map(function (f, i) { return fieldScore(base, seed, i); });
    var total = Math.round(scores.reduce(function (x, y) { return x + y; }, 0) / 4);
    var tier = tierOf(total);
    var wx = ZODIAC_WX[zodiac];
    var colors = WX_COLOR[wx];
    var color = colors[seed % colors.length];
    var num = (seed % 9) + 1;
    var dir = WX_DIR[wx];

    var html = '<div class="luck-head">' +
      '<div class="luck-zodiac"><b>' + esc(zodiac) + '</b><span>' + esc(a.ganzhi.day) + '日</span></div>' +
      '<div class="luck-sum"><div class="lt-title">' + esc(tier.name) + ' · 综合 ' + total + ' 分</div>' +
      '<div class="stars">' + '★★★★★'.slice(0, tier.stars) + '<i>' + '★★★★★'.slice(0, 5 - tier.stars) + '</i></div>' +
      '<p>' + esc(rel.text) + '</p></div></div>';

    html += '<div class="luck-bars">' + fields.map(function (f, i) {
      var s = scores[i];
      return '<div class="lb"><span class="lb-name">' + f + '</span>' +
        '<span class="lb-track"><i style="width:' + s + '%"></i></span>' +
        '<span class="lb-num">' + s + '</span>' +
        '<span class="lb-txt">' + esc(FIELD_TEXT[f][tierOf(s).name][seed % 3]) + '</span></div>';
    }).join('') + '</div>';

    html += '<div class="luck-meta">' +
      '<span><i>幸运色</i>' + esc(color) + '</span>' +
      '<span><i>幸运数</i>' + num + '</span>' +
      '<span><i>得力方位</i>' + esc(dir) + '</span>' +
      '<span><i>生肖五行</i>' + esc(wx) + '</span>' +
      '</div>';

    html += '<p class="luck-tip">' + esc(tipOf(tier.name, seed)) + '</p>';
    html += '<p class="honest-note">生肖运势按「当日地支 × 本命地支」的合冲关系生成，各生肖之间确有差别；' +
      '但同一生肖在同一天有几十万人，运势当然不会真的相同——把它当成一句出门前的提醒就好。</p>';
    $('#luck-body').innerHTML = html;
  }
  function tipOf(tier, seed) {
    var banks = {
      顺: ['今天适合把想做的事往前推一步，别只停在计划里。', '顺的时候更要记得给人留余地，好运会跟着来。', '机会来了就接住，接住之后记得落地。'],
      平顺: ['平稳的一天，把该做的做完，就是很好的成绩。', '不必刻意求变，把手上的事做细一点。', '留一点空档给自己，比排满更有效率。'],
      守: ['少说多看，今天的信息比行动更值钱。', '把节奏放慢半拍，重要的决定留到明天。', '守住自己的分寸，别被别人的急推着走。'],
      缓: ['今天适合修整：早点睡，比什么都补。', '遇到不顺先停一停，情绪会过去，事还在。', '给自己留个缓冲，别硬扛。']
    };
    var arr = banks[tier] || banks['平顺'];
    return arr[seed % arr.length];
  }

  /* ================= 初始化 ================= */
  var state = { date: new Date(), zodiac: '鼠' };

  function initAlmanac() {
    var input = $('#alm-date');
    if (!input) return;
    input.value = ymd(state.date);
    input.addEventListener('change', function () {
      var d = parseYmd(input.value);
      if (d && Cal.supported(d)) { state.date = d; renderAlmanac(d); renderLuck(d, state.zodiac); }
      else if (d) { input.value = ymd(state.date); }
    });
    $('#alm-prev').addEventListener('click', function () { shift(-1); });
    $('#alm-next').addEventListener('click', function () { shift(1); });
    $('#alm-today').addEventListener('click', function () { shift(0); });
    function shift(n) {
      var d = new Date(state.date);
      d.setDate(d.getDate() + n);
      if (n === 0) d = new Date();
      if (!Cal.supported(d)) return;
      state.date = d;
      renderAlmanac(d);
      renderLuck(d, state.zodiac);
      if (n === 0) { state.date = new Date(); }
    }
    renderAlmanac(state.date);
  }

  function initLuck() {
    var box = $('#luck-chips');
    if (!box) return;
    box.innerHTML = Cal.ZODIAC.map(function (z, i) {
      return '<button class="chip' + (i === 0 ? ' active' : '') + '" data-z="' + z + '">' + z + '</button>';
    }).join('');
    box.addEventListener('click', function (e) {
      var b = e.target.closest('.chip');
      if (!b) return;
      $$('#luck-chips .chip').forEach(function (x) { x.classList.remove('active'); });
      b.classList.add('active');
      state.zodiac = b.dataset.z;
      renderLuck(state.date, state.zodiac);
    });
    renderLuck(state.date, state.zodiac);
  }

  g.YJAlmanac = { renderAlmanac: renderAlmanac, renderLuck: renderLuck, relationOf: relationOf, init: function () { initAlmanac(); initLuck(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', g.YJAlmanac.init);
  else g.YJAlmanac.init();
})(typeof window !== 'undefined' ? window : globalThis);
