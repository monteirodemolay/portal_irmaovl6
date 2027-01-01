import type { PermissionKey } from '@vl6/shared';
import { TITULO_DO_MODULO, type ModuloDoPortal } from '@/lib/modulos/modulos-do-portal';

export const NOTIFICACOES_HREF = '/portal/avisos';

/**
 * Menu do Portal do Irmão dentro do Site (site único, aprovado por Luís
 * em 20/12/2026). O Site é o mesmo com e sem login: com login, o menu
 * mantém todos os itens do site, na mesma ordem, e só acrescenta ao
 * final os módulos do Irmão (01/01/2027), com os mesmos nomes da Gestão.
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

type Pode = (permissao: PermissionKey) => boolean;

/** Módulo do menu do Irmão: toca no nome e vê o que há dentro. */
export interface ModuloPortal {
  chave: ModuloDoPortal | 'conta';
  titulo: string;
  itens: ItemPortal[];
}

export const PORTAL_INICIO: ItemPortal = {
  href: '/portal',
  titulo: 'Início do Portal',
  sub: 'Boas-vindas, agenda e avisos',
};

/** Itens de cada módulo; `permissao` é a da própria tela. */
const ITENS_DO_IRMAO: {
  chave: ModuloDoPortal | 'conta';
  itens: (ItemPortal & { permissao?: PermissionKey })[];
}[] = [
  {
    chave: 'irmaos',
    itens: [
      { href: '/portal/comunidade', titulo: 'Comunidade', sub: 'Irmãos e famílias' },
      { href: '/portal/galeria-de-honra', titulo: 'Galeria de Honra', sub: 'Quem marcou a Loja' },
      { href: '/portal/legado', titulo: 'Legado da Loja', sub: 'Famílias e padrinhos' },
    ],
  },
  {
    chave: 'agenda',
    itens: [
      { href: '/portal/agenda', titulo: 'Agenda e presença', sub: 'Sessões, reuniões e eventos' },
      { href: '/agenda', titulo: 'Meus compromissos', sub: 'Particulares, só o Irmão vê' },
    ],
  },
  {
    chave: 'comunicacao',
    itens: [
      {
        href: '/portal/palavra-e-noticias',
        titulo: 'Palavra e Notícias',
        sub: 'Também as só para Irmãos',
      },
      { href: NOTIFICACOES_HREF, titulo: 'Notificações', sub: 'O que pede atenção' },
      {
        href: '/links-uteis',
        titulo: 'Links úteis',
        sub: 'Endereços indicados',
        permissao: 'link:read',
      },
    ],
  },
  {
    chave: 'memoria',
    itens: [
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
    chave: 'biblioteca',
    itens: [
      { href: '/portal/biblioteca', titulo: 'Livros e empréstimos', sub: 'O catálogo da Loja' },
      {
        href: '/downloads',
        titulo: 'Favoritos e downloads',
        sub: 'O que guardei para ler',
        permissao: 'libraryItem:read',
      },
    ],
  },
  {
    chave: 'conhecimento',
    itens: [
      { href: '/portal/conhecimento', titulo: 'Estudos por grau', sub: 'Formações da Loja' },
      { href: '/portal/publicacoes', titulo: 'Produções dos Irmãos', sub: 'Trabalhos e textos' },
    ],
  },
  {
    chave: 'business',
    itens: [{ href: '/business', titulo: 'VL6 Business', sub: 'Negócios e vagas' }],
  },
  {
    chave: 'paramaconicas',
    itens: [
      {
        href: '/paramaconicas',
        titulo: 'Paramaçônicas',
        sub: 'Página das entidades',
        permissao: 'paramasonicCommunity:read',
      },
    ],
  },
  {
    chave: 'cripta',
    itens: [{ href: '/portal/cartas', titulo: 'Minhas cartas', sub: 'Cartas guardadas na Cripta' }],
  },
  {
    chave: 'conta',
    itens: [
      { href: '/portal/meu-perfil', titulo: 'Meu perfil', sub: 'Como os Irmãos me veem' },
      { href: '/portal/conta', titulo: 'Conta e privacidade', sub: 'Dados e autorizações' },
    ],
  },
];

/** Módulos que este Irmão vê, na mesma ordem e com os mesmos nomes da Gestão. */
export function modulosDoIrmao(pode: Pode): ModuloPortal[] {
  return ITENS_DO_IRMAO.map(({ chave, itens }) => ({
    chave,
    titulo: chave === 'conta' ? 'Minha conta' : TITULO_DO_MODULO[chave],
    itens: itens
      .filter((item) => !item.permissao || pode(item.permissao))
      .map(({ href, titulo, sub }) => ({ href, titulo, sub })),
  })).filter((modulo) => modulo.itens.length > 0);
}

export interface PortasDaGestao {
  /** Vê a porta da Gestão VL6 (`canSeeGestao`). */
  painel: boolean;
  /** Mostra o botão Publicar (`podeAbrirPublicar`). */
  publicar: boolean;
  /** Módulos com ao menos uma tela liberada (`buildGestaoAreas`). */
  modulos: { href: string; title: string; description: string }[];
  publicarPalavra: boolean;
}

/** Grupo Gestão do menu único: a entrada, Publicar, os módulos liberados e a Palavra. */
export function itensGestaoSite(p: PortasDaGestao): ItemPortal[] {
  return [
    ...(p.painel
      ? [
          { href: '/admin/novo', titulo: 'Gestão VL6', sub: 'Todos os módulos' },
          ...(p.publicar
            ? [{ href: '/admin/novo/publicar', titulo: 'Publicar', sub: 'Por um caminho só' }]
            : []),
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
