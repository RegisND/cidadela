// =====================================================================
// roteiros.js
// Monta o roteiro (lista de passos) das sessões da manhã e da noite.
// Cada passo é um destes tipos:
//   { tipo: 'fala',  texto, pausa }        -> lido em voz alta, espera `pausa` segundos
//   { tipo: 'campo', texto, campo }        -> lido em voz alta e espera você escrever
// Função pura: recebe as afirmações e devolve os passos.
// =====================================================================

import { CRENCAS } from './afirmacoes.js';

/** Afirmações-base de um momento ('manha' ou 'noite'), agrupadas por crença. */
function porCrenca(afirmacoes, momento) {
  const grupos = { 1: [], 2: [], 3: [], 4: [] };
  afirmacoes
    .filter(a => a.origem !== 'perfil' && (a.momento === momento || a.momento === 'ambos'))
    .forEach(a => grupos[a.crenca]?.push(a));
  return grupos;
}

/** Afirmações que vieram da sua descrição de vida ideal. */
function doPerfil(afirmacoes) {
  return afirmacoes.filter(a => a.origem === 'perfil');
}

/** Roteiro da manhã: intenção e identidade. */
export function roteiroManha(afirmacoes, pausa = 5) {
  const passos = [
    { tipo: 'fala', pausa: 8, texto: 'Bom dia. Sente-se com a coluna reta e respire fundo três vezes, bem devagar.' },
    { tipo: 'fala', pausa: 3, texto: 'Esta é a sua sessão da manhã. Hoje você não precisa conquistar o seu valor. Ele já está aqui.' }
  ];
  const grupos = porCrenca(afirmacoes, 'manha');
  for (const n of [1, 2, 3, 4]) {
    passos.push({ tipo: 'fala', pausa: 2, texto: CRENCAS[n].abertura, destaque: true });
    grupos[n].forEach(a => passos.push({ tipo: 'fala', pausa, texto: a.texto }));
  }
  const perfil = doPerfil(afirmacoes);
  if (perfil.length) {
    passos.push({ tipo: 'fala', pausa: 4, destaque: true, texto: 'Agora feche os olhos e veja, em detalhes, a vida que você escolheu viver.' });
    perfil.forEach(a => passos.push({ tipo: 'fala', pausa: Math.round(pausa * 1.6), texto: a.texto }));
  }
  passos.push({ tipo: 'campo', campo: 'intencao', texto: 'Qual é a sua intenção para hoje? Escreva em uma frase.' });
  passos.push({ tipo: 'fala', pausa: 2, texto: 'Leve essa pessoa com você ao longo do dia. Você já é ela.' });
  return passos;
}

/** Roteiro da noite: gratidão, revisão do dia e reafirmação. */
export function roteiroNoite(afirmacoes, pausa = 5) {
  const passos = [
    { tipo: 'fala', pausa: 8, texto: 'Boa noite. Solte os ombros, relaxe o rosto e respire devagar.' },
    { tipo: 'campo', campo: 'gratidao', texto: 'Escreva três coisas pelas quais você é grato hoje.' },
    { tipo: 'campo', campo: 'fizBem', texto: 'O que você fez bem hoje, mesmo que pequeno?' },
    { tipo: 'campo', campo: 'melhorar', texto: 'O que você faria diferente? Sem culpa, só como lição.' },
    { tipo: 'fala', pausa: 3, destaque: true, texto: 'Agora, reafirme quem você é.' }
  ];
  const grupos = porCrenca(afirmacoes, 'noite');
  // À noite começamos pela crença 4 (aprendizado), que conversa com a revisão do dia.
  for (const n of [4, 2, 3, 1]) {
    grupos[n].forEach(a => passos.push({ tipo: 'fala', pausa, texto: a.texto }));
  }
  doPerfil(afirmacoes).forEach(a => passos.push({ tipo: 'fala', pausa, texto: a.texto }));
  passos.push({ tipo: 'fala', pausa: 2, texto: 'O dia terminou. Você fez a sua parte. Pode descansar.' });
  return passos;
}

export function roteiro(tipo, afirmacoes, pausa) {
  return tipo === 'noite' ? roteiroNoite(afirmacoes, pausa) : roteiroManha(afirmacoes, pausa);
}
