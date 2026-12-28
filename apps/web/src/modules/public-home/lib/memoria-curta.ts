/**
 * Guarda o resultado de uma leitura por alguns minutos. Buscas ao mesmo
 * tempo esperam a mesma leitura em vez de abrir outra; leitura que falha
 * não fica guardada.
 */
export function criarMemoriaCurta<T>(duracaoMs: number, agora: () => number = Date.now) {
  const guardados = new Map<string, { em: number; valor: Promise<T> }>();
  return (chave: string, ler: () => Promise<T>): Promise<T> => {
    const atual = guardados.get(chave);
    if (atual && agora() - atual.em < duracaoMs) return atual.valor;
    const valor = ler();
    const novo = { em: agora(), valor };
    guardados.set(chave, novo);
    valor.catch(() => {
      if (guardados.get(chave) === novo) guardados.delete(chave);
    });
    return valor;
  };
}
