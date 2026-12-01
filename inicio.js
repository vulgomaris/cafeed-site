// Motor da página inicial (ver o topo de inicio.css para as duas teses: "carvão sobre papel" e "o café conduz").
// A rolagem conduz tudo; o desenho segue a rolagem com um pequeno atraso (líquido escorre, não pula).
// Quem pede menos movimento vê tudo já no lugar.
(function () {
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const lim = (v) => Math.max(0, Math.min(1, v));
  const suave = (t) => 1 - Math.pow(1 - t, 3);
  const $ = (id) => document.getElementById(id);
  function el(tag, attrs, pai) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); pai.appendChild(e); return e; }

  // blocos que surgem quando entram na tela
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { threshold: .2 });
  document.querySelectorAll('.casa .surge, .casa .pula').forEach((n) => reduz ? n.classList.add('on') : io.observe(n));

  const passeio = $('passeio'), bairro = $('bairro'), fundo = $('mapa-fundo'), rota = $('rota'), cena = $('cena'), jarra = $('jarra'),
    liquido = $('liquido'), fioJarra = $('fio-jarra'), nivelSua = $('nivel-sua'), viajante = $('viajante'), nivel = $('nivel');
  if (!passeio) return;
  const PIVO = [572, 156], BICO = [500, 94], INCLINA = -58;
  // a abertura acontece nos primeiros px de rolagem
  const T = { vira: [0, 80], cai: [80, 120], enche: [120, 210], derrama: [205, 265], mancha: [240, 300], escorre: [275, 345] };
  let feito, gota, paradas = [], decos = [], comp = [], pts = [], total = 0, viagem = null;
  let sMostrado = 0, sAlvo = 0, rolMostrado = 0;

  function naPagina(x, y) { const p = new DOMPoint(x, y).matrixTransform(cena.getScreenCTM()), b = passeio.getBoundingClientRect(); return [p.x - b.left, p.y - b.top]; }

  function monta() {
    const W = passeio.clientWidth, H = passeio.scrollHeight, base = passeio.getBoundingClientRect();
    const topoBairro = bairro.offsetTop, Hb = bairro.scrollHeight;
    rota.setAttribute('viewBox', `0 0 ${W} ${H}`); rota.style.height = H + 'px'; rota.innerHTML = '';
    fundo.setAttribute('viewBox', `0 0 ${W} ${Hb}`); fundo.style.height = Hb + 'px'; fundo.innerHTML = '';
    // o fio do bairro começa onde o café pinga da barra da toalha
    const barra = naPagina(502, 422);
    pts = [barra];
    paradas = [...document.querySelectorAll('[data-parada]')].map((p) => { const r = p.getBoundingClientRect(); pts.push([r.left + r.width / 2 - base.left, r.top - base.top + r.height * .42]); return { el: p }; });
    const xf = $('xicara-final').getBoundingClientRect();
    pts.push([xf.left + xf.width * .48 - base.left, xf.top - base.top + xf.height * .3]);

    // ruas: só as que o fio usa, bem calmas, com o tracejado a lápis no meio
    const ruas = el('g', { fill: 'none', stroke: '#e9d8bc', 'stroke-linecap': 'round', filter: 'url(#traco)' }, fundo);
    const rua = (d) => { el('path', { d, 'stroke-width': 30 }, ruas); el('path', { d, 'stroke-width': 1.2, stroke: '#2b1d14', opacity: .18, 'stroke-dasharray': '10 14' }, ruas); };
    const lado = (i) => i % 2 ? Math.max(30, (W - 1180) / 2 + 26) : W - Math.max(30, (W - 1180) / 2 + 26);
    const linha = [barra];
    for (let i = 1; i < pts.length; i++) {
      const [xA, yA] = linha[linha.length - 1], [xB, yB] = pts[i];
      const e = i === 1 ? topoBairro + 10 : (yA + yB) / 2, antes = yB - 120;
      if (W < 900 || i === pts.length - 1) { linha.push([xA, e], [xB, e], [xB, yB]); if (e > topoBairro) rua(`M-20 ${e - topoBairro} H${W + 20}`); continue; }
      const x = lado(i);
      linha.push([xA, e], [x, e], [x, antes], [xB, antes], [xB, yB]);
      if (e > topoBairro) rua(`M-20 ${e - topoBairro} H${W + 20}`);
      rua(`M-20 ${antes - topoBairro} H${W + 20}`);
    }
    if (W >= 900) [lado(1), lado(2)].forEach((x) => rua(`M${x} -20 V${Hb + 20}`));
    // canequinhas que surgem nas laterais do bairro
    decos = [];
    let semente = 7; const rnd = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
    for (let y = 80; y < Hb - 200; y += 240) {
      const x = rnd() < .5 ? 20 + rnd() * Math.max(10, (W - 1180) / 2 + 50) : W - 60 - rnd() * Math.max(10, (W - 1180) / 2 + 50);
      const g = el('g', { transform: `translate(${x} ${y})`, filter: 'url(#traco)' }, fundo); const p = el('g', { class: 'pino-deco' }, g); el('use', { href: '#pino', width: 30, height: 36 }, p); decos.push({ el: p, y: y + topoBairro });
    }
    // o fio: cantos redondos nas esquinas
    let d = `M${barra[0]} ${barra[1]}`;
    const raio = 30;
    for (let k = 1; k < linha.length; k++) {
      const [x1, y1] = linha[k], prox = linha[k + 1];
      if (!prox) { d += ` L${x1} ${y1}`; break; }
      const [x0, y0] = linha[k - 1], [x2, y2] = prox;
      const r = Math.min(raio, Math.hypot(x1 - x0, y1 - y0) / 2, Math.hypot(x2 - x1, y2 - y1) / 2);
      if (r < 1) { d += ` L${x1} ${y1}`; continue; }
      const ux = Math.sign(x1 - x0), uy = Math.sign(y1 - y0), vx = Math.sign(x2 - x1), vy = Math.sign(y2 - y1);
      d += ` L${x1 - ux * r} ${y1 - uy * r} Q${x1} ${y1} ${x1 + vx * r} ${y1 + vy * r}`;
    }
    const medidor = el('path', { d }, rota); total = medidor.getTotalLength(); comp = [0];
    let k = 0;
    for (let i = 1; i < pts.length; i++) {
      const [xB, yB] = pts[i];
      while (k < total) { const q = medidor.getPointAtLength(k); if (Math.abs(q.x - xB) < 2 && Math.abs(q.y - yB) < 2) break; k += 2; }
      comp.push(Math.min(k, total));
    }
    comp[comp.length - 1] = total; medidor.remove();
    el('path', { d, fill: 'none', stroke: '#6f4e37', 'stroke-width': 2.4, 'stroke-dasharray': '1 11', 'stroke-linecap': 'round', opacity: .3 }, rota);
    feito = el('path', { d, fill: 'none', stroke: '#6f4e37', 'stroke-width': 8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, rota);
    feito.style.strokeDasharray = total;
    gota = el('path', { d: 'M0 -12 C5 -4 8 0 8 4 A8 8 0 1 1 -8 4 C-8 0 -5 -4 0 -12 Z', fill: '#6f4e37' }, rota);

    const alvo = $('alvo').getBoundingClientRect();
    viagem = { x0: xf.left + scrollX, y0: xf.top + scrollY, w0: xf.width, x1: alvo.left + scrollX, y1: alvo.top + scrollY, w1: alvo.width };
    if (reduz) sMostrado = total;
    medeCadeira(); medeGuardanapo();
    document.body.classList.add('medido');
    calcula(); pinta();
  }

  function calcula() {
    if (!feito) return;
    const y = scrollY, topo = passeio.getBoundingClientRect().top + scrollY, alcance = y + innerHeight * .6 - topo;
    let s = 0;
    if (y >= T.escorre[1]) {
      const rolaAte1 = topo + pts[1][1] - innerHeight * .6;
      const f1 = lim((y - T.escorre[1]) / Math.max(80, rolaAte1 - T.escorre[1]));
      s = f1 * comp[1];
      if (f1 >= 1) for (let i = 2; i < pts.length; i++) {
        const y0 = pts[i - 1][1], y1 = pts[i][1];
        if (alcance >= y1) { s = comp[i]; continue; }
        s = comp[i - 1] + lim((alcance - y0) / (y1 - y0)) * (comp[i] - comp[i - 1]); break;
      }
    }
    sAlvo = reduz ? total : s;
  }

  function pinta() {
    if (!feito) return;
    sMostrado += (sAlvo - sMostrado) * (reduz ? 1 : .12); if (Math.abs(sAlvo - sMostrado) < .5) sMostrado = sAlvo;
    rolMostrado += ((reduz ? 2000 : scrollY) - rolMostrado) * (reduz ? 1 : .14); if (!reduz && Math.abs(scrollY - rolMostrado) < .5) rolMostrado = scrollY;
    const y = rolMostrado, fase = (n) => lim((y - T[n][0]) / (T[n][1] - T[n][0]));

    // jarra: antecipação (sobe um pouco) e vira; o café dentro fica nivelado e chega até o bico enquanto serve
    const sobe = Math.sin(Math.PI * lim(y / 70)) * 10 * (1 - fase('vira') * .6);
    const ang = INCLINA * suave(fase('vira'));
    jarra.setAttribute('transform', `translate(0 ${-sobe}) rotate(${ang} ${PIVO[0]} ${PIVO[1]})`);
    const a = ang * Math.PI / 180, bx = PIVO[0] + (BICO[0] - PIVO[0]) * Math.cos(a) - (BICO[1] - PIVO[1]) * Math.sin(a), by = PIVO[1] + (BICO[0] - PIVO[0]) * Math.sin(a) + (BICO[1] - PIVO[1]) * Math.cos(a) - sobe;
    const superficie = 168 + (by + 4 - 168) * suave(fase('vira')) + lim((y - T.escorre[1]) / 300) * 26;
    liquido.setAttribute('transform', `rotate(${-ang} ${PIVO[0]} ${PIVO[1]})`);
    liquido.setAttribute('y', superficie + sobe);
    const cai = suave(fase('cai')), y2 = by + (300 - by) * cai, servindo = y > T.cai[0] && y < T.escorre[1] + 40;
    fioJarra.setAttribute('d', servindo ? `M${bx} ${by} Q${bx - 8} ${by + 6} ${bx - 10} ${Math.min(y2, by + 18)} L${bx - 10} ${y2}` : '');
    nivelSua.setAttribute('y', 334 - 72 * fase('enche'));
    // transborda devagar: escorre pela xícara, mancha a toalha, desce até a barra
    $('r-derrama').setAttribute('height', 80 * fase('derrama'));
    const m = Math.sin(Math.PI / 2 * fase('mancha'));
    $('mancha').setAttribute('rx', 30 * m); $('mancha').setAttribute('ry', 6 * m);
    $('r-escorre').setAttribute('height', 92 * fase('escorre'));

    // o fio que corre pelo bairro
    const s = sMostrado;
    feito.style.strokeDashoffset = total - s;
    const p = feito.getPointAtLength(s);
    gota.setAttribute('transform', `translate(${p.x} ${p.y})`);
    gota.style.opacity = s > 10 && s < total - 4 ? 1 : 0;
    cena.classList.toggle('pingando', !reduz && fase('escorre') >= 1 && s < 400);
    paradas.forEach((q, i) => q.el.classList.toggle('on', reduz || s >= comp[i + 1] - 4));
    const topo = passeio.getBoundingClientRect().top + scrollY, alcance = scrollY + innerHeight * .6 - topo;
    decos.forEach((q) => q.el.classList.toggle('on', reduz || q.y < alcance + 250));

    // a xícara da chegada enche e, cheia, viaja até a mesinha da cafeteria
    const n = comp.length - 1, encher = reduz ? 1 : lim((s - comp[n - 1]) / (comp[n] - comp[n - 1]) * 1.3 - .3);
    nivel.setAttribute('y', 104 - 78 * encher);
    if (viagem) {
      const v = viagem, ini = v.y0 - innerHeight * .45, fim = v.y1 - innerHeight * .55;
      const g = reduz ? 1 : encher < 1 ? 0 : lim((scrollY - ini) / Math.max(1, fim - ini));
      const e = g < .5 ? 4 * g * g * g : 1 - Math.pow(-2 * g + 2, 3) / 2;
      const x = v.x0 + (v.x1 - v.x0) * e + Math.sin(Math.PI * e) * 60;
      const yy = v.y0 + (v.y1 - v.y0) * e - Math.sin(Math.PI * e) * 70;
      const w = v.w0 + (v.w1 - v.w0) * e, giro = Math.sin(Math.PI * e) * -10, pouso = g > .9 ? Math.sin(Math.PI * (g - .9) / .1) : 0;
      viajante.style.width = w + 'px';
      viajante.style.transform = `translate(${x}px, ${yy}px) rotate(${giro}deg) scale(${1 + .08 * pouso}, ${1 - .1 * pouso})`;
      viajante.classList.toggle('pousou', g >= 1);
    }
    puxaCadeira(); brinda(); caiGuardanapo();
    if (sMostrado !== sAlvo || Math.abs(scrollY - rolMostrado) > .5) requestAnimationFrame(pinta);
  }

  // a cadeira encostada na mesinha da cafeteria é puxada até o lugar vazio da mesa de baixo.
  // Na tela ela só desliza de lado (nunca cai): quem desce é a página. No fim, dá lugar à cadeira da cena (encaixe exato).
  const cadeira = $('cadeira-viaja'), cadeiraFim = $('cadeira-fim');
  let trajetoCadeira = null;
  function medeCadeira() {
    const bb = cadeiraFim.querySelector('use').getBBox();
    cadeira.setAttribute('viewBox', `${340 - bb.x - bb.width} ${bb.y} ${bb.width} ${bb.height}`);
    const r = $('balcao').getBoundingClientRect(), b = cadeiraFim.getBoundingClientRect(), h0 = r.height * 150 / 380;
    trajetoCadeira = { x0: r.left + r.width * (332 / 460) + scrollX, y0: r.top + r.height * (376 / 380) + scrollY, h0, x1: b.left + b.width / 2 + scrollX, y1: b.bottom + scrollY, h1: b.height, prop: bb.width / bb.height };
  }
  function puxaCadeira() {
    if (!trajetoCadeira) return;
    const t = trajetoCadeira, meio = innerHeight * .42;
    const s0 = t.y0 - t.h0 - meio, s1 = t.y1 - t.h1 - meio;
    const g = reduz ? 1 : lim((scrollY - s0) / Math.max(1, s1 - s0));
    const ex = g < .5 ? 2 * g * g : 1 - Math.pow(-2 * g + 2, 2) / 2;
    const h = t.h0 + (t.h1 - t.h0) * g, w = h * t.prop;
    const x = t.x0 + (t.x1 - t.x0) * ex - w / 2, y = t.y0 + (t.y1 - t.y0) * g - h;
    const arrasta = Math.sin(Math.PI * g) * 7;
    cadeira.style.width = w + 'px'; cadeira.style.height = h + 'px';
    cadeira.style.transform = `translate(${x}px, ${y}px) rotate(${arrasta}deg)`;
    const chegou = g >= 1;
    cadeira.classList.toggle('chegou', chegou);
    cadeiraFim.style.visibility = chegou ? 'visible' : 'hidden';
  }

  // as xícaras de Maris e Felipe chegam pelos lados e brindam embaixo da polaroid
  function brinda() {
    const b = $('brinde'); if (!b) return;
    const r = b.getBoundingClientRect(), q = reduz ? 1 : lim((innerHeight * .95 - r.top) / (innerHeight * .55));
    const e = 1 - Math.pow(1 - q, 3), toque = q > .92 ? Math.sin(Math.PI * (q - .92) / .08) : 0;
    $('xic-esq').setAttribute('transform', `translate(${-120 * (1 - e) - 3 * toque} ${30 * (1 - e)}) rotate(${-25 * (1 - e) + 6 * e} 90 170)`);
    $('xic-dir').setAttribute('transform', `translate(${120 * (1 - e) + 3 * toque} ${30 * (1 - e)}) rotate(${25 * (1 - e) - 6 * e} 150 170)`);
    $('tim').classList.toggle('on', q >= .97);
  }

  // o guardanapo sai da mesa, cai balançando como papel e, no "quem somos", vira a polaroid dos fundadores
  const guardanapo = $('guardanapo'), viraG = guardanapo.querySelector('.vira');
  let trajetoG = null;
  function medeGuardanapo() {
    const a = $('guardanapo-inicio').getBoundingClientRect(), b = $('foto-lugar').getBoundingClientRect();
    trajetoG = { x0: a.left + a.width / 2 + scrollX, y0: a.top + a.height / 2 + scrollY, w0: a.width, x1: b.left + b.width / 2 + scrollX, y1: b.top + b.height / 2 + scrollY, w1: b.width };
  }
  function caiGuardanapo() {
    if (!trajetoG) return;
    const t = trajetoG, s0 = t.y0 - innerHeight * .55, s1 = t.y1 - innerHeight * .5;
    const g = reduz ? 1 : lim((scrollY - s0) / Math.max(1, s1 - s0));
    const balanca = Math.sin(g * Math.PI * 3) * (1 - g);
    const x = t.x0 + (t.x1 - t.x0) * suave(g) + balanca * 70, y = t.y0 + (t.y1 - t.y0) * g;
    const esc = (t.w0 + (t.w1 - t.w0) * suave(g)) / 260;
    const giro = balanca * 18 + (1 - g) * -6, vira = suave(lim((g - .72) / .28)) * 180;
    guardanapo.style.transform = `translate(${x - 130}px, ${y - 150}px) scale(${esc}) rotate(${giro}deg)`;
    viraG.style.transform = `rotateY(${vira}deg) rotate(${g >= 1 ? -3 : 0}deg)`;
  }

  let pedido = false;
  addEventListener('scroll', () => { if (!pedido) { pedido = true; requestAnimationFrame(() => { pedido = false; calcula(); pinta(); }); } }, { passive: true });
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(monta, 150); });
  const comeca = () => setTimeout(monta, 60);
  if (document.readyState === 'complete') comeca(); else addEventListener('load', comeca);
  if (document.fonts) document.fonts.ready.then(() => { if (feito) monta(); });
})();
