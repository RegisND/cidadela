// =====================================================================
// datas.js
// Funções puras de data: dia de hoje, sequência de dias (streak),
// sessão pendente e montagem do calendário. Sem acesso à tela.
// =====================================================================

/** Data local no formato 'AAAA-MM-DD' (não usa UTC, para não virar o dia às 21h). */
export function chaveDia(data = new Date()) {
  const a = data.getFullYear();
  const m = String(data.getMonth() + 1).padStart(2, '0');
  const d = String(data.getDate()).padStart(2, '0');
  return `${a}-${m}-${d}`;
}

/** Converte 'AAAA-MM-DD' em Date (meio-dia local, para evitar problemas de fuso). */
export function deChave(chave) {
  const [a, m, d] = chave.split('-').map(Number);
  return new Date(a, m - 1, d, 12);
}

/** Soma (ou subtrai) dias de uma chave 'AAAA-MM-DD'. */
export function somarDias(chave, n) {
  const data = deChave(chave);
  data.setDate(data.getDate() + n);
  return chaveDia(data);
}

/**
 * Conjunto de dias em que houve prática: alguma sessão concluída
 * ou algum registro de pensamento ou de queda/retorno.
 */
export function diasPraticados(dados) {
  const dias = new Set();
  dados.sessoes.forEach(s => dias.add(s.data));
  dados.pensamentos.forEach(p => dias.add(p.data));
  dados.quedas.forEach(q => dias.add(q.data));
  return dias;
}

/**
 * Sequência atual de dias seguidos de prática.
 * Se hoje ainda não houve prática, a contagem parte de ontem,
 * assim a sequência não "quebra" de manhã cedo antes da sessão.
 */
export function sequenciaAtual(dados, hoje = chaveDia()) {
  const dias = diasPraticados(dados);
  let dia = dias.has(hoje) ? hoje : somarDias(hoje, -1);
  let total = 0;
  while (dias.has(dia)) {
    total++;
    dia = somarDias(dia, -1);
  }
  return total;
}

/** Maior sequência já feita. */
export function melhorSequencia(dados) {
  const dias = [...diasPraticados(dados)].sort();
  let melhor = 0, atual = 0, anterior = null;
  for (const d of dias) {
    atual = anterior && somarDias(anterior, 1) === d ? atual + 1 : 1;
    melhor = Math.max(melhor, atual);
    anterior = d;
  }
  return melhor;
}

/** true se a sessão daquele tipo já foi feita no dia. */
export function sessaoFeita(dados, tipo, dia = chaveDia()) {
  return dados.sessoes.some(s => s.data === dia && s.tipo === tipo);
}

/** 'HH:MM' -> minutos desde a meia-noite. */
function minutos(hhmm) {
  const [h, m] = (hhmm || '00:00').split(':').map(Number);
  return h * 60 + m;
}

/**
 * Qual sessão está pendente agora: 'manha', 'noite' ou null.
 * A da manhã fica pendente do horário dela até o horário da noite.
 * A da noite fica pendente do horário dela até o fim do dia.
 */
export function sessaoPendente(dados, agora = new Date()) {
  if (!dados.perfil) return null;
  const hoje = chaveDia(agora);
  const min = agora.getHours() * 60 + agora.getMinutes();
  const manha = minutos(dados.perfil.horarioManha);
  const noite = minutos(dados.perfil.horarioNoite);
  if (min >= noite && !sessaoFeita(dados, 'noite', hoje)) return 'noite';
  if (min >= manha && min < noite && !sessaoFeita(dados, 'manha', hoje)) return 'manha';
  return null;
}

/**
 * Monta as semanas de um mês para o calendário.
 * Retorna uma lista de semanas; cada semana tem 7 posições (null = fora do mês).
 * A semana começa no domingo.
 */
export function semanasDoMes(ano, mes) {
  const primeiro = new Date(ano, mes, 1, 12);
  const diasNoMes = new Date(ano, mes + 1, 0, 12).getDate();
  const semanas = [];
  let semana = new Array(primeiro.getDay()).fill(null);
  for (let d = 1; d <= diasNoMes; d++) {
    semana.push(chaveDia(new Date(ano, mes, d, 12)));
    if (semana.length === 7) { semanas.push(semana); semana = []; }
  }
  if (semana.length) {
    while (semana.length < 7) semana.push(null);
    semanas.push(semana);
  }
  return semanas;
}

/** '2026-12-29' -> '29/12/2026' */
export function formatarDia(chave) {
  const [a, m, d] = chave.split('-');
  return `${d}/${m}/${a}`;
}
