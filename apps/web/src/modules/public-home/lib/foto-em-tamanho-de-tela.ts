/** Enquadramento que o Irmão salvou para a foto em Editar Perfil. */
export interface FotoAjuste {
  zoom: number;
  x: number;
  y: number;
}

/**
 * Foto do Wix em tamanho de tela, no lugar do original de vários MB: a
 * página da Gestão mostra dezenas de retratos e abre quase sempre no
 * celular. Endereço de fora do Wix fica como está.
 */
export function fotoEmTamanhoDeTela(src: string, largura = 600): string {
  try {
    const url = new URL(src);
    if (url.hostname !== 'static.wixstatic.com') return src;
    const base = url.pathname.split('/v1/')[0]!;
    const nome = base.split('/').pop();
    if (!nome) return src;
    const altura = Math.round((largura * 4) / 3);
    return `https://${url.hostname}${base}/v1/fit/w_${largura},h_${altura},q_85,enc_auto/${nome}`;
  } catch {
    return src;
  }
}
