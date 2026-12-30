// =====================================================================
// voz.js
// Leitura em voz alta com a Web Speech API (speechSynthesis), que já vem
// no navegador e não tem custo. As vozes dependem do aparelho: no Android,
// o Chrome usa as vozes do "Google Text-to-Speech" instaladas no sistema.
// =====================================================================

const sintese = typeof window !== 'undefined' ? window.speechSynthesis : null;

export const vozDisponivel = () => !!sintese;

/** Lista de vozes. No Chrome elas carregam depois de um tempo, por isso a espera. */
export function listarVozes() {
  return new Promise(resolve => {
    if (!sintese) return resolve([]);
    const vozes = sintese.getVoices();
    if (vozes.length) return resolve(vozes);
    const pronto = () => resolve(sintese.getVoices());
    sintese.addEventListener('voiceschanged', pronto, { once: true });
    setTimeout(pronto, 1500); // alguns aparelhos nunca disparam o evento
  });
}

/** Escolhe a voz salva nos ajustes ou a melhor voz em português do Brasil. */
export async function escolherVoz(vozURI) {
  const vozes = await listarVozes();
  return vozes.find(v => v.voiceURI === vozURI)
    || vozes.find(v => v.lang === 'pt-BR' && /google/i.test(v.name))
    || vozes.find(v => v.lang?.replace('_', '-') === 'pt-BR')
    || vozes.find(v => v.lang?.startsWith('pt'))
    || null;
}

/**
 * Lê um texto. Retorna uma Promise que termina quando a fala acaba
 * (ou quando é cancelada). `velocidade` vai de 0.5 a 1.5.
 */
export function falar(texto, { voz = null, velocidade = 0.9 } = {}) {
  return new Promise(resolve => {
    if (!sintese) return resolve('sem-voz');
    const fala = new SpeechSynthesisUtterance(texto);
    fala.lang = voz?.lang || 'pt-BR';
    if (voz) fala.voice = voz;
    fala.rate = velocidade;
    fala.pitch = 1;
    fala.onend = () => resolve('fim');
    fala.onerror = () => resolve('erro');
    sintese.speak(fala);
  });
}

/**
 * Para a fala atual.
 * Observação: pause()/resume() do navegador falham no Android, então
 * o "pausar" do app cancela a frase e, ao continuar, lê a frase de novo.
 */
export function parar() {
  sintese?.cancel();
}
