import type { UpcomingAnniversaryEntry } from '@vl6/domain';
import { civilDe, momentoDe, quandoTexto, type Momento } from './semana';

/**
 * Crítica das comemorações (aprovada por Luís em 19/12/2026): cada tipo de
 * data tem lugar e frase próprios, e o aniversário do próprio Irmão nunca
 * se mistura com as datas dos outros.
 */
export type GrupoFato = 'proprio' | 'irmaos' | 'iniciacao' | 'familias';

export interface Fato {
  /** Chave estável da pessoa e do tipo de data (sem o ano). */
  chave: string;
  civil: string;
  dia: number;
  mes: number;
  ano: number;
  momento: Momento;
  quando: string;
  grupo: GrupoFato;
  kind: UpcomingAnniversaryEntry['kind'];
  memberId: string;
  /** Nome de quem comemora (Irmão ou familiar). */
  nome: string;
  /** Nome do Irmão ligado (o próprio Irmão, ou o Irmão do familiar). */
  irmaoNome: string;
  fotoUrl: string | null;
  /** Frase curta sob o nome. */
  detalhe: string;
  /** Anos completos quando a data tem ano real; senão `null`. */
  anos: number | null;
  proprio: boolean;
  whatsappIrmao: string | null;
  whatsappFamiliar: string | null;
  filhoId: string | null;
  /** Sexo do filho, para escrever filho ou filha. */
  filhoSexo: 'M' | 'F' | null;
}

/** Palavra para o filho conforme o sexo cadastrado; sem informação, `filho(a)`. */
export function palavraFilho(sexo: 'M' | 'F' | null | undefined): string {
  return sexo === 'F' ? 'filha' : sexo === 'M' ? 'filho' : 'filho(a)';
}

export function chaveDoFato(
  entry: Pick<UpcomingAnniversaryEntry, 'memberId' | 'kind' | 'filhoId' | 'filhoNome'>,
): string {
  const extra = entry.kind === 'filho' ? (entry.filhoId ?? entry.filhoNome ?? '') : '';
  return `${entry.memberId}__${entry.kind}__${extra}`.replace(/[^\w-]/g, '_');
}

export function montarFatos(
  entries: UpcomingAnniversaryEntry[],
  opcoes: { meuMemberId: string | null; hoje: string },
): Fato[] {
  const fatos: Fato[] = [];
  for (const e of entries) {
    if (e.kind === 'elevacao' || e.kind === 'exaltacao') continue;
    const proprio = e.memberId === opcoes.meuMemberId;
    const civil = civilDe(e.anoOcorrencia, e.mes, e.dia);
    const anos = e.anoConhecido && e.anosCompletos > 0 ? e.anosCompletos : null;
    let grupo: GrupoFato;
    let nome = e.nomeCompleto;
    let detalhe: string;
    if (e.kind === 'nascimento') {
      grupo = proprio ? 'proprio' : 'irmaos';
      detalhe = anos ? `${anos} anos` : 'Aniversário';
    } else if (e.kind === 'iniciacao') {
      grupo = proprio ? 'proprio' : 'iniciacao';
      detalhe = anos
        ? `${anos} ${anos === 1 ? 'ano' : 'anos'} de Iniciação`
        : 'Aniversário de Iniciação';
    } else if (e.kind === 'conjuge') {
      grupo = 'familias';
      nome = e.conjugeNome ?? 'Cunhada';
      detalhe = proprio ? 'Sua esposa' : `Esposa do Ir. ${e.nomeCompleto}`;
    } else {
      grupo = 'familias';
      nome = e.filhoNome ?? 'Filho';
      const palavra = palavraFilho(e.filhoSexo);
      const maiuscula = palavra.charAt(0).toUpperCase() + palavra.slice(1);
      detalhe = proprio
        ? `${e.filhoSexo === 'F' ? 'Sua' : 'Seu'} ${palavra}`
        : `${maiuscula} do Ir. ${e.nomeCompleto}`;
    }
    if ((e.kind === 'conjuge' || e.kind === 'filho') && anos) detalhe += ` · ${anos} anos`;
    fatos.push({
      chave: chaveDoFato(e),
      civil,
      dia: e.dia,
      mes: e.mes,
      ano: e.anoOcorrencia,
      momento: momentoDe(civil, opcoes.hoje),
      quando: quandoTexto(civil, opcoes.hoje),
      grupo,
      kind: e.kind,
      memberId: e.memberId,
      nome,
      irmaoNome: e.nomeCompleto,
      fotoUrl: e.kind === 'nascimento' || e.kind === 'iniciacao' ? e.fotoUrl : null,
      detalhe,
      anos,
      proprio,
      whatsappIrmao: e.whatsapp,
      whatsappFamiliar: e.familiarWhatsapp,
      filhoId: e.filhoId,
      filhoSexo: e.filhoSexo ?? null,
    });
  }
  // Dentro de cada grupo, a ordem é pelo dia; a família do próprio Irmão vem primeiro.
  return fatos.sort((a, b) => {
    if (a.grupo === 'familias' && b.grupo === 'familias' && a.proprio !== b.proprio) {
      return a.proprio ? -1 : 1;
    }
    if (a.civil !== b.civil) return a.civil < b.civil ? -1 : 1;
    return a.nome.localeCompare(b.nome);
  });
}

export function fatosDoGrupo(fatos: Fato[], grupo: GrupoFato): Fato[] {
  return fatos.filter((f) => f.grupo === grupo);
}
