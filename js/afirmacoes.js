// =====================================================================
// afirmacoes.js
// Gera o conjunto de afirmações a partir da "vida ideal" descrita no
// onboarding. Por padrão usa templates locais (sem internet, sem custo).
// Se o módulo de IA for ativado (ver gerador-ia.js), tenta primeiro a IA
// e, se ela falhar, volta para os templates.
// Todos os textos abaixo são originais deste app.
// =====================================================================

import { CONFIG_IA, gerarComIA } from './gerador-ia.js';

/** As 4 crenças centrais, com um rótulo curto e a frase de abertura usada na sessão. */
export const CRENCAS = {
  1: { nome: 'Já tenho valor', abertura: 'Primeira verdade: eu fui feito para a glória. Meu valor já existe, e a vida não é uma prova.' },
  2: { nome: 'Tudo me treina', abertura: 'Segunda verdade: o universo inteiro trabalha a meu favor. A dificuldade é treino, não castigo.' },
  3: { nome: 'Não sou a mente', abertura: 'Terceira verdade: eu não sou a minha mente. Os pensamentos vêm, e eu escolho em quais acreditar.' },
  4: { nome: 'Só aprendizado', abertura: 'Quarta verdade: não existe fracasso, só aprendizado. O que importa é levantar rápido.' }
};

// Afirmações-base, separadas por crença e por momento do dia.
const BASE = [
  // Crença 1: valor
  { crenca: 1, momento: 'manha', texto: 'Eu já tenho valor. Não preciso provar nada para merecer estar aqui.' },
  { crenca: 1, momento: 'manha', texto: 'Fui feito para algo grande, e hoje eu ajo à altura disso.' },
  { crenca: 1, momento: 'ambos', texto: 'Meu valor não sobe nem desce com o resultado do dia.' },
  { crenca: 1, momento: 'noite', texto: 'Hoje eu fui suficiente, e amanhã continuo sendo.' },
  // Crença 2: tudo trabalha a meu favor
  { crenca: 2, momento: 'manha', texto: 'Tudo o que me acontecer hoje é material de treino.' },
  { crenca: 2, momento: 'manha', texto: 'Cada obstáculo do caminho me deixa mais forte e mais sereno.' },
  { crenca: 2, momento: 'ambos', texto: 'A dificuldade não é castigo. É o peso que constrói o meu caráter.' },
  { crenca: 2, momento: 'noite', texto: 'O que foi difícil hoje me preparou para amanhã.' },
  // Crença 3: não sou a minha mente
  { crenca: 3, momento: 'manha', texto: 'Eu não sou os meus pensamentos. Eu sou quem os observa.' },
  { crenca: 3, momento: 'ambos', texto: 'Um pensamento aparece, e eu decido se ele merece a minha confiança.' },
  { crenca: 3, momento: 'manha', texto: 'Entre o que acontece e o que eu faço, existe a minha escolha.' },
  { crenca: 3, momento: 'noite', texto: 'Hoje eu deixei passar pensamentos que não eram verdade.' },
  // Crença 4: não existe fracasso
  { crenca: 4, momento: 'manha', texto: 'Não existe fracasso, só lição. Quando eu caio, levanto rápido.' },
  { crenca: 4, momento: 'ambos', texto: 'Cada erro me mostra qual é o próximo passo.' },
  { crenca: 4, momento: 'manha', texto: 'A cada queda eu me levanto mais depressa.' },
  { crenca: 4, momento: 'noite', texto: 'O que deu errado hoje virou aprendizado, e eu sigo em frente.' }
];

// Como cada campo do onboarding vira afirmação de visualização.
// {f} é substituído por uma frase escrita por você.
const MOLDES_PERFIL = [
  { campo: 'quemSou',     crenca: 1, molde: 'Eu sou essa pessoa agora: {f}.' },
  { campo: 'meuDia',      crenca: 2, molde: 'Vejo o meu dia com clareza: {f}.' },
  { campo: 'conquistas',  crenca: 1, molde: 'Isto já é real na minha vida: {f}.' },
  { campo: 'comoMeSinto', crenca: 3, molde: 'Eu sinto isto no corpo, agora: {f}.' }
];

/** Quebra um texto livre em frases curtas (por linha ou por ponto final). */
export function quebrarEmFrases(texto, maximo = 4) {
  return (texto || '')
    .split(/\n+|(?<=[.!?;])\s+/)
    .map(f => f.trim().replace(/[.!?;]+$/, '').trim())
    .filter(f => f.length >= 3)
    .slice(0, maximo);
}

/** Primeira letra minúscula, para encaixar a frase depois dos dois-pontos. */
function suavizar(frase) {
  // Mantém maiúscula se parecer sigla ou nome ("SBC", "Márcia").
  if (/^[A-ZÀ-Ú]{2,}/.test(frase)) return frase;
  return frase.charAt(0).toLowerCase() + frase.slice(1);
}

/** Gera as afirmações com templates locais. Função pura (fácil de testar). */
export function gerarLocal(perfil) {
  let n = 0;
  const id = () => `a${Date.now().toString(36)}${(n++).toString(36)}`;
  const lista = BASE.map(b => ({ id: id(), ...b, origem: 'base' }));
  for (const { campo, crenca, molde } of MOLDES_PERFIL) {
    for (const frase of quebrarEmFrases(perfil?.[campo])) {
      lista.push({
        id: id(),
        crenca,
        momento: 'ambos',
        origem: 'perfil',
        texto: molde.replace('{f}', suavizar(frase))
      });
    }
  }
  return lista;
}

/**
 * Ponto único de geração usado pelo app.
 * Se a IA estiver ativa e responder, usa a resposta dela; senão, templates.
 */
export async function gerarAfirmacoes(perfil) {
  if (CONFIG_IA.ativo) {
    try {
      const daIA = await gerarComIA(perfil);
      if (daIA.length) return daIA;
    } catch (erro) {
      console.warn('IA indisponível, usando templates locais:', erro);
    }
  }
  return gerarLocal(perfil);
}
