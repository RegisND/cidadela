// =====================================================================
// gerador-ia.js  (DESLIGADO por padrão)
// Integração preparada para gerar afirmações personalizadas com uma IA.
//
// POR QUE NÃO HÁ CHAVE AQUI:
// Este app roda inteiro no navegador. Qualquer chave colocada neste
// arquivo fica visível para quem abrir o site. "Variável de ambiente"
// só existe em servidor. Então o caminho seguro é:
//   1. Criar um servidor pequeno (ex.: uma função serverless) que guarda
//      a chave numa variável de ambiente (ex.: ANTHROPIC_API_KEY).
//   2. Esse servidor recebe o perfil, chama a API de IA e devolve JSON.
//   3. Aqui, ligar `ativo: true` e colocar a URL desse servidor em `urlProxy`.
//
// Formato esperado da resposta do servidor:
//   { "afirmacoes": [ { "texto": "...", "crenca": 1, "momento": "manha" }, ... ] }
// =====================================================================

export const CONFIG_IA = {
  ativo: false,   // mude para true quando o servidor existir
  urlProxy: ''    // ex.: 'https://seu-servidor.exemplo/afirmacoes'
};

/** Instrução que o servidor pode repassar à IA (o texto fica aqui para você ajustar). */
export const INSTRUCAO_IA = `Escreva de 12 a 20 afirmações em português do Brasil,
na primeira pessoa e no presente, como se eu já vivesse a vida descrita abaixo.
Distribua entre quatro crenças: 1) já tenho valor; 2) as dificuldades me treinam;
3) eu não sou a minha mente; 4) não existe fracasso, só aprendizado.
Responda só com JSON no formato {"afirmacoes":[{"texto","crenca","momento"}]},
onde momento é "manha", "noite" ou "ambos".`;

/** Chama o servidor e normaliza a resposta para o formato interno do app. */
export async function gerarComIA(perfil) {
  if (!CONFIG_IA.ativo || !CONFIG_IA.urlProxy) {
    throw new Error('Geração por IA não configurada.');
  }
  const resposta = await fetch(CONFIG_IA.urlProxy, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ instrucao: INSTRUCAO_IA, perfil })
  });
  if (!resposta.ok) throw new Error(`Servidor respondeu ${resposta.status}`);
  const json = await resposta.json();
  return (json.afirmacoes || [])
    .filter(a => a && typeof a.texto === 'string' && a.texto.trim())
    .map((a, i) => ({
      id: `ia${Date.now().toString(36)}${i}`,
      texto: a.texto.trim(),
      crenca: [1, 2, 3, 4].includes(Number(a.crenca)) ? Number(a.crenca) : 1,
      momento: ['manha', 'noite', 'ambos'].includes(a.momento) ? a.momento : 'ambos',
      origem: 'ia'
    }));
}
