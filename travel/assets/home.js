/* 首页：精选目的地 / 玩法 / 季节 / 素材来源 */
(function () {
  var W = window, D = document, T = W.TV;
  var C = W.TV_CITIES || [], TH = W.TV_THEMES || [], SE = W.TV_SEASONS || [], SO = W.TV_SOURCES || [];

  function stat() {
    var spots = 0, foods = 0, hers = 0;
    C.forEach(function (c) { spots += c.spots.length; foods += c.foods.length; hers += c.heritage.length; });
    var provs = {}; C.forEach(function (c) { provs[c.prov] = 1; });
    var host = D.getElementById('heroStat');
    if (!host) return;
    host.innerHTML =
      '<div class="stat"><b>' + C.length + '</b><span>座城市</span></div>' +
      '<div class="stat"><b>' + Object.keys(provs).length + '</b><span>省级行政区</span></div>' +
      '<div class="stat"><b>' + (spots + foods + hers) + '</b><span>条去处与风味</span></div>' +
      '<div class="stat"><b>' + (W.TV_ROUTES || []).length + '</b><span>条主题线路</span></div>';
  }
  function picks() {
    var host = D.getElementById('pickGrid');
    if (!host) return;
    var names = ['北京', '西安', '杭州', '成都', '桂林', '敦煌'];
    host.innerHTML = names.map(function (n) {
      var c = T.byName(n);
      if (!c) return '';
      return '<article class="card pick fade">' + T.cover(c, false) +
        '<div class="pick-line"><b>' + T.esc(c.tagline) + '</b><span>' + c.days + ' 天</span></div>' +
        '<p>' + T.esc(c.intro) + '</p>' +
        '<div class="pick-foot">' + c.themes.slice(0, 3).map(function (t) {
          return '<span class="chip">' + T.esc(T.themeName(t)) + '</span>';
        }).join('') + '<a class="btn ghost small" href="cities.html?city=' + encodeURIComponent(c.name) + '">看详情 →</a></div></article>';
    }).join('');
  }
  function themes() {
    var host = D.getElementById('themeGrid');
    if (!host) return;
    host.innerHTML = TH.map(function (t) {
      var n = C.filter(function (c) { return c.themes.indexOf(t.id) >= 0; }).length;
      return '<a class="theme-tile fade" href="cities.html?theme=' + encodeURIComponent(t.id) + '">' +
        '<b>' + T.esc(t.name) + '</b><span>' + T.esc(t.sub) + ' · ' + n + ' 城</span></a>';
    }).join('');
  }
  function seasons() {
    var host = D.getElementById('seasonGrid');
    if (!host) return;
    host.innerHTML = SE.map(function (s) {
      var n = C.filter(function (c) { return c.seasons.indexOf(s.id) >= 0; }).length;
      return '<div class="season-tile fade"><b>' + s.name + '</b>' +
        '<span class="m">' + s.months + ' · ' + n + ' 城适宜</span>' +
        '<p>' + T.esc(s.note) + '</p></div>';
    }).join('');
  }
  function sources() {
    var host = D.getElementById('sourceList');
    if (!host) return;
    host.innerHTML = SO.map(function (s) {
      return '<div class="source-row fade"><div class="tag"><span class="chip plain">' + T.esc(s.tag) + '</span></div>' +
        '<div class="txt"><b>' + T.esc(s.name) + '</b><p>' + T.esc(s.note) + '</p>' +
        '<a href="' + T.esc(s.url) + '" target="_blank" rel="noopener">' + T.esc(s.url) + '</a></div></div>';
    }).join('');
  }
  T.ready(function () {
    stat(); picks(); themes(); seasons(); sources(); T.fade();
  });
})();
