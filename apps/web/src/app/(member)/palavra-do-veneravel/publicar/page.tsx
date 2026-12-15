import type { Metadata } from 'next';
import { createServerContainer } from '@vl6/infra';
import { Card, EmptyState, PageHero } from '@vl6/ui';
import Link from '@/components/layout/context-link';
import { requireSession } from '@/lib/auth/require-session';
import { getCurrentTenant } from '@/lib/tenant/get-current-tenant';
import { PalavraDoVeneravelForm } from '@/modules/content/components/palavra-do-veneravel-form';
import { DeleteButton } from '@/components/admin/delete-button';
import { deletePalavraDoVeneravelAction } from '@/modules/content/actions/palavra-do-veneravel-actions';
import {
  isPalavraDoVeneravel,
  parsePalavraDoVeneravelHtml,
} from '@/modules/content/lib/palavra-do-veneravel';
import { resolvePalavraDoVeneravelAccess } from '@/modules/content/lib/palavra-do-veneravel-access';

export const metadata: Metadata = {
  title: 'Publicar a Palavra do Venerável · Portal do Irmão VL6',
};

/**
 * Acesso próprio do Venerável para publicar a Palavra, pelo celular e sem
 * entrar na Administração: só tema, texto, foto opcional, prévia e
 * publicar ou salvar rascunho, sempre na formatação de sempre. Quem não é
 * o Venerável da Gestão vigente nem da Administração não vê o formulário,
 * e a publicação confere a autorização de novo no servidor.
 */
export default async function PublicarPalavraDoVeneravelPage({
  searchParams,
}: {
  searchParams: Promise<{ rascunho?: string }>;
}) {
  const [session, current] = await Promise.all([requireSession(), getCurrentTenant()]);
  if (!current) return null;
  const params = await searchParams;

  const access = await resolvePalavraDoVeneravelAccess(session.authContext);
  if (!access.podePublicar || !access.veneravelNome) {
    return (
      <div className="flex w-full min-w-0 max-w-full flex-col gap-6 [&>*]:min-w-0">
        <PageHero
          kicker="Verdadeira Luz nº 6"
          title="Palavra do Venerável"
          description="Este acesso de publicação é só do Venerável Mestre da Gestão vigente."
        />
        <Card className="shadow-none">
          <EmptyState
            title="Acesso restrito ao Venerável"
            description="Você pode ler a palavra mais recente e as anteriores na página da Palavra do Venerável."
          />
          <div className="flex justify-center pb-5">
            <Link
              href="/palavra-do-veneravel"
              className="bg-primary inline-flex min-h-11 items-center rounded-full px-5 text-sm font-bold text-white shadow-sm"
            >
              Ler a Palavra do Venerável
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const container = createServerContainer();
  const page = await container.repositories.news.listAll(current.tenant.id, {
    limit: 500,
  });
  const rascunhos = page.items.filter(
    (item) => isPalavraDoVeneravel(item) && !item.publicado && !item.deletedAt,
  );
  const formatarAgendamento = (data: Date) =>
    new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'America/Sao_Paulo',
    }).format(new Date(data));
  const rascunho = params.rascunho
    ? (rascunhos.find((item) => item.id === params.rascunho) ?? null)
    : null;
  const parsed = rascunho
    ? parsePalavraDoVeneravelHtml(rascunho.conteudoHtml)
    : { tema: '', texto: '' };

  return (
    <div className="flex w-full min-w-0 max-w-full flex-col gap-6 [&>*]:min-w-0">
      <PageHero
        kicker="Acesso do Venerável"
        title="Publicar a Palavra do Venerável"
        description={`${access.veneravelNome} · Venerável Mestre${access.gestaoNome ? ` · Gestão ${access.gestaoNome}` : ''}. Escreva o tema e o texto; a formatação entra sozinha, sempre igual. Ao publicar, vai para o Portal do Irmão e para a página pública da Loja.`}
      />

      {rascunhos.length > 0 && (
        <Card className="w-full min-w-0 max-w-full p-4 shadow-sm sm:p-6">
          <h2 className="font-display text-xl font-semibold">
            Rascunhos e palavras agendadas
          </h2>
          <ul className="mt-3 flex flex-col">
            {rascunhos.map((item) => (
              <li key={item.id} className="border-border border-b last:border-0">
                <Link
                  href={`/palavra-do-veneravel/publicar?rascunho=${item.id}`}
                  className="group flex min-w-0 items-center justify-between gap-3 py-3"
                >
                  <span className="min-w-0 break-words font-semibold [overflow-wrap:anywhere] group-hover:underline">
                    {item.titulo}
                    {item.publicarEm && (
                      <span className="text-muted block text-sm font-normal">
                        Agendada para {formatarAgendamento(item.publicarEm)}
                      </span>
                    )}
                  </span>
                  <span className="text-primary shrink-0 text-sm font-semibold">
                    Continuar
                  </span>
                </Link>
                <div className="pb-3">
                  <DeleteButton
                    action={deletePalavraDoVeneravelAction.bind(null, item.id)}
                    confirmMessage={`Excluir "${item.titulo}" do Portal do Irmão e do site público (vl6.com.br)?`}
                    label="Excluir dos dois lugares"
                    variant="destructive"
                    className="min-h-11 w-full whitespace-normal break-words px-4 sm:w-auto"
                  />
                </div>
              </li>
            ))}
          </ul>
          {rascunho && (
            <Link
              href="/palavra-do-veneravel/publicar"
              className="text-primary mt-3 inline-flex text-sm font-semibold hover:underline"
            >
              Começar uma palavra nova
            </Link>
          )}
        </Card>
      )}

      <PalavraDoVeneravelForm
        key={rascunho?.id ?? 'nova'}
        initial={{
          id: rascunho?.id ?? null,
          tema: parsed.tema,
          subtitulo: rascunho?.subtitulo ?? '',
          texto: parsed.texto,
          imagemCapaUrl: rascunho?.imagemCapaUrl ?? '',
          assinanteMemberId: rascunho?.palavraAssinanteMemberId ?? '',
          agendadoParaIso: rascunho?.publicarEm
            ? new Date(rascunho.publicarEm).toISOString()
            : null,
          dataPalavra: (() => {
            const match = rascunho?.titulo.match(/(\d{2})\/(\d{2})\/(\d{4})/);
            return match ? `${match[3]}-${match[2]}-${match[1]}` : '';
          })(),
        }}
        assinantes={access.assinantes}
        gestaoNome={access.gestaoNome}
      />
    </div>
  );
}
