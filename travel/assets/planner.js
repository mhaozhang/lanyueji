/* 行程拼装：选城市 → 选天数与偏好 → 生成每日清单（全本地，不上传） */
(function () {
  var W = window, D = document, T = W.TV;
  var C = W.TV_CITIES || [];
  var prefs = { spot: true, food: true, her: true, slow: false };
  var lastText = '';

  function fillSelect() {
    var s = D.getElementById('planCity');
    s.innerHTML = C.map(function (c) {
      return '<option value="' + T.esc(c.name) + '">' + T.esc(c.name) + ' · ' + T.esc(c.prov) + '</option>';
    }).join('');
    var p = T.qs('city'); if (p && T.byName(p)) s.value = p;
  }
  function pad(arr, n) {
    var out = [], i;
    for (i = 0; i < n; i++) out.push(arr[i % arr.length]);
    return out;
  }
  function build() {
    var c = T.byName(D.getElementById('planCity').value) || C[0];
    var days = parseInt(D.getElementById('planDays').value, 10) || 3;
    D.getElementById('planDaysVal').textContent = days + ' 天（城市建议 ' + c.days + ' 天）';
    var perDay = prefs.slow ? 3 : 4;
    // 按类别交错排列，避免一天全是古迹或全是小吃
    var buckets = [];
    if (prefs.spot) buckets.push(c.spots.map(function (x) { return { t: '好玩', n: x.n, d: x.d }; }));
    if (prefs.her) buckets.push(c.heritage.map(function (x) {
      return { t: '古迹', n: x.n + (x.wh ? ' ◆' : ''), d: x.era + ' · ' + x.d };
    }));
    if (prefs.food) buckets.push(c.foods.map(function (x) { return { t: '风味', n: x.n, d: x.d }; }));
    if (!buckets.length) buckets.push(c.spots.map(function (x) { return { t: '好玩', n: x.n, d: x.d }; }));
    var pool = [], mx = 0, bi, ii;
    for (bi = 0; bi < buckets.length; bi++) mx = Math.max(mx, buckets[bi].length);
    for (ii = 0; ii < mx; ii++) {
      for (bi = 0; bi < buckets.length; bi++) if (buckets[bi][ii]) pool.push(buckets[bi][ii]);
    }
    var pick = pad(pool, days * perDay);
    var html = '<div class="plan-summary"><b>' + T.esc(c.name) + ' · ' + T.esc(c.alias) + '</b>　' +
      days + ' 天 / ' + T.esc(c.seasons.join('、')) + ' 最宜　｜　' + T.esc(c.best) +
      '　｜　本站建议 ' + c.days + ' 天，可按节奏增减。</div>';
    var lines = ['【' + c.name + ' · ' + days + ' 天行程】', c.tagline, '最佳季节：' + c.best, ''];
    for (var d = 0; d < days; d++) {
      var theme = c.themes[d % c.themes.length];
      html += '<section class="day"><h4>第 ' + (d + 1) + ' 天 · ' + T.esc(T.themeName(theme)) + '</h4>' +
        '<div class="dsub">DAY ' + ('0' + (d + 1)) + ' · ' + perDay + ' 站 · 慢节奏' + (prefs.slow ? '开' : '关') + '</div><ul>';
      lines.push('第 ' + (d + 1) + ' 天 · ' + T.themeName(theme));
      for (var k = 0; k < perDay; k++) {
        var x = pick[d * perDay + k];
        html += '<li><b>[' + T.esc(x.t) + '] ' + T.esc(x.n) + '</b>　' + T.esc(x.d) + '</li>';
        lines.push('  [' + x.t + '] ' + x.n + ' — ' + x.d);
      }
      html += '</ul></section>';
      lines.push('');
    }
    html += '<section class="day"><h4>出行贴士</h4><ul>' + c.tips.map(function (t) {
      lines.push('贴士：' + t);
      return '<li>' + T.esc(t) + '</li>';
    }).join('') + '</ul></section>';
    lines.push('资料整理自行旅中国，具体开放时间与预约以官方公告为准。');
    D.getElementById('planOut').innerHTML = html;
    lastText = lines.join('\n');
    drawSeason(c);
    T.fade(D.getElementById('planOut'));
  }
  function drawSeason(c) {
    var cv = D.getElementById('seasonCanvas');
    if (!cv || !cv.getContext) return;
    var w = cv.width = Math.max(320, cv.parentNode.clientWidth - 20), h = cv.height = 170;
    var g = cv.getContext('2d');
    g.fillStyle = '#fffdf7'; g.fillRect(0, 0, w, h);
    var L = 34, R = 12, T0 = 18, B = 30;
    g.strokeStyle = '#ece5d8'; g.lineWidth = 1;
    for (var i = 0; i <= 4; i++) {
      var y = T0 + (h - T0 - B) * i / 4;
      g.beginPath(); g.moveTo(L, y); g.lineTo(w - R, y); g.stroke();
    }
    // 月适宜度：以城市最佳季节为中心的高斯形曲线
    var centers = { '春': 4, '夏': 7, '秋': 10, '冬': 1 };
    var cs = c.seasons.map(function (s) { return centers[s] || 7; });
    function score(m) {
      var best = 0, j;
      for (j = 0; j < cs.length; j++) {
        var diff = Math.abs(m - cs[j]);
        diff = Math.min(diff, 12 - diff);
        best = Math.max(best, Math.exp(-diff * diff / 7));
      }
      return 0.28 + 0.68 * best;
    }
    var pts = [], m;
    for (m = 1; m <= 12; m++) {
      var x = L + (w - L - R) * (m - 1) / 11;
      pts.push([x, T0 + (h - T0 - B) * (1 - score(m))]);
    }
    g.beginPath();
    g.moveTo(pts[0][0], h - B);
    for (i = 0; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.lineTo(pts[pts.length - 1][0], h - B); g.closePath();
    g.fillStyle = 'rgba(47,117,108,.16)'; g.fill();
    g.beginPath();
    for (i = 0; i < pts.length; i++) {
      if (i === 0) g.moveTo(pts[i][0], pts[i][1]); else g.lineTo(pts[i][0], pts[i][1]);
    }
    g.strokeStyle = '#2f756c'; g.lineWidth = 2.4; g.stroke();
    for (i = 0; i < pts.length; i++) {
      g.beginPath(); g.arc(pts[i][0], pts[i][1], 2.6, 0, Math.PI * 2);
      g.fillStyle = '#b8402f'; g.fill();
    }
    g.fillStyle = '#8c918a'; g.font = '11px monospace';
    for (m = 1; m <= 12; m++) {
      var xx = L + (w - L - R) * (m - 1) / 11;
      g.fillText(String(m), xx - 3, h - 12);
    }
    g.fillStyle = '#59615d'; g.font = '12px sans-serif';
    g.fillText('月度适宜度（按城市最佳季节估算，仅作参考）', L + 4, 14);
  }
  function copy() {
    if (!lastText) return;
    var b = D.getElementById('planCopy');
    function ok() {
      b.textContent = '已复制 ✓';
      setTimeout(function () { b.textContent = '复制行程文本'; }, 1800);
    }
    function fallback() {
      var ta = D.createElement('textarea');
      ta.value = lastText; ta.style.position = 'fixed'; ta.style.opacity = '0';
      D.body.appendChild(ta); ta.select();
      var done = false;
      try { done = D.execCommand('copy'); } catch (e) { done = false; }
      D.body.removeChild(ta);
      if (done) { ok(); return; }
      var box = D.getElementById('planFallback');
      if (!box) {
        box = D.createElement('textarea');
        box.id = 'planFallback';
        box.style.cssText = 'width:100%;height:180px;margin-top:14px;padding:10px;border:1px solid #ded5c4;border-radius:8px;background:#fbf7ee;resize:vertical;font-size:12.5px';
        D.querySelector('.plan-form').appendChild(box);
      }
      box.value = lastText; box.style.display = 'block'; box.focus(); box.select();
      b.textContent = '已展开文本，请手动复制';
      setTimeout(function () { b.textContent = '复制行程文本'; }, 2400);
    }
    if (W.navigator.clipboard && W.navigator.clipboard.writeText) {
      W.navigator.clipboard.writeText(lastText).then(ok, fallback);
    } else fallback();
  }
  T.ready(function () {
    fillSelect();
    D.getElementById('planDays').addEventListener('input', build);
    D.getElementById('planCity').addEventListener('change', build);
    D.getElementById('planGo').addEventListener('click', build);
    D.getElementById('planCopy').addEventListener('click', copy);
    D.getElementById('planRandom').addEventListener('click', function () {
      var c = C[Math.floor(Math.random() * C.length)];
      D.getElementById('planCity').value = c.name; build();
    });
    D.getElementById('planPrefs').addEventListener('click', function (e) {
      // label 内嵌 checkbox 时浏览器会把点击转发给 input，忽略这一次以免状态被切回
      if (e.target && e.target.tagName === 'INPUT') return;
      var l = e.target.closest ? e.target.closest('label') : null;
      if (!l) return;
      var k = l.getAttribute('data-k');
      prefs[k] = !prefs[k];
      l.classList.toggle('on', prefs[k]);
      build();
    });
    build();
  });
})();
