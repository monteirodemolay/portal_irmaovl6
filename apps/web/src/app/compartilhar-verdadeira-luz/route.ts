// Imagem oficial de compartilhamento do site público, 1200 x 630.
// Gerada a partir do brasão oficial da Verdadeira Luz nº 06, sem
// distorção, para WhatsApp, Facebook e X mostrarem a Loja ao enviar
// o endereço www.vl6.com.br. Fica em rota própria para a URL ser
// absoluta no domínio público e versionada nos metadados.
import { IMAGE_BASE64 } from './share-image-data';

export function GET() {
  return new Response(Buffer.from(IMAGE_BASE64, 'base64'), {
    headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
