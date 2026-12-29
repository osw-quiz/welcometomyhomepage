/* 다듬기: 검색할 때만 결과 수를 보이고, 운영자 단추는 바닥글의 osw 로 연다 */
(function () {
  var res = document.getElementById('result'), q = document.getElementById('q');
  function show() { res.classList.toggle('is-q', !!q.value.trim()); }
  if (res && q) { q.addEventListener('input', show); document.addEventListener('click', function () { setTimeout(show); }); show(); }
  var osw = document.getElementById('f-op'), op = document.getElementById('op-toggle');
  if (osw && op) osw.onclick = function () { op.click(); };
})();

/* 타임라인을 펼치거나 접을 때 브라우저가 아래 구역을 기준으로 화면을 밀어 내리지 않게 한다 */
(function () {
  var sec = document.getElementById('timeline'), hold; if (!sec) return;
  sec.addEventListener('click', function () {
    document.documentElement.style.overflowAnchor = 'none'; clearTimeout(hold);
    hold = setTimeout(function () { document.documentElement.style.overflowAnchor = ''; }, 1200);
  }, true);
})();

/* 폰 가사 창: 앨범 제목, 아티스트, 곡 제목을 한 줄에 맞춘다. 아주 길면 원래 크기로 두 줄 */
(function () {
  var els = ['ly-tt', 'ly-sub'].map(function (i) { return document.getElementById(i); }).filter(Boolean), MIN = { 'ly-tt': 14, 'ly-sub': 11 };
  function fit(e) {
    e.style.fontSize = '';
    if (document.body.dataset.view !== 'mobile' || !e.clientWidth) return;
    var r = document.createRange(), size = parseFloat(getComputedStyle(e).fontSize), w;
    r.selectNodeContents(e); e.style.whiteSpace = 'nowrap'; w = r.getBoundingClientRect().width; e.style.whiteSpace = '';
    if (w <= e.clientWidth) return;
    size = Math.floor(size * (e.clientWidth - 1) / w * 10) / 10;
    if (size >= (MIN[e.id] || 13)) e.style.fontSize = size + 'px';
  }
  function all() { requestAnimationFrame(function () { els.forEach(fit); [].forEach.call(document.querySelectorAll('.ly-trk-t'), fit); }); }
  var mo = new MutationObserver(all);
  els.forEach(function (e) { mo.observe(e, { childList: true, characterData: true, subtree: true }); });
  new MutationObserver(all).observe(document.body, { attributes: true, attributeFilter: ['class', 'data-view'] });
  addEventListener('resize', all);
  if (document.fonts) document.fonts.ready.then(all);
})();

/* PC 시간축: 연도별 목록 펼치기 */
(function () {
  var b = document.getElementById('tl-all'); if (!b) return;
  b.addEventListener('click', function () {
    var on = b.parentNode.classList.toggle('is-open');
    b.textContent = on ? '접기 ↑' : '모두 보기'; b.setAttribute('aria-expanded', on);
  });
})();
