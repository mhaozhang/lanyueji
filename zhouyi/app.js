/* 易 · 一卦 —— 交互与解读
   解读只用 YJ_DATA 里的卦辞要义 / 核心含义，不编造经文；语气遵循
   yijing-divination skill 的 tone-guide（温暖、向上、不吓人、含护栏）。 */
(function () {
  'use strict';
  var D = window.YJ_DATA, YJ = window.YJ;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------------- 语料 ---------------- */
  var DIRECTIONS = {
    general: { label: '综合运势', focus: '大势通塞与近期最值得投入的一件事', lens: '把注意力收回到近期最要紧的一件事上' },
    career:  { label: '事业', focus: '进退时机、贵人助力与上下关系', lens: '落到工作上，先看该进还是该深耕，再看该找谁商量' },
    love:    { label: '感情', focus: '感应与沟通、节奏快慢、彼此位置', lens: '落到相处上，重点看沟通方式与推进的节奏' },
    wealth:  { label: '财运', focus: '蓄积与流动、时机与合作', lens: '落到钱财往来上，看的是节奏与量入为出，不是具体买卖' },
    study:   { label: '学业', focus: '积累与开窍、专注与临场', lens: '落到学习上，看方法与节奏，也看劳逸结合' },
    travel:  { label: '出行', focus: '动静之宜、方向与旅途状态', lens: '落到出行上，看时机、备选方案与路上的分寸' }
  };

  var KEY_HINT = {
    '晋': '有上升之象，适宜主动往前一步', '升': '积小成大，稳步向上就好', '渐': '宜循序渐进，不抢节拍',
    '乾': '格局可以放大，但别失了踏实', '坤': '先把承载的底盘做厚', '遁': '知进也知退，退一步是留余地',
    '艮': '适时而止，停下来也是一种动作', '蹇': '路难走时先练内功', '旅': '在外行事，柔顺谨慎最稳',
    '涣': '有松动之象，适合把局面打开', '解': '困局正在松开', '咸': '重在彼此感应，先有真诚再有回应',
    '恒': '贵在长久持守，不在一时热烈', '家人': '各安其位，分寸清楚才和顺', '中孚': '以诚相待，话说实在最有力',
    '睽': '异中求同，先找共同点', '革': '到了该调整更新的时候', '归妹': '不急一时，把节奏放缓',
    '大有': '收获可期，也记得分享', '丰': '盛时思变，别只顾眼前亮', '益': '宜乘势而进，也宜施惠于人',
    '小畜': '小步积累，密云未雨不必急', '大畜': '厚积薄发，功夫下在看不见处', '损': '先予后取，短期让一步不算亏',
    '困': '守正待时，沉淀会变成底气', '节': '节制适度，留好余量', '蒙': '正是启蒙问学的时候',
    '需': '耐心等待，时候没到不必硬推', '颐': '记得劳逸结合、慎言节食', '泰': '天地交泰，通达而和谐',
    '否': '闭塞是转机的前奏', '复': '一阳来复，转机已经冒头', '既济': '大功已成，慎防终乱',
    '未济': '事未竟成，慎终如始', '谦': '谦虚受益，姿态放低路更宽', '豫': '顺时而动，别错过好节奏',
    '屯': '初生艰难，先积蓄再图远', '鼎': '稳中求成，把新局立稳', '同人': '志同道合者最可倚重',
    '比': '择善而从，亲近可靠的人', '讼': '宜和解，把约定落在明处', '随': '随顺时势，也要择善而随',
    '无妄': '顺其自然，守住真实不妄动', '明夷': '暂敛锋芒，是为更亮眼地登场', '剥': '旧的褪去，正是新生的开始',
    '坎': '一步一个脚印，以诚可以渡险', '大壮': '气势正盛，非礼弗履', '萃': '人心聚合，适合把人聚起来',
    '井': '修德不辍，源头才不会枯', '震': '有惊无险，警醒反而是福', '巽': '谦逊顺入，慢慢渗透',
    '兑': '以诚相交，和乐自来', '夬': '该决断时别犹豫', '姤': '不期而遇，防微杜渐',
    '临': '居安思危，趁势把事盯紧', '观': '先观察审视，再下判断', '噬嗑': '去除障碍，宜明快决断',
    '贲': '文饰之外，别丢了本色', '大过': '负担偏重，宜果断减轻', '离': '光明依附，守持中正',
    '遯': '退避以保全，进止有时', '小过': '宜下不宜上，低调些更顺'
  };

  var SOFTEN = {
    12: '否极泰来——闭塞是转机的前奏，眼下养精蓄锐，静待窗口打开',
    23: '剥尽则复——旧的褪去正是新生的开始，顺势收拢、轻装以待',
    29: '险中有孚——心怀诚信便能渡险，一步一个脚印，柳暗花明',
    36: '韬光养晦——暂敛锋芒不是退缩，是为更亮眼的登场做准备',
    39: '反身修德——路难行时练内功，功夫到了，路自然平',
    47: '困而不失其所亨——守正待时，眼下的沉淀都是日后的底气',
    54: '不急一时——好事多磨，把节奏放缓，水到方能渠成',
    6:  '宜和解不宜争——把约定落在明处，自然百事无忧',
    44: '防微杜渐——多留意合作细节，把小事理顺就无大碍'
  };

  var BLESSING = {
    1: '天行健，愿你不失向上的那股劲', 2: '厚德载物，愿你稳稳承接住好事',
    11: '三阳开泰，好事将至', 12: '否极泰来，愿你的耐心等来窗口',
    14: '大有丰盈，愿收获配得上付出', 24: '一阳来复，万象更新',
    26: '厚积薄发，愿你下的功夫都算数', 35: '步步向上，愿你走得光明磊落',
    50: '鼎运昌隆，稳中求成', 53: '循序渐进，愿好事先后来到',
    63: '既济功成，愿你慎终如始', 64: '慎终如始，愿最后一程也走得漂亮',
    15: '谦受益，愿姿态放低处自有宽路', 42: '乘势而进，愿你也被善意托一把',
    58: '以诚相交，愿和乐常伴左右', 8: '择善而从，愿身边都是可靠的人'
  };
  var BLESS_GENERIC = {
    up: '愿你乘着这股顺势，把想做的事稳稳向前推一寸',
    flat: '愿你不急不躁，把眼前这一段路走踏实',
    steady: '愿你蓄得住力，也等得到风来'
  };
  var DECLARATIONS = [
    '小小卦象，仅供娱乐与传统文化体验，不作任何决策依据。真正的好运，藏在你接下来的每一步行动里。',
    '以上解读来自《周易》的古老智慧，请当作一次有趣的文化漫游——路怎么走，方向盘始终在你手中。',
    '占卜娱乐，智慧参考。自天佑之，吉无不利——自助者，天助之。'
  ];

  var CHANGE_RULES = [
    '无变爻：以本卦卦辞为主，卦象稳定，重点看当下局面。',
    '一个变爻：传统上主看该变爻爻辞，参本卦卦辞，是最清晰的指引。',
    '两个变爻：主看位置靠上的变爻爻辞，靠下者为辅，两爻形成主次。',
    '三个变爻：以本卦卦辞为主、变卦卦辞为辅，变化较多时回归整体判断。',
    '四个变爻：主看变卦中两个不变的爻（下爻优先），不变的反而关键。',
    '五个变爻：主看变卦中唯一不变的爻，那是核心指引。',
    '六个变爻：以变卦卦辞为主；乾卦全变用「用九」，坤卦全变用「用六」。'
  ];

  var ADVICE = {
    general: {
      up: [
        '今天挑一件最想推进的事，只做它的第一步，做完就记下来',
        '把最近让你犹豫的一件小事定下来，别让它继续占着心思',
        '主动和一位许久没联系、但让你安心的人说句话',
        '给接下来一周留一段空白时间，用来复盘而不是赶进度',
        '把已经见效的做法写下来，变成以后能复用的小习惯'
      ],
      steady: [
        '先把节奏放缓半拍，把关键约定落在书面上',
        '整理一下手头待办，只保留三件真正要紧的',
        '给自己留一点余量：时间、精力、预算都别卡到满',
        '遇到拿不准的事，先睡一觉再决定',
        '把注意力从结果挪到过程，先做好今天能做的那一小步'
      ]
    },
    career: {
      up: [
        '把想推进的事拆成两三步，先完成最容易落地的那一步',
        '主动找一位走过这段路的前辈聊聊，一句提醒常省半年功夫',
        '把已验证的做法固定成流程，稳住基本盘再谈扩张',
        '在周会上把你的想法讲清楚一次，让该知道的人知道',
        '趁势把手上悬着的合作确认下来，别只停在口头'
      ],
      steady: [
        '这段更适合深耕而非换赛道，把功夫用在看得见的地方',
        '给合作方留足确认时间，别急着催结果',
        '把职责与交付标准写成文字，减少后面的来回扯皮',
        '先补上最薄弱的一环，比同时开三件新事更划算',
        '遇到分歧先听完整对方的话，把约定落在明处'
      ]
    },
    love: {
      up: [
        '把想说却一直没说的话，用最平常的语气说一次',
        '约一个不赶时间的相处，把手机放远一点',
        '具体地说出你感谢对方的那一件小事，比笼统的表白更暖',
        '一起做一件需要配合的小事，默契是在配合里长出来的',
        '把节奏交给两个人共同决定，别一个人替对方安排'
      ],
      steady: [
        '先给彼此一点空间，把情绪放平了再谈要紧的事',
        '多用「我感觉到」开头，少用「你总是」开头',
        '把期待说清楚，别让对方猜',
        '暂时不急着要答案，先把相处的质量照顾好',
        '遇到分歧先复述一次对方的意思，确认没听偏'
      ]
    },
    wealth: {
      up: [
        '把近三个月的进出记一遍，看看钱实际花在了哪里',
        '先留好应急的余量，再谈其余安排',
        '把一笔拖了很久的小账结清，心里会轻很多',
        '合作之前把分工与分账写清楚，情分才走得长',
        '为下一个季度的固定开支做一张简单的表'
      ],
      steady: [
        '这段时间以稳为主，量入为出比追机会更要紧',
        '把大额决定往后放一放，先看清合同条款',
        '减少冲动型支出，给每笔计划外花费设一个冷静期',
        '留好余量，不做超出承受范围的安排',
        '涉及资金的具体安排，请咨询持牌专业机构'
      ]
    },
    study: {
      up: [
        '把最难的那一章拆成两节，今天只啃一节',
        '用一次自测代替反复翻书，先找出真正不会的地方',
        '把错题按原因归类，比多刷十道题更有用',
        '给自己定一个能完成的小时段，专注完就休息',
        '把学到的讲给别人听一遍，讲得清才是真懂'
      ],
      steady: [
        '先把基础补牢，进度慢一点没有关系',
        '把复习拆成小块，中间留足休息，别硬熬',
        '临场先稳住节奏，会做的题先做稳',
        '把「还差很多」换成「今天弄懂这一个点」',
        '睡够再上考场，状态也是实力的一部分'
      ]
    },
    travel: {
      up: [
        '把行程里最要紧的两件事定下来，其余留白',
        '出发前把证件、交通、住宿各确认一遍',
        '给路上留一个备选方案，从容最出好状态',
        '提前查一下目的地的天气与当地习惯',
        '把重要物品分开放，少一点手忙脚乱'
      ],
      steady: [
        '不急着定日子，把时间往后错开一点更从容',
        '行程别排太满，留半天机动',
        '出发前再核对一次交通与天气，缓行也是行',
        '把备选路线写好，遇到变化不至于慌',
        '随身留点余量，路上舒服比赶点重要'
      ]
    }
  };

  var SENSITIVE = [
    { re: /(生病|疾病|病|癌|手术|住院|体检|健康|怀孕|备孕|生育|不孕|不孕不育|身体|康复)/,
      guide: '身体的事，请一定以医生的专业判断为准，及时就医复查最踏实。' },
    { re: /(官司|诉讼|起诉|法院|律师|仲裁|维权|离婚|纠纷|坐牢)/,
      guide: '法律的事，请咨询执业律师，把材料交给专业人士看最稳妥。' },
    { re: /(投资|股票|基金|理财|收益率|买币|炒|赚多少|会不会亏|加杠杆|房贷|买卖)/,
      guide: '资金安排请咨询持牌专业机构，卦象不构成任何投资建议。' },
    { re: /(生死|寿命|活多久|去世|临终|自杀|死亡)/,
      guide: '这件事分量太重，卦象不适合替它下任何断语。如果有心事，很值得找信任的人或专业心理咨询师好好聊聊。' }
  ];

  /* ---------------- 解读工具 ---------------- */
  function toneOf(t) {
    if (/(不顺|险阻|困顿|压力大|宜退守|宜藏|宜止守|宜守|宜谨慎|宜和|先乱|先难|不利|宜决|宜低调|宜节制|防终乱|宜待时)/.test(t)) return 'steady';
    if (/(大吉|吉|转机|后成|后益|渐吉|宜进|利姻缘)/.test(t)) return 'up';
    return 'flat';
  }
  function toneTag(tone, text) {
    return '<span class="tag ' + tone + '">' + esc(text) + '</span>';
  }
  function hintFor(hex) {
    var keys = Object.keys(KEY_HINT);
    for (var i = 0; i < keys.length; i++) {
      if (hex.name.indexOf(keys[i].trim()) !== -1 && KEY_HINT[keys[i]]) return KEY_HINT[keys[i]];
    }
    return null;
  }
  function blessingFor(hex, tone) {
    return BLESSING[hex.number] || BLESS_GENERIC[tone];
  }
  function adviceFor(dir, tone, seed) {
    var bank = ADVICE[dir][tone === 'up' ? 'up' : 'steady'];
    var out = [];
    for (var i = 0; i < 3; i++) out.push(bank[(seed + i) % bank.length]);
    return out;
  }
  function trendText(tone, chTone, hex, changed) {
    if (!changed) return '这一卦六爻安静、没有变爻，提示的是稳住当下、把眼前局面看清楚，不必急着求变化。';
    if (tone === 'steady' && chTone === 'up') return '本卦偏蓄势、变卦转向通达，是「先难后易、渐入佳境」的走势——眼下的慢，是在给后面铺路。';
    if (tone === 'up' && chTone === 'steady') return '开局顺遂，变卦提醒后程稳一点：把节奏收住、留好余量，好事才走得远。';
    if (tone === 'up' && chTone === 'up') return '从本卦到变卦一路顺势，适合趁这段时间把想做的事往前推一小步。';
    if (tone === 'steady' && chTone === 'steady') return '两段都提示「缓」，不是坏事——正适合把内功练扎实，等窗口自己打开。';
    return '本卦与变卦各有侧重，提示的是「顺势调整」：保持方向，微调做法即可。';
  }

  /* ---------------- 渲染片段 ---------------- */
  function yaoFigure(res) {
    var rows = res.lines.slice().reverse().map(function (l) {
      var yang = l.value === 7 || l.value === 9;
      var mark = l.changing ? (l.value === 9 ? '○' : '×') : '';
      return '<div class="yao-row' + (l.changing ? ' is-changing' : '') + '">' +
        '<span class="yao-pos">' + esc(l.positionZh) + '</span>' +
        '<span class="yao-bar">' + (yang ? '<i class="solid"></i>' : '<i class="broken"></i><i class="broken"></i>') + '</span>' +
        '<span class="yao-label">' + esc(l.label) + (l.changing ? ' · 动' : '') + '</span>' +
        '<span class="yao-mark">' + mark + '</span></div>';
    }).join('');
    return '<div class="yao-figure"><div class="fig-title">' + esc(res.hexagram.name) + ' · 六爻自下而上</div>' + rows + '</div>';
  }
  function hexCard(cls, label, h, extra) {
    if (!h) return '';
    return '<div class="hex-card ' + cls + '">' +
      '<div class="hc-label">' + esc(label) + '</div>' +
      '<div class="hc-name">' + esc(h.name) + '<span class="sym">' + esc(h.symbol) + '</span></div>' +
      '<div class="hc-gua">卦辞：' + esc(h.guaci) + '</div>' +
      '<div class="hc-meta">第 ' + h.number + ' 卦 · ' + esc(h.tendency) + (extra ? ' · ' + esc(extra) : '') + '</div>' +
      '</div>';
  }
  function calcBlock(res) {
    if (res.tossProcess) {
      var s = '<p style="font-size:13px;color:var(--ink-3);margin:0 0 10px">三枚铜钱掷六次，字记 3、背记 2：</p>';
      s += '<div class="toss-list">' + res.tossProcess.map(function (t) {
        return '<div class="toss-item"><span class="toss-no">第' + t.toss + '掷</span>' +
          '<span class="coins">' + t.coins.map(function (c) { return '<span class="coin">' + c + '</span>'; }).join('') + '</span>' +
          '<span class="toss-yao">' + esc(t.sum) + ' · ' + esc(t.yao) + '</span></div>';
      }).join('') + '</div>';
      return s;
    }
    if (res.calculation) {
      var c = res.calculation;
      return '<div class="calc-line">上卦：' + esc(c.upper) + '</div>' +
        '<div class="calc-line">下卦：' + esc(c.lower) + '</div>' +
        '<div class="calc-line">动爻：' + esc(c.moving) + '</div>' +
        (res.time ? '<p style="font-size:12.5px;color:var(--ink-3);margin:8px 0 0">取数时刻：' + esc(res.time) + '</p>' : '');
    }
    return '';
  }

  /* ---------------- 六段式解读 ---------------- */
  function buildReading(res, question, dir, deepen) {
    var hex = res.hexagram, changed = res.changedHexagram, mutual = res.mutualHexagram;
    var tone = toneOf(hex.tendency);
    var chTone = changed ? toneOf(changed.tendency) : null;
    var info = DIRECTIONS[dir];
    var hint = hintFor(hex);
    var bless = blessingFor(hex, tone);
    var count = res.changingYao.length;

    var headline;
    if (SOFTEN[hex.number]) headline = '眼下宜蓄力，转机正在酝酿';
    else if (tone === 'steady' && chTone === 'up') headline = '先难后易，慢慢来会更顺';
    else if (tone === 'up' && chTone === 'steady') headline = '开局顺遂，后程稳一点更好';
    else if (tone === 'up') headline = '顺势而为，正是往前一步的时候';
    else headline = '不急不躁，把当下这一段走稳';

    var qText = question ? '关于「' + esc(question) + '」，' : '';
    var summary = qText + '得<b>《' + esc(hex.name) + '》</b>（第 ' + hex.number + ' 卦），卦辞「' + esc(hex.guaci) + '」——' +
      esc(hex.meaning) + '。' + (SOFTEN[hex.number] ? esc(SOFTEN[hex.number]) + '。' : '');
    summary += trendText(tone, chTone, hex, changed);
    summary += ' 问的是' + esc(info.label) + '，' + esc(info.lens) + '。';
    if (hint) summary += '这一卦还提示：' + esc(hint) + '。';

    var html = '';
    html += '<div class="entertain-note"><b>示</b><span>本次解读仅供娱乐与传统文化体验，不构成任何决策依据。卦象给的不是判决书，而是行动指南。</span></div>';
    html += '<div class="result-card">';

    /* 1 结论摘要 */
    html += '<div class="result-head"><div class="result-seal">卦</div><div>' +
      '<div class="result-kicker">结论摘要 · ' + esc(res.methodZh) + '</div>' +
      '<h3>' + esc(headline) + '</h3><p>' + summary + '</p>' +
      '<div class="blessing">' + esc(bless) + '</div></div></div>';

    /* 2 卦象展示 */
    html += '<section class="step"><h4 class="step-title"><span class="n">二</span>卦象展示</h4>' +
      '<div class="hex-stage"><div>' + yaoFigure(res) +
      '<p style="font-size:12px;color:var(--ink-3);margin:10px 0 0">○ 老阳动、× 老阴动；变爻 ' +
      (count ? res.changingYao.map(function (n) { return '第 ' + n + ' 爻'; }).join('、') : '无') + '，共 ' + count + ' 个。</p>' +
      '</div><div class="hex-cards">' +
      hexCard('main', '本卦 · 当下局面', hex) +
      hexCard('', '互卦 · 过程里隐藏的因素', mutual) +
      (changed ? hexCard('', '变卦 · 事态走向', changed)
        : '<div class="hex-card"><div class="hc-label">变卦</div>' +
          '<div class="hc-name" style="font-size:16px">六爻安静</div>' +
          '<div class="hc-gua">无变爻，卦象稳定，以本卦卦辞为主。</div>' +
          '<div class="hc-meta">不取变卦</div></div>') +
      '</div></div>' +
      '<div style="margin-top:18px">' + calcBlock(res) + '</div>' +
      (res.tiYong ? '<p style="margin-top:12px;font-size:13px;color:var(--indigo)">体用：' + esc(res.tiYong.note) + '</p>' : '') +
      '</section>';

    /* 3 依据 */
    html += '<section class="step"><h4 class="step-title"><span class="n">三</span>依据</h4>' +
      '<div class="basis-box"><div class="quote">' + esc(hex.guaci) + '</div>' +
      '<div class="src">《周易 · ' + esc(hex.name) + '》卦辞要义 · ' + esc(hex.chapter) + '第 ' + hex.number + ' 卦</div></div>' +
      '<p style="margin-top:14px"><b>变爻规则：</b>' + esc(CHANGE_RULES[count]) + '</p>' +
      (changed ? '<p><b>辅助参照：</b>变卦《' + esc(changed.name) + '》卦辞「' + esc(changed.guaci) + '」，用来读趋势而非下断语。</p>' : '') +
      '<p class="honest-note">说明：本站只收录六十四卦的卦辞要义与核心含义，未收录三百八十四爻爻辞全文，故一律以卦辞要义为主要依据，不引述、更不编造具体爻辞。卦象、变爻、互卦、变卦均由本地代码计算得出。</p>' +
      '</section>';

    /* 4 分步解读 */
    html += '<section class="step"><h4 class="step-title"><span class="n">四</span>分步解读</h4>' +
      '<div class="timeline">' +
      '<div class="tl-item"><span class="tl-dot">现在</span><div class="tl-body">本卦《' + esc(hex.name) + '》——' + esc(hex.meaning) + '。' +
      (SOFTEN[hex.number] ? esc(SOFTEN[hex.number]) + '。' : '这是你此刻所处的局面，先看清它，比急着改变它更要紧。') + '</div></div>' +
      '<div class="tl-item"><span class="tl-dot">过程</span><div class="tl-body">互卦《' + esc(mutual.name) + '》——' + esc(mutual.meaning) +
      '，是过程中容易被忽略的一层。' + (count ? '变爻在' + res.changingYao.map(function (n) { return '第 ' + n + ' 爻'; }).join('、') + '，正是从现在走向将来的枢纽。' : '六爻安静，过程更像稳步推进而非骤变。') + '</div></div>' +
      '<div class="tl-item"><span class="tl-dot">趋势</span><div class="tl-body">' +
      (changed ? '变卦《' + esc(changed.name) + '》——' + esc(changed.meaning) + '。' + esc(trendText(tone, chTone, hex, changed)) : '无变爻，趋势以本卦为准，重在把当下守稳。') +
      '</div></div>' +
      '<div class="tl-item"><span class="tl-dot">落到所问</span><div class="tl-body">' + esc(info.focus) + '。' +
      (hint ? '《' + esc(hex.name) + '》在此处的提示是：' + esc(hint) + '。' : '') +
      esc(info.lens) + '。' + (dir === 'wealth' ? '这里只谈节奏与分寸，不涉及任何具体买卖建议。' : '') + '</div></div>' +
      '</div></section>';

    /* 5 行动建议 */
    var adv = adviceFor(dir, tone, hex.number + count);
    html += '<section class="step"><h4 class="step-title"><span class="n">五</span>行动建议</h4>' +
      '<p>不求大动作，三件今天就能做的小事：</p><ol class="advice-list">' +
      adv.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ol>' +
      '<p class="honest-note">这些只是从卦象意象里引出的日常提醒，最终怎么选，当然由你定。</p></section>';

    /* 6 收尾 */
    html += '<section class="step closing"><h4 class="step-title" style="justify-content:center"><span class="n">六</span>吉祥话收尾</h4>' +
      '<div class="blessing-lg">' + esc(bless) + '</div>' +
      '<p style="margin-top:10px">卦象给的不是判决书，而是行动指南——它提示的每个「慎」字，都是可以主动把握的「机」。</p>' +
      '<p class="closing-note">' + esc(DECLARATIONS[hex.number % DECLARATIONS.length]) + '</p></section>';

    if (deepen) {
      html += '<section class="step"><h4 class="step-title"><span class="n">＋</span>换个角度看这一卦</h4>' +
        '<p>不再重新起卦，只把已有的这一卦看得更细：互卦《' + esc(mutual.name) + '》讲「' + esc(mutual.meaning) + '」，' +
        '它常被当作事情内部、不易被察觉的那一段过程；本卦上卦为' + esc(hex.upperTrigram.name) + '（' + esc(hex.upperTrigram.nature) + '）、下卦为' +
        esc(hex.lowerTrigram.name) + '（' + esc(hex.lowerTrigram.nature) + '），外与内、环境与自身，可以这样对照着看。</p>' +
        (res.tiYong ? '<p>梅花易数的体用：' + esc(res.tiYong.note) + '。体用比和或相生为顺，若相克，则提示先把自己的节奏稳住，表达上依然从容。</p>' : '') +
        '<p>《系辞》说「穷则变，变则通，通则久」——同一卦允许多种读法，换个角度，往往比再摇一次更有收获。</p></section>';
    }

    html += '<div class="result-actions">' +
      '<button class="btn btn-ghost btn-small" id="deepen-btn">' + (deepen ? '收起延伸解读' : '换个角度看这卦') + '</button>' +
      '<button class="btn btn-ghost btn-small" id="copy-btn">复制卦象</button></div>';
    html += '</div>';
    return html;
  }

  function buildGuard(guide, question) {
    return '<div class="entertain-note"><b>示</b><span>本站为娱乐与传统文化体验，不对重大事项下任何吉凶断语。</span></div>' +
      '<div class="result-card"><div class="guard-card"><div class="guard-icon">☯</div>' +
      '<h3>这件事，先交给更可靠的人</h3>' +
      '<p>' + (question ? '你问的是「' + esc(question) + '」。' : '') + '能看出来，这件事在你心里分量不轻，这份在意本身就很珍贵。' +
      '《周易》讲的是时与位，不是替人断定结果；越是要紧的事，越值得听专业、可核实的意见。</p>' +
      '<div class="guide">' + esc(guide) + '</div>' +
      '<p style="margin-top:16px">所以这一卦，我们先不起。若只是心里闷，随时可以在这页待一会儿，' +
      '翻翻下面的八卦与六十四卦，当作一次安静的文化漫游。</p>' +
      '<p style="color:var(--cinnabar);font-family:var(--serif);font-size:16px;margin-top:14px">愿你安心，也愿你被好好照顾。</p>' +
      '<p class="closing-note" style="font-size:12px;color:var(--ink-3)">' + esc(DECLARATIONS[1]) + '</p>' +
      '</div></div>';
  }

  function buildRepeat(res, question, dir, deepen) {
    var warn = '<div class="warn-box"><h4>初筮告，再三渎，渎则不告</h4>' +
      '<p>同一个问题，已经起过一卦了。古人的意思是：反复求问，反而让心意更乱。' +
      '不如用下方「换个角度看这卦」把这一卦看得更细；若确实是另一件事，修改上面的问题再起即可。</p></div>';
    return warn + buildReading(res, question, dir, deepen);
  }

  /* ---------------- 状态与交互 ---------------- */
  var state = { method: 'coin', dir: 'general', lastKey: null, lastResult: null,
                deepen: false, repeatFlag: false, busy: false };

  function renderCurrent() {
    if (!state.lastResult) return;
    var q = $('#question').value.trim();
    showResult(state.repeatFlag
      ? buildRepeat(state.lastResult, q, state.dir, state.deepen)
      : buildReading(state.lastResult, q, state.dir, state.deepen));
  }

  function setMethod(m) {
    state.method = m;
    $$('#method-tabs button').forEach(function (b) { b.classList.toggle('active', b.dataset.method === m); });
    ['coin', 'number', 'time'].forEach(function (k) { $('#body-' + k).hidden = (k !== m); });
    $('#cast-btn').textContent = m === 'coin' ? '净手摇卦' : (m === 'number' ? '以数起卦' : '以此时起卦');
    $('#toss-title').textContent = m === 'coin' ? '摇卦过程' : '取数过程';
  }

  function checkSensitive(text) {
    for (var i = 0; i < SENSITIVE.length; i++) {
      if (SENSITIVE[i].re.test(text)) return SENSITIVE[i].guide;
    }
    return null;
  }

  function showResult(html) {
    var r = $('#result');
    r.innerHTML = html;
    r.hidden = false;
    bindResultButtons();
    r.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function bindResultButtons() {
    var d = $('#deepen-btn');
    if (d) d.addEventListener('click', function () {
      state.deepen = !state.deepen;
      renderCurrent();
    });
    var c = $('#copy-btn');
    if (c) c.addEventListener('click', function () {
      var res = state.lastResult;
      if (!res) return;
      var text = [
        '易 · 一卦（仅供娱乐与传统文化体验）',
        '起卦方式：' + res.methodZh,
        '本卦：第 ' + res.hexagram.number + ' 卦 《' + res.hexagram.name + '》 ' + res.hexagram.symbol,
        '卦辞：' + res.hexagram.guaci,
        '六爻（自下而上）：' + res.lines.map(function (l) { return l.positionZh + ' ' + l.label + (l.changing ? '(动)' : ''); }).join(' / '),
        '变爻：' + (res.changingYao.length ? res.changingYao.join('、') : '无'),
        '互卦：《' + res.mutualHexagram.name + '》',
        '变卦：' + (res.changedHexagram ? '《' + res.changedHexagram.name + '》' : '无'),
        '说明：卦象由本地代码计算；解读不构成任何决策依据。'
      ].join('\n');
      copyText(text, c);
    });
  }

  function copyText(text, btn) {
    var done = function () { var old = btn.textContent; btn.textContent = '已复制'; setTimeout(function () { btn.textContent = old; }, 1600); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(); });
    } else fallback();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { btn.textContent = '复制失败'; }
      document.body.removeChild(ta);
    }
  }

  function clearToss() { $('#toss-list').innerHTML = ''; }

  function playToss(list, items, done) {
    clearToss();
    items.forEach(function (html, i) {
      setTimeout(function () {
        list.insertAdjacentHTML('beforeend', html);
      }, i * 340);
    });
    setTimeout(done, items.length * 340 + 120);
  }

  function cast() {
    if (state.busy) return;
    var q = $('#question').value.trim();
    var guide = checkSensitive(q);
    if (guide) {
      clearToss();
      $('#toss-list').innerHTML = '<p class="muted">这一问涉及重大事项，按本站护栏不启卦。</p>';
      state.lastResult = null; state.lastKey = null;
      state.repeatFlag = false; state.deepen = false;
      showResult(buildGuard(guide, q));
      return;
    }

    var key = q + '|' + state.dir;
    if (state.lastResult && state.lastKey === key) {
      state.deepen = false;
      state.repeatFlag = true;
      renderCurrent();
      return;
    }

    var res;
    try {
      if (state.method === 'coin') res = YJ.coin();
      else if (state.method === 'number') {
        var a = parseInt($('#num1').value, 10), b = parseInt($('#num2').value, 10);
        if (!(a > 0 && b > 0)) {
          $('#toss-list').innerHTML = '<p class="muted" style="color:var(--cinnabar)">请填写两个正整数，再起卦。</p>';
          return;
        }
        res = YJ.number(a, b);
      } else res = YJ.time();
    } catch (e) {
      clearToss();
      $('#toss-list').innerHTML = '<p class="muted">起卦暂时不可用：' + esc(e.message) + '</p>';
      return;
    }

    state.busy = true;
    $('#cast-btn').disabled = true;
    var list = $('#toss-list');
    var items = [];
    if (res.tossProcess) {
      items = res.tossProcess.map(function (t) {
        return '<div class="toss-item"><span class="toss-no">第' + t.toss + '掷</span>' +
          '<span class="coins">' + t.coins.map(function (c) { return '<span class="coin">' + c + '</span>'; }).join('') + '</span>' +
          '<span class="toss-yao">' + t.sum + ' · ' + esc(t.yao) + '</span></div>';
      });
    } else {
      var c = res.calculation;
      items = [
        '<div class="calc-line">上卦　' + esc(c.upper) + '</div>',
        '<div class="calc-line">下卦　' + esc(c.lower) + '</div>',
        '<div class="calc-line">动爻　' + esc(c.moving) + '</div>',
        '<div class="calc-line" style="background:var(--cinnabar-wash);border-color:var(--cinnabar);color:var(--cinnabar)">得卦　《' + esc(res.hexagram.name) + '》 第 ' + res.hexagram.number + ' 卦</div>'
      ];
    }
    playToss(list, items, function () {
      state.lastResult = res;
      state.lastKey = key;
      state.deepen = false;
      state.repeatFlag = false;
      state.busy = false;
      $('#cast-btn').disabled = false;
      showResult(buildReading(res, q, state.dir, false));
    });
  }

  /* ---------------- 八卦 & 六十四卦 ---------------- */
  function renderTrigrams() {
    var html = '';
    for (var i = 1; i <= 8; i++) {
      var t = D.trigrams[i];
      html += '<div class="trigram-card"><div class="tg-sym">' + esc(t.symbol) + '</div>' +
        '<div class="tg-name">' + esc(t.name) + '</div>' +
        '<div class="tg-nature">' + esc(t.nature) + ' · ' + t.number + '</div>' +
        '<div class="tg-meta">' + esc(t.attr) + '<br>' + esc(t.element) + ' / ' + esc(t.direction) + '<br>' + esc(t.person) + '</div></div>';
    }
    $('#trigram-grid').innerHTML = html;
  }

  var atlasState = { q: '', chapter: 'all', active: null };

  function renderAtlas() {
    var q = atlasState.q.trim();
    var html = '', n = 0;
    for (var i = 1; i <= 64; i++) {
      var h = D.hexagrams[i];
      if (atlasState.chapter !== 'all' && h.chapter !== atlasState.chapter) continue;
      if (q && (h.name + h.guaci + h.meaning + h.tendency + i).indexOf(q) === -1) continue;
      var up = D.trigrams[h.upper], lo = D.trigrams[h.lower];
      var tone = toneOf(h.tendency);
      html += '<div class="hex-tile' + (atlasState.active === i ? ' active' : '') + '" data-num="' + i + '">' +
        '<div class="ht-num">' + i + '</div>' +
        '<div class="ht-sym">' + esc(up.symbol + lo.symbol) + '</div>' +
        '<div class="ht-name">' + esc(h.name) + '</div>' +
        '<div class="ht-tone">' + toneTag(tone, h.tendency.length > 7 ? h.tendency.slice(0, 6) + '…' : h.tendency) + '</div>' +
        '</div>';
      n++;
    }
    $('#atlas-grid').innerHTML = html;
    $('#atlas-empty').hidden = n > 0;
    $('#atlas-count').textContent = '共 ' + n + ' 卦';
  }

  function showAtlasDetail(num) {
    var h = D.hexagrams[num];
    atlasState.active = num;
    var up = D.trigrams[h.upper], lo = D.trigrams[h.lower];
    var d = $('#atlas-detail');
    d.hidden = false;
    d.innerHTML = '<div class="ad-sym">' + esc(up.symbol + lo.symbol) + '</div><div>' +
      '<div class="ad-num">第 ' + h.number + ' 卦 · ' + esc(h.chapter) + ' · ' + esc(up.name + '（' + up.nature + '）上 / ' + lo.name + '（' + lo.nature + '）下') + '</div>' +
      '<h3>' + esc(h.name) + '　' + toneTag(toneOf(h.tendency), h.tendency) + '</h3>' +
      '<p><b>卦辞要义：</b>' + esc(h.guaci) + '</p>' +
      '<p><b>核心含义：</b>' + esc(h.meaning) + '</p>' +
      (hintFor(h) ? '<p><b>读卦提示：</b>' + esc(hintFor(h)) + '。</p>' : '') +
      '</div><button class="ad-close" aria-label="关闭">×</button>';
    d.querySelector('.ad-close').addEventListener('click', function () {
      d.hidden = true; atlasState.active = null; renderAtlas();
    });
    renderAtlas();
  }

  /* ---------------- 初始化 ---------------- */
  $$('#direction-chips .chip').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('#direction-chips .chip').forEach(function (x) { x.classList.remove('active'); });
      b.classList.add('active');
      state.dir = b.dataset.dir;
    });
  });
  $$('#method-tabs button').forEach(function (b) {
    b.addEventListener('click', function () { setMethod(b.dataset.method); });
  });
  $('#cast-btn').addEventListener('click', cast);
  $('#question').addEventListener('keydown', function (e) { if (e.key === 'Enter') cast(); });
  $('#atlas-search').addEventListener('input', function (e) { atlasState.q = e.target.value; renderAtlas(); });
  $$('#atlas-filter .filter-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('#atlas-filter .filter-btn').forEach(function (x) { x.classList.remove('active'); });
      b.classList.add('active');
      atlasState.chapter = b.dataset.chapter;
      renderAtlas();
    });
  });
  $('#atlas-grid').addEventListener('click', function (e) {
    var tile = e.target.closest('.hex-tile');
    if (tile) showAtlasDetail(Number(tile.dataset.num));
  });

  setMethod('coin');
  renderTrigrams();
  renderAtlas();
})();
