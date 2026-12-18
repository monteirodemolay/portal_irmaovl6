import Link from 'next/link';
import { hasPermission } from '@vl6/domain';
import { HONOR_TYPE_LABELS, type HonorTypeKey } from '@vl6/shared';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { FotoIrmao } from '../foto-irmao';
import {
  AbasEtapa2,
  card,
  formatarData,
  linkAcao,
  linkAtivo,
  safe,
  selo,
  texto,
  titulo,
  vazio,
} from '../etapa2-ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Galeria de Honra · Portal do Irmão · Verdadeira Luz nº 06' };

// Galeria de Honra no clone: honrarias reais ligadas ao perfil de cada
// Irmão e à Gestão correspondente, pelo caso de uso existente.
export default async function GaleriaDeHonraIrmaoPage({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string }>;
}) {
  const session = await requireSession();
  const ctx = session.authContext;
  const params = await searchParams;
  const container = createServerContainer();
  const podeLer = hasPermission(ctx, 'honor:read');

  const honrarias = podeLer
    ? ((await safe(() => container.useCases.listHonorGallery.execute(ctx))) ?? [])
    : [];
  const tipos = [...new Set(honrarias.map((h) => h.tipo))] as HonorTypeKey[];
  const filtradas = params.tipo ? honrarias.filter((h) => h.tipo === params.tipo) : honrarias;

  const memberIds = [...new Set(filtradas.map((h) => h.memberId).filter((id): id is string => !!id))];
  const membros = await Promise.all(
    memberIds.map((id) => safe(() => container.repositories.member.findById(id))),
  );
  const membroPorId = new Map(membros.filter(Boolean).map((m) => [m!.id, m!]));

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <section className={card}>
        <span className={selo}>Memória e reconhecimento</span>
        <h1 className={`${titulo} mt-3`}>Galeria de Honra</h1>
        <p className={texto}>
          Honrarias ligadas ao perfil de cada Irmão e à Gestão correspondente.
        </p>
        <div className="mt-4">
          <AbasEtapa2 ativa="/admin/novo/teste-irmao/galeria-de-honra" />
        </div>
        {tipos.length > 0 ? (
          <p className="m-0 mt-3 flex flex-wrap gap-2">
            <Link
              href="/admin/novo/teste-irmao/galeria-de-honra"
              aria-current={!params.tipo ? 'page' : undefined}
              className={!params.tipo ? linkAtivo : linkAcao}
            >
              Todas
            </Link>
            {tipos.map((tipo) => (
              <Link
                key={tipo}
                href={`/admin/novo/teste-irmao/galeria-de-honra?tipo=${encodeURIComponent(tipo)}`}
                aria-current={params.tipo === tipo ? 'page' : undefined}
                className={params.tipo === tipo ? linkAtivo : linkAcao}
              >
                {HONOR_TYPE_LABELS[tipo]}
              </Link>
            ))}
          </p>
        ) : null}
      </section>

      {!podeLer ? (
        <section className={card}>
          <p className={vazio}>A Galeria de Honra não está liberada para o seu acesso.</p>
        </section>
      ) : filtradas.length === 0 ? (
        <section className={card}>
          <p className={vazio}>
            Nenhuma honraria cadastrada ainda. Medalhas, comendas e distinções
            aparecerão aqui assim que forem cadastradas.
          </p>
        </section>
      ) : (
        <section className={card}>
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
            {filtradas.map((honraria) => {
              const membro = honraria.memberId ? membroPorId.get(honraria.memberId) : null;
              const nome = membro?.nomeCompleto ?? honraria.homenageadoNome ?? 'Homenageado';
              const data = formatarData(honraria.data);
              const conteudo = (
                <>
                  <FotoIrmao fotoUrl={membro?.fotoUrl ?? null} nome={nome} tamanho="pequena" />
                  <span className="min-w-0">
                    <strong className="block text-[16px] leading-snug text-[#0b1f3a] [overflow-wrap:anywhere]">
                      {nome}
                    </strong>
                    <span className="mt-1 block text-sm font-bold text-[#8a6d12]">
                      {honraria.nomeOficial}
                    </span>
                    <span className="block text-sm text-[#43536b]">
                      {HONOR_TYPE_LABELS[honraria.tipo]} · {honraria.instituicaoConcedente}
                      {data ? ` · ${data}` : ''}
                      {membro?.situacao === 'falecido' ? ' · In Memoriam' : ''}
                    </span>
                  </span>
                </>
              );
              return honraria.memberId ? (
                <Link
                  key={honraria.id}
                  href={`/admin/novo/teste-irmao/comunidade/${honraria.memberId}`}
                  className="flex min-w-0 items-center gap-3 rounded-2xl bg-[#f7f1df] p-4 hover:bg-[#f1e7cd]"
                >
                  {conteudo}
                </Link>
              ) : (
                <article
                  key={honraria.id}
                  className="flex min-w-0 items-center gap-3 rounded-2xl bg-[#f7f1df] p-4"
                >
                  {conteudo}
                </article>
              );
            })}
          </div>
          <p className={texto}>
            Honraria externa pode ser cadastrada pelo próprio Irmão. Ao tocar
            em um nome, abre o perfil vivo ou o registro In Memoriam
            correspondente.
          </p>
        </section>
      )}
    </div>
  );
}
