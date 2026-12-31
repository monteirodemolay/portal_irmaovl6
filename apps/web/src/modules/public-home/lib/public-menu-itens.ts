// Menu unificado do site público: cada item com título e subtítulo,
// cobrindo todas as telas públicas existentes, sem faltar nenhuma.
// Gestões reúne a atual e a Galeria de Honra dos Ex-Veneráveis em um só
// item (Luís, 31/12/2026);
// Palavra reúne a atual e as passadas; História vem acompanhada da
// Linha do Tempo.
export const PUBLIC_MENU = [
  { href: '/inicio', label: 'Início', sub: 'A Verdadeira Luz' },
  { href: '/inicio/gestoes', label: 'Gestões', sub: 'Atual e Ex-Veneráveis' },
  { href: '/inicio/palavra-do-veneravel', label: 'Palavra do Venerável', sub: 'Atual e passadas' },
  { href: '/inicio/historia', label: 'História', sub: 'Desde 1947' },
  { href: '/inicio/linha-do-tempo', label: 'Linha do Tempo', sub: 'Marcos da Oficina' },
  { href: '/inicio/a-maconaria', label: 'A Maçonaria', sub: 'Tradição e valores' },
  { href: '/inicio/noticias', label: 'Notícias', sub: 'Acontece na Loja' },
  { href: '/inicio/publicacoes', label: 'Produções dos Irmãos', sub: 'Textos e obras' },
  { href: '/inicio/paramaconicas', label: 'Paramaçônicas', sub: 'Família Verdadeira Luz' },
  { href: '/inicio/contato', label: 'Contato', sub: 'Fale com a Loja' },
] as const;
