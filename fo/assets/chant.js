/* 释 · 诵读与念佛背景音
   背景音优先用站内音频文件 assets/audio/nianfo.mp3（真·念佛录音）；
   若没有该文件，则回退为浏览器内置 SpeechSynthesis 语音 + Web Audio 合成木鱼引磬。
   单部经可挂真人念诵录音：经数据里写 "audio" 字段（如《心经》的 assets/audio/xinjing.mp3），
   工具栏即出现「♬ 真人念诵」按钮，点开播真人录音，与机器朗读互不干扰。
   全部同源、不请求任何外部资源、不上传数据；断网照样可用。默认静音，必须用户点开才响。 */
(function () {
  'use strict';

  var synth = window.speechSynthesis;
  var AC = window.AudioContext || window.webkitAudioContext;
  var ctx = null, master = null;
  var state = {
    bgOn: false,          // 念佛背景音开关（默认关）
    bgVolume: 0.35,
    tempo: 1,             // 1 = 中速
    voice: null,
    reciting: false,       // 是否正在诵读经文
    reciteRate: 0.9,
    bgWasOn: false,
    bgTimer: null,
    bedOn: true,          // 诵读配乐（木鱼 / 引磬节拍），可在诵读页关闭
    bedTimer: null,
    bedBeat: 0,
    useMp3: false,
    mp3: null,
    sutraAudio: null,
    sutraAudioOn: false,
    sutraAudioPaused: false
  };

  /* ---------- 语音 ---------- */
  function pickVoice() {
    if (!synth) return null;
    var list = synth.getVoices() || [];
    var zh = list.filter(function (v) { return /^zh(-|_)?/i.test(v.lang) || /Chinese/i.test(v.name); });
    if (!zh.length) return null;
    var prefer = zh.filter(function (v) { return /^zh[-_]CN/i.test(v.lang) || /普通话|简体|Huihui|Yaoyao|Xiaoxiao|Kangkang/i.test(v.name); });
    return (prefer[0] || zh[0]);
  }
  if (synth) {
    state.voice = pickVoice();
    if (typeof synth.onvoiceschanged !== 'undefined') {
      synth.onvoiceschanged = function () { state.voice = pickVoice(); renderBar(); };
    }
  }

  /* ---------- 法器音（Web Audio 合成） ---------- */
  function ensureAudio() {
    if (!AC) return null;
    if (!ctx) {
      try {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = state.bgVolume;
        master.connect(ctx.destination);
      } catch (e) { return null; }
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function setVolume(v) {
    state.bgVolume = v;
    if (master) master.gain.value = v;
    if (state.mp3) state.mp3.volume = v;
  }
  // 木鱼：短促、低沉、带一点木质噪声
  function woodblock(when, gain) {
    if (!ensureAudio()) return;
    var t = when || ctx.currentTime;
    var g = ctx.createGain();
    g.gain.setValueAtTime(gain || 0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    g.connect(master);
    var o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(420, t);
    o.frequency.exponentialRampToValueAtTime(190, t + 0.09);
    o.connect(g); o.start(t); o.stop(t + 0.15);
    // 叠一层短噪声，像木头被敲的「嗒」
    var len = Math.floor(ctx.sampleRate * 0.035);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource(); src.buffer = buf;
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 1.2;
    var ng = ctx.createGain(); ng.gain.value = (gain || 0.5) * 0.35;
    src.connect(bp); bp.connect(ng); ng.connect(master); src.start(t);
  }
  // 引磬：清亮、带较长余韵
  function chime(when, gain) {
    if (!ensureAudio()) return;
    var t = when || ctx.currentTime;
    var freqs = [1180, 1770, 2360];
    freqs.forEach(function (f, i) {
      var o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      var g = ctx.createGain();
      var peak = (gain || 0.35) / (i + 1.6);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 2.0);
    });
  }

  /* ---------- 念佛背景音 ---------- */
  var PHRASE = '南无阿弥陀佛';
  var beatCount = 0;
  function bgChantOnce() {
    if (!state.bgOn || state.reciting) { scheduleBg(); return; }
    if (state.useMp3 && state.mp3) { scheduleBg(); return; }
    if (beatCount % 4 === 0) chime(undefined, 0.22);
    else woodblock(undefined, 0.42);
    beatCount++;
    if (synth) {
      var u = new SpeechSynthesisUtterance(PHRASE);
      if (state.voice) u.voice = state.voice;
      u.lang = 'zh-CN';
      u.rate = 0.72 * state.tempo;
      u.pitch = 0.92;
      u.volume = Math.min(1, state.bgVolume * 1.6);
      u.onend = scheduleBg;
      u.onerror = scheduleBg;
      try { synth.speak(u); } catch (e) { scheduleBg(); }
    } else {
      scheduleBg();
    }
  }
  function scheduleBg() {
    clearTimeout(state.bgTimer);
    if (!state.bgOn) return;
    if (state.useMp3 && state.mp3) return;   // mp3 自己循环
    var gap = (state.reciting ? 2600 : 1500) / state.tempo;
    state.bgTimer = setTimeout(bgChantOnce, gap);
  }
  function startBg() {
    state.bgOn = true;
    if (state.useMp3 && state.mp3) {
      state.mp3.volume = state.bgVolume;
      state.mp3.play().catch(function () {});
    } else {
      ensureAudio();
      beatCount = 0;
      bgChantOnce();
    }
    renderBar();
  }
  function stopBg() {
    state.bgOn = false;
    state.bgWasOn = false;      // 关掉后，诵读结束不要又自动把它开回来
    clearTimeout(state.bgTimer);
    if (state.mp3) state.mp3.pause();
    // 正在诵读时不要 cancel 语音队列，否则会连经文一起掐断
    if (synth && !state.reciting) { try { synth.cancel(); } catch (e) {} }
    renderBar();
  }
  function pauseBgForRecite() {
    state.bgWasOn = state.bgOn;
    if (state.bgOn) { clearTimeout(state.bgTimer); if (state.mp3) state.mp3.pause(); }
    if (synth) { try { synth.cancel(); } catch (e) {} }
  }
  function resumeBgAfterRecite() {
    state.reciting = false;
    if (state.bgWasOn) {
      state.bgOn = true; beatCount = 0;
      if (state.useMp3 && state.mp3) { state.mp3.volume = state.bgVolume; state.mp3.play().catch(function () {}); }
      else scheduleBg();
    }
    renderBar();
  }

  /* ---------- 可选真实音频：若放了 assets/audio/nianfo.mp3 就优先用 ---------- */
  function probeMp3() {
    var p = (document.currentScript && document.currentScript.dataset && document.currentScript.dataset.audio) || 'assets/audio/nianfo.mp3';
    try {
      fetch(p, { method: 'HEAD' }).then(function (r) {
        if (r.ok) {
          state.useMp3 = true;
          state.mp3 = new Audio(p);
          state.mp3.loop = true;
          state.mp3.volume = state.bgVolume;
          state.mp3.preload = 'auto';
          renderBar();
        }
      }).catch(function () {});
    } catch (e) {}
  }

  /* ---------- 悬浮控件 ---------- */
  var bar = null, panel = null;
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function buildBar() {
    bar = el('div', 'chant-fab');
    var btn = el('button', 'chant-toggle');
    btn.type = 'button';
    btn.setAttribute('aria-label', '念佛背景音开关');
    btn.id = 'chant-toggle';
    btn.addEventListener('click', function () { state.bgOn ? stopBg() : startBg(); });
    bar.appendChild(btn);

    panel = el('div', 'chant-panel');
    panel.id = 'chant-panel';
    var head = el('div', 'chant-head');
    head.appendChild(el('strong', '', '念佛背景音'));
    var close = el('button', 'chant-x', '×');
    close.type = 'button';
    close.setAttribute('aria-label', '关闭面板');
    close.addEventListener('click', function () { panel.classList.remove('open'); });
    head.appendChild(close);
    panel.appendChild(head);

    var hint = el('p', 'chant-hint', '南无阿弥陀佛 · 循环持名');
    hint.id = 'chant-hint';
    panel.appendChild(hint);

    var row1 = el('div', 'chant-row');
    row1.appendChild(el('label', '', '音量'));
    var vol = el('input'); vol.type = 'range'; vol.min = '0'; vol.max = '100'; vol.value = '35'; vol.id = 'chant-vol';
    vol.addEventListener('input', function () { setVolume(Number(vol.value) / 100); });
    row1.appendChild(vol);
    panel.appendChild(row1);

    var row2 = el('div', 'chant-row');
    row2.appendChild(el('label', '', '快慢'));
    var seg = el('div', 'chant-seg');
    [['慢', 0.72], ['中', 1], ['快', 1.35]].forEach(function (x) {
      var b = el('button', x[1] === 1 ? 'active' : '', x[0]);
      b.type = 'button';
      b.addEventListener('click', function () {
        state.tempo = x[1];
        Array.prototype.forEach.call(seg.children, function (c) { c.classList.remove('active'); });
        b.classList.add('active');
        if (state.bgOn) { clearTimeout(state.bgTimer); scheduleBg(); }
      });
      seg.appendChild(b);
    });
    row2.appendChild(seg);
    panel.appendChild(row2);

    var foot = el('p', 'chant-foot', '浏览器合成音 · 可随时关闭');
    foot.id = 'chant-foot';
    panel.appendChild(foot);
    bar.appendChild(panel);
    document.body.appendChild(bar);

    // 点主按钮旁的「设置」展开面板：长按 / 右键不便，改为 toggle 上再加一个小齿轮
    var gear = el('button', 'chant-gear', '⚙');
    gear.type = 'button';
    gear.setAttribute('aria-label', '背景音设置');
    gear.addEventListener('click', function (e) { e.stopPropagation(); panel.classList.toggle('open'); });
    bar.appendChild(gear);
  }
  function renderBar() {
    var b = document.getElementById('chant-toggle');
    if (!b) return;
    b.classList.toggle('on', state.bgOn);
    b.textContent = state.bgOn ? '♪' : '♩';
    b.title = state.bgOn ? '念佛背景音：开（点击关闭）' : '念佛背景音：关（点击开启）';
    var h = document.getElementById('chant-hint');
    if (h) {
      h.textContent = state.useMp3 ? '南无阿弥陀佛 · 循环持名（音频文件）'
        : (synth && state.voice ? '南无阿弥陀佛 · 循环持名（语音合成 + 木鱼引磬）'
          : '南无阿弥陀佛 · 木鱼引磬（设备无中文语音包）');
    }
    var f = document.getElementById('chant-foot');
    if (f) f.textContent = state.useMp3 ? '真·念佛录音 · 可随时关闭' : '浏览器合成音 · 可随时关闭';
  }

  /* ---------- 诵读配乐：木鱼 + 引磬节拍（可关闭） ---------- */
  function bedTick() {
    if (!state.bedOn || !state.reciting || paused) { stopBed(); return; }
    if (state.bedBeat % 4 === 0) chime(undefined, 0.16);
    else woodblock(undefined, 0.30);
    state.bedBeat++;
    state.bedTimer = setTimeout(bedTick, 1650);
  }
  function startBed() {
    stopBed();
    if (!state.bedOn || !ensureAudio()) return;
    state.bedBeat = 0;
    bedTick();
  }
  function stopBed() {
    clearTimeout(state.bedTimer);
    state.bedTimer = null;
  }

  /* ---------- 诵读页控制 ---------- */
  var SUTRAS = window.FO_SUTRAS || [];
  var cur = 0, idx = 0, paused = false, stopped = true;
  function $(s) { return document.querySelector(s); }
  function renderSutra() {
    var s = SUTRAS[cur];
    if (!s) return;
    var host = $('#sutra-body');
    if (!host) return;
    host.innerHTML = '';
    var meta = el('div', 'sutra-meta');
    meta.appendChild(el('span', 'sutra-seal', s.seal));
    var mi = el('div', 'sutra-metainfo');
    mi.appendChild(el('h2', '', s.title));
    mi.appendChild(el('p', '', s.translator + '　·　' + s.source));
    meta.appendChild(mi);
    host.appendChild(meta);
    host.appendChild(el('p', 'sutra-intro', s.intro));

    var notes = el('div', 'sutra-notes');
    notes.appendChild(el('h4', '', '读之前'));
    var ul = el('ul');
    s.notes.forEach(function (n) { ul.appendChild(el('li', '', n)); });
    notes.appendChild(ul);
    host.appendChild(notes);

    var txt = el('div', 'sutra-text');
    txt.id = 'sutra-text';
    s.paras.forEach(function (p, i) {
      var d = el('p', 'sutra-p', p);
      d.dataset.i = i;
      d.title = '点击单独朗读这一段';
      d.addEventListener('click', function () { speakOne(i); });
      txt.appendChild(d);
    });
    host.appendChild(txt);
    renderTabs();
    probeSutraAudio();
  }
  function renderTabs() {
    var tabs = $('#sutra-tabs');
    if (!tabs) return;
    tabs.innerHTML = '';
    SUTRAS.forEach(function (s, i) {
      var b = el('button', i === cur ? 'active' : '', s.short);
      b.type = 'button';
      b.addEventListener('click', function () { stopRecite(); cur = i; renderSutra(); });
      tabs.appendChild(b);
    });
  }
  function highlight(i) {
    var ps = document.querySelectorAll('.sutra-p');
    Array.prototype.forEach.call(ps, function (p) { p.classList.toggle('reading', Number(p.dataset.i) === i); });
    if (i >= 0 && ps[i]) {
      var r = ps[i].getBoundingClientRect();
      if (r.top < 90 || r.bottom > window.innerHeight - 90) ps[i].scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }
  function clearHighlight() {
    Array.prototype.forEach.call(document.querySelectorAll('.sutra-p'), function (p) { p.classList.remove('reading'); });
  }
  function status(t) { var e = $('#recite-status'); if (e) e.textContent = t; }
  function speakSegment(text, onend) {
    if (!synth) { status('此浏览器不支持语音合成，可直接阅读经文'); onend(); return; }
    var u = new SpeechSynthesisUtterance(text);
    if (state.voice) u.voice = state.voice;
    u.lang = 'zh-CN'; u.rate = state.reciteRate; u.pitch = 1; u.volume = 1;
    u.onend = onend;
    u.onerror = onend;
    try { synth.speak(u); } catch (e) { onend(); }
  }
  function speakOne(i) {
    pauseBgForRecite();
    if (synth) { try { synth.cancel(); } catch (e) {} }
    state.reciting = true; stopped = true; paused = false;
    startBed();
    highlight(i);
    status('正在朗读第 ' + (i + 1) + ' 段');
    speakSegment(SUTRAS[cur].paras[i], function () {
      stopBed();
      state.reciting = false; clearHighlight();
      status('读完这一段');
      resumeBgAfterRecite();
    });
  }
  function reciteFrom(i) {
    stopSutraAudio();                 // 开始机器朗读前，先停掉真人录音
    if (stopped || !paused) {
      if (i === 0) pauseBgForRecite();
    }
    state.reciting = true; stopped = false; paused = false;
    if (i === 0) startBed();
    if (i >= SUTRAS[cur].paras.length) { finishRecite(); return; }
    idx = i;
    highlight(i);
    status('诵读中 · 第 ' + (i + 1) + ' / ' + SUTRAS[cur].paras.length + ' 段');
    speakSegment(SUTRAS[cur].paras[i], function () {
      if (stopped) return;
      if (paused) return;
      reciteFrom(i + 1);
    });
  }
  function finishRecite() {
    stopBed();
    stopped = true; paused = false; state.reciting = false;
    clearHighlight(); status('诵读完毕');
    resumeBgAfterRecite();
  }
  function stopRecite() {
    stopBed();
    stopSutraAudio();
    if (synth) { try { synth.cancel(); } catch (e) {} }
    stopped = true; paused = false; state.reciting = false;
    clearHighlight(); status('');
    resumeBgAfterRecite();
  }
  function togglePause() {
    if (stopped) return;
    if (paused) {
      paused = false;
      if (synth) { try { synth.resume(); } catch (e) {} }
      startBed();
      status('诵读中 · 第 ' + (idx + 1) + ' / ' + SUTRAS[cur].paras.length + ' 段');
    } else {
      paused = true;
      stopBed();
      if (synth) { try { synth.pause(); } catch (e) {} }
      status('已暂停 · 第 ' + (idx + 1) + ' 段');
    }
    var b = $('#recite-pause');
    if (b) b.textContent = paused ? '继续' : '暂停';
  }
  function initReciteUI() {
    var tabs = $('#sutra-tabs');
    if (!tabs) return;                     // 非诵读页
    renderSutra();
    var play = $('#recite-play'), pause = $('#recite-pause'), stop = $('#recite-stop');
    if (play) play.addEventListener('click', function () {
      if (!stopped && !paused) return;
      if (paused) { togglePause(); return; }
      reciteFrom(0);
    });
    if (pause) pause.addEventListener('click', togglePause);
    if (stop) stop.addEventListener('click', stopRecite);
    var audio = $('#recite-audio');
    if (audio) audio.addEventListener('click', toggleSutraAudio);
    var rate = $('#recite-rate');
    if (rate) rate.addEventListener('input', function () {
      state.reciteRate = Number(rate.value) / 100;
      var lab = $('#recite-rate-label');
      if (lab) lab.textContent = state.reciteRate.toFixed(2) + '×';
    });
    var bed = $('#recite-bed');
    if (bed) {
      state.bedOn = !!bed.checked;
      bed.addEventListener('change', function () {
        state.bedOn = !!bed.checked;
        if (state.bedOn && state.reciting && !paused) startBed();
        else stopBed();
      });
    }
  }

  /* ---------- 单部经真人念诵录音（如《心经》的 assets/audio/xinjing.mp3） ---------- */
  function probeSutraAudio() {
    if (state.sutraAudio) { try { state.sutraAudio.pause(); } catch (e) {} state.sutraAudio = null; }
    state.sutraAudioOn = false; state.sutraAudioPaused = false;
    var s = SUTRAS[cur];
    var btn = $('#recite-audio');
    var bar = $('#recite-bar');
    if (!s || !s.audio) { if (btn) btn.style.display = 'none'; if (bar) bar.classList.remove('has-audio'); return; }
    fetch(s.audio, { method: 'HEAD' }).then(function (r) {
      if (r.ok) {
        var a = new Audio(s.audio);
        a.preload = 'auto'; a.loop = false; a.volume = 1;
        a.addEventListener('ended', function () {
          state.sutraAudioOn = false; state.sutraAudioPaused = false;
          renderAudioBtn(); status('真人念诵完毕');
        });
        state.sutraAudio = a;
        if (btn) btn.style.display = '';
        if (bar) bar.classList.add('has-audio');
        renderAudioBtn();
      } else {
        if (btn) btn.style.display = 'none';
        if (bar) bar.classList.remove('has-audio');
      }
    }).catch(function () {
      if (btn) btn.style.display = 'none';
      if (bar) bar.classList.remove('has-audio');
    });
  }
  function renderAudioBtn() {
    var btn = $('#recite-audio');
    if (!btn) return;
    if (state.sutraAudioOn && !state.sutraAudioPaused) { btn.classList.add('on'); btn.textContent = '⏸ 暂停念诵'; }
    else if (state.sutraAudioPaused) { btn.classList.remove('on'); btn.textContent = '▶ 继续念诵'; }
    else { btn.classList.remove('on'); btn.textContent = '♬ 真人念诵'; }
  }
  function stopSutraAudio() {
    if (state.sutraAudio) { try { state.sutraAudio.pause(); } catch (e) {} }
    state.sutraAudioOn = false; state.sutraAudioPaused = false;
    renderAudioBtn();
  }
  function toggleSutraAudio() {
    if (!state.sutraAudio) return;
    if (state.reciting) stopRecite();        // 关掉机器朗读
    if (state.bgOn) stopBg();                // 关掉念佛背景音，避免叠音
    stopBed();
    if (!state.sutraAudioOn || state.sutraAudioPaused) {
      state.sutraAudioOn = true; state.sutraAudioPaused = false;
      state.sutraAudio.play().catch(function () {});
      status('真人念诵中 · ' + (SUTRAS[cur] ? SUTRAS[cur].short : ''));
    } else {
      state.sutraAudioPaused = true;
      state.sutraAudio.pause();
      status('已暂停真人念诵');
    }
    renderAudioBtn();
  }

  /* ---------- 启动 ---------- */
  function boot() {
    buildBar();
    renderBar();
    probeMp3();
    initReciteUI();
    window.addEventListener('beforeunload', function () {
      if (synth) { try { synth.cancel(); } catch (e) {} }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.FO_CHANT = { toggle: function () { state.bgOn ? stopBg() : startBg(); }, stop: stopBg };
})();
