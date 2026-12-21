import Link from '@/components/link';
import { canModeratePublications } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { findOwnMember } from '@/lib/membership/find-own-member';
import { PublicationForm } from '@/modules/member-publication/components/publication-form';
import {
  opcoesDoFormulario,
  valoresDoFormulario,
} from '@/modules/member-publication/lib/opcoes-do-formulario';
import { MINHAS_PUBLICACOES_PATH } from '@/modules/member-publication/lib/publication-view';
import { card, safe, selo, texto, titulo, vazio } from '../../etapa2-ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Nova publicação · Portal do Irmão · Verdadeira Luz nº 06' };

// Nova publicação: pelo próprio Irmão ou, com `?autor=<memberId>`, pela
// Secretaria e Administração em nome dele (trabalhos antigos ou de quem
// já partiu). A permissão é conferida de novo na gravação.
export default async function NovaPublicacaoPage({
  searchParams,
}: {
  searchParams: Promise<{ autor?: string }>;
}) {
  const session = await requireSession();
  const ctx = session.authContext;
  const params = await searchParams;
  const container = createServerContainer();
  const moderador = canModeratePublications(ctx);
  const autorGestao =
    moderador && params.autor
      ? await safe(() => container.repositories.member.findById(params.autor!))
      : null;
  const proprio = autorGestao ? null : await findOwnMember(session);
  const autor = autorGestao && autorGestao.tenantId === ctx.tenantId ? autorGestao : proprio;

  if (!autor) {
    return (
      <section className={card}>
        <span className={selo}>Publicações</span>
        <h1 className={`${titulo} mt-3`}>Nova publicação</h1>
        <p className={vazio}>
          Seu acesso ainda não está ligado a um cadastro de Irmão. Procure a Secretaria da Loja.
        </p>
      </section>
    );
  }
  const opcoes = await opcoesDoFormulario(container, ctx.tenantId);

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      <section className={card}>
        <span className={selo}>Meu perfil · Minhas publicações</span>
        <h1 className={`${titulo} mt-3`}>Nova publicação</h1>
        <p className={texto}>
          Compartilhe um trabalho com os Irmãos. Você escolhe a estante e quem pode ver.{' '}
          <Link href={MINHAS_PUBLICACOES_PATH} className="font-extrabold text-[#8a6a1f]">
            Ver minhas publicações
          </Link>
        </p>
      </section>
      <section className={card}>
        <PublicationForm
          inicial={valoresDoFormulario(null, autor.grau)}
          irmaos={opcoes.irmaos}
          eventos={opcoes.eventos}
          autorMemberId={autorGestao ? autor.id : null}
          autorNome={autorGestao ? autor.nomeCompleto : null}
        />
      </section>
    </div>
  );
}
