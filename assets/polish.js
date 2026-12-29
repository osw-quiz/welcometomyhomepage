/* 다듬기: 검색할 때만 결과 수를 보이고, 운영자 단추는 바닥글의 osw 로 연다 */
(function () {
  var res = document.getElementById('result'), q = document.getElementById('q');
  function show() { res.classList.toggle('is-q', !!q.value.trim()); }
  if (res && q) { q.addEventListener('input', show); document.addEventListener('click', function () { setTimeout(show); }); show(); }
  var osw = document.getElementById('f-op'), op = document.getElementById('op-toggle');
  if (osw && op) osw.onclick = function () { op.click(); };
})();

/* 인용문 장면. 움직임 줄이기 설정이면 처음부터 제자리에 있다 */
(function () {
  if (!document.documentElement.classList.contains('mo')) return;
  var sec = document.getElementById('timeline'), q = sec && sec.querySelector('.q-tx'); if (!q) return;
  var wrap = sec.querySelector('.wrap'), L, dx, dy, k, raf = 0, w = 0, h = 0;
  function ease(x) { x = Math.max(0, Math.min(1, x)); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function size() {
    /* 휴대폰 주소창이 접히며 높이만 조금 바뀔 때는 다시 재지 않는다 */
    if (innerWidth === w && Math.abs(innerHeight - h) < 130) return; lay();
  }
  function lay() {
    w = innerWidth; h = innerHeight; L = Math.round(h * 1.1);
    sec.classList.add('q-run'); sec.style.setProperty('--ql', L + 'px'); q.style.transform = '';
    var bar = document.querySelector('.bar').offsetHeight, r = q.getBoundingClientRect(), box = wrap.getBoundingClientRect(), W = document.documentElement.clientWidth, mob = document.body.dataset.view === 'mobile';
    k = Math.min(W * (mob ? .88 : .86) / r.width, 2.1);
    dx = (W - r.width * k) / 2 - r.left; dy = bar + (h - bar * (mob ? 2 : 1) - r.height * k) / 2 - (r.top - box.top) - (mob ? 30 : 0); draw();
  }
  function draw() {
    raf = 0; var s = -sec.getBoundingClientRect().top / L, m = 1 - ease((s - .3) / .5);
    q.style.opacity = Math.max(0, Math.min(1, (s + .22) / .3)).toFixed(3);
    q.style.transform = m > 0 ? 'translate(' + (dx * m).toFixed(1) + 'px,' + (dy * m).toFixed(1) + 'px) scale(' + (1 + (k - 1) * m).toFixed(4) + ')' : '';
    sec.classList.toggle('q-wait', s < .74);
  }
  addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(draw); }, { passive: true });
  addEventListener('resize', size); lay();
  new MutationObserver(function () { setTimeout(lay); }).observe(document.body, { attributes: true, attributeFilter: ['data-view'] });
  if (document.fonts) document.fonts.ready.then(lay);
})();
