import type { PermissionKey } from '@vl6/shared';

/**
 * Tipos de publicação oferecidos em "Nova publicação". Cada tipo aponta para a
 * porta de criação que já grava na origem (nada é copiado) e explica, em
 * linguagem simples, onde aparece no Portal e o que é preciso para valer para
 * os Irmãos. A permissão é a mesma exigida pela própria tela de destino; aqui
 * ela só decide o que mostrar.
 */
export interface PublishType {
  key: string;
  title: string;
  /** Ação do botão. */
  cta: string;
  href: string;
  /** O que é, em uma frase. */
  what: string;
  /** Onde os Irmãos veem. */
  appearsIn: string;
  /** O que faz valer para os Irmãos. */
  howPublishes: string;
  permission: PermissionKey;
  /** Tipos principais aparecem em destaque; os demais em "Outros conteúdos". */
  primary: boolean;
}

export const PUBLISH_TYPES: PublishType[] = [
  {
    key: 'acontecimento',
    title: 'Sessão ou evento',
    cta: 'Registrar acontecimento',
    href: '/admin/publicacoes/novo',
    what: 'O fato com data e local. É o ponto de partida: aviso, notícia, fotos e artes se ligam a ele.',
    appearsIn: 'Agenda, Início (próxima sessão e próximo evento) e linha do tempo do Acervo.',
    howPublishes:
      'Vale para quem tem acesso assim que você salva. Escolha o nível de acesso ao cadastrar.',
    permission: 'event:create',
    primary: true,
  },
  {
    key: 'aviso',
    title: 'Aviso',
    cta: 'Novo aviso',
    href: '/admin/conteudo/avisos/novo',
    what: 'Recado curto para os Irmãos, com prioridade e prazo.',
    appearsIn: 'Notificações e Início.',
    howPublishes:
      'Preencha e use Salvar e publicar. Escolha se notifica os Irmãos; pode ter data de expiração.',
    permission: 'announcement:create',
    primary: true,
  },
  {
    key: 'noticia',
    title: 'Notícia',
    cta: 'Escolher o acontecimento',
    href: '/admin/publicacoes',
    what: 'Matéria com texto, capa e categoria. Nasce sempre ligada a um acontecimento.',
    appearsIn: 'Notícias e Início (destaques).',
    howPublishes:
      'Abra o acontecimento na lista, escreva a notícia na ficha, salve e use Publicar. Se o fato ainda não existe, registre-o primeiro.',
    permission: 'news:create',
    primary: true,
  },
  {
    key: 'palavra-do-veneravel',
    title: 'Palavra do Venerável',
    cta: 'Abrir o acesso do Venerável',
    href: '/palavra-do-veneravel/publicar',
    what: 'A palavra semanal do Venerável Mestre, em editoria própria, separada das Notícias.',
    appearsIn: 'Início (destaque do Venerável) e página da Palavra do Venerável.',
    howPublishes:
      'Tema, texto e foto opcional no formulário simples do Venerável. A formatação é automática, sempre igual, e publicar coloca no ar na hora.',
    permission: 'news:create',
    primary: true,
  },
  {
    key: 'fotos',
    title: 'Fotos, vídeos e documentos de um acontecimento',
    cta: 'Enviar para o Acervo',
    href: '/admin/acervo/publicar',
    what: 'Assistente em 4 passos: escolher o acontecimento, enviar, organizar e publicar.',
    appearsIn: 'Acervo, Galeria e Ficha do acontecimento.',
    howPublishes: 'Começa como rascunho. O último passo do assistente publica.',
    permission: 'archiveItem:create',
    primary: true,
  },
  {
    key: 'publicacao-irmao',
    title: 'Publicação de Irmão',
    cta: 'Abrir as Publicações dos Irmãos',
    href: '/admin/conteudo/publicacoes-irmaos',
    what: 'Artigo, peça de arquitetura, estudo ou poema de um Irmão. O próprio Irmão publica no Portal; aqui a Gestão lança em nome dele e aprova o site.',
    appearsIn: 'Publicações do Portal, perfil do Irmão e, se aprovada, Produções dos Irmãos no site.',
    howPublishes:
      'Lançada pela Gestão, vale para quem o Irmão escolheu ver. Para o site, o Venerável Mestre ou a Administração aprova na fila.',
    permission: 'memberCentral:manage',
    primary: false,
  },
  {
    key: 'documento',
    title: 'Documento da Loja',
    cta: 'Enviar documento',
    href: '/admin/acervo/arquivos/novo',
    what: 'Estatuto, regimento, formulários: o que não pertence a um acontecimento.',
    appearsIn: 'Documentos e Downloads.',
    howPublishes: 'Vale para quem tem acesso assim que você salva.',
    permission: 'file:create',
    primary: false,
  },
  {
    key: 'frase',
    title: 'Frase',
    cta: 'Nova frase',
    href: '/admin/conteudo/frases/nova',
    what: 'Frase inspiradora do Início.',
    appearsIn: 'Início (frase do dia).',
    howPublishes: 'Fica no ar enquanto estiver marcada como ativa.',
    permission: 'quote:create',
    primary: false,
  },
  {
    key: 'link',
    title: 'Link útil',
    cta: 'Novo link',
    href: '/admin/conteudo/links/novo',
    what: 'Endereço externo que os Irmãos costumam usar.',
    appearsIn: 'Links úteis.',
    howPublishes: 'Vale para quem tem acesso assim que você salva.',
    permission: 'link:create',
    primary: false,
  },
];

/** Tipos que o perfil pode abrir, na ordem do catálogo. */
export function visiblePublishTypes(
  allowed: (permission: PermissionKey) => boolean,
): PublishType[] {
  return PUBLISH_TYPES.filter((type) => allowed(type.permission));
}
