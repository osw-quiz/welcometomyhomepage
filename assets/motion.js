/* v291: 자잘한 모션 */
(function () {
  var mo = document.documentElement.classList.contains('mo');
  var $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };

  /* 지금 보는 구역을 상단 메뉴와 하단 메뉴에 표시 */
  var links = $$('.bar-link, .mbar-btn'), ids = ['timeline', 'discography', 'archive', 'library', 'submit'];
  var secs = ids.concat('sources').map(function (i) { return document.getElementById(i); });
  var bar = document.querySelector('.mbar'), ind = document.createElement('i'), was = null, raf = 0;
  ind.className = 'mb-ind'; ind.setAttribute('aria-hidden', 'true'); bar.appendChild(ind);
  function spot() {
    raf = 0; var now = '';
    secs.forEach(function (s) { if (s && s.getBoundingClientRect().top < innerHeight * .45) now = s.id; });
    if (now === was) return; was = now;
    links.forEach(function (a) { var on = a.getAttribute('href') === '#' + now; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    var n = ids.indexOf(now); ind.style.opacity = n < 0 ? 0 : 1; if (n >= 0) ind.style.transform = 'translateX(' + n * 100 + '%)';
  }
  function ask() { if (!raf) raf = requestAnimationFrame(spot); }
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); spot();
  if (!mo) return;

  /* 숫자 올라가기 (처음 한 번) */
  function count(b) {
    var end = parseInt(b.textContent, 10), t0 = performance.now(); if (!end) return;
    (function step(t) { var p = Math.min(1, Math.max(0, (t - t0) / 900)); b.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); })(t0);
  }
  /* 선은 화면에 들어올 때마다 다시 그어진다. 완전히 벗어난 뒤에만 되감아, 보이는 동안 사라지지 않는다 */
  var enter = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('mo-in'); e.target.classList.remove('mo-off'); } });
  }, { rootMargin: '-66px 0px -8% 0px' });
  var leave = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (!e.isIntersecting) { e.target.classList.remove('mo-in'); e.target.classList.add('mo-off'); } });
  });
  $$('.mast, .sec-title, .tlc-row, .foot').forEach(function (n) { enter.observe(n); leave.observe(n); });
  var spec = document.querySelector('.ar-spec'), once = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (!e.isIntersecting) return; once.disconnect(); [].forEach.call(spec.querySelectorAll('b'), count); });
  }, { rootMargin: '0px 0px -8% 0px' });
  if (spec) once.observe(spec);

  /* 사진 조명 */
  var pic = document.getElementById('hero-portrait');
  ['mo-sw b', 'mo-sw o', 'mo-lt'].forEach(function (c) { var i = document.createElement('i'); i.className = c; i.setAttribute('aria-hidden', 'true'); pic.insertBefore(i, pic.querySelector('.portrait-light-tag')); });
  pic.addEventListener('pointermove', function (e) { var r = pic.getBoundingClientRect(); pic.style.setProperty('--mx', e.clientX - r.left + 'px'); pic.style.setProperty('--my', e.clientY - r.top + 'px'); });

  /* 첫 화면 사진의 깊이: 인물과 벽을 두 겹으로 나눠, 스크롤과 커서에 따라 벽의 빛과 그림자가 인물 뒤에서 조금 다르게 움직인다 */
  (function () {
    var root = document.documentElement, img = pic.querySelector('img'), d = document.createElement('span'), wall = new Image(), man = new Image(), x = 0, y = 0, gx = 0, gy = 0, raf = 0, last = 0, seen = true;
    if (!root.classList.contains('mo')) return;
    d.className = 'hp-d'; d.setAttribute('aria-hidden', 'true'); wall.alt = man.alt = ''; wall.className = 'hp-w'; man.className = 'hp-m';
    wall.src = 'assets/hero-wall.webp'; man.src = 'assets/hero-man.webp';
    Promise.all([wall.decode(), man.decode()]).then(function () { d.appendChild(wall); d.appendChild(man); img.after(d); scroll(); }).catch(function () {});
    function go() { if (!raf && seen) { last = 0; raf = requestAnimationFrame(tick); } }
    function tick(t) {
      raf = 0; var k = 1 - Math.exp(-(last ? Math.min(50, t - last) : 16) / 140); last = t; x += (gx - x) * k; y += (gy - y) * k;
      wall.style.transform = 'translate3d(' + (-x * 2.4).toFixed(3) + '%,' + (y * 2.2).toFixed(3) + '%,0) scale(1.08)';
      man.style.transform = 'translate3d(' + (x * .7).toFixed(3) + '%,0,0) scale(' + (1.015 + y * .03).toFixed(4) + ')';
      if (Math.abs(gx - x) + Math.abs(gy - y) > .002) raf = requestAnimationFrame(tick);
    }
    function scroll() { var r = img.getBoundingClientRect(); gy = Math.max(0, Math.min(1, (innerHeight * .18 - r.top) / (r.height || 1))); if (document.body.dataset.view === 'mobile') gx = gy * 1.1; go(); }
    addEventListener('scroll', scroll, { passive: true });
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) go(); }).observe(pic);
    pic.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse') return; var r = img.getBoundingClientRect(); gx = ((e.clientX - r.left) / r.width - .5) * 2; go(); });
    pic.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { gx = 0; go(); } });
  })();

  /* 라이트·다크 전환 */
  var btn = document.getElementById('theme-btn'), pass = false;
  if (btn && document.startViewTransition) document.addEventListener('click', function (e) {
    if (pass || !btn.contains(e.target)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    var v = document.startViewTransition(function () { pass = true; btn.click(); pass = false; });
    v.ready.then(function () { document.documentElement.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + R + 'px at ' + x + 'px ' + y + 'px)'] }, { duration: 520, easing: 'cubic-bezier(.4, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' }); }).catch(function () {});
  }, true);
})();

/* 아카이브 분류: 기록이 많은 순으로 몇 개만 보이고 나머지는 펼친다 */
(function () {
  var host = document.getElementById('tabs'); if (!host) return;
  var tabs = [].slice.call(host.querySelectorAll('.tab')), more = document.createElement('button'), open = false;
  function n(b) { return parseInt((b.querySelector('.cnt') || b).textContent.replace(/\D/g, ''), 10) || 0; }
  tabs.sort(function (a, b) { return n(b) - n(a); }).forEach(function (b) { host.appendChild(b); });
  more.id = 'cat-more'; more.type = 'button'; host.appendChild(more);
  function set() {
    var max = document.body.dataset.view === 'mobile' ? 3 : 7, hid = 0;
    var on = tabs.filter(function (b) { return b.getAttribute('aria-selected') === 'true'; })[0], late = tabs.indexOf(on) >= max;
    tabs.forEach(function (b, i) { var x = i >= (late ? max - 1 : max) && b !== on; b.classList.toggle('is-x', x); if (x) hid++; });
    host.classList.toggle('open', open);
    more.textContent = open ? '접기 ↑' : '더 보기 +' + hid; more.setAttribute('aria-expanded', String(open));
  }
  more.onclick = function () { open = !open; set(); };
  host.addEventListener('click', function (e) { if (e.target.closest('.tab') && open) { open = false; setTimeout(set); } });
  new MutationObserver(set).observe(host, { subtree: true, attributes: true, attributeFilter: ['aria-selected'] });
  new MutationObserver(set).observe(document.body, { attributes: true, attributeFilter: ['data-view'] });
  set();
})();
