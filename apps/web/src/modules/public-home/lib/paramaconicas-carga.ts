import 'server-only';
import type { createServerContainer } from '@vl6/infra';
import type { ParamasonicEntity, ParamasonicEntitySitePage } from '@vl6/domain';

/**
 * Carga única (01/01/2027): leva para a ficha da Gestão os textos que o Site
 * tinha fixos no código, sem reescrever. Só preenche ficha que nunca teve
 * página. Sai do código depois de conferida em produção.
 */
type Inicial = {
  kind: ParamasonicEntity['kind'];
  pagina: Omit<ParamasonicEntitySitePage, 'situacao'>;
};

const INICIAIS: Inicial[] = [
  {
    kind: 'female_fraternity',
    pagina: {
      slug: 'fraternidade-feminina',
      titulo: 'Fraternidade Feminina',
      chamada: 'A família Verdadeira Luz, presente nas ações e nas celebrações da Loja.',
      texto: [
        'A Fraternidade Feminina reúne as esposas e familiares dos Irmãos da Verdadeira Luz nº 06 e caminha ao lado da Loja nas ações sociais, nas celebrações e no cuidado com a família maçônica.',
        'É parte viva da Oficina: onde a Loja celebra, acolhe e serve à comunidade de Rio Verde, a Fraternidade está presente.',
      ].join('\n\n'),
      instagram: null,
    },
  },
  {
    kind: 'demolay',
    pagina: {
      slug: 'demolay',
      titulo: 'Ordem DeMolay',
      chamada: 'Juventude, formação e continuidade, com o Capítulo de Rio Verde.',
      texto: [
        'A Ordem DeMolay forma jovens nos valores da Maçonaria, com liderança, serviço e fraternidade, sob o patrocínio de Lojas como a Verdadeira Luz nº 06.',
        'Acompanhe as atividades do Capítulo pelo Instagram @caprioverde350.',
      ].join('\n\n'),
      instagram: 'caprioverde350',
    },
  },
  {
    kind: 'jobs_daughters',
    pagina: {
      slug: 'filhas-de-jo',
      titulo: 'Filhas de Jó',
      chamada: 'Formação e fraternidade para as jovens da família maçônica.',
      texto: [
        'As Filhas de Jó reúnem jovens da família maçônica em um caminho de formação, liderança e serviço, ligado à vida da Verdadeira Luz nº 06.',
        'Acompanhe as atividades do Bethel pelo Instagram @bethel08go.',
      ].join('\n\n'),
      instagram: 'bethel08go',
    },
  },
];

export async function cargaInicialDasPaginas(
  container: ReturnType<typeof createServerContainer>,
  tenantId: string,
  entidades: ParamasonicEntity[],
): Promise<ParamasonicEntity[]> {
  const repo = container.repositories.paramasonicEntity;
  const resultado = [...entidades];
  for (const { kind, pagina } of INICIAIS) {
    if (resultado.some((e) => e.paginaSite?.slug === pagina.slug)) continue;
    const agora = new Date();
    const posicao = resultado.findIndex((e) => e.kind === kind && !e.paginaSite);
    const paginaSite: ParamasonicEntitySitePage = { ...pagina, situacao: 'publicado' };
    if (posicao >= 0) {
      const atualizada = { ...resultado[posicao]!, paginaSite, updatedAt: agora };
      await repo.update(atualizada);
      resultado[posicao] = atualizada;
    } else {
      // Identificador fixo: duas visitas juntas gravam a mesma ficha.
      const nova: ParamasonicEntity = {
        id: `paramaconica-${pagina.slug}`,
        tenantId,
        kind,
        name: pagina.titulo,
        shortName: pagina.titulo,
        unitNumber: null,
        parentUnitName: 'Loja Verdadeira Luz nº 06',
        situacao: 'ativa',
        crestUrl: null,
        logoUrl: null,
        modules: { people: true, agenda: true, content: true },
        paginaSite,
        managerUserIds: [],
        createdAt: agora,
        updatedAt: agora,
        createdBy: 'carga-do-site',
        updatedBy: 'carga-do-site',
        deletedAt: null,
        status: 'active',
        ativo: true,
      };
      await repo.create(nova);
      resultado.push(nova);
    }
    console.info(`[paramaconicas] carga da página ${pagina.slug}: ${posicao >= 0 ? 'ficha existente' : 'ficha nova'}`);
  }
  return resultado;
}
