import type { BaseEntity } from '../../../shared/base-entity';

export type BiographyFamilySubmissionStatus =
  'aguardando' | 'enviado' | 'aprovado' | 'recusado' | 'cancelado';

/**
 * Link individual que a Administração manda à família pelo WhatsApp para
 * escrever a memória de um Irmão que partiu, sem criar conta. Guarda só o
 * hash do código do link; o código em si aparece uma vez, para copiar.
 * O texto enviado vai para aprovação da Administração ou do Venerável
 * vigente antes de aparecer no site.
 */
export interface BiographyFamilySubmission extends BaseEntity {
  memberId: string;
  tokenHash: string;
  expiraEm: Date;
  situacao: BiographyFamilySubmissionStatus;
  autorNome: string | null;
  parentesco: string | null;
  texto: string | null;
  frase: string | null;
  nomesFamiliares: string | null;
  mostrarNomes: boolean;
  enviadoEm: Date | null;
  revisadoEm: Date | null;
  revisadoPor: string | null;
}
