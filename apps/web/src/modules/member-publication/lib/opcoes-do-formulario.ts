import 'server-only';
import type { MemberPublication } from '@vl6/domain';
import type { createServerContainer } from '@vl6/infra';
import type { Opcao, PublicationFormValues } from '../components/publication-form';

type Container = ReturnType<typeof createServerContainer>;

const DIA = 24 * 60 * 60 * 1000;

function dataBr(d: Date): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'America/Sao_Paulo',
  }).format(d);
}

/** Irmãos para coautoria e Sessões dos últimos 13 meses e dos próximos 2. */
export async function opcoesDoFormulario(
  container: Container,
  tenantId: string,
): Promise<{ irmaos: Opcao[]; eventos: Opcao[] }> {
  const agora = Date.now();
  const [membros, eventos] = await Promise.all([
    container.repositories.member
      .search({ tenantId }, { limit: 500 })
      .then((r) => r.items)
      .catch(() => []),
    container.repositories.event
      .listInRange(tenantId, new Date(agora - 400 * DIA), new Date(agora + 60 * DIA))
      .catch(() => []),
  ]);
  return {
    irmaos: membros
      .filter((m) => !m.deletedAt)
      .map((m) => ({ id: m.id, rotulo: m.nomeCompleto }))
      .sort((a, b) => a.rotulo.localeCompare(b.rotulo, 'pt-BR')),
    eventos: eventos
      .filter(
        (e) => !e.deletedAt && !e.rascunho && e.tipo !== 'aniversario' && e.tipo !== 'recesso',
      )
      .sort((a, b) => new Date(b.dataInicio).getTime() - new Date(a.dataInicio).getTime())
      .map((e) => ({ id: e.id, rotulo: `${e.titulo}, ${dataBr(new Date(e.dataInicio))}` })),
  };
}

export function valoresDoFormulario(
  pub: MemberPublication | null,
  grauDoAutor: PublicationFormValues['grauMinimo'] = 'aprendiz',
): PublicationFormValues {
  return {
    id: pub?.id ?? null,
    estante: pub?.estante ?? 'maconico',
    tipo: pub?.tipo ?? 'peca_arquitetura',
    titulo: pub?.titulo ?? '',
    subtitulo: pub?.subtitulo ?? '',
    etiquetas: pub?.etiquetas.join(', ') ?? '',
    formato: pub?.formato ?? 'texto',
    texto: pub?.texto ?? '',
    arquivoUrl: pub?.arquivoUrl ?? '',
    arquivoNome: pub?.arquivoNome ?? '',
    linkExterno: pub?.linkExterno ?? '',
    isbnDoi: pub?.isbnDoi ?? '',
    capaUrl: pub?.capaUrl ?? '',
    eventId: pub?.eventId ?? '',
    coautoresMemberIds: pub?.coautoresMemberIds ?? [],
    coautoresExternos: pub?.coautoresExternos.join(', ') ?? '',
    visibilidade: pub?.visibilidade ?? 'grau',
    grauMinimo: pub?.grauMinimo ?? grauDoAutor,
    semConteudoReservado: pub?.semConteudoReservado ?? false,
  };
}
