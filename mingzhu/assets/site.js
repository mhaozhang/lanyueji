/* 章回 · 四大名著 — 交互 */
(function () {
  'use strict';

  /* 人物卡：点击展开一句定性 */
  function initPeople() {
    document.querySelectorAll('.people').forEach(function (box) {
      box.addEventListener('click', function (e) {
        var card = e.target.closest('.p');
        if (!card || !card.querySelector('.tagline')) return;
        var was = card.classList.contains('open');
        box.querySelectorAll('.p.open').forEach(function (x) { x.classList.remove('open'); });
        if (!was) card.classList.add('open');
      });
    });
  }

  /* 滚动淡入 */
  function initFade() {
    var els = document.querySelectorAll('.fade');
    if (!els.length) return;
    /* 只有在 JS 正常运行时才允许隐藏元素：JS 挂了内容依然可读 */
    document.documentElement.classList.add('js-anim');
    var revealAll = function () { els.forEach(function (el) { el.classList.add('in'); }); };
    if (!('IntersectionObserver' in window)) { revealAll(); return; }
    /* 兜底：1.8 秒后无论是否滚动到，全部显示 */
    setTimeout(revealAll, 1800);
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.04 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* 顶部导航高亮当前页 */
  function initNav() {
    var path = location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.topnav a[href]').forEach(function (a) {
      var href = a.getAttribute('href');
      if (href === path) a.classList.add('on');
    });
  }

  function ready() {
    initPeople();
    initFade();
    initNav();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
