// =====================================================================
// armazenamento.js
// Guarda todos os dados do app no localStorage do navegador.
// Não há servidor nem login: tudo fica só neste aparelho.
// Para não perder nada, use Ajustes > Exportar backup de vez em quando.
// =====================================================================

const CHAVE = 'cidadela.v1';

// localStorage pode não existir (navegador muito restrito). Nesse caso os
// dados ficam só na memória enquanto a página estiver aberta.
const disco = (() => {
  try {
    localStorage.setItem('cidadela.teste', '1');
    localStorage.removeItem('cidadela.teste');
    return localStorage;
  } catch {
    console.warn('localStorage indisponível: os dados não serão guardados.');
    const memoria = {};
    return {
      getItem: k => (k in memoria ? memoria[k] : null),
      setItem: (k, v) => { memoria[k] = String(v); },
      removeItem: k => { delete memoria[k]; }
    };
  }
})();

// Formato inicial dos dados. Se um campo novo for criado no futuro,
// basta colocá-lo aqui: carregar() mescla com o que já estiver salvo.
function dadosVazios() {
  return {
    versao: 1,
    perfil: null,          // { quemSou, meuDia, conquistas, comoMeSinto, horarioManha, horarioNoite }
    afirmacoes: [],        // [{ id, texto, crenca (1 a 4), momento: 'manha'|'noite'|'ambos', origem }]
    sessoes: [],           // [{ id, data 'AAAA-MM-DD', tipo 'manha'|'noite', respostas, concluidaEm }]
    pensamentos: [],       // [{ id, data, pensamento, oQueQuer, fatoOuInterpretacao, escolho, criadoEm }]
    quedas: [],            // [{ id, data, oQueAconteceu, aprendizado, proximoPasso, criadoEm }]
    ajustes: {
      vozURI: '',          // voz escolhida (vazio = melhor voz pt-BR disponível)
      velocidade: 0.9,
      pausaVisualizacao: 5, // segundos de silêncio depois de cada afirmação
      avisos: false        // notificação quando o app está aberto e há sessão pendente
    }
  };
}

let cache = null;

/** Lê os dados salvos (ou cria a estrutura vazia). */
function carregar() {
  if (cache) return cache;
  const base = dadosVazios();
  try {
    const bruto = disco.getItem(CHAVE);
    if (bruto) {
      const salvo = JSON.parse(bruto);
      cache = { ...base, ...salvo, ajustes: { ...base.ajustes, ...(salvo.ajustes || {}) } };
      return cache;
    }
  } catch (erro) {
    console.error('Dados corrompidos, começando do zero:', erro);
  }
  cache = base;
  return cache;
}

/** Grava o estado atual. Chame depois de qualquer alteração. */
function salvar() {
  disco.setItem(CHAVE, JSON.stringify(cache));
}

/** Atalho: altera os dados com uma função e já salva. */
function atualizar(fn) {
  const dados = carregar();
  fn(dados);
  salvar();
  return dados;
}

/** Gera um id curto e único para registros. */
function novoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/** Texto JSON com todos os dados, para baixar como backup. */
function exportarJSON() {
  return JSON.stringify(carregar(), null, 2);
}

/** Substitui os dados atuais pelos de um backup. Lança erro se o arquivo não for válido. */
function importarJSON(texto) {
  const obj = JSON.parse(texto);
  if (!obj || typeof obj !== 'object' || !Array.isArray(obj.sessoes)) {
    throw new Error('Arquivo não parece ser um backup da Cidadela.');
  }
  const base = dadosVazios();
  cache = { ...base, ...obj, ajustes: { ...base.ajustes, ...(obj.ajustes || {}) } };
  salvar();
}

/** Apaga tudo deste aparelho. */
function apagarTudo() {
  disco.removeItem(CHAVE);
  cache = null;
}
