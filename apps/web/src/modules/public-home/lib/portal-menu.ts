import type { PermissionKey } from '@vl6/shared';

/**
 * Menu do Portal do Irmão dentro do Site (site único, aprovado por Luís
 * em 20/12/2026). O Site é o mesmo com e sem login: com login, o menu
 * mantém todos os itens do site, na mesma ordem, e só acrescenta ao
 * final estas áreas do Irmão, nos grupos do mock-up de 18/12/2026.
 *
 * Os endereços são os limpos (`/portal/...`). No www eles são servidos
 * pelo próprio Site; no portal.vl6.com.br o alias leva à rota atual.
 * Navegação não concede permissão: cada página continua conferindo a
 * sessão e o papel no servidor.
 */
export interface ItemPortal {
  href: string;
  titulo: string;
  sub: string;
}

export interface GrupoPortal {
  titulo: string;
  itens: ItemPortal[];
}

export const PORTAL_INICIO: ItemPortal = {
  href: '/portal',
  titulo: 'Início do Portal',
  sub: 'Boas-vindas, agenda e avisos',
};

export const PORTAL_GRUPOS: GrupoPortal[] = [
  {
    titulo: 'A Loja',
    itens: [
      { href: '/portal/agenda', titulo: 'Agenda e presença', sub: 'Sessões, reuniões e eventos' },
      { href: '/portal/avisos', titulo: 'Notificações', sub: 'O que pede atenção' },
      {
        href: '/portal/palavra-e-noticias',
        titulo: 'Palavra e Notícias',
        sub: 'Também as só para Irmãos',
      },
    ],
  },
  {
    titulo: 'Irmãos',
    itens: [
      { href: '/portal/comunidade', titulo: 'Comunidade', sub: 'Irmãos e famílias' },
      { href: '/business', titulo: 'VL6 Business', sub: 'Negócios e vagas' },
      { href: '/portal/galeria-de-honra', titulo: 'Galeria de Honra', sub: 'Quem marcou a Loja' },
      { href: '/portal/legado', titulo: 'Legado da Loja', sub: 'Famílias e padrinhos' },
    ],
  },
  {
    titulo: 'Estudo e memória',
    itens: [
      { href: '/portal/biblioteca', titulo: 'Biblioteca', sub: 'Livros e empréstimos' },
      { href: '/portal/conhecimento', titulo: 'Conhecimento', sub: 'Estudos por grau' },
      { href: '/portal/publicacoes', titulo: 'Publicações', sub: 'Produções dos Irmãos' },
      {
        href: '/portal/memoria',
        titulo: 'Memória da Loja',
        sub: 'Fotos, documentos e Constelação',
      },
      {
        href: '/portal/contribuir',
        titulo: 'Contribuir',
        sub: 'Fotos e documentos para a Memória',
      },
    ],
  },
  {
    titulo: 'Minha conta',
    itens: [
      { href: '/portal/meu-perfil', titulo: 'Meu perfil', sub: 'Como os Irmãos me veem' },
      { href: '/portal/cartas', titulo: 'Cartas', sub: 'Minhas cartas' },
      { href: '/portal/conta', titulo: 'Conta e privacidade', sub: 'Dados e autorizações' },
    ],
  },
];

type Pode = (permissao: PermissionKey) => boolean;

/**
 * Atalhos que só existiam no menu das telas antigas do Portal e entraram
 * no menu único (28/12/2026). Cada um só com a permissão da própria tela.
 */
export function itensMaisDoPortal(pode: Pode): ItemPortal[] {
  return [
    { href: '/irmaos/meu-espaco', titulo: 'Meu Espaço', sub: 'Minha página no Portal' },
    ...(pode('file:read')
      ? [{ href: '/acervo/documentos', titulo: 'Documentos', sub: 'Documentos do Acervo' }]
      : []),
    ...(pode('libraryItem:read')
      ? [{ href: '/downloads', titulo: 'Favoritos e downloads', sub: 'O que guardei para ler' }]
      : []),
    ...(pode('link:read')
      ? [{ href: '/links-uteis', titulo: 'Links Úteis', sub: 'Endereços indicados' }]
      : []),
  ];
}

/**
 * Telas de arquivo que já têm porta nas áreas novas do Portal. Não
 * alongam o menu: aparecem só na busca, com a permissão de cada uma.
 */
export function itensDeArquivoDoPortal(pode: Pode): ItemPortal[] {
  return [
    { href: '/agenda', titulo: 'Meus compromissos', sub: 'Particulares, só o Irmão vê' },
    ...(pode('memberDirectory:read')
      ? [{ href: '/irmaos', titulo: 'Diretório de Irmãos', sub: 'Lista completa, com filtros' }]
      : []),
    ...(pode('archiveItem:read')
      ? [{ href: '/acervo', titulo: 'Acervo completo', sub: 'Tudo o que a Loja guarda' }]
      : []),
    ...(pode('gallery:read')
      ? [{ href: '/acervo/fotografias', titulo: 'Fotos e vídeos', sub: 'Álbuns do Acervo' }]
      : []),
    ...(pode('paramasonicCommunity:read')
      ? [{ href: '/paramaconicas', titulo: 'Paramaçônicas', sub: 'Página das entidades' }]
      : []),
    ...(pode('boardTerm:read')
      ? [{ href: '/acervo/gestoes', titulo: 'Gestões no Acervo', sub: 'Diretorias e mandatos' }]
      : []),
  ];
}

export interface PortasDaGestao {
  /** Vê a porta da Gestão VL6 (`canSeeGestao`). */
  painel: boolean;
  /** Módulos com ao menos uma tela liberada (`buildGestaoAreas`). */
  modulos: { href: string; title: string; description: string }[];
  publicarPalavra: boolean;
}

/** Grupo Gestão do menu único: a entrada, os módulos liberados e a Palavra. */
export function itensGestaoSite(p: PortasDaGestao): ItemPortal[] {
  return [
    ...(p.painel
      ? [
          { href: '/admin/novo', titulo: 'Gestão VL6', sub: 'Todos os módulos' },
          ...p.modulos.map((m) => ({ href: m.href, titulo: m.title, sub: m.description })),
        ]
      : []),
    ...(p.publicarPalavra
      ? [
          {
            href: '/palavra-do-veneravel/publicar',
            titulo: 'Publicar a Palavra',
            sub: 'Palavra do Venerável',
          },
        ]
      : []),
  ];
}

/** Painel da Plataforma (Administrador Geral), no mesmo menu. */
export const PLATAFORMA_ITENS: ItemPortal[] = [
  { href: '/plataforma', titulo: 'Lojas', sub: 'Lojas cadastradas' },
  { href: '/plataforma/lojas/nova', titulo: 'Nova Loja', sub: 'Cadastrar uma Loja' },
];
