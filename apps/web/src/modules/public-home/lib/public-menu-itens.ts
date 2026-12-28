// Menu unificado do site público: cada item com título e subtítulo,
// cobrindo todas as telas públicas existentes, sem faltar nenhuma.
// Gestões reúne a vigente e as anteriores em um só item;
// Palavra reúne a atual e as passadas; História vem acompanhada da
// Linha do Tempo e dos ex-Veneráveis.
export const PUBLIC_MENU = [
  { href: '/inicio', label: 'Início', sub: 'A Verdadeira Luz' },
  { href: '/inicio/gestoes', label: 'Gestões', sub: 'Atual e anteriores' },
  { href: '/inicio/palavra-do-veneravel', label: 'Palavra do Venerável', sub: 'Atual e passadas' },
  { href: '/inicio/historia', label: 'História', sub: 'Desde 1947' },
  { href: '/inicio/linha-do-tempo', label: 'Linha do Tempo', sub: 'Marcos da Oficina' },
  { href: '/inicio/ex-veneraveis', label: 'Ex-Veneráveis', sub: 'Quem conduziu a Loja' },
  { href: '/inicio/a-maconaria', label: 'A Maçonaria', sub: 'Tradição e valores' },
  { href: '/inicio/noticias', label: 'Notícias', sub: 'Acontece na Loja' },
  { href: '/inicio/publicacoes', label: 'Produções dos Irmãos', sub: 'Textos e obras' },
  { href: '/inicio/paramaconicas', label: 'Paramaçônicas', sub: 'Família Verdadeira Luz' },
  { href: '/inicio/contato', label: 'Contato', sub: 'Fale com a Loja' },
] as const;
