/**
 * Baixa a cópia que ficou guardada e confere byte a byte com a enviada. O
 * arquivo pode levar alguns segundos para ficar disponível: tenta de novo.
 */
export async function conferirCopia(
  enviada: Buffer,
  enderecoTemporario: () => Promise<string>,
  { tentativas = 6, espera = 4000, baixar = fetch as (url: string) => Promise<Response> } = {},
): Promise<void> {
  let motivo = '';
  for (let i = 0; i < tentativas; i += 1) {
    if (i > 0) await new Promise((seguir) => setTimeout(seguir, espera));
    try {
      const resposta = await baixar(await enderecoTemporario());
      if (!resposta.ok) throw new Error(`o armazenamento respondeu ${resposta.status}`);
      const guardada = Buffer.from(await resposta.arrayBuffer());
      if (guardada.equals(enviada)) return;
      motivo = `tamanho guardado ${guardada.byteLength}, enviado ${enviada.byteLength}`;
    } catch (erro) {
      motivo = erro instanceof Error ? erro.message : String(erro);
    }
  }
  throw new Error(`A cópia guardada não conferiu com a enviada: ${motivo}.`);
}
