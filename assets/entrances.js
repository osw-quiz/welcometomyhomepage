/* 구역마다 성격에 맞는 등장. 모양은 entrances.css.
   r-w: 대기(가려 둠), r-go: 등장. 아래에서 올라올 때만 준비해 두므로 위로 되돌아갈 때는 가려지지 않는다. */
(function () {
  if (!document.documentElement.classList.contains('mo') || !window.IntersectionObserver) return;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var mob = function () { return document.body.dataset.view === 'mobile'; };
  var play = new Map();
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var n = e.target, c = n.classList;
      if (e.isIntersecting) {
        if (c.contains('r-w')) { c.remove('r-w'); c.add('r-go'); if (play.has(n)) play.get(n)(); }
      } else if (e.boundingClientRect.top > innerHeight * .5) { c.remove('r-go'); c.add('r-w'); }
    });
  }, { rootMargin: '0px 0px -13% 0px' });
  function add(n, kind, i, fn) {
    if (!n || n._r) return;
    n._r = 1; n.classList.add('r', 'r-' + kind); n.style.setProperty('--i', i || 0);
    if (fn) play.set(n, fn);
    io.observe(n);
  }
  function watch(host, fn) { fn(); new MutationObserver(fn).observe(host, { childList: true }); }

  /* 시간축: 재생 막대가 제목을 지나가고, 연도가 앞 사건의 해에서 다음 사건의 해까지 흐른다.
     여러 줄이 한꺼번에 보여도 오래된 해부터 차례로 이어진다. 많은 해가 지날수록 조금 더 오래 걸린다. */
  var free = 0, toggled = -1e4, th = $('#timeline .sec-title');
  $('#tl-toggle').addEventListener('click', function () { toggled = performance.now(); }, true);
  add(th, 'axis', 0, function () {
    free = performance.now() + 850;
    clearTimeout(th._t); th._t = setTimeout(function () { th.classList.remove('r-go'); }, 1900);
  });
  $$('.tlc-row').forEach(function (row, i, all) {
    var y = row.querySelector('.tlc-y'), l = row.querySelector('.tlc-l'), end = +y.textContent;
    var from = i ? +all[i - 1].querySelector('.tlc-y').textContent : end, dot = document.createElement('i'), raf = 0;
    var len = 520 + Math.min(end - from, 23) * 26;
    dot.className = 'tlc-dot'; dot.setAttribute('aria-hidden', 'true'); row.appendChild(dot);
    add(row, 'time', 0, function () {
      cancelAnimationFrame(raf);
      var now = performance.now();
      if (now - toggled < 1200) { row.classList.remove('r-go'); y.textContent = end; return; }   /* 펼치기·접기 직후에는 바로 보여 준다 */
      var t0 = Math.max(now, free), gap = parseFloat(getComputedStyle(row).columnGap) || 14;
      var x0 = y.offsetLeft + y.offsetWidth + gap, x1 = Math.max(x0, l.offsetLeft - gap);
      free = t0 + len * .72;
      row.style.setProperty('--wait', Math.round(t0 - now) + 'ms'); row.style.setProperty('--len', len + 'ms');
      (function step(t) {
        if (row.classList.contains('r-w')) { y.textContent = end; dot.style.opacity = 0; return; }
        var p = Math.min(1, Math.max(0, (t - t0) / len)), q = p * p * (3 - 2 * p), v = String(Math.round(from + (end - from) * q));
        if (y.textContent !== v) y.textContent = v;
        row.style.setProperty('--p', q.toFixed(4));
        dot.style.transform = 'translateX(' + (x0 + (x1 - x0) * q).toFixed(1) + 'px)';
        dot.style.opacity = t < t0 ? 0 : Math.max(0, Math.min(1, 1 - (t - t0 - len) / 260));
        if (t < t0 + len + 700) raf = requestAnimationFrame(step); else row.classList.remove('r-go');
      })(now);
    });
  });

  /* 디스코그래피: 조명이 천천히 켜지듯 제목 전체가 한 번에 밝아진다 */
  add($('#discography .t-en'), 'lit', 0);

  /* 아카이브: 색인이 넘어가듯 글자가 돌다가 맞춰지고, 카드는 서류철처럼 펼쳐진다 */
  var ar = $('#archive .t-en'), word = ar.textContent, flip = 0;
  ar.innerHTML = '<span class="fl-sr">' + word + '</span>' + word.split('').map(function (c) {
    return '<span class="fl" aria-hidden="true"><b>' + c + '</b><i>' + c + '</i></span>';
  }).join('');
  add(ar, 'idx', 0, function () {
    var L = [].slice.call(ar.querySelectorAll('i')), t0 = performance.now(), was = [];
    cancelAnimationFrame(flip);
    (function step(t) {
      var on = false;
      L.forEach(function (n, i) {
        var left = Math.ceil((420 + i * 130 - (t - t0)) / 62);
        var c = left > 0 ? String.fromCharCode(65 + (word.charCodeAt(i) - 65 + 260 - left) % 26) : word[i];
        if (left > 0) on = true;
        if (was[i] !== c) { was[i] = c; n.textContent = c; }
      });
      if (on) flip = requestAnimationFrame(step);
    })(t0);
  });
  watch($('#grid'), function () {
    if ($('#q').value.trim()) return;                 /* 검색하는 동안에는 결과를 바로 보여 준다 */
    $$('#grid > .card').forEach(function (n, i) { add(n, 'card', mob() ? 0 : i % 3); });
  });

  /* 라이브러리: 검색창에 글자가 쳐지고, 검색어는 하나씩 초점이 맞는다 */
  var lq = $('#lib-q'), typing = 0;
  add($('.lib-search'), 'type', 0, function () {
    var full = lq.getAttribute(mob() ? 'data-ph-mb' : 'data-ph-pc') || lq.placeholder, k = 0;
    clearInterval(typing); lq.placeholder = '|';
    typing = setInterval(function () {
      k++; lq.placeholder = full.slice(0, k) + (k < full.length ? '|' : '');
      if (k >= full.length) clearInterval(typing);
    }, 55);
  });
  watch($('#lib-chips'), function () { $$('#lib-chips > *').forEach(function (n, i) { add(n, 'focus', i); }); });

  /* 제보: 써 내려가듯 칸이 차례로 그어진다 */
  add($('.submit-note'), 'pen', 0);
  $$('#sform > .fld, #sform > .sbtn').forEach(function (n) { add(n, 'pen', /fld-ts|sbtn/.test(n.className) ? 2 : 0); });

  /* 원문: 형광펜이 지나간 자리에서 제목이 드러난다 */
  watch($('#src-list'), function () {
    if ($('#src-q').value.trim()) return;
    $$('#src-list .src-t').slice(0, 12).forEach(function (n, i) { add(n, 'mark', mob() ? 0 : i % 2); });
  });

  /* 로고: 파랑과 주황이 합쳐져 모브가 되었다가 흰색이 된다. 색을 입힌 로고 두 장을 원래 로고 위에 겹쳐 둔다 */
  var logo = $('.foot-logo'), im = logo.querySelector('img'), tint = [0, 1].map(function () {
    var s = document.createElement('span'); s.className = 'fg'; s.setAttribute('aria-hidden', 'true'); return s;
  });
  logo.style.setProperty('--logo', 'url("' + im.src + '")');
  tint.forEach(function (s) { logo.appendChild(s); });
  function fit() {
    tint.forEach(function (s) { s.style.left = im.offsetLeft + 'px'; s.style.top = im.offsetTop + 'px'; s.style.width = im.offsetWidth + 'px'; s.style.height = im.offsetHeight + 'px'; });
  }
  fit(); im.addEventListener('load', fit); new ResizeObserver(fit).observe(logo);
  add(logo, 'beam', 0, fit);
})();
