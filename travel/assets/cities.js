/* 城市库：大区 / 玩法 / 季节 / 关键词筛选 + 城市详情 */
(function () {
  var W = window, D = document, T = W.TV;
  var C = W.TV_CITIES || [], R = W.TV_REGIONS || [], TH = W.TV_THEMES || [], SE = W.TV_SEASONS || [];
  var st = { region: 'all', theme: 'all', season: 'all', kw: '', sort: 'default', open: '' };

  function chips(host, list, key, allLabel) {
    var defs = [{ v: 'all', t: allLabel }].concat(list);
    host.innerHTML = defs.map(function (d) {
      return '<button type="button" class="fchip' + (st[key] === d.v ? ' on' : '') +
        '" data-k="' + key + '" data-v="' + T.esc(d.v) + '">' + T.esc(d.t) + '</button>';
    }).join('');
  }
  function buildFilters() {
    chips(D.getElementById('fRegion'), R.map(function (r) { return { v: r.id, t: r.name }; }), 'region', '全部大区');
    chips(D.getElementById('fTheme'), TH.map(function (t) { return { v: t.id, t: t.name }; }), 'theme', '全部玩法');
    chips(D.getElementById('fSeason'), SE.map(function (s) { return { v: s.id, t: s.name }; }), 'season', '全年');
  }
  function initEvents() {
    D.getElementById('fBox').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.fchip') : null;
      if (!b) return;
      st[b.getAttribute('data-k')] = b.getAttribute('data-v');
      buildFilters(); apply();
    });
    D.getElementById('fSearch').addEventListener('input', function (e) {
      st.kw = e.target.value.trim().toLowerCase(); apply();
    });
    D.getElementById('fSort').addEventListener('change', function (e) {
      st.sort = e.target.value; apply();
    });
  }
  function items(list, kind) {
    return list.map(function (x) {
      return '<div class="ditem"><b>' + T.esc(x.n) + '</b>' +
        (kind === 'her' ? '<span class="k">' + T.esc(x.era) + '</span>' +
          (x.wh ? '<span class="wh">◆ 世界遗产</span>' : '') : '') +
        '<p>' + T.esc(x.d) + (kind !== 'her' ? '<span class="k">' + T.esc(x.k) + '</span>' : '') + '</p></div>';
    }).join('');
  }
  function detail(c) {
    return '<div class="detail"><p class="prose">' + T.esc(c.intro) + '</p>' +
      '<h4>城市沿革</h4><p class="prose">' + T.esc(c.history) + '</p>' +
      '<h4>最佳季节 · ' + T.esc(c.best) + '</h4>' +
      '<h4>好玩去处 · ' + c.spots.length + '</h4><div class="dlist">' + items(c.spots, 'spot') + '</div>' +
      '<h4>代表风味 · ' + c.foods.length + '</h4><div class="dlist">' + items(c.foods, 'food') + '</div>' +
      '<h4>历史古迹 · ' + c.heritage.length + '</h4><div class="dlist">' + items(c.heritage, 'her') + '</div>' +
      '<h4>出行贴士</h4><ul class="tips">' + c.tips.map(function (t) {
        return '<li>' + T.esc(t) + '</li>';
      }).join('') + '</ul></div>';
  }
  function card(c) {
    return '<article class="card city-card fade' + (st.open === c.name ? ' open' : '') + '" data-name="' + T.esc(c.name) + '">' +
      T.cover(c, true) + '<div class="pad">' +
      '<div class="tagline">' + T.esc(c.tagline) + '</div>' +
      '<div class="meta"><span>' + T.esc(T.regionName(c.region)) + ' · ' + T.esc(c.prov) + '</span>' +
      '<span>建议 ' + c.days + ' 天</span><span>' + T.esc(c.seasons.join(' / ')) + ' 最佳</span></div>' +
      '<div class="chips">' + c.themes.map(function (t) {
        return '<span class="chip">' + T.esc(T.themeName(t)) + '</span>';
      }).join('') + '</div>' +
      '<div class="ministat"><span>好玩 <b>' + c.spots.length + '</b></span>' +
      '<span>风味 <b>' + c.foods.length + '</b></span>' +
      '<span>古迹 <b>' + c.heritage.length + '</b></span>' +
      '<span>世遗 <b>' + c.heritage.filter(function (h) { return h.wh; }).length + '</b></span></div>' +
      '<button type="button" class="toggle">展开城市档案 ↓</button>' + detail(c) + '</div></article>';
  }
  function match(c) {
    if (st.region !== 'all' && c.region !== st.region) return false;
    if (st.theme !== 'all' && c.themes.indexOf(st.theme) < 0) return false;
    if (st.season !== 'all' && c.seasons.indexOf(st.season) < 0) return false;
    if (st.kw) {
      var hay = [c.name, c.alias, c.prov, c.tagline, c.intro].join(' ') +
        c.spots.map(function (x) { return x.n + x.d; }).join('') +
        c.foods.map(function (x) { return x.n + x.d; }).join('') +
        c.heritage.map(function (x) { return x.n + x.d; }).join('');
      if (hay.toLowerCase().indexOf(st.kw) < 0) return false;
    }
    return true;
  }
  function apply() {
    var list = C.filter(match);
    if (st.sort === 'days') list.sort(function (a, b) { return b.days - a.days || a.name.localeCompare(b.name, 'zh'); });
    if (st.sort === 'heritage') list.sort(function (a, b) {
      return b.heritage.filter(function (h) { return h.wh; }).length - a.heritage.filter(function (h) { return h.wh; }).length;
    });
    D.getElementById('cityCount').textContent = '共 ' + list.length + ' / ' + C.length + ' 座城市';
    var g = D.getElementById('cityGrid');
    g.innerHTML = list.length ? list.map(card).join('') : '<div class="empty">没有匹配的城市，换个条件试试。</div>';
    T.fade(g);
  }
  T.ready(function () {
    var r = T.qs('region'), t = T.qs('theme'), c = T.qs('city'), s = T.qs('season');
    if (r) st.region = r;
    if (t) st.theme = t;
    if (s) st.season = s;
    if (c) { st.open = c; st.kw = c; var inp = D.getElementById('fSearch'); inp.value = c; }
    buildFilters(); initEvents(); apply();
    D.getElementById('cityGrid').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.toggle') : null;
      if (!b) return;
      var cardEl = b.closest('.city-card');
      cardEl.classList.toggle('open');
      b.textContent = cardEl.classList.contains('open') ? '收起城市档案 ↑' : '展开城市档案 ↓';
    });
    if (c) {
      var el = D.querySelector('.city-card.open');
      if (el) setTimeout(function () { el.scrollIntoView({ block: 'center' }); }, 120);
    }
  });
})();
