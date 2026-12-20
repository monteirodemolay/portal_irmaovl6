/**
 * Menu do Portal do Irmão dentro do Site (site único, aprovado por Luís
 * em 20/12/2026). O Site é o mesmo com e sem login; com login, o item
 * "Portal do Irmão" do menu abre estas áreas exclusivas, nos grupos do
 * mock-up de 18/12/2026. Palavra e Notícias não se repete aqui: com
 * login, os itens Notícias e Palavra do Venerável do próprio Site levam
 * à leitura completa do Portal.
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

export const PORTAL_LEITURA_COMPLETA = '/portal/palavra-e-noticias';

export const PORTAL_GRUPOS: GrupoPortal[] = [
  {
    titulo: 'A Loja',
    itens: [
      { href: '/portal/agenda', titulo: 'Agenda e presença', sub: 'Sessões e eventos' },
      { href: '/portal/avisos', titulo: 'Avisos', sub: 'O que pede atenção' },
    ],
  },
  {
    titulo: 'Irmãos',
    itens: [
      { href: '/portal/comunidade', titulo: 'Comunidade', sub: 'Irmãos e famílias' },
      { href: '/business', titulo: 'VL6 Business', sub: 'Negócios e vagas' },
      { href: '/portal/galeria-de-honra', titulo: 'Galeria de Honra', sub: 'Quem marcou a Loja' },
    ],
  },
  {
    titulo: 'Estudo e memória',
    itens: [
      { href: '/portal/biblioteca', titulo: 'Biblioteca', sub: 'Livros e empréstimos' },
      { href: '/portal/conhecimento', titulo: 'Conhecimento', sub: 'Estudos por grau' },
      { href: '/portal/memoria', titulo: 'Memória da Loja', sub: 'Acervo e fotos' },
      { href: '/portal/contribuir', titulo: 'Contribuir com fotos', sub: 'Enviar ao Acervo' },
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

/** Portas da Gestão, cada uma só com a permissão dela (decidida no servidor). */
export interface PermissoesGestaoSite {
  administracao: boolean;
  evento: boolean;
  publicacoes: boolean;
  cuidarIrmaos: boolean;
  guardarMemoria: boolean;
  biblioteca: boolean;
  publicarPalavra: boolean;
}

export function itensGestaoSite(p: PermissoesGestaoSite): ItemPortal[] {
  return [
    ...(p.administracao
      ? [{ href: '/admin/novo', titulo: 'Gestão VL6', sub: 'Hoje, áreas e atalhos' }]
      : []),
    ...(p.evento
      ? [{ href: '/admin/novo/evento', titulo: 'Evento', sub: 'Registrar e publicar' }]
      : []),
    ...(p.publicacoes
      ? [{ href: '/admin/publicacoes', titulo: 'Publicações', sub: 'Notícias e avisos' }]
      : []),
    ...(p.cuidarIrmaos
      ? [{ href: '/admin/novo/irmaos', titulo: 'Cuidar dos Irmãos', sub: 'Cadastros e vínculos' }]
      : []),
    ...(p.guardarMemoria
      ? [{ href: '/admin/novo/acervo', titulo: 'Guardar na Memória', sub: 'Acervo e arquivos' }]
      : []),
    ...(p.biblioteca
      ? [
          {
            href: '/admin/acervo/biblioteca/emprestimos',
            titulo: 'Biblioteca administrativa',
            sub: 'Fila, empréstimo e catálogo',
          },
        ]
      : []),
    ...(p.publicarPalavra
      ? [
          {
            href: '/palavra-do-veneravel/publicar',
            titulo: 'Palavra do Venerável',
            sub: 'Publicar a Palavra',
          },
        ]
      : []),
  ];
}
