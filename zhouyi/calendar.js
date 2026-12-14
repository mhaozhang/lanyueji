/* 历法引擎：农历、干支、二十四节气、建除十二神、黄黑道十二神、时辰吉凶。
   数据表来自 caldata.js（由 lunardate / cnlunar 抽取），算法为标准通书规则；
   不做玄虚推测，所有输出均可回溯到具体规则。零依赖、纯前端。 */
(function (g) {
  'use strict';
  var C = g.YJ_CALDATA || {};

  var GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var ZODIAC = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];
  var SHENGXIAO = ZODIAC;
  var GAN_WX = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];
  var ZHI_WX = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水'];
  var GAN_YY = ['阳', '阴', '阳', '阴', '阳', '阴', '阳', '阴', '阳', '阴'];
  var TERMS = ['小寒', '大寒', '立春', '雨水', '惊蛰', '春分', '清明', '谷雨', '立夏', '小满', '芒种', '夏至',
               '小暑', '大暑', '立秋', '处暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪', '冬至'];
  var TERM_MONTH = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12];
  var TERM_NOTE = {
    '立春': '二十四节气之首，八字的年柱以此为界。',
    '惊蛰': '春雷始动，蛰虫惊出。',
    '清明': '气清景明，万物皆显。',
    '立夏': '万物至此皆长大。',
    '芒种': '有芒之谷可种，忙种忙收。',
    '小暑': '暑气始盛，未至其极。',
    '立秋': '禾谷成熟之始，暑气渐退。',
    '白露': '阴气渐重，露凝而白。',
    '寒露': '露气寒冷，将凝为霜。',
    '立冬': '万物收藏，休养生息。',
    '大雪': '至此而雪盛也。',
    '小寒': '冷气积久而寒，尚未至极。',
    '大寒': '寒气之逆极，岁末之节。',
    '雨水': '冰雪融化，降水渐多。',
    '春分': '昼夜均而寒暑平。',
    '谷雨': '雨生百谷，播种时节。',
    '小满': '麦粒渐满，尚未成熟。',
    '夏至': '日长至，阳气之极。',
    '大暑': '一年最热，湿热交蒸。',
    '处暑': '暑气至此而止。',
    '秋分': '昼夜再度均分，秋色平分。',
    '霜降': '露结为霜，秋末之节。',
    '小雪': '始有雪，未至大盛。',
    '冬至': '日短至，一阳始生。'
  };

  var MONTH_CN = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
  var DAY_CN = ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
                '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
                '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];

  /* ---------------- 农历 ---------------- */
  function leapMonth(y) { return C.lunarInfo[y - C.lunarStartYear] & 0xf; }
  function leapDays(y) {
    if (!leapMonth(y)) return 0;
    return (C.lunarInfo[y - C.lunarStartYear] & 0x10000) ? 30 : 29;
  }
  function monthDays(y, m) {
    return (C.lunarInfo[y - C.lunarStartYear] & (0x10000 >> m)) ? 30 : 29;
  }
  function lunarYearDays(y) {
    var sum = 348, info = C.lunarInfo[y - C.lunarStartYear];
    for (var i = 0x8000; i > 0x8; i >>= 1) sum += (info & i) ? 1 : 0;
    return sum + leapDays(y);
  }
  function utcDay(y, m, d) { return Math.round(Date.UTC(y, m - 1, d) / 86400000); }
  var LUNAR_EPOCH = utcDay(1900, 1, 31);   /* 1900-01-31 为农历 1900 年正月初一 */

  function lunarFromSolar(date) {
    var off = utcDay(date.getFullYear(), date.getMonth() + 1, date.getDate()) - LUNAR_EPOCH;
    var y = C.lunarStartYear, temp = 0, i;
    for (i = C.lunarStartYear; i < C.lunarStartYear + C.lunarInfo.length && off > 0; i++) {
      temp = lunarYearDays(i);
      off -= temp;
    }
    if (off < 0) { off += temp; i--; }
    y = i;
    var leap = leapMonth(y), isLeap = false, m = 1;
    for (i = 1; i < 13 && off > 0; i++) {
      if (leap > 0 && i === leap + 1 && !isLeap) { --i; isLeap = true; temp = leapDays(y); }
      else temp = monthDays(y, i);
      if (isLeap && i === leap + 1) isLeap = false;
      off -= temp;
    }
    if (off === 0 && leap > 0 && i === leap + 1) {
      if (isLeap) isLeap = false;
      else { isLeap = true; --i; }
    }
    if (off < 0) { off += temp; --i; }
    m = i;
    var day = off + 1;
    return {
      year: y, month: m, day: day, leap: isLeap,
      monthDays: isLeap ? leapDays(y) : monthDays(y, m),
      yearCn: cny(y), monthCn: (isLeap ? '闰' : '') + MONTH_CN[m - 1] + '月',
      dayCn: DAY_CN[day - 1],
      zodiac: ZODIAC[((y - 4) % 12 + 12) % 12]
    };
  }
  function cny(n) {
    var s = '', d = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
    String(n).split('').forEach(function (c) { s += d[+c]; });
    return s;
  }
  function solarFromLunar(y, m, d, isLeap) {
    if (y < C.lunarStartYear || y > C.lunarStartYear + C.lunarInfo.length - 1) return null;
    var off = 0, i;
    for (i = C.lunarStartYear; i < y; i++) off += lunarYearDays(i);
    var leap = leapMonth(y);
    for (i = 1; i < m; i++) {
      off += monthDays(y, i);
      if (leap && i === leap) off += leapDays(y);   /* 闰月在 m 之前，整月计入 */
    }
    if (leap === m && isLeap) off += monthDays(y, m);
    off += d - 1;
    var t = new Date((LUNAR_EPOCH + off) * 86400000);
    return new Date(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate());
  }

  /* ---------------- 节气 ---------------- */
  function termDay(year, idx) {
    if (year < C.termStart || year > C.termEnd) return null;
    var code = C.termDays.charCodeAt((year - C.termStart) * 24 + idx);
    return code ? code - 48 : null;
  }
  function solarTerms(year) {
    var out = [];
    for (var i = 0; i < 24; i++) {
      var d = termDay(year, i);
      if (!d) continue;
      var dt = new Date(year, TERM_MONTH[i] - 1, d);
      out.push({ name: TERMS[i], index: i, month: TERM_MONTH[i], day: d, date: dt,
                 isJie: i % 2 === 0, note: TERM_NOTE[TERMS[i]] });
    }
    return out;
  }
  function termOn(date) {
    var list = solarTerms(date.getFullYear()), key = date.getMonth() * 100 + date.getDate();
    for (var i = 0; i < list.length; i++) {
      if ((list[i].month - 1) * 100 + list[i].day === key) return list[i];
    }
    return null;
  }
  function nextTerm(date) {
    var pool = solarTerms(date.getFullYear()).concat(solarTerms(date.getFullYear() + 1));
    for (var i = 0; i < pool.length; i++) {
      if (pool[i].date.getTime() > date.getTime()) {
        var diff = Math.round((pool[i].date - date) / 86400000);
        return { term: pool[i], days: diff };
      }
    }
    return null;
  }

  /* 十二「节」→ 月建（寅=0 … 丑=11） */
  var JIE_TO_OFFSET = { '立春': 0, '惊蛰': 1, '清明': 2, '立夏': 3, '芒种': 4, '小暑': 5,
                        '立秋': 6, '白露': 7, '寒露': 8, '立冬': 9, '大雪': 10, '小寒': 11 };
  function jieList(year) {
    return solarTerms(year).filter(function (t) { return t.isJie; });
  }
  function monthOffsetOf(date) {
    /* 返回节气月序（立春=0），以及该月起始的节 */
    var y = date.getFullYear();
    var pool = jieList(y - 1).concat(jieList(y));
    var last = null;
    for (var i = 0; i < pool.length; i++) {
      if (pool[i].date.getTime() <= date.getTime()) last = pool[i];
      else break;
    }
    if (!last) last = pool[0];
    return { offset: JIE_TO_OFFSET[last.name], jie: last,
             monthDays: 30 };
  }

  /* ---------------- 干支 ---------------- */
  var GZ_EPOCH = utcDay(2020, 1, 22);   /* 2020-01-22 为甲子日 */
  function dayIndex(date) {
    var n = utcDay(date.getFullYear(), date.getMonth() + 1, date.getDate()) - GZ_EPOCH;
    return ((n % 60) + 60) % 60;
  }
  function dayGz(date) { return gzName(dayIndex(date)); }
  function gzName(i) { return GAN[i % 10] + ZHI[i % 12]; }

  function yearGzIndex(date) {
    var y = date.getFullYear();
    var lichun = null, list = jieList(y);
    for (var i = 0; i < list.length; i++) if (list[i].name === '立春') lichun = list[i];
    if (lichun && date.getTime() < lichun.date.getTime()) y -= 1;
    return ((y - 4) % 60 + 60) % 60;
  }
  function yearGz(date) { return gzName(yearGzIndex(date)); }
  /* 黄历上习惯以春节（农历正月初一）换年，与生肖一致；八字另以立春换年 */
  function yearGzLunarIndex(date) {
    var y = lunarFromSolar(date).year;
    return ((y - 4) % 60 + 60) % 60;
  }

  function monthGz(date) {
    var mo = monthOffsetOf(date);
    var yg = yearGzIndex(date) % 10;
    /* 五虎遁：甲己丙作首，乙庚戊为头，丙辛庚寅起，丁壬壬位流，戊癸甲寅求 */
    var gan = ((yg % 5) * 2 + 2 + mo.offset) % 10;
    return { gan: gan, zhi: (2 + mo.offset) % 12, offset: mo.offset,
             name: GAN[gan] + ZHI[(2 + mo.offset) % 12], jie: mo.jie };
  }
  function hourZhi(date) { return Math.floor((date.getHours() + 1) / 2) % 12; }
  function hourGz(date, dayGanIdx) {
    var hz = hourZhi(date);
    var dg = (dayGanIdx == null) ? dayIndex(date) % 10 : dayGanIdx;
    var gan = ((dg % 5) * 2 + hz) % 10;   /* 五鼠遁：甲己还加甲 */
    return { gan: gan, zhi: hz, name: GAN[gan] + ZHI[hz] };
  }

  /* ---------------- 建除十二神 / 黄黑道 ---------------- */
  var OFFICER = ['建', '除', '满', '平', '定', '执', '破', '危', '成', '收', '开', '闭'];
  var OFFICER_MEAN = {
    '建': '万物生育、健壮之日，宜谋划开局，不宜动土开仓。',
    '除': '除旧布新之日，宜清扫、疗病、解除旧事，不宜求财嫁娶。',
    '满': '丰收圆满之日，宜祈福结亲、开市交易，不宜服药栽种。',
    '平': '平常守成之日，宜修补整理，不宜大举兴造。',
    '定': '安定确定之日，宜订约定盟、安床入宅，不宜诉讼远行。',
    '执': '执行操持之日，宜立约捕捉、修造纳畜，不宜开市远行。',
    '破': '刚气破败之日，只宜破屋治病拆卸，诸般大事不宜。',
    '危': '危险戒惧之日，宜安床静守，不宜登高行船冒险。',
    '成': '万物成就之日，诸事皆可，宜婚嫁开市入宅。',
    '收': '收成纳藏之日，宜纳财收账、进人口，不宜开市安葬。',
    '开': '开通顺遂之日，宜开市、入学、赴任、动土，不宜安葬。',
    '闭': '闭塞收藏之日，宜筑堤安葬、收藏纳财，不宜开市出行。'
  };
  var OFFICER_YI = {
    '建': ['出行', '赴任', '会友', '上书', '见贵', '祈福'],
    '除': ['沐浴', '扫舍', '疗病', '解除', '整容', '拆卸'],
    '满': ['祭祀', '祈福', '结亲', '开市', '交易', '立契', '造屋'],
    '平': ['修饰垣墙', '平治道涂', '除服', '整理内务'],
    '定': ['祭祀', '祈福', '订盟', '安床', '入宅', '修造'],
    '执': ['祈福', '祭祀', '立约', '捕捉', '纳畜', '修造'],
    '破': ['破屋', '坏垣', '求医', '拆卸'],
    '危': ['安床', '祭祀', '祈福', '静养', '修造'],
    '成': ['婚嫁', '开市', '入学', '赴任', '入宅', '修造', '安葬'],
    '收': ['纳财', '收账', '进人口', '捕捉', '修造'],
    '开': ['开市', '交易', '求职', '入学', '赴任', '出行', '动土'],
    '闭': ['筑堤', '安葬', '收藏', '纳财', '补垣', '修屋']
  };
  var OFFICER_JI = {
    '建': ['动土', '开仓', '掘井', '乘船', '订亲'],
    '除': ['求财', '开市', '嫁娶', '入宅', '探病'],
    '满': ['服药', '栽种', '安葬', '赴考'],
    '平': ['开渠', '栽种', '求财', '入宅', '嫁娶'],
    '定': ['诉讼', '远行', '求医', '交涉'],
    '执': ['开市', '出行', '搬迁', '开仓', '求财'],
    '破': ['嫁娶', '开市', '动土', '签约', '入宅', '出行'],
    '危': ['登高', '行船', '远行', '冒险'],
    '成': ['诉讼', '争竞', '破土'],
    '收': ['开市', '出行', '安葬', '嫁娶', '迁徙'],
    '开': ['安葬', '破土', '伐木'],
    '闭': ['开市', '出行', '动土', '开渠', '赴任']
  };

  var GODS = ['青龙', '明堂', '天刑', '朱雀', '金匮', '天德', '白虎', '玉堂', '天牢', '玄武', '司命', '勾陈'];
  var HUANGDAO = { '青龙': 1, '明堂': 1, '金匮': 1, '天德': 1, '玉堂': 1, '司命': 1 };
  var GOD_MEAN = {
    '青龙': '天乙贵人临位，诸事顺遂，宜出行赴任。',
    '明堂': '贵人明处相助，宜会友、洽谈、签约。',
    '天刑': '主刑伤争讼，宜守不宜攻，出行谨慎。',
    '朱雀': '主口舌是非，少言为妙，文书细看。',
    '金匮': '主财帛丰盈，宜纳财、置物、收账。',
    '天德': '主福德庇佑，宜祈福、修善、和解。',
    '白虎': '主刚烈伤损，忌动土远行，凡事缓一步。',
    '玉堂': '主清贵安稳，宜修造、入宅、安床。',
    '天牢': '主拘泥阻滞，不宜上任签约，宜静守。',
    '玄武': '主暗昧盗失，钱财物什多留意。',
    '司命': '主寿元福泽，宜祭祀、祈福、求医。',
    '勾陈': '主牵连纠缠，事宜了断，不宜久拖。'
  };
  /* 青龙起例：子午起申、卯酉起寅、寅申起子、巳亥起午、辰戌起辰、丑未起戌 */
  var QINGLONG_START = [8, 10, 0, 2, 4, 6, 8, 10, 0, 2, 4, 6];   /* 按日支（子=0） */

  function officerOf(monthZhi, dayZhi) {
    return OFFICER[((dayZhi - monthZhi) % 12 + 12) % 12];
  }
  function godOf(monthZhi, dayZhi) {
    /* 黄黑道十二神：以月支定青龙起始之支，再按日支顺数 */
    var startByMonth = [8, 10, 0, 2, 4, 6, 8, 10, 0, 2, 4, 6];  /* 寅月青龙在子 */
    var start = startByMonth[monthZhi];
    var name = GODS[((dayZhi - start) % 12 + 12) % 12];
    return { name: name, huangdao: !!HUANGDAO[name], mean: GOD_MEAN[name] };
  }
  function hourGodOf(dayZhi, hourZhiIdx) {
    var start = QINGLONG_START[dayZhi];
    var name = GODS[((hourZhiIdx - start) % 12 + 12) % 12];
    return { name: name, huangdao: !!HUANGDAO[name] };
  }

  /* ---------------- 冲煞 / 胎神 / 彭祖 / 吉神方位 / 廿八宿 ---------------- */
  function chongSha(dayZhi) {
    var chong = (dayZhi + 6) % 12;
    var sha = { 0: '南', 1: '东', 2: '北', 3: '西' }[dayZhi % 4];
    /* 申子辰煞南、巳酉丑煞东、寅午戌煞北、亥卯未煞西 */
    var group = [['申', '子', '辰', '南'], ['巳', '酉', '丑', '东'], ['寅', '午', '戌', '北'], ['亥', '卯', '未', '西']];
    for (var i = 0; i < group.length; i++) {
      if (group[i].indexOf(ZHI[dayZhi]) !== -1) sha = group[i][3];
    }
    return { zhi: ZHI[chong], zodiac: ZODIAC[chong], sha: sha,
             text: ZHI[dayZhi] + '日冲' + ZODIAC[chong] + '（' + ZHI[chong] + '）煞' + sha };
  }
  function fetalGod(date) { return C.fetalGod ? C.fetalGod[dayIndex(date)] : ''; }
  function pengTaboo(date) {
    var i = dayIndex(date), gan = GAN[i % 10], zhi = ZHI[i % 12];
    return [C.pengGan[gan], C.pengZhi[zhi]];
  }
  function luckyDirections(date) {
    var arr = C.luckyDir[GAN[dayIndex(date) % 10]] || [];
    var names = ['喜神', '财神', '福神', '阳贵', '阴贵'];
    return arr.map(function (s, i) {
      var dir = s.replace(names[i], '');
      return { name: names[i], dir: dir };
    });
  }
  function star28(date) {
    if (!C.stars28) return '';
    var anchor = new Date(C.starAnchor + 'T00:00:00');
    var n = utcDay(date.getFullYear(), date.getMonth() + 1, date.getDate()) -
            utcDay(anchor.getFullYear(), anchor.getMonth() + 1, anchor.getDate());
    return C.stars28[((n % 28) + 28) % 28];
  }

  /* ---------------- 时辰吉凶 ---------------- */
  var HOUR_NAME = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  function hoursOf(date) {
    var dz = dayIndex(date) % 12;
    var out = [];
    for (var i = 0; i < 12; i++) {
      var god = hourGodOf(dz, i);
      var from = (i * 2 + 23) % 24, to = (i * 2 + 1) % 24;
      out.push({
        zhi: i, name: HOUR_NAME[i] + '时',
        range: pad((i === 0 ? 23 : i * 2 - 1)) + ':00–' + pad(i * 2 + 1) + ':00',
        god: god.name, luck: god.huangdao ? '吉' : '凶'
      });
    }
    return out;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------------- 汇总 ---------------- */
  function almanac(date) {
    var lunar = lunarFromSolar(date);
    var di = dayIndex(date), dGan = di % 10, dZhi = di % 12;
    var mg = monthGz(date);
    var officer = officerOf(mg.zhi, dZhi);
    var god = godOf(mg.zhi, dZhi);
    var term = termOn(date);
    var yi = (OFFICER_YI[officer] || []).slice();
    var ji = (OFFICER_JI[officer] || []).slice();
    if (god.huangdao) yi.push('祈福', '会友');
    else ji.push('签约');
    return {
      date: date,
      solar: date.getFullYear() + '年' + (date.getMonth() + 1) + '月' + date.getDate() + '日',
      weekday: '日一二三四五六'[date.getDay()],
      lunar: lunar,
      ganzhi: {
        year: gzName(yearGzLunarIndex(date)), month: mg.name, day: gzName(di), hour: hourGz(date, dGan).name,
        yearIdx: yearGzLunarIndex(date), yearBySpring: yearGz(date),
        monthZhi: mg.zhi, dayIdx: di, dayZhi: dZhi
      },
      terms: { today: term, next: nextTerm(date) },
      jie: mg.jie,
      officer: officer, officerMean: OFFICER_MEAN[officer],
      god: god,
      yi: uniq(yi).slice(0, 9),
      ji: uniq(ji).slice(0, 9),
      chong: chongSha(dZhi),
      fetal: fetalGod(date),
      peng: pengTaboo(date),
      lucky: luckyDirections(date),
      star28: star28(date),
      hours: hoursOf(date),
      dayWx: GAN_WX[dGan] + ZHI_WX[dZhi],
      nayin: ''
    };
  }
  function uniq(a) {
    var seen = {}, out = [];
    a.forEach(function (x) { if (!seen[x]) { seen[x] = 1; out.push(x); } });
    return out;
  }

  var api = {
    GAN: GAN, ZHI: ZHI, ZODIAC: ZODIAC, SHENGXIAO: SHENGXIAO,
    GAN_WX: GAN_WX, ZHI_WX: ZHI_WX, GAN_YY: GAN_YY,
    TERMS: TERMS, OFFICER: OFFICER, GODS: GODS, MONTH_CN: MONTH_CN, DAY_CN: DAY_CN,
    lunarFromSolar: lunarFromSolar, solarFromLunar: solarFromLunar,
    solarTerms: solarTerms, termOn: termOn, nextTerm: nextTerm,
    dayIndex: dayIndex, dayGz: dayGz, gzName: gzName,
    yearGz: yearGz, yearGzIndex: yearGzIndex, yearGzLunarIndex: yearGzLunarIndex, monthGz: monthGz,
    hourZhi: hourZhi, hourGz: hourGz, hourGodOf: hourGodOf,
    officerOf: officerOf, godOf: godOf, chongSha: chongSha,
    fetalGod: fetalGod, pengTaboo: pengTaboo, luckyDirections: luckyDirections, star28: star28,
    hoursOf: hoursOf, almanac: almanac, uniq: uniq,
    OFFICER_MEAN: OFFICER_MEAN, GOD_MEAN: GOD_MEAN, TERM_NOTE: TERM_NOTE,
    supported: function (d) {
      var y = d.getFullYear();
      return y >= 1901 && y <= 2099;
    }
  };
  g.YJCal = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
