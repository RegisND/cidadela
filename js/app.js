// =====================================================================
// app.js
// Ponto de entrada: rotas (#/inicio, #/sessao/manha...), telas e eventos.
// É o último script carregado no index.html e usa as funções dos outros
// arquivos da pasta js/ (armazenamento, datas, afirmações, roteiros, voz).
// Cada tela é uma função que recebe o elemento <main> e desenha nele.
// =====================================================================


// ---------------------------------------------------------------------
// Utilidades de tela
// ---------------------------------------------------------------------

const $ = (sel, raiz = document) => raiz.querySelector(sel);
const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];

/** Escapa texto digitado antes de colocar em HTML (evita quebrar a página). */
function esc(texto) {
  return String(texto ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Mensagem rápida no rodapé. */
function aviso(msg) {
  const el = $('#aviso');
  el.textContent = msg;
  el.classList.add('visivel');
  clearTimeout(aviso.t);
  aviso.t = setTimeout(() => el.classList.remove('visivel'), 2600);
}

function titulo(texto) {
  $('#titulo-tela').textContent = texto;
  document.title = `${texto} · Cidadela`;
}

const NOME_SESSAO = { manha: 'Sessão da manhã', noite: 'Sessão da noite' };

// ---------------------------------------------------------------------
// Rotas
// ---------------------------------------------------------------------

const TELAS = {
  inicio: telaInicio,
  onboarding: telaOnboarding,
  afirmacoes: telaAfirmacoes,
  sessao: telaSessao,
  pensamento: telaPensamento,
  quedas: telaQuedas,
  historico: telaHistorico,
  ajustes: telaAjustes
};

let limparTelaAtual = null; // função chamada ao sair de uma tela (ex.: parar a voz)

function navegar() {
  const [nome = 'inicio', param] = location.hash.replace(/^#\/?/, '').split('/');
  const dados = carregar();

  // Sem perfil, o app começa pelo onboarding.
  let rota = TELAS[nome] ? nome : 'inicio';
  if (!dados.perfil && !['onboarding', 'ajustes'].includes(rota)) rota = 'onboarding';

  if (limparTelaAtual) { limparTelaAtual(); limparTelaAtual = null; }

  const main = $('#tela');
  main.innerHTML = '';
  document.body.classList.toggle('em-sessao', rota === 'sessao');
  $$('#nav a').forEach(a => a.classList.toggle('ativo', a.dataset.rota === rota));
  limparTelaAtual = TELAS[rota](main, param, dados) || null;
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', navegar);

// ---------------------------------------------------------------------
// Tela: Início
// ---------------------------------------------------------------------

function telaInicio(main, _param, dados) {
  titulo('Início');
  const agora = new Date();
  const hora = agora.getHours();
  const saudacao = hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
  const pendente = sessaoPendente(dados, agora);
  const seq = sequenciaAtual(dados);
  const feitaManha = sessaoFeita(dados, 'manha');
  const feitaNoite = sessaoFeita(dados, 'noite');

  // Uma crença por dia, em rodízio, com uma afirmação dela.
  const diaDoAno = Math.floor((agora - new Date(agora.getFullYear(), 0, 0)) / 864e5);
  const nCrenca = (diaDoAno % 4) + 1;
  const daCrenca = dados.afirmacoes.filter(a => a.crenca === nCrenca);
  const frase = daCrenca.length ? daCrenca[diaDoAno % daCrenca.length].texto : CRENCAS[nCrenca].abertura;

  let destaque;
  if (pendente) {
    destaque = `
      <section class="cartao destaque">
        <p class="rotulo">Pendente agora</p>
        <h2>${NOME_SESSAO[pendente]}</h2>
        <a class="botao principal grande" href="#/sessao/${pendente}">Começar</a>
      </section>`;
  } else if (feitaManha && feitaNoite) {
    destaque = `<section class="cartao destaque"><p class="rotulo">Hoje</p><h2>As duas sessões estão feitas.</h2></section>`;
  } else {
    // Sem sessão pendente: mostra qual é a próxima e quando.
    const agoraMin = hora * 60 + agora.getMinutes();
    const emMin = hhmm => hhmm.split(':').reduce((h, m) => Number(h) * 60 + Number(m));
    let proxima, quando;
    if (agoraMin < emMin(dados.perfil.horarioManha) && !feitaManha) {
      proxima = 'manha'; quando = `hoje às ${dados.perfil.horarioManha}`;
    } else if (agoraMin < emMin(dados.perfil.horarioNoite)) {
      proxima = 'noite'; quando = `hoje às ${dados.perfil.horarioNoite}`;
    } else {
      proxima = 'manha'; quando = `amanhã às ${dados.perfil.horarioManha}`;
    }
    destaque = `
      <section class="cartao destaque">
        <p class="rotulo">Próxima</p>
        <h2>${NOME_SESSAO[proxima]}, ${esc(quando)}</h2>
        <p class="dica">Você pode fazer qualquer sessão agora pelos botões abaixo.</p>
      </section>`;
  }

  main.innerHTML = `
    <p class="saudacao">${saudacao}.</p>
    ${destaque}
    <section class="cartao linha-hoje">
      <a href="#/sessao/manha" class="item-hoje ${feitaManha ? 'feito' : ''}">
        <span class="ico ${feitaManha ? 'tag-ok' : ''}">${feitaManha ? '✓' : '○'}</span> Manhã
      </a>
      <a href="#/sessao/noite" class="item-hoje ${feitaNoite ? 'feito' : ''}">
        <span class="ico ${feitaNoite ? 'tag-ok' : ''}">${feitaNoite ? '✓' : '○'}</span> Noite
      </a>
      <div class="item-hoje sequencia">
        <strong>${seq}</strong> ${seq === 1 ? 'dia seguido' : 'dias seguidos'}
      </div>
    </section>
    <section class="cartao crenca-dia">
      <p class="rotulo">Crença do dia · ${esc(CRENCAS[nCrenca].nome)}</p>
      <p class="frase">${esc(frase)}</p>
    </section>
    <section class="atalhos">
      <a class="botao" href="#/afirmacoes">Minhas afirmações</a>
      <a class="botao" href="#/onboarding">Minha vida ideal</a>
    </section>`;
}

// ---------------------------------------------------------------------
// Tela: Onboarding / Minha vida ideal
// ---------------------------------------------------------------------

function telaOnboarding(main, _param, dados) {
  const primeiraVez = !dados.perfil;
  titulo(primeiraVez ? 'Bem-vindo' : 'Minha vida ideal');
  const p = dados.perfil || { quemSou: '', meuDia: '', conquistas: '', comoMeSinto: '', horarioManha: '06:30', horarioNoite: '21:30' };

  main.innerHTML = `
    ${primeiraVez ? `<p class="intro">Descreva a vida que você quer viver, como se ela já fosse real. Escreva no presente e em primeira pessoa. Uma ideia por linha funciona melhor.</p>` : ''}
    <form id="form-perfil" class="formulario">
      <label>Quem eu sou
        <textarea name="quemSou" rows="3" placeholder="Ex.: Sou calmo, disciplinado e presente com quem amo">${esc(p.quemSou)}</textarea>
      </label>
      <label>Como é o meu dia
        <textarea name="meuDia" rows="3" placeholder="Ex.: Acordo cedo, treino e começo o trabalho com foco">${esc(p.meuDia)}</textarea>
      </label>
      <label>O que eu já conquistei
        <textarea name="conquistas" rows="3" placeholder="Ex.: Terminei a faculdade com orgulho">${esc(p.conquistas)}</textarea>
      </label>
      <label>Como eu me sinto
        <textarea name="comoMeSinto" rows="3" placeholder="Ex.: Em paz, confiante e grato">${esc(p.comoMeSinto)}</textarea>
      </label>
      <div class="dupla">
        <label>Sessão da manhã <input type="time" name="horarioManha" value="${esc(p.horarioManha)}" required></label>
        <label>Sessão da noite <input type="time" name="horarioNoite" value="${esc(p.horarioNoite)}" required></label>
      </div>
      ${primeiraVez ? '' : `
        <label class="check"><input type="checkbox" name="regerar" checked>
          Gerar as afirmações de novo (substitui as edições que você fez nelas)</label>`}
      <button class="botao principal grande" type="submit">${primeiraVez ? 'Criar minhas afirmações' : 'Salvar'}</button>
    </form>`;

  $('#form-perfil').addEventListener('submit', async evento => {
    evento.preventDefault();
    const f = new FormData(evento.target);
    const perfil = {
      quemSou: f.get('quemSou').trim(),
      meuDia: f.get('meuDia').trim(),
      conquistas: f.get('conquistas').trim(),
      comoMeSinto: f.get('comoMeSinto').trim(),
      horarioManha: f.get('horarioManha'),
      horarioNoite: f.get('horarioNoite')
    };
    if (perfil.horarioNoite <= perfil.horarioManha) {
      aviso('O horário da noite precisa ser depois do da manhã.');
      return;
    }
    const regerar = primeiraVez || f.get('regerar') === 'on';
    const afirmacoes = regerar ? await gerarAfirmacoes(perfil) : null;
    atualizar(d => {
      d.perfil = perfil;
      if (afirmacoes) d.afirmacoes = afirmacoes;
    });
    aviso(regerar ? 'Afirmações criadas.' : 'Salvo.');
    location.hash = regerar ? '#/afirmacoes' : '#/inicio';
  });
}

// ---------------------------------------------------------------------
// Tela: Afirmações (ver, editar, remover, adicionar, ouvir)
// ---------------------------------------------------------------------

function telaAfirmacoes(main, _param, dados) {
  titulo('Minhas afirmações');
  const opcoesMomento = m => ['manha', 'noite', 'ambos']
    .map(v => `<option value="${v}" ${v === m ? 'selected' : ''}>${{ manha: 'Manhã', noite: 'Noite', ambos: 'Manhã e noite' }[v]}</option>`).join('');

  const grupos = [1, 2, 3, 4].map(n => {
    const itens = dados.afirmacoes.filter(a => a.crenca === n);
    return `
      <section class="cartao">
        <h2 class="h-crenca">${n}. ${esc(CRENCAS[n].nome)}</h2>
        ${itens.map(a => `
          <div class="afirmacao" data-id="${a.id}">
            <textarea rows="2" aria-label="Texto da afirmação">${esc(a.texto)}</textarea>
            <div class="acoes-linha">
              <select aria-label="Momento">${opcoesMomento(a.momento)}</select>
              <button type="button" class="botao pequeno" data-acao="ouvir">Ouvir</button>
              <button type="button" class="botao pequeno perigo" data-acao="remover">Remover</button>
            </div>
          </div>`).join('') || '<p class="vazio">Nenhuma afirmação nesta crença.</p>'}
      </section>`;
  }).join('');

  main.innerHTML = `
    <p class="intro">Edite à vontade: a mudança é salva quando você sai do campo. As da sua vida ideal entram na parte de visualização.</p>
    ${grupos}
    <form id="nova" class="cartao formulario">
      <h2>Nova afirmação</h2>
      <textarea name="texto" rows="2" placeholder="No presente e em primeira pessoa" required></textarea>
      <div class="dupla">
        <label>Crença <select name="crenca">${[1, 2, 3, 4].map(n => `<option value="${n}">${n}. ${esc(CRENCAS[n].nome)}</option>`).join('')}</select></label>
        <label>Momento <select name="momento">${opcoesMomento('ambos')}</select></label>
      </div>
      <button class="botao principal" type="submit">Adicionar</button>
    </form>`;

  const achar = el => {
    const id = el.closest('.afirmacao').dataset.id;
    return carregar().afirmacoes.find(a => a.id === id);
  };

  // Salva texto e momento ao sair do campo.
  main.addEventListener('change', e => {
    if (!e.target.closest('.afirmacao')) return;
    const a = achar(e.target);
    if (!a) return;
    if (e.target.tagName === 'TEXTAREA') a.texto = e.target.value.trim() || a.texto;
    if (e.target.tagName === 'SELECT') a.momento = e.target.value;
    salvar();
    aviso('Salvo.');
  });

  main.addEventListener('click', async e => {
    const botao = e.target.closest('button[data-acao]');
    if (!botao) return;
    const a = achar(botao);
    if (botao.dataset.acao === 'ouvir') {
      parar();
      const ajustes = carregar().ajustes;
      falar(a.texto, { voz: await escolherVoz(ajustes.vozURI), velocidade: ajustes.velocidade });
    }
    if (botao.dataset.acao === 'remover' && confirm('Remover esta afirmação?')) {
      atualizar(d => { d.afirmacoes = d.afirmacoes.filter(x => x.id !== a.id); });
      navegar();
    }
  });

  $('#nova').addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(e.target);
    atualizar(d => d.afirmacoes.push({
      id: novoId(),
      texto: f.get('texto').trim(),
      crenca: Number(f.get('crenca')),
      momento: f.get('momento'),
      origem: 'manual'
    }));
    aviso('Afirmação adicionada.');
    navegar();
  });

  return () => parar();
}

// ---------------------------------------------------------------------
// Tela: Sessão guiada por voz
// ---------------------------------------------------------------------

function telaSessao(main, tipo, dados) {
  tipo = tipo === 'noite' ? 'noite' : 'manha';
  titulo(NOME_SESSAO[tipo]);
  const ajustes = dados.ajustes;
  const passos = roteiro(tipo, dados.afirmacoes, ajustes.pausaVisualizacao);

  // Estado da sessão. `token` muda a cada comando, assim uma fala antiga
  // que termina depois de um "pausar" ou "próximo" não avança a sessão.
  const estado = { i: 0, tocando: false, token: 0, respostas: {}, voz: null, fim: false };
  let travaTela = null;

  main.innerHTML = `
    <div class="sessao">
      <div class="progresso"><div id="barra"></div></div>
      <p id="contador" class="rotulo"></p>
      <div id="passo" class="passo"></div>
      <div id="area-campo"></div>
      <div class="controles">
        <button class="botao redondo" id="ant" aria-label="Anterior">◀</button>
        <button class="botao redondo principal grande" id="play" aria-label="Tocar">▶</button>
        <button class="botao redondo" id="prox" aria-label="Próximo">▶▶</button>
      </div>
      <label class="velocidade">Velocidade <span id="vel-valor"></span>
        <input type="range" id="vel" min="0.6" max="1.3" step="0.05" value="${ajustes.velocidade}">
      </label>
      ${vozDisponivel() ? '' : '<p class="vazio">Este navegador não tem leitura em voz. A sessão avança pelo tempo de leitura.</p>'}
      <a href="#/inicio" class="botao sair" id="sair">Sair sem registrar</a>
    </div>`;

  const esperar = ms => new Promise(r => setTimeout(r, ms));

  function desenhar() {
    if (estado.fim) return;
    const p = passos[estado.i];
    $('#barra').style.width = `${(estado.i / passos.length) * 100}%`;
    $('#contador').textContent = `${estado.i + 1} de ${passos.length}`;
    const el = $('#passo');
    el.textContent = p.texto;
    el.classList.toggle('destaque-passo', !!p.destaque);
    el.classList.remove('entrar'); void el.offsetWidth; el.classList.add('entrar');
    $('#area-campo').innerHTML = p.tipo === 'campo'
      ? `<textarea id="campo" rows="3" placeholder="Escreva aqui">${esc(estado.respostas[p.campo] || '')}</textarea>`
      : '';
    $('#play').textContent = estado.tocando ? '❚❚' : '▶';
    $('#play').setAttribute('aria-label', estado.tocando ? 'Pausar' : 'Tocar');
    $('#ant').disabled = estado.i === 0;
  }

  /** Guarda o que foi escrito no campo do passo atual. */
  function guardarCampo() {
    const p = passos[estado.i];
    const campo = $('#campo');
    if (p?.tipo === 'campo' && campo) estado.respostas[p.campo] = campo.value.trim();
  }

  /** Laço principal: lê o passo, espera a pausa e segue para o próximo. */
  async function executar() {
    const meu = ++estado.token;
    while (estado.tocando && meu === estado.token && estado.i < passos.length) {
      desenhar();
      const p = passos[estado.i];
      const resultado = await falar(p.texto, { voz: estado.voz, velocidade: ajustes.velocidade });
      if (meu !== estado.token) return;
      if (resultado === 'sem-voz') {
        // Sem voz: espera o tempo aproximado de leitura do texto.
        await esperar(p.texto.split(/\s+/).length * 380 / ajustes.velocidade);
        if (meu !== estado.token) return;
      }
      if (p.tipo === 'campo') {
        // Para e espera você escrever e tocar em "próximo".
        $('#campo')?.focus();
        return;
      }
      await esperar(p.pausa * 1000);
      if (meu !== estado.token) return;
      estado.i++;
    }
    if (estado.i >= passos.length) mostrarFim();
  }

  function pausar() {
    estado.tocando = false;
    estado.token++;
    parar();
    desenhar();
  }

  function mover(delta) {
    guardarCampo();
    estado.token++;
    parar();
    estado.i = Math.max(0, estado.i + delta);
    if (estado.i >= passos.length) return mostrarFim();
    if (estado.tocando) executar(); else desenhar();
  }

  function mostrarFim() {
    guardarCampo();
    estado.fim = true;
    estado.tocando = false;
    parar();
    $('#barra').style.width = '100%';
    $('#contador').textContent = 'Fim';
    $('#passo').textContent = 'Sessão concluída.';
    $('#area-campo').innerHTML = `<button class="botao principal grande" id="concluir">Registrar sessão</button>`;
    $('.controles').hidden = true;
    $('#concluir').addEventListener('click', () => {
      atualizar(d => d.sessoes.push({
        id: novoId(), data: chaveDia(), tipo,
        respostas: estado.respostas, concluidaEm: new Date().toISOString()
      }));
      aviso('Sessão registrada. Até a próxima.');
      location.hash = '#/inicio';
    });
  }

  $('#play').addEventListener('click', async () => {
    if (estado.tocando) return pausar();
    estado.tocando = true;
    if (!estado.voz) estado.voz = await escolherVoz(ajustes.vozURI);
    // Mantém a tela acesa durante a sessão, quando o aparelho permite.
    try { travaTela = await navigator.wakeLock?.request('screen'); } catch { /* sem suporte */ }
    executar();
  });
  $('#prox').addEventListener('click', () => mover(1));
  $('#ant').addEventListener('click', () => mover(-1));
  $('#vel').addEventListener('input', e => {
    ajustes.velocidade = Number(e.target.value);
    $('#vel-valor').textContent = `${ajustes.velocidade.toFixed(2)}x`;
    salvar();
  });
  $('#vel-valor').textContent = `${Number(ajustes.velocidade).toFixed(2)}x`;
  $('#sair').addEventListener('click', e => {
    if (estado.i > 0 && !estado.fim && !confirm('Sair sem registrar a sessão?')) e.preventDefault();
  });

  desenhar();

  // Ao sair da tela: para a voz e libera a tela.
  return () => {
    estado.token++;
    estado.tocando = false;
    parar();
    travaTela?.release?.();
  };
}

// ---------------------------------------------------------------------
// Tela: Interrogar o pensamento
// ---------------------------------------------------------------------

const PERGUNTAS_PENSAMENTO = [
  { campo: 'pensamento', texto: 'Qual pensamento apareceu?', dica: 'Escreva do jeito que ele veio, sem enfeitar.' },
  { campo: 'oQueQuer', texto: 'O que esse pensamento quer de você?', dica: 'Proteger, apressar, fazer você desistir, evitar uma dor...' },
  { campo: 'fatoOuInterpretacao', texto: 'Ele é um fato ou uma interpretação?', dica: 'Um fato poderia ser filmado por uma câmera. Uma interpretação é o que você conta sobre ele.', opcoes: ['Fato', 'Interpretação', 'Um pouco dos dois'] },
  { campo: 'escolho', texto: 'No que você escolhe acreditar agora?', dica: 'Você não é a sua mente. Escreva a versão que você decide manter.' }
];

function telaPensamento(main) {
  titulo('Interrogar o pensamento');
  let etapa = 0;
  const resp = {};

  function desenhar() {
    const recentes = carregar().pensamentos.slice(-10).reverse();
    const q = PERGUNTAS_PENSAMENTO[etapa];
    main.innerHTML = `
      <section class="cartao">
        <p class="rotulo">Pergunta ${etapa + 1} de ${PERGUNTAS_PENSAMENTO.length}</p>
        <h2>${q.texto}</h2>
        <p class="dica">${q.dica}</p>
        ${q.opcoes ? `<div class="opcoes">${q.opcoes.map(o => `
          <label class="opcao"><input type="radio" name="op" value="${o}" ${resp[q.campo]?.startsWith(o) ? 'checked' : ''}> ${o}</label>`).join('')}</div>` : ''}
        <textarea id="resp" rows="4" placeholder="${q.opcoes ? 'Por quê? (opcional)' : 'Escreva aqui'}">${esc(q.opcoes ? (resp[q.campo + 'Nota'] || '') : (resp[q.campo] || ''))}</textarea>
        <div class="acoes-linha">
          ${etapa > 0 ? '<button class="botao" id="voltar">Voltar</button>' : ''}
          <button class="botao principal" id="seguir">${etapa === PERGUNTAS_PENSAMENTO.length - 1 ? 'Salvar' : 'Continuar'}</button>
        </div>
      </section>
      ${recentes.length ? `<h2 class="h-lista">Registros recentes</h2>${recentes.map(cartaoPensamento).join('')}` : ''}`;

    $('#voltar')?.addEventListener('click', () => { guardar(); etapa--; desenhar(); });
    $('#seguir').addEventListener('click', () => {
      if (!guardar()) return;
      if (etapa < PERGUNTAS_PENSAMENTO.length - 1) { etapa++; return desenhar(); }
      atualizar(d => d.pensamentos.push({ id: novoId(), data: chaveDia(), criadoEm: new Date().toISOString(), ...resp }));
      aviso('Registro salvo. Você escolheu no que acreditar.');
      Object.keys(resp).forEach(k => delete resp[k]);
      etapa = 0;
      desenhar();
    });
    ligarRemocao(main, 'pensamentos', desenhar);
  }

  /** Guarda a resposta da pergunta atual. Retorna false se faltar algo obrigatório. */
  function guardar() {
    const q = PERGUNTAS_PENSAMENTO[etapa];
    const texto = $('#resp').value.trim();
    if (q.opcoes) {
      const marcada = $('input[name="op"]:checked', main)?.value;
      if (!marcada) { aviso('Escolha uma das opções.'); return false; }
      resp[q.campo] = marcada;
      resp[q.campo + 'Nota'] = texto;
    } else {
      if (!texto && q.campo !== 'oQueQuer') { aviso('Escreva algo para continuar.'); return false; }
      resp[q.campo] = texto;
    }
    return true;
  }

  desenhar();
}

function cartaoPensamento(p) {
  return `
    <article class="cartao registro" data-id="${p.id}">
      <p class="rotulo">${formatarDia(p.data)}</p>
      <p><strong>Pensamento:</strong> ${esc(p.pensamento)}</p>
      ${p.oQueQuer ? `<p><strong>O que queria:</strong> ${esc(p.oQueQuer)}</p>` : ''}
      <p><strong>Era:</strong> ${esc(p.fatoOuInterpretacao)}${p.fatoOuInterpretacaoNota ? ` · ${esc(p.fatoOuInterpretacaoNota)}` : ''}</p>
      <p><strong>Escolhi acreditar:</strong> ${esc(p.escolho)}</p>
      <button class="botao pequeno perigo" data-remover="${p.id}">Apagar</button>
    </article>`;
}

/** Botões "Apagar" das listas de registros. */
function ligarRemocao(main, colecao, redesenhar) {
  $$('[data-remover]', main).forEach(b => b.addEventListener('click', () => {
    if (!confirm('Apagar este registro?')) return;
    atualizar(d => { d[colecao] = d[colecao].filter(x => x.id !== b.dataset.remover); });
    redesenhar();
  }));
}

// ---------------------------------------------------------------------
// Tela: Quedas e retornos
// ---------------------------------------------------------------------

function telaQuedas(main) {
  titulo('Quedas e retornos');

  function desenhar() {
    const dados = carregar();
    const recentes = dados.quedas.slice(-15).reverse();
    const seq = sequenciaAtual(dados);
    main.innerHTML = `
      <section class="cartao linha-numeros">
        <div><strong>${seq}</strong><span>dias seguidos de prática</span></div>
        <div><strong>${melhorSequencia(dados)}</strong><span>melhor sequência</span></div>
        <div><strong>${dados.quedas.length}</strong><span>retornos registrados</span></div>
      </section>
      <p class="intro">Não existe fracasso, só aprendizado. Anote rápido e levante rápido.</p>
      <form id="form-queda" class="cartao formulario">
        <label>O que deu errado?
          <textarea name="oQueAconteceu" rows="2" required></textarea></label>
        <label>O que isso me ensinou?
          <textarea name="aprendizado" rows="2" required></textarea></label>
        <label>Qual é o meu próximo passo para levantar?
          <textarea name="proximoPasso" rows="2"></textarea></label>
        <button class="botao principal" type="submit">Registrar retorno</button>
      </form>
      ${recentes.map(q => `
        <article class="cartao registro">
          <p class="rotulo">${formatarDia(q.data)}</p>
          <p><strong>Queda:</strong> ${esc(q.oQueAconteceu)}</p>
          <p><strong>Aprendizado:</strong> ${esc(q.aprendizado)}</p>
          ${q.proximoPasso ? `<p><strong>Próximo passo:</strong> ${esc(q.proximoPasso)}</p>` : ''}
          <button class="botao pequeno perigo" data-remover="${q.id}">Apagar</button>
        </article>`).join('')}`;

    $('#form-queda').addEventListener('submit', e => {
      e.preventDefault();
      const f = new FormData(e.target);
      atualizar(d => d.quedas.push({
        id: novoId(), data: chaveDia(), criadoEm: new Date().toISOString(),
        oQueAconteceu: f.get('oQueAconteceu').trim(),
        aprendizado: f.get('aprendizado').trim(),
        proximoPasso: f.get('proximoPasso').trim()
      }));
      aviso('Retorno registrado. Já está de pé.');
      desenhar();
    });
    ligarRemocao(main, 'quedas', desenhar);
  }
  desenhar();
}

// ---------------------------------------------------------------------
// Tela: Histórico (calendário do mês)
// ---------------------------------------------------------------------

function telaHistorico(main) {
  titulo('Histórico');
  const hoje = new Date();
  let ano = hoje.getFullYear(), mes = hoje.getMonth();
  let selecionado = chaveDia(hoje);
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  function desenhar() {
    const dados = carregar();
    const praticados = diasPraticados(dados);
    const semanas = semanasDoMes(ano, mes);
    const marcas = dia => {
      const m = sessaoFeita(dados, 'manha', dia) ? '<i class="ponto manha"></i>' : '';
      const n = sessaoFeita(dados, 'noite', dia) ? '<i class="ponto noite"></i>' : '';
      const r = dados.pensamentos.some(p => p.data === dia) || dados.quedas.some(q => q.data === dia) ? '<i class="ponto diario"></i>' : '';
      return m + n + r;
    };

    main.innerHTML = `
      <section class="cartao">
        <div class="mes-nav">
          <button class="botao pequeno" id="mes-ant" aria-label="Mês anterior">◀</button>
          <h2>${MESES[mes]} de ${ano}</h2>
          <button class="botao pequeno" id="mes-prox" aria-label="Próximo mês">▶</button>
        </div>
        <table class="calendario">
          <thead><tr>${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(d => `<th>${d}</th>`).join('')}</tr></thead>
          <tbody>${semanas.map(s => `<tr>${s.map(dia => dia ? `
            <td><button class="dia ${praticados.has(dia) ? 'praticado' : ''} ${dia === selecionado ? 'sel' : ''} ${dia === chaveDia() ? 'hoje' : ''}" data-dia="${dia}">
              ${Number(dia.slice(8))}<span class="pontos">${marcas(dia)}</span></button></td>` : '<td></td>').join('')}</tr>`).join('')}
          </tbody>
        </table>
        <p class="legenda"><i class="ponto manha"></i> manhã <i class="ponto noite"></i> noite <i class="ponto diario"></i> diário</p>
      </section>
      <section id="detalhe-dia">${detalheDia(dados, selecionado)}</section>`;

    $('#mes-ant').addEventListener('click', () => { mes--; if (mes < 0) { mes = 11; ano--; } desenhar(); });
    $('#mes-prox').addEventListener('click', () => { mes++; if (mes > 11) { mes = 0; ano++; } desenhar(); });
    $$('.dia', main).forEach(b => b.addEventListener('click', () => { selecionado = b.dataset.dia; desenhar(); }));
  }
  desenhar();
}

function detalheDia(dados, dia) {
  const sessoes = dados.sessoes.filter(s => s.data === dia);
  const pens = dados.pensamentos.filter(p => p.data === dia);
  const quedas = dados.quedas.filter(q => q.data === dia);
  const ROTULOS = { intencao: 'Intenção', gratidao: 'Gratidão', fizBem: 'Fiz bem', melhorar: 'Faria diferente' };
  if (!sessoes.length && !pens.length && !quedas.length) {
    return `<p class="vazio">Nada registrado em ${formatarDia(dia)}.</p>`;
  }
  return `
    <h2 class="h-lista">${formatarDia(dia)}</h2>
    ${sessoes.map(s => `
      <article class="cartao registro">
        <p class="rotulo">${NOME_SESSAO[s.tipo]} · ${new Date(s.concluidaEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</p>
        ${Object.entries(s.respostas || {}).filter(([, v]) => v).map(([k, v]) => `<p><strong>${ROTULOS[k] || k}:</strong> ${esc(v)}</p>`).join('')}
      </article>`).join('')}
    ${pens.map(p => cartaoPensamento(p).replace(/<button[\s\S]*?<\/button>/, '')).join('')}
    ${quedas.map(q => `
      <article class="cartao registro">
        <p class="rotulo">Queda e retorno</p>
        <p><strong>Queda:</strong> ${esc(q.oQueAconteceu)}</p>
        <p><strong>Aprendizado:</strong> ${esc(q.aprendizado)}</p>
      </article>`).join('')}`;
}

// ---------------------------------------------------------------------
// Tela: Ajustes
// ---------------------------------------------------------------------

let pedidoInstalacao = null; // evento guardado para o botão "Instalar"
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedidoInstalacao = e; });

function telaAjustes(main, _param, dados) {
  titulo('Ajustes');
  const a = dados.ajustes;

  main.innerHTML = `
    <section class="cartao formulario">
      <h2>Voz</h2>
      <label>Voz da leitura <select id="voz"><option value="">Automática (português)</option></select></label>
      <label>Velocidade <span id="vel-valor">${Number(a.velocidade).toFixed(2)}x</span>
        <input type="range" id="vel" min="0.6" max="1.3" step="0.05" value="${a.velocidade}"></label>
      <label>Silêncio depois de cada afirmação <span id="pausa-valor">${a.pausaVisualizacao}s</span>
        <input type="range" id="pausa" min="2" max="15" step="1" value="${a.pausaVisualizacao}"></label>
      <button class="botao" id="testar">Testar voz</button>
    </section>

    <section class="cartao formulario">
      <h2>Lembretes</h2>
      <p class="dica">A tela inicial sempre mostra a sessão pendente. Com os avisos ligados, o celular também notifica quando chega a hora, mas só enquanto o app estiver aberto ou em segundo plano recente. Sem um servidor, o navegador não agenda notificação com o app fechado.</p>
      <label class="check"><input type="checkbox" id="avisos" ${a.avisos ? 'checked' : ''}> Avisar quando uma sessão ficar pendente</label>
      ${dados.perfil ? `<p>Horários: manhã às ${esc(dados.perfil.horarioManha)}, noite às ${esc(dados.perfil.horarioNoite)}. <a href="#/onboarding">Mudar</a></p>` : ''}
    </section>

    <section class="cartao formulario">
      <h2>Instalar no celular</h2>
      <button class="botao" id="instalar" ${pedidoInstalacao ? '' : 'hidden'}>Instalar o app</button>
      <p class="dica" id="instalar-dica">${pedidoInstalacao ? '' : 'No Chrome do Android: menu ⋮ e "Instalar app" ou "Adicionar à tela inicial".'}</p>
    </section>

    <section class="cartao formulario">
      <h2>Backup</h2>
      <p class="dica">Seus dados ficam só neste aparelho. Exporte de vez em quando para não perder nada se limpar o navegador.</p>
      <div class="acoes-linha">
        <button class="botao" id="exportar">Exportar backup</button>
        <label class="botao">Importar backup<input type="file" id="importar" accept="application/json,.json" hidden></label>
      </div>
      <button class="botao perigo" id="apagar">Apagar todos os dados</button>
    </section>
    <p class="rodape">Cidadela · uso pessoal · dados só neste aparelho</p>`;

  // Lista de vozes em português.
  listarVozes().then(vozes => {
    const sel = $('#voz');
    vozes.filter(v => v.lang?.toLowerCase().startsWith('pt')).forEach(v => {
      sel.insertAdjacentHTML('beforeend', `<option value="${esc(v.voiceURI)}" ${v.voiceURI === a.vozURI ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`);
    });
  });

  $('#voz').addEventListener('change', e => { a.vozURI = e.target.value; salvar(); });
  $('#vel').addEventListener('input', e => { a.velocidade = Number(e.target.value); $('#vel-valor').textContent = `${a.velocidade.toFixed(2)}x`; salvar(); });
  $('#pausa').addEventListener('input', e => { a.pausaVisualizacao = Number(e.target.value); $('#pausa-valor').textContent = `${a.pausaVisualizacao}s`; salvar(); });
  $('#testar').addEventListener('click', async () => {
    parar();
    falar('Eu não sou a minha mente. Eu escolho no que acreditar.', { voz: await escolherVoz(a.vozURI), velocidade: a.velocidade });
  });

  $('#avisos').addEventListener('change', async e => {
    if (e.target.checked) {
      if (!('Notification' in window)) { aviso('Este navegador não tem notificações.'); e.target.checked = false; return; }
      const permissao = await Notification.requestPermission();
      if (permissao !== 'granted') { aviso('Permissão de notificação negada.'); e.target.checked = false; return; }
    }
    a.avisos = e.target.checked;
    salvar();
    aviso(a.avisos ? 'Avisos ligados.' : 'Avisos desligados.');
  });

  $('#instalar').addEventListener('click', async () => {
    if (!pedidoInstalacao) return;
    pedidoInstalacao.prompt();
    await pedidoInstalacao.userChoice;
    pedidoInstalacao = null;
    $('#instalar').hidden = true;
  });

  $('#exportar').addEventListener('click', () => {
    const blob = new Blob([exportarJSON()], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `cidadela-backup-${chaveDia()}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  });

  $('#importar').addEventListener('change', async e => {
    const arquivo = e.target.files[0];
    if (!arquivo) return;
    if (!confirm('Importar substitui todos os dados atuais por este backup. Continuar?')) return;
    try {
      importarJSON(await arquivo.text());
      aviso('Backup importado.');
      location.hash = '#/inicio';
      navegar();
    } catch (erro) {
      aviso(erro.message);
    }
  });

  $('#apagar').addEventListener('click', () => {
    if (!confirm('Apagar todas as afirmações, sessões e registros deste aparelho?')) return;
    if (!confirm('Tem certeza? Isso não pode ser desfeito.')) return;
    apagarTudo();
    location.hash = '#/onboarding';
    navegar();
  });

  return () => parar();
}

// ---------------------------------------------------------------------
// Lembretes: confere a cada minuto se há sessão pendente
// ---------------------------------------------------------------------

async function conferirLembrete() {
  const dados = carregar();
  if (!dados.ajustes.avisos || !('Notification' in window) || Notification.permission !== 'granted') return;
  const pendente = sessaoPendente(dados);
  if (!pendente) return;
  const marca = `cidadela.avisado.${chaveDia()}.${pendente}`;
  try {
    if (localStorage.getItem(marca)) return; // já avisou hoje
    localStorage.setItem(marca, '1');
  } catch { return; }
  const registro = await navigator.serviceWorker?.ready;
  const corpo = pendente === 'manha' ? 'Hora de lembrar quem você é.' : 'Hora de revisar o dia e agradecer.';
  const opcoes = { body: corpo, icon: 'icons/icon-192.png', tag: `sessao-${pendente}`, data: { url: `#/sessao/${pendente}` } };
  if (registro) registro.showNotification(NOME_SESSAO[pendente], opcoes);
  else new Notification(NOME_SESSAO[pendente], opcoes);
}

// ---------------------------------------------------------------------
// Tema escuro/claro (mesmo padrão e mesma chave 'spu_tema' dos outros apps)
// ---------------------------------------------------------------------

const COR_BARRA = { escuro: '#22211f', claro: '#e4e9ef' };

function aplicarTema(tema) {
  document.documentElement.setAttribute('data-tema', tema);
  $('#tema').textContent = tema === 'escuro' ? 'Tema claro' : 'Tema escuro';
  // Cor da barra do navegador/sistema no celular acompanha o tema.
  $('meta[name="theme-color"]')?.setAttribute('content', COR_BARRA[tema]);
}

let temaAtual = 'escuro';
try { temaAtual = localStorage.getItem('spu_tema') || 'escuro'; } catch { /* sem acesso ao armazenamento */ }
aplicarTema(temaAtual);
$('#tema').addEventListener('click', () => {
  temaAtual = temaAtual === 'escuro' ? 'claro' : 'escuro';
  aplicarTema(temaAtual);
  try { localStorage.setItem('spu_tema', temaAtual); } catch { /* idem */ }
});

// ---------------------------------------------------------------------
// Início do app
// ---------------------------------------------------------------------

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(erro => console.warn('Service worker não registrado:', erro));
}

// Ao voltar para o app (ex.: depois de deixá-lo em segundo plano), redesenha
// a tela inicial para mostrar a sessão pendente correta.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  conferirLembrete();
  if (location.hash === '' || location.hash === '#/inicio') navegar();
});
setInterval(conferirLembrete, 60 * 1000);

navegar();
conferirLembrete();
