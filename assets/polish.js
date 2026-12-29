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
