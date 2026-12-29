/* 다듬기: 검색할 때만 결과 수를 보이고, 운영자 단추는 바닥글의 osw 로 연다 */
(function () {
  var res = document.getElementById('result'), q = document.getElementById('q');
  function show() { res.classList.toggle('is-q', !!q.value.trim()); }
  if (res && q) { q.addEventListener('input', show); document.addEventListener('click', function () { setTimeout(show); }); show(); }
  var osw = document.getElementById('f-op'), op = document.getElementById('op-toggle');
  if (osw && op) osw.onclick = function () { op.click(); };
})();
