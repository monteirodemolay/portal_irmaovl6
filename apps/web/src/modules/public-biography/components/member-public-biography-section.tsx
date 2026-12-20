import { createServerContainer } from '@vl6/infra';
import { isMestreInstalado } from '@vl6/domain';
import {
  createFamilyLinkAction,
  reviewFamilySubmissionAction,
  saveMemberPublicBiographyAction,
} from '../actions/public-biography-actions';
import { editorValues, submissionItems } from '../lib/editor-data';
import { PublicBiographyEditor } from './public-biography-editor';
import { FamilyLinksPanel } from './family-links-panel';

/**
 * Seção "Biografia pública" da ficha única (Administração e Venerável).
 * Escreve ou corrige a biografia de qualquer Irmão, gera o link da
 * família e aprova o texto que ela enviar.
 */
export async function MemberPublicBiographySection({
  tenantId,
  memberId,
  nomeCompleto,
  falecido,
}: {
  tenantId: string;
  memberId: string;
  nomeCompleto: string;
  falecido: boolean;
}) {
  const c = createServerContainer();
  const [bio, submissions, mestre] = await Promise.all([
    c.repositories.publicBiography.findByMemberId(tenantId, memberId).catch(() => null),
    c.repositories.biographyFamilySubmission.listByMemberId(tenantId, memberId).catch(() => []),
    isMestreInstalado(c.repositories.memberTitle, tenantId, memberId).catch(() => false),
  ]);
  const itens = submissionItems(submissions, new Date());
  const review: Parameters<typeof FamilyLinksPanel>[0]['review'] = {};
  for (const item of itens) {
    const aberto = item.situacao === 'aguardando' || item.situacao === 'enviado';
    review[item.id] = {
      ...(item.situacao === 'enviado'
        ? {
            aprovar: reviewFamilySubmissionAction.bind(null, item.id, 'aprovar'),
            recusar: reviewFamilySubmissionAction.bind(null, item.id, 'recusar'),
          }
        : {}),
      ...(aberto ? { cancelar: reviewFamilySubmissionAction.bind(null, item.id, 'cancelar') } : {}),
    };
  }
  return (
    <div className="grid min-w-0 gap-4">
      {!mestre && !bio ? (
        <p className="m-0 text-sm text-[#5b687d]">
          Este Irmão ainda não tem o título de Mestre Instalado no cadastro. A Administração pode
          escrever a biografia mesmo assim, por exemplo de um Ex-Venerável antigo.
        </p>
      ) : null}
      <PublicBiographyEditor
        valores={editorValues(bio, nomeCompleto)}
        modo="administracao"
        falecido={falecido}
        action={saveMemberPublicBiographyAction.bind(null, memberId)}
      />
      <FamilyLinksPanel
        memberNome={nomeCompleto}
        submissions={itens}
        createLink={createFamilyLinkAction.bind(null, memberId)}
        review={review}
      />
    </div>
  );
}
