/* 主题线路：六条把城市串起来的走法 */
(function () {
  var W = window, D = document, T = W.TV;
  var RT = W.TV_ROUTES || [], C = W.TV_CITIES || [];
  var st = 'all';
  function seasonOf(name) {
    var c = T.byName(name);
    return c ? c.seasons[0] : '';
  }
  function card(r, i) {
    return '<article class="card route-card fade"><div class="route-top" style="background:' + r.color + '">' +
      '<div class="rid">ROUTE ' + ('0' + (i + 1)) + '</div><h3>' + T.esc(r.name) + '</h3>' +
      '<p>' + T.esc(r.sub) + '</p></div><div class="route-body">' +
      '<div class="route-cities">' + r.cities.map(function (n) {
        return '<a href="cities.html?city=' + encodeURIComponent(n) + '"><span>' + T.esc(n) + ' · ' + T.esc(seasonOf(n)) + '</span></a>';
      }).join('') + '</div>' +
      '<div class="route-stops">' + r.stops.map(function (s) {
        return '<div class="route-stop">' + T.esc(s) + '</div>';
      }).join('') + '</div>' +
      '<div class="route-meta"><span>建议 ' + T.esc(r.days) + '</span>' +
      '<span>最佳季节 · ' + T.esc(r.season) + '</span><span>' + r.cities.length + ' 城</span></div></div></article>';
  }
  function apply() {
    var list = RT.filter(function (r) { return st === 'all' || r.season === st; });
    D.getElementById('routeCount').textContent = '共 ' + list.length + ' / ' + RT.length + ' 条线路';
    var g = D.getElementById('routeGrid');
    g.innerHTML = list.length ? list.map(function (r, i) { return card(r, RT.indexOf(r)); }).join('') :
      '<div class="empty">这个季节没有推荐线路，看看全部。</div>';
    T.fade(g);
    var cs = D.querySelectorAll('#fSeason .fchip');
    for (var i = 0; i < cs.length; i++) cs[i].classList.toggle('on', cs[i].getAttribute('data-v') === st);
  }
  T.ready(function () {
    var s = T.qs('season'); if (s) st = s;
    D.getElementById('fSeason').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.fchip') : null;
      if (!b) return;
      st = b.getAttribute('data-v'); apply();
    });
    D.getElementById('routeNote').innerHTML =
      '全站 ' + C.length + ' 座城市可自由组合；线路只是把「玩法相近、季节相合」的城市排成一条便于参考的顺序，不含购票与交通预订。';
    apply(); T.fade();
  });
})();
