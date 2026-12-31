// Mapas das páginas de cafeterias (/cafeterias/). Quem pede menos movimento vê tudo no lugar.
(function () {
  var reduz = matchMedia('(prefers-reduced-motion: reduce)').matches, $ = function (i) { return document.getElementById(i); };
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }); }, { threshold: .15 });
  document.querySelectorAll('.casa .surge').forEach(function (x) { reduz ? x.classList.add('on') : io.observe(x); });
  setTimeout(function () { document.querySelectorAll('.pino-deco').forEach(function (x) { x.classList.add('on'); }); }, reduz ? 0 : 2100);
  // o nome do lugar segue o mouse; o clique aproxima o mapa e troca a página, ou abre o balão de "ainda sem café"
  var palco = $('palco'), nome = $('nome-lugar'), balao = $('balao'), aberta = null;
  palco.addEventListener('pointermove', function (e) {
    var a = e.pointerType !== 'touch' && balao.hidden && e.target.closest('[data-rotulo]'); nome.classList.toggle('on', !!a); if (!a) return;
    nome.textContent = a.dataset.rotulo; var b = palco.getBoundingClientRect(), x = e.clientX - b.left + 14;
    nome.style.transform = 'translate(' + Math.min(x, b.width - nome.offsetWidth) + 'px,' + (e.clientY - b.top - 44) + 'px)';
  });
  palco.addEventListener('pointerleave', function () { nome.classList.remove('on'); });
  function fecha() { balao.hidden = true; if (aberta) aberta.classList.remove('aberta'); aberta = null; }
  function abre(g) {
    fecha(); aberta = g; g.classList.add('aberta'); nome.classList.remove('on');
    $('balao-t').textContent = 'Poxa, ainda não tem nenhum café de ' + g.dataset.vazia + ' por aqui.'; balao.hidden = false;
    var r = g.getBoundingClientRect(), b = palco.getBoundingClientRect(), x = r.left + r.width / 2 - b.left, l = Math.max(0, Math.min(b.width - balao.offsetWidth - 6, x - balao.offsetWidth / 2));
    balao.style.setProperty('--bico', (x - l) + 'px'); balao.style.left = l + 'px'; balao.style.top = (r.top + r.height / 2 - b.top - balao.offsetHeight - 16) + 'px';
  }
  $('balao-x').addEventListener('click', fecha); addEventListener('keydown', function (e) { if (e.key === 'Escape') fecha(); });
  document.addEventListener('click', function (e) { if (!balao.hidden && !e.target.closest('#balao, .sem')) fecha(); });
  palco.addEventListener('click', function (e) {
    var g = e.target.closest('.sem'); if (g) return abre(g);
    var a = e.target.closest('#cena-mapa a'); if (!a || e.metaKey || e.ctrlKey) return;
    // cidade sem página própria: abre a lista dela aqui mesmo
    if (a.getAttribute('href')[0] === '#') { e.preventDefault(); abreItem(a.getAttribute('href').slice(1)); return; }
    if (reduz) return; e.preventDefault(); nome.classList.remove('on');
    var r = a.getBoundingClientRect(), s = $('cena-mapa'), b = s.getBoundingClientRect();
    s.style.transformOrigin = (r.left + r.width / 2 - b.left) + 'px ' + (r.top + r.height / 2 - b.top) + 'px'; palco.style.setProperty('--z', Math.min(7, Math.max(2.2, palco.clientWidth / r.width * .8)));
    palco.classList.add('entrando'); document.body.classList.add('saindo'); setTimeout(function () { location.href = a.getAttribute('href'); }, 560);
  });
  addEventListener('pageshow', function () { palco.classList.remove('entrando'); document.body.classList.remove('saindo'); });
  function abreItem(id) {
    var d = $(id); if (!d) return; d.open = true; nome.classList.remove('on'); history.replaceState(null, '', '#' + id);
    d.scrollIntoView({ block: 'start', behavior: reduz ? 'auto' : 'smooth' }); d.querySelector('summary').focus({ preventScroll: true });
  }
  // abrir ou fechar rearruma as colunas: a tela acompanha o nome tocado, para ninguém se perder
  document.querySelectorAll('.itens summary').forEach(function (x) { x.addEventListener('click', function (e) {
    e.preventDefault(); var y = x.getBoundingClientRect().top; x.parentNode.open = !x.parentNode.open; scrollBy({ top: x.getBoundingClientRect().top - y, behavior: 'instant' });
  }); });
  if (location.hash.indexOf('#c-') === 0) abreItem(decodeURIComponent(location.hash.slice(1)));
  // Fotos da comunidade: só aparecem se o banco confirmar, agora, que a pessoa continua autorizando
  // (desligou a opção ou apagou o post: não aparece). Sem resposta do banco, também não aparecem.
  var notas = document.querySelector('.notas[data-banco]');
  if (notas) fetch(notas.dataset.banco + '/rest/v1/rpc/fotos_para_site', { method: 'POST', headers: { apikey: notas.dataset.chave, Authorization: 'Bearer ' + notas.dataset.chave, 'Content-Type': 'application/json' }, body: '{}' })
    .then(function (r) { return r.ok ? r.json() : []; })
    .then(function (posts) {
      var livres = {}; posts.forEach(function (p) { livres[p.post_id] = p; });
      notas.querySelectorAll('.nota[data-post]').forEach(function (n) { var p = livres[n.dataset.post], img = n.querySelector('img'); if (!p || p.fotos.indexOf(img.dataset.foto) < 0) { n.remove(); return; } img.src = notas.dataset.banco + '/storage/v1/object/public/fotos/' + img.dataset.foto; n.querySelector('small').textContent = 'foto de @' + p.usuario; n.classList.add('liberada', 'on'); });
    }).catch(function () {});
})();
