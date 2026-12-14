/* US Drama Hub · 零依赖静态版
 * 数据：TVmaze 公开 API（官方 CORS *），浏览器直连，8s 超时 + 10 分钟内存缓存
 * 路由：hash（#/、#/search、#/shows/:id、#/schedule、#/favorites），不需要服务器 rewrite
 * 收藏：localStorage，key 与 Next 版共用
 * 只展示元数据，不含任何播放/下载/盗版功能。
 */
(function () {
  'use strict';

  var API = 'https://api.tvmaze.com';
  var CACHE = new Map();
  var TTL = 10 * 60 * 1000;
  var TIMEOUT = 8000;
  var FAV_KEY = 'us-drama-hub:favorites:v1';
  var FAV_EVENT = 'usdh:favorites-changed';
  var app = document.getElementById('app');
  var nav = document.getElementById('nav');
  var favCount = document.getElementById('fav-count');
  var token = 0;

  /* ---------- 基础工具 ---------- */
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function strip(v) {
    if (!v) return '';
    return String(v).replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ').trim();
  }
  function trunc(v, n) { return v && v.length > n ? v.slice(0, n).trimEnd() + '…' : (v || ''); }
  function O(v) { return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }
  function A(v) { return Array.isArray(v) ? v : []; }
  function S(v) { return typeof v === 'string' && v.length ? v : null; }
  function N(v) { return typeof v === 'number' && isFinite(v) ? v : null; }
  function IMG(v) { var o = O(v); return { medium: S(o.medium), original: S(o.original) }; }
  function RATING(v) { return N(O(v).average); }
  function fmtRating(v) { return typeof v === 'number' ? v.toFixed(1) : '—'; }
  function epCode(s, n) { return s == null || n == null ? '特别篇' : 'S' + String(s).padStart(2, '0') + 'E' + String(n).padStart(2, '0'); }
  function iso(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function addDays(d, n) { var c = new Date(d); c.setDate(c.getDate() + n); return c; }
  function dayLabel(s) {
    var p = s.split('-').map(Number);
    if (p.length !== 3) return s;
    var w = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][new Date(p[0], p[1] - 1, p[2]).getDay()];
    return p[1] + ' 月 ' + p[2] + ' 日 · ' + w;
  }
  function yearOf(s) { return s && /^\d{4}/.test(s) ? Number(s.slice(0, 4)) : null; }

  /* ---------- API（唯一外部请求出口） ---------- */
  function api(path) {
    var url = API + path;
    var hit = CACHE.get(url);
    if (hit && Date.now() - hit.at < TTL) return Promise.resolve(hit.data);
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, TIMEOUT);
    return fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (data) { CACHE.set(url, { at: Date.now(), data: data }); return data; })
      .catch(function (e) { throw new Error(/abort/i.test(e.message || '') ? '请求超时' : '请求失败：' + (e.message || '未知错误')); })
      .finally(function () { clearTimeout(timer); });
  }
  function mapLimit(items, limit, task) {
    var out = new Array(items.length), cursor = 0;
    var workers = [];
    for (var w = 0; w < Math.min(limit, Math.max(items.length, 1)); w++) {
      workers.push((function () {
        return (function step() {
          var i = cursor++;
          if (i >= items.length) return Promise.resolve();
          return Promise.resolve().then(function () { return task(items[i], i); })
            .then(function (r) { out[i] = r; return step(); });
        })();
      })());
    }
    return Promise.all(workers).then(function () { return out; });
  }
  function soft(p, fallback, label, errors) {
    return p.catch(function (e) { errors.push(label + '：' + e.message); return fallback; });
  }

  /* ---------- 安全解析 ---------- */
  function parseShow(raw) {
    var o = O(raw), id = N(o.id), name = S(o.name);
    if (id == null || !name) return null;
    return {
      id: id, name: name, type: S(o.type), language: S(o.language),
      genres: A(o.genres).map(S).filter(Boolean), status: S(o.status),
      premiered: S(o.premiered), ended: S(o.ended), runtime: N(o.runtime) ?? N(o.averageRuntime),
      rating: RATING(o.rating), image: IMG(o.image), summary: S(o.summary),
      officialSite: S(o.officialSite), networkName: S(O(o.network).name),
      webChannelName: S(O(o.webChannel).name)
    };
  }
  function parseSeason(raw) {
    var o = O(raw), id = N(o.id);
    if (id == null) return null;
    return { id: id, number: N(o.number), name: S(o.name), episodeOrder: N(o.episodeOrder), premiereDate: S(o.premiereDate), image: IMG(o.image) };
  }
  function parseEpisode(raw) {
    var o = O(raw), id = N(o.id);
    if (id == null) return null;
    return { id: id, name: S(o.name), season: N(o.season), number: N(o.number), airdate: S(o.airdate), airtime: S(o.airtime), runtime: N(o.runtime), rating: RATING(o.rating), summary: S(o.summary) };
  }
  function parseCast(raw) {
    var o = O(raw), p = O(o.person), id = N(p.id), name = S(p.name);
    if (id == null || !name) return null;
    return { id: id, name: name, image: IMG(p.image), characterName: S(O(o.character).name) };
  }
  function parseImage(raw) {
    var o = O(raw), id = N(o.id), r = O(o.resolutions);
    if (id == null) return null;
    return { id: id, type: S(o.type), main: o.main === true, original: S(O(r.original).url), medium: S(O(r.medium).url) };
  }
  function parseSchedule(raw) {
    var o = O(raw), id = N(o.id);
    if (id == null) return null;
    return { id: id, name: S(o.name), season: N(o.season), number: N(o.number), airdate: S(o.airdate), airtime: S(o.airtime), summary: S(o.summary), show: parseShow(o.show) };
  }

  function searchShows(q) {
    return api('/search/shows?q=' + encodeURIComponent(q)).then(function (raw) {
      return A(raw).map(function (x) { return parseShow(O(x).show); }).filter(Boolean);
    });
  }
  function getShowBundle(id) {
    var errors = [];
    return Promise.all([
      soft(api('/shows/' + id).then(parseShow), null, '剧集主信息', errors),
      soft(api('/shows/' + id + '/cast').then(function (r) { return A(r).map(parseCast).filter(Boolean); }), [], '演员表', errors),
      soft(api('/shows/' + id + '/seasons').then(function (r) { return A(r).map(parseSeason).filter(Boolean); }), [], '分季列表', errors),
      soft(api('/shows/' + id + '/episodes').then(function (r) { return A(r).map(parseEpisode).filter(Boolean); }), [], '分集列表', errors),
      soft(api('/shows/' + id + '/images').then(function (r) { return A(r).map(parseImage).filter(Boolean); }), [], '剧照', errors)
    ]).then(function (r) {
      var images = r[4];
      var bgs = images.filter(function (i) { return i.type === 'background' && i.original; });
      var bg = (bgs.filter(function (i) { return i.main; })[0] || bgs[0] || {}).original ||
               (images.filter(function (i) { return i.type === 'poster' && i.original; })[0] || {}).original || null;
      return { show: r[0], cast: r[1], seasons: r[2], episodes: r[3], background: bg, errors: errors };
    });
  }
  function getSchedule(country, date) {
    return api('/schedule?country=' + encodeURIComponent(country) + '&date=' + encodeURIComponent(date))
      .then(function (raw) { return A(raw).map(parseSchedule).filter(Boolean); });
  }
  function getWeek(country) {
    var today = new Date();
    var dates = [];
    for (var i = 0; i < 7; i++) dates.push(iso(addDays(today, i)));
    return mapLimit(dates, 3, function (date) {
      return getSchedule(country, date).then(function (entries) { return { date: date, entries: entries, error: null }; })
        .catch(function (e) { return { date: date, entries: [], error: e.message }; });
    });
  }

  /* ---------- 种子 → 卡片（带兜底） ---------- */
  function seedFallback(s) {
    return { id: null, name: s.name, subtitle: s.tvmazeSearchName, year: s.year, rating: s.rating,
      ratingLabel: '种子评分', genres: s.genre, image: null, summary: s.summary,
      source: 'seed', tvmazeSearchName: s.tvmazeSearchName };
  }
  function resolveSeed(s) {
    var fb = seedFallback(s);
    return searchShows(s.tvmazeSearchName).then(function (list) {
      var show = list[0];
      if (!show) return fb;
      return { id: show.id, name: s.name, subtitle: show.name, year: yearOf(show.premiered) ?? s.year,
        rating: show.rating ?? s.rating, ratingLabel: show.rating != null ? 'TVmaze' : '种子评分',
        genres: show.genres.length ? show.genres : s.genre,
        image: show.image.medium || show.image.original,
        summary: strip(show.summary) || s.summary, source: 'tvmaze', tvmazeSearchName: s.tvmazeSearchName };
    }).catch(function () { return fb; });
  }
  function showToCard(show) {
    return { id: show.id, name: show.name, subtitle: null, year: yearOf(show.premiered),
      rating: show.rating, ratingLabel: 'TVmaze', genres: show.genres,
      image: show.image.medium || show.image.original, summary: strip(show.summary),
      source: 'tvmaze', tvmazeSearchName: show.name };
  }

  /* ---------- 收藏（localStorage） ---------- */
  function readFavs() {
    try {
      var raw = localStorage.getItem(FAV_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(function (x) { return x && typeof x.id === 'number' && typeof x.name === 'string'; });
    } catch (e) { return []; }
  }
  function writeFavs(items) {
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify(items));
      window.dispatchEvent(new Event(FAV_EVENT));
    } catch (e) { /* 无痕模式等，静默降级 */ }
  }
  function isFav(id) { return readFavs().some(function (f) { return f.id === id; }); }
  function toggleFav(item) {
    var items = readFavs();
    var exists = items.some(function (f) { return f.id === item.id; });
    if (exists) items = items.filter(function (f) { return f.id !== item.id; });
    else items.unshift(Object.assign({}, item, { addedAt: Date.now() }));
    writeFavs(items);
    return !exists;
  }
  function removeFav(id) { writeFavs(readFavs().filter(function (f) { return f.id !== id; })); }
  function updateNav(active) {
    Array.prototype.forEach.call(nav.querySelectorAll('a'), function (a) {
      a.classList.toggle('active', a.getAttribute('data-nav') === active);
    });
    var n = readFavs().length;
    favCount.textContent = String(n);
    favCount.hidden = n === 0;
  }

  /* ---------- HTML 片段 ---------- */
  function notice(title, msg, hint) {
    return '<div class="notice" role="alert"><strong>⚠ ' + esc(title) + '</strong><p>' + esc(msg) + '</p>' +
      (hint ? '<p class="hint">' + esc(hint) + '</p>' : '') + '</div>';
  }
  function cardHtml(c) {
    var href = c.id ? '#/shows/' + c.id : '#/search?q=' + encodeURIComponent(c.tvmazeSearchName);
    var poster = c.image
      ? '<img src="' + esc(c.image) + '" alt="' + esc(c.name) + ' 海报" loading="lazy">'
      : '<div class="ph">' + esc(c.name.slice(0, 8)) + '</div>';
    var genres = (c.genres || []).slice(0, 2).map(function (g) { return '<span class="chip">' + esc(g) + '</span>'; }).join('');
    return '<a class="card" href="' + href + '">' +
      '<div class="poster">' + poster + '<div class="mask"><span class="score">★ ' + fmtRating(c.rating) + '</span>' +
      '<span class="tiny muted">' + esc(c.ratingLabel) + '</span></div></div>' +
      '<div class="card-body"><div class="card-title" title="' + esc(c.name) + '">' + esc(c.name) + '</div>' +
      (c.subtitle ? '<div class="card-sub" title="' + esc(c.subtitle) + '">' + esc(c.subtitle) + '</div>' : '') +
      '<div class="card-meta"><span>' + (c.year || '年份未知') + '</span>' + genres + '</div>' +
      (c.summary ? '<div class="card-sum">' + esc(trunc(c.summary, 110)) + '</div>' : '') +
      '</div></a>';
  }
  function gridHtml(cards) { return '<div class="grid">' + cards.map(cardHtml).join('') + '</div>'; }
  function skeletonGrid(n) {
    var s = '';
    for (var i = 0; i < n; i++) {
      s += '<div class="card"><div class="poster skeleton" style="border-radius:0"></div>' +
           '<div class="card-body"><div class="skeleton" style="height:12px;width:80%"></div>' +
           '<div class="skeleton" style="height:10px;width:45%"></div>' +
           '<div class="skeleton" style="height:10px;width:100%"></div></div></div>';
    }
    return '<div class="grid">' + s + '</div>';
  }
  function sectionHead(id, title, sub, count) {
    return '<div class="section-head"><div><h2 id="' + id + '">' + esc(title) + '</h2>' +
      '<p class="sub">' + esc(sub) + '</p></div><span class="chip">' + count + ' 部</span></div>';
  }
  function heroHtml() {
    return '<section class="surface hero"><p class="eyebrow">TVmaze Public API · 无 Key</p>' +
      '<h1>找到下一部<span style="color:var(--amber)">值得追</span>的美剧</h1>' +
      '<p class="lead">经典高分与近期热门双栏目、按剧名搜索、分季分集、未来 7 天播出日历，以及只存在你自己浏览器里的收藏夹。本站只展示公开元数据，不提供播放与下载。</p>' +
      '<div class="row actions"><a class="btn btn-primary" href="#/search">搜索剧集 →</a>' +
      '<a class="btn btn-ghost" href="#/schedule">看播出日历</a></div></section>';
  }

  /* ---------- 视图：首页 ---------- */
  function renderHome(my) {
    updateNav('home');
    app.innerHTML = heroHtml() +
      '<div class="section">' + sectionHead('classic', '经典高分', '十部经得起重看的剧 · 评分优先取 TVmaze', 10) + skeletonGrid(10) + '</div>' +
      '<div class="section">' + sectionHead('trending', '近期热门', '新剧与回归季 · 查不到记录时保留种子展示', 4) + skeletonGrid(4) + '</div>';
    Promise.all([
      mapLimit(window.SEEDS.classics, 4, resolveSeed),
      mapLimit(window.SEEDS.trending, 4, resolveSeed)
    ]).then(function (r) {
      if (my !== token) return;
      var classics = r[0], trending = r[1];
      var missed = classics.concat(trending).filter(function (c) { return c.source === 'seed'; }).length;
      app.innerHTML = heroHtml() +
        (missed ? '<div style="margin-top:20px">' + notice('有 ' + missed + ' 部剧未能从 TVmaze 补全',
          '已自动使用静态种子数据展示，页面不会中断。', '常见原因：片名未收录、尚未开播，或接口临时限流。稍后刷新即可重试。') + '</div>' : '') +
        '<div class="section">' + sectionHead('classic', '经典高分', '十部经得起重看的剧 · 评分优先取 TVmaze', classics.length) + gridHtml(classics) + '</div>' +
        '<div class="section">' + sectionHead('trending', '近期热门', '新剧与回归季 · 查不到记录时保留种子展示', trending.length) + gridHtml(trending) + '</div>';
    }).catch(function () {
      if (my !== token) return;
      var all = window.SEEDS.classics.concat(window.SEEDS.trending).map(seedFallback);
      app.innerHTML = heroHtml() + '<div style="margin-top:20px">' + notice('TVmaze 暂时不可用', '首页已切换为纯静态种子展示。', '搜索、日历、详情需要接口恢复后才能使用。') + '</div>' +
        '<div class="section">' + sectionHead('classic', '经典高分', '静态种子数据', 10) + gridHtml(all.slice(0, 10)) + '</div>' +
        '<div class="section">' + sectionHead('trending', '近期热门', '静态种子数据', 4) + gridHtml(all.slice(10)) + '</div>';
    });
  }

  /* ---------- 视图：搜索 ---------- */
  var searchState = { query: '', results: [], error: null, genre: 'all', year: 'all', visible: 12 };
  function paintSearch() {
    var q = searchState.query;
    var results = searchState.results;
    var genres = Array.from(new Set(results.reduce(function (a, c) { return a.concat(c.genres || []); }, []))).sort();
    var years = Array.from(new Set(results.map(function (c) { return c.year; }).filter(function (y) { return y != null; }))).sort(function (a, b) { return b - a; });
    var filtered = results.filter(function (c) {
      if (searchState.genre !== 'all' && (c.genres || []).indexOf(searchState.genre) < 0) return false;
      if (searchState.year !== 'all' && String(c.year) !== searchState.year) return false;
      return true;
    });
    var shown = filtered.slice(0, searchState.visible);

    var html = '<h1>搜索剧集</h1><p class="lead small" style="margin-top:6px">按剧名检索 TVmaze，再按类型 / 年份筛选。</p>' +
      '<form id="search-form" class="row" style="margin-top:20px;flex-wrap:nowrap">' +
      '<input id="q" class="field" type="search" placeholder="输入剧名，例如 Breaking Bad / The Pitt" value="' + esc(q) + '">' +
      '<button class="btn btn-primary" type="submit">搜索</button></form>';

    if (searchState.error) html += '<div style="margin-top:16px">' + notice('TVmaze 暂时不可用', searchState.error, '首页种子数据不受影响，稍后可重试。') + '</div>';

    if (results.length) {
      html += '<div class="filter-bar"><label for="genre">类型</label><select id="genre" class="field"><option value="all">全部类型</option>' +
        genres.map(function (g) { return '<option value="' + esc(g) + '"' + (g === searchState.genre ? ' selected' : '') + '>' + esc(g) + '</option>'; }).join('') +
        '</select><label for="year">年份</label><select id="year" class="field"><option value="all">全部年份</option>' +
        years.map(function (y) { return '<option value="' + y + '"' + (String(y) === searchState.year ? ' selected' : '') + '>' + y + '</option>'; }).join('') +
        '</select><span class="tiny muted" style="margin-left:auto">共 ' + filtered.length + ' 部 · 已显示 ' + shown.length + ' 部</span></div>';
    }
    if (q && !searchState.error && !results.length) {
      html += '<div class="surface empty"><div class="ico">🔍</div><h3>没有找到「' + esc(q) + '」相关的剧集</h3><p>换个英文剧名试试，TVmaze 对英文剧名匹配更准确。</p></div>';
    }
    if (!q) html += '<div class="surface empty"><div class="ico">🎬</div><h3>输入剧名开始搜索</h3><p>搜索结果来自 TVmaze，可用类型和年份做二次筛选。</p></div>';
    if (shown.length) html += gridHtml(shown);
    if (shown.length < filtered.length) {
      html += '<div style="text-align:center;margin-top:22px"><button class="btn btn-ghost" data-action="load-more">加载更多（还有 ' + (filtered.length - shown.length) + ' 部）</button></div>';
    }
    app.innerHTML = html;
  }
  function renderSearch(route, my) {
    updateNav('search');
    var q = (route.params.get('q') || '').trim();
    if (q !== searchState.query) {
      searchState = { query: q, results: [], error: null, genre: 'all', year: 'all', visible: 12 };
    }
    if (!q) { paintSearch(); return; }
    app.innerHTML = '<h1>搜索剧集</h1><div style="margin-top:20px">' + skeletonGrid(12) + '</div>';
    searchShows(q).then(function (list) {
      if (my !== token) return;
      searchState.results = list.map(showToCard);
      searchState.error = null;
      paintSearch();
    }).catch(function (e) {
      if (my !== token) return;
      searchState.results = [];
      searchState.error = e.message;
      paintSearch();
    });
  }

  /* ---------- 视图：详情 ---------- */
  var currentDetail = null;
  function favButtonHtml(active) {
    return '<button class="btn ' + (active ? 'btn-primary' : 'btn-ghost') + '" data-action="fav-toggle" aria-pressed="' + active + '">' +
      '<span>' + (active ? '★' : '☆') + '</span> ' + (active ? '已收藏 · 点击取消' : '加入收藏') + '</button>';
  }
  function renderDetail(id, my) {
    updateNav('');
    app.innerHTML = '<div class="surface skeleton" style="height:220px"></div><div style="margin-top:20px">' + skeletonGrid(6) + '</div>';
    getShowBundle(id).then(function (b) {
      if (my !== token) return;
      var show = b.show;
      if (!show) {
        app.innerHTML = '<div class="surface empty"><div class="ico">🚫</div><h3>这部剧不存在（404）</h3><p>TVmaze 没有 ID 为 ' + esc(id) + ' 的剧集，或数据已删除。</p><p style="margin-top:14px"><a class="btn btn-ghost" href="#/">回首页</a></p></div>';
        return;
      }
      currentDetail = { id: show.id, name: show.name, year: yearOf(show.premiered), rating: show.rating,
        genres: show.genres, image: show.image.medium || show.image.original };
      var poster = currentDetail.image;
      var html = '<p><a class="tiny muted" href="#/">← 返回首页</a></p>';
      if (b.errors.length) html += '<div style="margin:14px 0">' + notice('部分数据未能获取', b.errors.join('；'), '其余内容正常展示，稍后刷新通常可恢复。') + '</div>';
      html += '<section class="surface detail-hero"' + (b.background ? ' style="background-image:linear-gradient(90deg,rgba(11,17,16,.96),rgba(11,17,16,.55)),url(' + esc(b.background) + ')"' : '') + '>' +
        '<div class="inner"><div class="detail-poster">' + (poster ? '<img src="' + esc(poster) + '" alt="' + esc(show.name) + ' 海报">' : '<div class="ph">' + esc(show.name) + '</div>') + '</div>' +
        '<div style="min-width:0"><p class="eyebrow">TVmaze #' + show.id + '</p><h1 class="detail-h1">' + esc(show.name) + '</h1>' +
        '<div class="row"><span class="chip amber">★ ' + fmtRating(show.rating) + '</span>' +
        '<span class="chip">' + esc(show.premiered || '首播未知') + '</span><span class="chip">' + esc(show.status || '状态未知') + '</span>' +
        (show.runtime ? '<span class="chip">' + show.runtime + ' 分钟 / 集</span>' : '') +
        (show.networkName || show.webChannelName ? '<span class="chip">' + esc(show.networkName || show.webChannelName) + '</span>' : '') + '</div>' +
        '<div class="row" style="margin-top:10px">' + (show.genres.length ? show.genres.map(function (g) { return '<span class="chip">' + esc(g) + '</span>'; }).join('') : '<span class="chip">未分类</span>') + '</div>' +
        '<p class="detail-sum">' + esc(strip(show.summary) || '这部剧暂无简介。') + '</p>' +
        '<div class="row" style="margin-top:18px"><span id="fav-btn">' + favButtonHtml(isFav(show.id)) + '</span>' +
        (show.officialSite ? '<a class="btn btn-ghost" href="' + esc(show.officialSite) + '" target="_blank" rel="noreferrer">官方网站 ↗</a>' : '') +
        '</div></div></div></section>';

      html += '<div class="section"><h2>演员表</h2>';
      if (!b.cast.length) html += '<p class="small muted" style="margin-top:10px">暂无演员信息。</p>';
      else {
        html += '<div class="cast-grid" style="margin-top:14px">' + b.cast.slice(0, 18).map(function (c) {
          return '<div class="cast-item"><div class="av">' + (c.image.medium ? '<img src="' + esc(c.image.medium) + '" alt="' + esc(c.name) + '" loading="lazy">' : esc(c.name.slice(0, 1))) + '</div>' +
            '<div class="txt"><b title="' + esc(c.name) + '">' + esc(c.name) + '</b><span title="' + esc(c.characterName || '') + '">' + esc(c.characterName || '—') + '</span></div></div>';
        }).join('') + '</div>';
      }
      html += '</div>';

      html += '<div class="section"><div class="section-head"><h2>分季与分集</h2><span class="chip">' + b.seasons.length + ' 季 · ' + b.episodes.length + ' 集</span></div>';
      if (!b.seasons.length) html += '<p class="small muted">这部剧暂无分季数据。</p>';
      else {
        html += b.seasons.slice().sort(function (x, y) { return (x.number || 0) - (y.number || 0); }).map(function (s, idx) {
          var eps = b.episodes.filter(function (e) { return String(e.season) === String(s.number); });
          var body = eps.length ? eps.map(function (e) {
            return '<div class="ep"><span class="code">' + epCode(e.season, e.number) + '</span>' +
              '<span class="name">' + esc(e.name || '未命名剧集') + '</span>' +
              (e.airdate ? '<span class="date">' + esc(e.airdate) + '</span>' : '') +
              (e.summary ? '<div class="desc">' + esc(trunc(strip(e.summary), 180)) + '</div>' : '<div class="desc muted">暂无本集简介</div>') + '</div>';
          }).join('') : '<div class="ep muted small">该季暂无分集信息。</div>';
          return '<details class="season"' + (idx === 0 ? ' open' : '') + '><summary><span>第 ' + (s.number == null ? '?' : s.number) + ' 季' +
            (s.name ? ' · ' + esc(s.name) : '') + ' <span class="tiny muted">' + (s.episodeOrder || eps.length) + ' 集' +
            (s.premiereDate ? ' · 首播 ' + esc(s.premiereDate) : '') + '</span></span><span class="arrow">▾</span></summary>' +
            '<div class="episodes">' + body + '</div></details>';
        }).join('');
      }
      html += '</div>';
      app.innerHTML = html;
    }).catch(function (e) {
      if (my !== token) return;
      app.innerHTML = notice('详情页加载失败', e.message, '请检查网络后重试；首页种子数据不受影响。') +
        '<p style="margin-top:16px"><a class="btn btn-ghost" href="#/">回首页</a></p>';
    });
  }

  /* ---------- 视图：播出日历 ---------- */
  var COUNTRIES = [{ code: 'US', label: '美国' }, { code: 'GB', label: '英国' }, { code: 'CA', label: '加拿大' }, { code: 'AU', label: '澳大利亚' }];
  function renderSchedule(route, my) {
    updateNav('schedule');
    var raw = (route.params.get('country') || 'US').toUpperCase();
    var country = COUNTRIES.some(function (c) { return c.code === raw; }) ? raw : 'US';
    app.innerHTML = '<h1>播出日历</h1><p class="lead small" style="margin-top:6px">未来 7 天（含今天）· 来自 TVmaze /schedule</p>' +
      '<div class="country-bar" style="margin-top:16px">' + COUNTRIES.map(function (c) {
        return '<a class="' + (c.code === country ? 'active' : '') + '" href="#/schedule?country=' + c.code + '">' + c.label + ' ' + c.code + '</a>';
      }).join('') + '</div><div style="margin-top:20px">' + skeletonGrid(6) + '</div>';
    getWeek(country).then(function (days) {
      if (my !== token) return;
      var total = days.reduce(function (a, d) { return a + d.entries.length; }, 0);
      var html = '<h1>播出日历</h1><p class="lead small" style="margin-top:6px">未来 7 天（含今天）· 共 ' + total + ' 条播出记录 · 来自 TVmaze /schedule</p>' +
        '<div class="country-bar" style="margin-top:16px">' + COUNTRIES.map(function (c) {
          return '<a class="' + (c.code === country ? 'active' : '') + '" href="#/schedule?country=' + c.code + '">' + c.label + ' ' + c.code + '</a>';
        }).join('') + '</div>';
      if (days.every(function (d) { return d.error; })) {
        html += '<div style="margin-top:18px">' + notice('播出日历暂时无法加载', days[0].error, '首页与搜索不受影响，稍后刷新重试即可。') + '</div>';
      }
      html += '<div class="day-grid" style="margin-top:20px">' + days.map(function (d) {
        var body;
        if (d.error) body = '<p class="tiny" style="color:var(--amber)">⚠ ' + esc(d.error) + '</p>';
        else if (!d.entries.length) body = '<p class="tiny muted">当天没有查到播出安排。</p>';
        else body = d.entries.slice(0, 24).map(function (e) {
          var title = e.show ? e.show.name : '未知剧集';
          var inner = '<span class="time">' + esc(e.airtime && e.airtime !== '00:00' ? e.airtime : '—') + '</span>' +
            '<span class="txt"><b title="' + esc(title) + '">' + esc(title) + '</b><span>' + epCode(e.season, e.number) + ' · ' + esc(e.name || '未命名') +
            (e.show && e.show.networkName ? ' · ' + esc(e.show.networkName) : '') + '</span></span>';
          return e.show ? '<a class="slot" href="#/shows/' + e.show.id + '">' + inner + '</a>' : '<div class="slot">' + inner + '</div>';
        }).join('') + (d.entries.length > 24 ? '<p class="tiny muted" style="margin-top:10px">仅显示前 24 条，当天共 ' + d.entries.length + ' 条。</p>' : '');
        return '<section class="day"><div class="day-head"><b>' + esc(dayLabel(d.date)) + '</b><span class="chip">' + d.entries.length + ' 条</span></div>' + body + '</section>';
      }).join('') + '</div>';
      app.innerHTML = html;
    }).catch(function (e) {
      if (my !== token) return;
      app.innerHTML = notice('播出日历加载失败', e.message, '稍后刷新重试。');
    });
  }

  /* ---------- 视图：收藏 ---------- */
  function renderFavorites(my) {
    updateNav('favorites');
    var items = readFavs();
    var html = '<h1>我的收藏</h1><p class="lead small" style="margin-top:6px">保存在当前浏览器的 localStorage，无需登录、不上传服务器、换设备不会同步。</p>';
    if (!items.length) {
      html += '<div class="surface empty" style="margin-top:20px"><div class="ico">☆</div><h3>还没有收藏任何剧集</h3>' +
        '<p>打开任意剧集详情页，点「加入收藏」即可。</p><p style="margin-top:14px"><a class="btn btn-ghost" href="#/">去首页逛逛</a></p></div>';
    } else {
      html += '<div class="grid" style="margin-top:20px">' + items.map(function (f) {
        var c = { id: f.id, name: f.name, subtitle: null, year: f.year, rating: f.rating, ratingLabel: 'TVmaze',
          genres: f.genres || [], image: f.image, summary: null, source: 'tvmaze', tvmazeSearchName: f.name };
        return '<div style="min-width:0">' + cardHtml(c) + '<button class="fav-remove" data-action="fav-remove" data-id="' + f.id + '">取消收藏</button></div>';
      }).join('') + '</div>';
    }
    if (my !== token) return;
    app.innerHTML = html;
  }

  /* ---------- 路由 ---------- */
  function currentRoute() {
    var raw = (location.hash || '').replace(/^#/, '') || '/';
    var parts = raw.split('?');
    return { path: parts[0] || '/', params: new URLSearchParams(parts[1] || '') };
  }
  function render() {
    var my = ++token;
    var r = currentRoute();
    if (r.path === '/' || r.path === '') renderHome(my);
    else if (r.path.indexOf('/search') === 0) renderSearch(r, my);
    else if (r.path.indexOf('/shows/') === 0) {
      var id = parseInt(r.path.slice('/shows/'.length), 10);
      if (!isFinite(id) || id <= 0) renderNotFound();
      else renderDetail(id, my);
    } else if (r.path.indexOf('/schedule') === 0) renderSchedule(r, my);
    else if (r.path.indexOf('/favorites') === 0) renderFavorites(my);
    else renderNotFound();
    window.scrollTo(0, 0);
  }
  function renderNotFound() {
    updateNav('');
    app.innerHTML = '<div class="surface empty"><div class="ico">404</div><h3>这个页面不存在</h3><p>链接可能写错了，回首页或用搜索重新找一次。</p>' +
      '<p style="margin-top:14px"><a class="btn btn-primary" href="#/">回首页</a> <a class="btn btn-ghost" href="#/search">去搜索</a></p></div>';
  }

  /* ---------- 事件委托 ---------- */
  app.addEventListener('submit', function (e) {
    if (!e.target || e.target.id !== 'search-form') return;
    e.preventDefault();
    var input = document.getElementById('q');
    var q = (input && input.value ? input.value : '').trim();
    var next = '#/search' + (q ? '?q=' + encodeURIComponent(q) : '');
    if (location.hash === next) render();
    else location.hash = next;
  });
  app.addEventListener('change', function (e) {
    if (e.target.id === 'genre') { searchState.genre = e.target.value; searchState.visible = 12; paintSearch(); }
    if (e.target.id === 'year') { searchState.year = e.target.value; searchState.visible = 12; paintSearch(); }
  });
  app.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!btn) return;
    var action = btn.getAttribute('data-action');
    if (action === 'load-more') { searchState.visible += 12; paintSearch(); }
    if (action === 'fav-toggle' && currentDetail) {
      toggleFav(currentDetail);
      var host = document.getElementById('fav-btn');
      if (host) host.innerHTML = favButtonHtml(isFav(currentDetail.id));
      updateNav('');
    }
    if (action === 'fav-remove') {
      removeFav(Number(btn.getAttribute('data-id')));
      renderFavorites(++token);
    }
    if (action === 'retry') render();
  });
  window.addEventListener('hashchange', render);
  window.addEventListener(FAV_EVENT, function () { updateNav(currentRoute().path.indexOf('/favorites') === 0 ? 'favorites' : ''); });
  window.addEventListener('storage', function () { updateNav(''); });

  render();
})();
