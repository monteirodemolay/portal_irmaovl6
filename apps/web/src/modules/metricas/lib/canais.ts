/** Canais de contato e marcas de origem das Métricas (funções puras, usadas no navegador e no servidor). */

/**
 * Canal de contato de um link: WhatsApp com número (não o botão de
 * compartilhar), e-mail ou telefone. Formulário é contado no envio.
 */
export function canalDoLink(href: string): string | null {
  const h = href.trim().toLowerCase();
  if (h.startsWith('mailto:')) return 'E-mail';
  if (h.startsWith('tel:')) return 'Telefone';
  const wa =
    /^(?:https?:\/\/)?(?:wa\.me\/(\d{8,})|(?:api|web)\.whatsapp\.com\/send\/?\?(?:.*&)?phone=(\d{8,})|whatsapp:\/\/send\?(?:.*&)?phone=(\d{8,}))/;
  return wa.test(h) ? 'WhatsApp' : null;
}

/**
 * Marca de origem posta nos links da Loja (`?origem=instagram` ou
 * `utm_source`). Nome conhecido vira o nome de sempre; outro texto curto
 * vira o próprio rótulo (por exemplo, "Cartaz"). Nada pessoal é aceito.
 */
export function nomeDaMarca(marca: string | null): string | null {
  if (!marca) return null;
  const limpo = marca
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 _-]/g, '')
    .replace(/[_-]+/g, ' ')
    .trim()
    .slice(0, 30);
  if (!limpo) return null;
  const conhecidos: Record<string, string> = {
    instagram: 'Instagram',
    ig: 'Instagram',
    whatsapp: 'WhatsApp',
    wa: 'WhatsApp',
    zap: 'WhatsApp',
    facebook: 'Facebook',
    fb: 'Facebook',
    google: 'Google',
    youtube: 'YouTube',
    email: 'E-mail',
    'e mail': 'E-mail',
    qr: 'QR Code',
    qrcode: 'QR Code',
    'qr code': 'QR Code',
  };
  return conhecidos[limpo] ?? limpo.charAt(0).toUpperCase() + limpo.slice(1);
}
