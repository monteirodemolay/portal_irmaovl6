import Link from '@/components/link';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import {
  NOVA_PUBLICACAO_PATH,
  PUBLICACOES_PATH,
  carregarAutores,
  ordenarRecentes,
  situacaoParaAutor,
  toPublicationCard,
} from '@/modules/member-publication/lib/publication-view';
import { PublicationCardView } from '@/modules/member-publication/components/publication-card';
import { card, linkAcao, linkPrimario, safe, selo, texto, titulo, vazio } from '../../etapa2-ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Minhas publicações · Portal do Irmão · Verdadeira Luz nº 06' };

export default async function MinhasPublicacoesPage() {
  const session = await requireSession();
  const container = createServerContainer();
  const minhas =
    (await safe(() => container.useCases.listMemberPublications.own(session.authContext))) ?? [];
  const autores = await carregarAutores(container, minhas);
  const cards = ordenarRecentes(minhas.map((p) => toPublicationCard(p, autores)));

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      <section className={card}>
        <span className={selo}>Meu perfil</span>
        <h1 className={`${titulo} mt-3`}>Minhas publicações</h1>
        <p className={texto}>Rascunhos, publicadas e o andamento dos pedidos de site.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={NOVA_PUBLICACAO_PATH} className={linkPrimario}>
            Nova publicação
          </Link>
          <Link href={PUBLICACOES_PATH} className={linkAcao}>
            Todas as publicações
          </Link>
        </div>
      </section>
      <section className={card}>
        {cards.length === 0 ? (
          <p className={vazio}>Você ainda não tem publicações.</p>
        ) : (
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
            {cards.map((c) => (
              <PublicationCardView
                key={c.id}
                card={c}
                mostrarAutor={false}
                extra={situacaoParaAutor(c)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
