import Link from 'next/link';
import { requireSession } from '@/lib/auth/require-session';
import { MEMBER_DEGREE_LABELS } from '@/lib/membership/member-degree-label';
import { getKnowledgeMemberData } from '@/modules/knowledge/lib/server';
import {
  card,
  linkAcao,
  linkAtivo,
  linkPrimario,
  safe,
  selo,
  texto,
  titulo,
  vazio,
} from '../etapa2-ui';
import { AbasEtapas, normalizar } from '../etapas-ui';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Conhecimento · Portal do Irmão · Verdadeira Luz nº 06',
};
const FILTROS = [
  { chave: 'meu-grau', rotulo: 'Meu grau' },
  { chave: 'continuar', rotulo: 'Continuar' },
  { chave: 'concluidos', rotulo: 'Concluídos' },
  { chave: 'baixar', rotulo: 'Para baixar' },
] as const;

function percentual(
  curso: { content: { modules: Array<{ lessons: Array<{ id: string }> }> } },
  progresso: { completedLessonIds: string[] } | null,
): number {
  const aulas = curso.content.modules.flatMap((modulo) => modulo.lessons);
  if (!aulas.length || !progresso) return 0;
  return Math.round(
    (100 * aulas.filter((aula) => progresso.completedLessonIds.includes(aula.id)).length) /
      aulas.length,
  );
}

// Etapa 3 aprovada: somente formações liberadas pelo grau cadastrado.
// getKnowledgeMemberData confere membro, grau, período e publicação no servidor.
export default async function ConhecimentoIrmaoPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; filtro?: string }>;
}) {
  await requireSession();
  const params = await searchParams;
  const filtro = FILTROS.some((f) => f.chave === params.filtro) ? params.filtro! : 'meu-grau';
  const termo = params.q?.trim() ?? '';
  const dados = await safe(() => getKnowledgeMemberData());
  const progresso = new Map((dados?.progress ?? []).map((p) => [p.courseId, p]));
  let cursos = [...(dados?.courses ?? [])];
  if (termo) {
    const busca = normalizar(termo);
    cursos = cursos.filter((curso) =>
      normalizar(`${curso.content.title} ${curso.content.description}`).includes(busca),
    );
  }
  if (filtro === 'continuar')
    cursos = cursos.filter((curso) => {
      const p = progresso.get(curso.id);
      return p && !p.completedAt && percentual(curso, p) > 0;
    });
  if (filtro === 'concluidos')
    cursos = cursos.filter((curso) => progresso.get(curso.id)?.completedAt);
  if (filtro === 'baixar')
    cursos = cursos.filter(
      (curso) =>
        curso.content.libraryItemIds.length > 0 ||
        curso.content.modules.some((m) =>
          m.lessons.some((l) => l.libraryItemIds.length > 0 || l.assetId),
        ),
    );
  cursos.sort((a, b) => a.content.title.localeCompare(b.content.title, 'pt-BR'));

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <section className={card}>
        <span className={selo}>Memória e Formação</span>
        <h1 className={`${titulo} mt-3`}>Conhecimento</h1>
        <p className={texto}>
          Conteúdo do seu grau, progresso claro e material autorizado
          {dados ? ` · ${MEMBER_DEGREE_LABELS[dados.degree]}` : ''}.
        </p>
        <div className="mt-4">
          <AbasEtapas ativa="/admin/novo/teste-irmao/conhecimento" />
        </div>
        <form method="get" className="mt-4 flex min-w-0 flex-wrap gap-2">
          <input
            type="search"
            name="q"
            defaultValue={termo}
            placeholder="Buscar formação liberada para você"
            aria-label="Buscar em Conhecimento"
            className="min-h-11 min-w-0 flex-1 rounded-full border border-[#d8c98f] bg-white px-4 text-[15px] text-[#0b1f3a]"
          />
          {filtro !== 'meu-grau' ? <input type="hidden" name="filtro" value={filtro} /> : null}
          <button type="submit" className={linkPrimario}>
            Buscar
          </button>
        </form>
        <p className="m-0 mt-3 flex flex-wrap gap-2">
          {FILTROS.map((f) => (
            <Link
              key={f.chave}
              href={`/admin/novo/teste-irmao/conhecimento?filtro=${f.chave}${termo ? `&q=${encodeURIComponent(termo)}` : ''}`}
              aria-current={filtro === f.chave ? 'page' : undefined}
              className={filtro === f.chave ? linkAtivo : linkAcao}
            >
              {f.rotulo}
            </Link>
          ))}
        </p>
      </section>
      {!dados ? (
        <section className={card}>
          <p className={vazio}>
            O Conhecimento não está liberado para o seu cadastro neste momento.
          </p>
        </section>
      ) : cursos.length ? (
        <section className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
          {cursos.map((curso) => {
            const p = progresso.get(curso.id) ?? null;
            const percentualAtual = percentual(curso, p);
            const aulas = curso.content.modules.reduce(
              (total, modulo) => total + modulo.lessons.length,
              0,
            );
            return (
              <article
                key={curso.id}
                className={`${card} grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-3`}
              >
                <p className="m-0 flex flex-wrap gap-2">
                  <span className={selo}>
                    {p?.completedAt
                      ? 'Concluído'
                      : percentualAtual
                        ? 'Em andamento'
                        : 'Liberado para você'}
                  </span>
                  <span className={linkAcao}>{aulas} aula(s)</span>
                </p>
                <div className="min-w-0">
                  <h2 className="font-display text-2xl font-bold leading-tight text-[#0b1f3a] [overflow-wrap:anywhere]">
                    {curso.content.title}
                  </h2>
                  <p className={`${texto} line-clamp-4`}>{curso.content.description}</p>
                </div>
                <div>
                  <div
                    className="h-2.5 overflow-hidden rounded-full bg-[#ece3d2]"
                    aria-label={`Progresso ${percentualAtual}%`}
                  >
                    <span
                      className="block h-full rounded-full bg-[#c9a45c]"
                      style={{ width: `${percentualAtual}%` }}
                    />
                  </div>
                  <p className={texto}>
                    {percentualAtual}% concluído · progresso salvo no seu cadastro.
                  </p>
                </div>
                <div className="flex min-w-0 flex-wrap gap-2">
                  <Link href={`/conhecimento/formacao/${curso.id}`} className={linkPrimario}>
                    {percentualAtual && !p?.completedAt
                      ? 'Continuar'
                      : p?.completedAt
                        ? 'Revisar'
                        : 'Abrir formação'}
                  </Link>
                  <Link href="/conhecimento/minha-jornada" className={linkAcao}>
                    Minha jornada
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <section className={card}>
          <p className={vazio}>
            Nenhuma formação encontrada neste recorte. Conteúdo de grau superior não aparece na
            lista nem na busca.
          </p>
        </section>
      )}
    </div>
  );
}
