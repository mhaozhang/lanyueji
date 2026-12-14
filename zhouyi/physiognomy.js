/* 手相 · 面相：图解为主的可点选页面。
   所有内容为传统相术的常见说法，逐条附「现代提醒」；不做判断他人、预测吉凶之用。 */
(function (g) {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------------- 手相 ---------------- */
  var PALM = {
    life: {
      name: '生命线', pos: '环绕拇指根，向下走向腕部',
      trad: '传统上视为「根基线」：线深长、弧度开阔，被认为精力与恢复力较好；断续、起头纠缠，则被说成体质偏弱或易疲劳。',
      read: '看的时候不只看长短，更看整条线是否连贯、走向是否舒展。',
      modern: '掌纹在胎儿期就基本成形，与遗传和手部活动有关；它不能用来判断健康或寿命，身体不适当看医生。'
    },
    head: {
      name: '智慧线', pos: '与生命线同起，横向穿过掌心中部',
      trad: '主思维与专注。平直较长被认为务实、条理清楚；明显下垂则被说成想象力强、偏感性；与生命线同起很长一段，传统说法是「行事谨慎、依赖家庭」。',
      read: '起点、走向、末端的弯直，各自对应不同的说法，不必只取一条。',
      modern: '它反映不了智力高低。真正决定思维方式的是教育、经历与练习。'
    },
    heart: {
      name: '感情线', pos: '自小指下方起，横向走向食指与中指之间',
      trad: '主情感表达。线尾落在食指下方，被说成重视感情、要求也高；落在中指下方，则被认为更理性克制；线尾分叉多，常被解读为情感细腻、易纠结。',
      read: '传统看法里也强调「线是流动的」：心态与相处方式变了，纹路说法也会跟着变。',
      modern: '感情怎么走，取决于沟通与选择，不取决于一条掌纹。'
    },
    fate: {
      name: '事业线', pos: '自掌心或腕部向上，指向中指方向',
      trad: '主事业轨迹的连贯程度。线长而直被说成方向明确；断断续续则被解读为转换多、路径曲折；与智慧线交汇处常被当作「转折点」。',
      read: '没有这条线的人也不少，传统说法里反而认为「不受既定轨道约束」。',
      modern: '职业路径由能力、机会与选择共同决定；没有事业线不等于没有事业。'
    },
    marriage: {
      name: '婚姻线', pos: '小指根部的短横纹，位于感情线上方',
      trad: '旧说以条数与深浅论婚缘：一条清晰被说成感情专一，多条则被认为情感经历较丰富。',
      read: '这类说法在相术内部也不统一，各家取舍差别很大。',
      modern: '把它当作一段有趣的文化符号就好，任何关于婚姻的判断都不该落在手上。'
    }
  };

  var HAND_SVG =
    '<svg viewBox="0 0 320 380" class="hand-svg" role="img" aria-label="手掌纹路示意图">' +
    '<g class="hand-shape">' +
    '<rect x="100" y="58" width="26" height="104" rx="13"/>' +
    '<rect x="132" y="44" width="26" height="118" rx="13"/>' +
    '<rect x="164" y="54" width="26" height="108" rx="13"/>' +
    '<rect x="196" y="80" width="24" height="82" rx="12"/>' +
    '<path d="M88,150 L238,150 L238,286 Q238,326 198,326 L128,326 Q88,326 88,286 Z"/>' +
    '<rect x="58" y="182" width="26" height="86" rx="13" transform="rotate(-26 71 225)"/>' +
    '</g>' +
    '<g class="hand-lines">' +
    '<path class="hp-line" data-key="heart" d="M104,172 C138,158 178,164 228,184"/>' +
    '<path class="hp-line" data-key="head" d="M102,200 C136,192 176,198 230,208"/>' +
    '<path class="hp-line" data-key="life" d="M120,182 C106,218 124,266 154,316"/>' +
    '<path class="hp-line" data-key="fate" d="M176,308 C178,270 172,228 178,178"/>' +
    '<path class="hp-line" data-key="marriage" d="M208,162 C218,156 226,156 234,161"/>' +
    '<g class="hp-hits">' +
    '<path data-key="heart" d="M104,172 C138,158 178,164 228,184"/>' +
    '<path data-key="head" d="M102,200 C136,192 176,198 230,208"/>' +
    '<path data-key="life" d="M120,182 C106,218 124,266 154,316"/>' +
    '<path data-key="fate" d="M176,308 C178,270 172,228 178,178"/>' +
    '<path data-key="marriage" d="M208,162 C218,156 226,156 234,161"/>' +
    '</g></g>' +
    '<text x="150" y="352" class="hand-cap">左手掌心 · 点击纹路看说明</text>' +
    '</svg>';

  /* ---------------- 面相 ---------------- */
  var FACE = {
    top: {
      name: '上停 · 额头', range: '发际到眉，传统配 15–30 岁',
      trad: '旧说额头高阔、光洁者少年运顺、心思开阔；发际低、额窄则被说成早年多劳。',
      modern: '颅骨形状与发际线是遗传特征，与人的能力、前途没有对应关系。'
    },
    mid: {
      name: '中停 · 眉到鼻底', range: '传统配 31–50 岁',
      trad: '以鼻为主，鼻梁挺直、山根不断被说成中年主事有力；鼻梁起节、山根低陷则被说成阻力多。',
      modern: '鼻型与呼吸、遗传相关，不能反推事业。'
    },
    low: {
      name: '下停 · 鼻底到下巴', range: '传统配 51 岁以后',
      trad: '下巴圆厚被说成晚年安稳、有承接力；下巴尖薄被认为晚年宜多储蓄。',
      modern: '面下部形态会随体重、咬合、牙列变化，本来就不是固定不变的东西。'
    },
    brow: {
      name: '眉 · 保寿官', range: '两眉之间为印堂',
      trad: '眉清而顺、眉尾聚而不散被说成心性沉稳、重情义；眉压眼、眉尾散乱常被解读为性急或易纠结。',
      modern: '眉形可以修、可以画，它当然说明不了一个人是否可靠。'
    },
    eye: {
      name: '眼 · 监察官', range: '含眼型、眼神',
      trad: '相书最重「眼神」：清亮有神被认为精神足，眼神飘忽则说成心神不定。旧说也常把眼形与性情相联。',
      modern: '眼神更多反映睡眠、情绪与当下状态；用它判断品性最不可靠，也最容易带偏见。'
    },
    nose: {
      name: '鼻 · 审辨官', range: '山根、鼻梁、鼻头、鼻翼',
      trad: '鼻为「财帛宫」，鼻头圆润有肉、鼻翼收敛被说成聚财；鼻梁高挺被视为有主见。',
      modern: '鼻型与财运无关。理财能力来自习惯与知识，不来自面部。'
    },
    mouth: {
      name: '口 · 出纳官', range: '唇形、唇色、嘴角',
      trad: '唇厚被说成厚道重情，唇薄被认为善言辞；嘴角上扬被说成乐观，下垂则说成易生怨。',
      modern: '嘴角弧度受肌肉张力与情绪影响，笑得多的人看起来自然更「上扬」。'
    },
    ear: {
      name: '耳 · 采听官', range: '耳廓、耳垂、贴脑与否',
      trad: '耳厚、耳垂饱满被说成有福气；「耳贴脑」被认为主听话顺从、少是非。',
      modern: '耳形是软骨发育的结果，与福气无关；听力健康才是真正值得关注的。'
    },
    yintang: {
      name: '印堂 · 命宫', range: '两眉之间',
      trad: '印堂开阔、气色明润被说成心胸宽、运势顺；眉间常皱眉形成的竖纹被说成心事重。',
      modern: '眉间纹是反复皱眉的肌肉记忆——它记录的是你最近的压力，不是命运。'
    },
    philtrum: {
      name: '人中 · 疾厄宫', range: '鼻下到上唇之间',
      trad: '相书以人中深长为吉，配「疾厄」，也被旧说与子嗣相联。',
      modern: '这类说法没有依据，且容易造成不必要的心理负担，不建议当真。'
    }
  };

  var FACE_SVG =
    '<svg viewBox="0 0 280 350" class="face-svg" role="img" aria-label="面部三停五官示意图">' +
    '<g class="face-shape">' +
    '<path d="M62,152 C62,92 100,58 140,58 C180,58 218,92 218,152 C218,212 186,276 140,276 C94,276 62,212 62,152 Z"/>' +
    '<ellipse cx="56" cy="168" rx="10" ry="20"/>' +
    '<ellipse cx="224" cy="168" rx="10" ry="20"/>' +
    '</g>' +
    '<g class="face-feat">' +
    '<path d="M96,124 C108,112 124,112 134,120"/>' +
    '<path d="M146,120 C156,112 172,112 184,124"/>' +
    '<ellipse cx="112" cy="146" rx="15" ry="9"/><circle cx="112" cy="146" r="4.5"/>' +
    '<ellipse cx="168" cy="146" rx="15" ry="9"/><circle cx="168" cy="146" r="4.5"/>' +
    '<path d="M140,152 C136,176 130,184 138,188 C142,190 146,190 150,188"/>' +
    '<path d="M120,214 C132,208 148,208 160,214"/>' +
    '<path d="M126,232 C134,240 146,240 154,232"/>' +
    '</g>' +
    '<defs><clipPath id="faceClip"><path d="M62,152 C62,92 100,58 140,58 C180,58 218,92 218,152 C218,212 186,276 140,276 C94,276 62,212 62,152 Z"/></clipPath></defs>' +
    '<g class="face-hot" clip-path="url(#faceClip)">' +
    '<rect data-key="top" x="62" y="90" width="156" height="34"/>' +
    '<rect data-key="mid" x="62" y="124" width="156" height="80"/>' +
    '<rect data-key="low" x="62" y="204" width="156" height="72"/>' +
    '</g>' +
    '<g class="face-hot">' +
    '<path data-key="brow" d="M92,126 C108,108 128,108 140,118 C152,108 172,108 188,126"/>' +
    '<ellipse data-key="eye" cx="112" cy="146" rx="18" ry="12"/>' +
    '<ellipse data-key="eye" cx="168" cy="146" rx="18" ry="12"/>' +
    '<path data-key="nose" d="M140,150 C134,176 128,186 138,190 C144,192 148,190 152,188"/>' +
    '<path data-key="mouth" d="M120,222 C132,212 148,212 160,222 C148,232 132,232 120,222 Z"/>' +
    '<ellipse data-key="ear" cx="56" cy="168" rx="12" ry="22"/>' +
    '<ellipse data-key="ear" cx="224" cy="168" rx="12" ry="22"/>' +
    '<ellipse data-key="yintang" cx="140" cy="116" rx="11" ry="8"/>' +
    '<ellipse data-key="philtrum" cx="140" cy="202" rx="9" ry="8"/>' +
    '</g>' +
    '<g class="face-band-label">' +
    '<text x="232" y="94">上停</text><text x="232" y="168">中停</text><text x="232" y="244">下停</text>' +
    '</g>' +
    '<text x="140" y="312" class="hand-cap">点击面部区域看说明</text>' +
    '</svg>';

  function card(data, key) {
    var d = data[key];
    return '<div class="ph-card"><div class="ph-h"><b>' + esc(d.name) + '</b>' +
      '<span>' + esc(d.pos || d.range) + '</span></div>' +
      '<p><b>传统说法：</b>' + esc(d.trad) + '</p>' +
      (d.read ? '<p><b>怎么看：</b>' + esc(d.read) + '</p>' : '') +
      '<p class="ph-modern"><b>现代提醒：</b>' + esc(d.modern) + '</p></div>';
  }

  function init() {
    var handBox = $('#ph-hand');
    var faceBox = $('#ph-face');
    if (!handBox || !faceBox) return;
    handBox.innerHTML = HAND_SVG;
    faceBox.innerHTML = FACE_SVG;

    var handOut = $('#ph-hand-out');
    var faceOut = $('#ph-face-out');
    function wire(svg, data, out, defaultKey) {
      svg.querySelectorAll('[data-key]').forEach(function (el) {
        el.addEventListener('click', function () {
          var k = el.dataset.key;
          svg.querySelectorAll('.is-active').forEach(function (x) { x.classList.remove('is-active'); });
          svg.querySelectorAll('[data-key="' + k + '"]').forEach(function (x) { x.classList.add('is-active'); });
          out.innerHTML = card(data, k);
        });
      });
      out.innerHTML = card(data, defaultKey);
      svg.querySelectorAll('[data-key="' + defaultKey + '"]').forEach(function (x) { x.classList.add('is-active'); });
    }
    wire(handBox, PALM, handOut, 'life');
    wire(faceBox, FACE, faceOut, 'top');
  }

  g.YJPhysiognomy = { PALM: PALM, FACE: FACE, init: init };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : globalThis);
