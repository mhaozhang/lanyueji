/* 儒 / 释 / 道 三教站通用渲染引擎
   数据：window.RU_DATA / FO_DATA / DAO_DATA；题库：window.*_QUIZ
   纯客户端渲染，零依赖，离线可用。 */
(function () {
  'use strict';
  var D = window.RU_DATA || window.FO_DATA || window.DAO_DATA || null;
  var QUIZ = window.RU_QUIZ || window.FO_QUIZ || window.DAO_QUIZ || {};
  if (!D) return;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function $(s) { return document.querySelector(s); }

  /* ---------- 知识地图 ---------- */
  function renderMap(grid) {
    if (!grid || !D.map) return;
    D.map.forEach(function (m) {
      var c = el('button', 'mcard fade');
      c.type = 'button';
      c.appendChild(el('div', 'mc-n', m.n));
      c.appendChild(el('div', 'mc-t', m.t));
      c.appendChild(el('div', 'mc-d', m.d));
      c.appendChild(el('div', 'mc-k', m.k));
      c.addEventListener('click', function () {
        var t = document.getElementById('b-' + m.id);
        if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      grid.appendChild(c);
    });
  }

  /* ---------- 分支 ---------- */
  function renderQuiz(sec, id) {
    var qs = QUIZ[id];
    if (!qs || !qs.length) return;
    var box = el('div', 'quiz');
    box.appendChild(el('h4', '', '章节自测'));
    box.appendChild(el('p', 'qhint', '点选项即判对错；无论对错，都会出现「看解法」按钮，可展开这一步的思路。'));
    qs.forEach(function (q, qi) {
      var item = el('div', 'qitem');
      item.appendChild(el('div', 'q-t', (qi + 1) + '. ' + q.q));
      var opts = el('div', 'qopts');
      var fb = el('div', 'qfeedback');
      var solBtn = el('button', 'qsol-btn', '看解法 →');
      solBtn.type = 'button';
      var sol = el('div', 'qsol', q.sim);
      solBtn.style.display = 'none';
      solBtn.addEventListener('click', function () {
        var open = sol.style.display === 'block';
        sol.style.display = open ? 'none' : 'block';
        solBtn.textContent = open ? '看解法 →' : '收起解法 ↑';
      });
      q.opts.forEach(function (o, oi) {
        var b = el('button', 'qopt', String.fromCharCode(65 + oi) + '. ' + o);
        b.type = 'button';
        b.addEventListener('click', function () {
          if (item.dataset.done) return;
          item.dataset.done = '1';
          var right = oi === q.ans;
          Array.prototype.forEach.call(opts.children, function (x, xi) {
            if (xi === q.ans) x.classList.add(right ? 'right' : 'correct');
            else if (xi === oi) x.classList.add('wrong');
            x.disabled = true;
          });
          fb.className = 'qfeedback ' + (right ? 'ok' : 'no');
          fb.textContent = right ? '答对了。' : '答错了，正确答案是 ' + String.fromCharCode(65 + q.ans) + '。';
          solBtn.style.display = 'inline-block';
        });
        opts.appendChild(b);
      });
      item.appendChild(opts);
      item.appendChild(fb);
      item.appendChild(solBtn);
      item.appendChild(sol);
      box.appendChild(item);
    });
    sec.appendChild(box);
  }

  function renderBranches(container) {
    if (!container || !D.branches) return;
    D.branches.forEach(function (b, i) {
      var sec = el('section', 'branch fade');
      sec.id = 'b-' + b.id;
      var head = el('div', 'branch-head');
      head.appendChild(el('h3', '', b.title));
      head.appendChild(el('span', 'tag', b.tag));
      head.appendChild(el('span', 'cnt', (b.cards ? b.cards.length : 0) + ' 条要点 · ' + (b.verses ? b.verses.length : 0) + ' 则章句'));
      sec.appendChild(head);
      if (b.summary) sec.appendChild(el('div', 'summary', b.summary));

      if (b.cards && b.cards.length) {
        var kg = el('div', 'kgrid');
        b.cards.forEach(function (c) {
          var k = el('div', 'kcard');
          k.appendChild(el('h4', '', c.t));
          k.appendChild(el('p', '', c.d));
          if (c.f) k.appendChild(el('div', 'kf', c.f));
          kg.appendChild(k);
        });
        sec.appendChild(kg);
      }
      if (b.verses && b.verses.length) {
        var vg = el('div', 'verses');
        vg.style.marginTop = '14px';
        b.verses.forEach(function (v) {
          var e = el('div', 'verse');
          e.appendChild(el('div', 'v-txt', v.txt));
          e.appendChild(el('div', 'v-src', v.src));
          if (v.exp) e.appendChild(el('div', 'v-exp', v.exp));
          vg.appendChild(e);
        });
        sec.appendChild(vg);
      }
      if (D.diagrams) {
        D.diagrams.forEach(function (dg) {
          if (dg.id === b.id) {
            var box = el('div', 'diagram');
            box.appendChild(el('h4', '', dg.title));
            box.appendChild(el('p', '', dg.desc));
            box.innerHTML += dg.svg;
            sec.appendChild(box);
          }
        });
      }
      renderQuiz(sec, b.id);
      container.appendChild(sec);
    });
  }

  /* ---------- 章句 / 故事 检索与抽签 ---------- */
  function initTools() {
    var search = $('#q-search'), out = $('#q-out'), draw = $('#q-draw'), box = $('#q-draw-box');
    if (!D.quotes) return;
    function show(list) {
      out.innerHTML = '';
      if (!list.length) { out.appendChild(el('div', 'empty', '没有找到，换个词试试。')); return; }
      list.slice(0, 40).forEach(function (v) {
        var h = el('div', 'hit');
        h.appendChild(el('div', 'h-t', v.t));
        h.appendChild(el('div', 'h-s', v.s));
        if (v.e) h.appendChild(el('div', 'h-e', v.e));
        out.appendChild(h);
      });
      if (list.length > 40) out.appendChild(el('div', 'empty', '共 ' + list.length + ' 条，只显示前 40 条。'));
    }
    if (search) {
      search.addEventListener('input', function () {
        var k = search.value.trim();
        if (!k) { show(D.quotes); return; }
        show(D.quotes.filter(function (v) {
          return (v.t + v.s + (v.e || '')).indexOf(k) >= 0;
        }));
      });
      show(D.quotes.slice(0, 8));
    }
    if (draw && box) {
      var pick = function () {
        var v = D.quotes[Math.floor(Math.random() * D.quotes.length)];
        box.innerHTML = '';
        box.appendChild(el('div', 'd-t', v.t));
        box.appendChild(el('div', 'd-s', v.s));
        if (v.e) box.appendChild(el('div', 'd-e', v.e));
      };
      draw.addEventListener('click', pick);
      pick();
    }
  }

  /* ---------- 淡入 ---------- */
  function initFade() {
    document.documentElement.classList.add('js-anim');
    var list = Array.prototype.slice.call(document.querySelectorAll('.fade'));
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -40px 0px', threshold: .06 });
      list.forEach(function (n) { io.observe(n); });
    }
    setTimeout(function () { list.forEach(function (n) { n.classList.add('in'); }); }, 1800);
  }

  /* ---------- 导航高亮 ---------- */
  function initNav() {
    var links = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"]'));
    if (!links.length || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) {
          a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id);
        });
      });
    }, { rootMargin: '-80px 0px -70% 0px' });
    Array.prototype.forEach.call(document.querySelectorAll('section[id]'), function (s) { io.observe(s); });
  }

  renderMap($('#mapGrid'));
  renderBranches($('#branches'));
  initTools();
  initNav();
  initFade();
})();
