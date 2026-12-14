/* 起卦算法：与 yijing-divination skill 的 scripts/divination.py 逐行对齐。
   卦象一律由代码计算产生，不虚构、不改写。浏览器端零依赖。 */
(function (global) {
  'use strict';
  var D = global.YJ_DATA;
  var T = D.trigrams;
  var HM = D.hexagramMap;
  var H = D.hexagrams;
  var TB = D.trigramsByBits;
  var YAO = ['初', '二', '三', '四', '五', '上'];
  var LABEL = { 6: '老阴', 7: '少阳', 8: '少阴', 9: '老阳' };
  var YAO_TEXT = { 6: '老阴 ⚋×', 7: '少阳 ⚊', 8: '少阴 ⚋', 9: '老阳 ⚊○' };

  function yaoName(pos, bit) {
    var yy = bit ? '九' : '六';
    return (pos === 1 || pos === 6) ? YAO[pos - 1] + yy : yy + YAO[pos - 1];
  }
  function lineBit(v) { return (v === 7 || v === 9) ? 1 : 0; }
  function changedValue(v) { return v === 6 ? 7 : (v === 9 ? 8 : v); }
  function trigramByBits(bits) { return Number(TB[bits.join(',')]); }

  function linesToHexagram(lines) {
    var bits = lines.map(lineBit);
    var lower = trigramByBits(bits.slice(0, 3));
    var upper = trigramByBits(bits.slice(3, 6));
    return { upper: upper, lower: lower, number: Number(HM[upper + ',' + lower]) };
  }

  function hexagramInfo(upper, lower) {
    var n = Number(HM[upper + ',' + lower]);
    var h = H[n];
    return {
      number: n, name: h.name, chapter: h.chapter,
      symbol: T[upper].symbol + T[lower].symbol,
      upper: upper, lower: lower,
      upperTrigram: T[upper], lowerTrigram: T[lower],
      guaci: h.guaci, meaning: h.meaning, tendency: h.tendency
    };
  }

  /* 互卦：本卦 2/3/4 爻为下卦，3/4/5 爻为上卦 */
  function mutualHexagram(lines) {
    var bits = lines.map(lineBit);
    var lower = trigramByBits(bits.slice(1, 4));
    var upper = trigramByBits(bits.slice(2, 5));
    return hexagramInfo(upper, lower);
  }

  function trigramLines(num, moving, offset) {
    return T[num].bits.map(function (bit, i) {
      var pos = offset + i + 1;
      if (pos === moving) return bit ? 9 : 6;
      return bit ? 7 : 8;
    });
  }

  function tiYong(upper, lower, moving) {
    var yong, ti, where;
    if (moving <= 3) { yong = lower; ti = upper; where = '动爻在下卦'; }
    else { yong = upper; ti = lower; where = '动爻在上卦'; }
    return {
      ti: T[ti].name, yong: T[yong].name,
      note: where + '，故' + T[yong].name + '为用卦（所问之事），' + T[ti].name + '为体卦（问事之人）'
    };
  }

  function assemble(method, methodZh, lines, changingYao, extra) {
    var g = linesToHexagram(lines);
    var result = {
      method: method,
      methodZh: methodZh,
      lines: lines.map(function (v, i) {
        return {
          position: i + 1,
          positionZh: yaoName(i + 1, lineBit(v)),
          value: v,
          symbol: lineBit(v) ? '⚊' : '⚋',
          label: LABEL[v],
          changing: changingYao.indexOf(i + 1) !== -1
        };
      }),
      changingYao: changingYao.slice(),
      hexagram: hexagramInfo(g.upper, g.lower),
      mutualHexagram: mutualHexagram(lines)
    };
    if (changingYao.length) {
      var c = lines.map(changedValue);
      var cg = linesToHexagram(c);
      result.changedHexagram = hexagramInfo(cg.upper, cg.lower);
    }
    if (extra) Object.keys(extra).forEach(function (k) { result[k] = extra[k]; });
    return result;
  }

  /* 铜钱法：三枚铜钱，字=3、背=2，三数之和 6/7/8/9；6 老阴、9 老阳为变爻 */
  function randomBit() {
    if (global.crypto && global.crypto.getRandomValues) {
      var a = new Uint8Array(1);
      global.crypto.getRandomValues(a);
      return a[0] & 1;
    }
    return Math.random() < 0.5 ? 0 : 1;
  }

  function coin() {
    var lines = [], changing = [], tosses = [];
    for (var i = 0; i < 6; i++) {
      var coins = [randomBit(), randomBit(), randomBit()].map(function (b) { return b ? 3 : 2; });
      var total = coins[0] + coins[1] + coins[2];
      lines.push(total);
      if (total === 6 || total === 9) changing.push(i + 1);
      tosses.push({
        toss: i + 1,
        coins: coins.map(function (c) { return c === 3 ? '字' : '背'; }),
        sum: total,
        yao: YAO_TEXT[total]
      });
    }
    return assemble('coin', '铜钱起卦（六爻摇卦）', lines, changing, { tossProcess: tosses });
  }

  function number(n1, n2) {
    if (!(n1 > 0 && n2 > 0)) throw new Error('数字起卦需要两个正整数');
    var upper = n1 % 8 || 8;
    var lower = n2 % 8 || 8;
    var moving = (n1 + n2) % 6 || 6;
    var lines = trigramLines(lower, moving, 0).concat(trigramLines(upper, moving, 3));
    return assemble('number', '数字起卦（梅花易数）', lines, [moving], {
      input: { num1: n1, num2: n2 },
      calculation: {
        upper: n1 + ' % 8 = ' + upper + '（' + T[upper].name + '）',
        lower: n2 + ' % 8 = ' + lower + '（' + T[lower].name + '）',
        moving: '(' + n1 + '+' + n2 + ') % 6 = ' + moving + '（第' + YAO[moving - 1] + '爻动）'
      },
      tiYong: tiYong(upper, lower, moving)
    });
  }

  function time(now) {
    var d = now || new Date();
    var y = d.getFullYear(), m = d.getMonth() + 1, day = d.getDate(),
        h = d.getHours(), mi = d.getMinutes();
    var upper = (y + m + day) % 8 || 8;
    var lower = (y + m + day + h) % 8 || 8;
    var moving = (y + m + day + h + mi) % 6 || 6;
    var lines = trigramLines(lower, moving, 0).concat(trigramLines(upper, moving, 3));
    var pad = function (n) { return n < 10 ? '0' + n : '' + n; };
    return assemble('time', '时间起卦（梅花易数）', lines, [moving], {
      time: y + '-' + pad(m) + '-' + pad(day) + ' ' + pad(h) + ':' + pad(mi),
      calculation: {
        upper: '(' + y + '+' + m + '+' + day + ') % 8 = ' + upper + '（' + T[upper].name + '）',
        lower: '(' + y + '+' + m + '+' + day + '+' + h + ') % 8 = ' + lower + '（' + T[lower].name + '）',
        moving: '(' + y + '+' + m + '+' + day + '+' + h + '+' + mi + ') % 6 = ' + moving + '（第' + YAO[moving - 1] + '爻动）'
      },
      tiYong: tiYong(upper, lower, moving)
    });
  }

  var api = {
    coin: coin, number: number, time: time,
    yaoName: yaoName, lineBit: lineBit,
    linesToHexagram: linesToHexagram, hexagramInfo: hexagramInfo,
    mutualHexagram: mutualHexagram, tiYong: tiYong,
    trigrams: T, hexagrams: H
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.YJ = api;
})(typeof window !== 'undefined' ? window : globalThis);
