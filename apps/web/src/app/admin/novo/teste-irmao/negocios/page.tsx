import Link from 'next/link';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { FotoIrmao } from '../foto-irmao';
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

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Negócios · Portal do Irmão · Verdadeira Luz nº 06' };

// Negócios dos Irmãos no clone: diretório real pelo caso de uso existente,
// que só entrega negócio publicado e aprovado, com contato somente quando
// autorizado. Vínculo profissional fica separado de empresa própria.
export default async function NegociosIrmaoPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; segmento?: string; desconto?: string }>;
}) {
  const session = await requireSession();
  const ctx = session.authContext;
  const params = await searchParams;
  const container = createServerContainer();
  const podeLer = hasPermission(ctx, 'memberDirectory:read');

  const [resultado, member] = await Promise.all([
    podeLer
      ? safe(() =>
          container.useCases.searchBusinessDirectory.execute(ctx, {
            termo: params.q?.trim() || undefined,
            segmento: params.segmento || undefined,
            ofereceDescontoIrmaos: params.desconto === '1' || undefined,
          }),
        )
      : Promise.resolve(null),
    safe(() => container.repositories.member.findByUserId(ctx.tenantId, ctx.uid)),
  ]);
  const negocios = resultado?.ok ? resultado.value.items : [];
  const segmentos = resultado?.ok ? resultado.value.filterOptions.segmentos : [];

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <section className={card}>
        <span className={selo}>Possibilidades entre Irmãos</span>
        <h1 className={`${titulo} mt-3`}>Negócios dos Irmãos</h1>
        <p className={texto}>
          Empresas, serviços e possibilidades publicados pelo próprio Irmão, vinculados ao perfil
          dele.
        </p>
        <div className="mt-4"></div>
        <form method="get" className="mt-4 flex min-w-0 flex-wrap gap-2">
          <input
            type="search"
            name="q"
            defaultValue={params.q ?? ''}
            placeholder="Buscar empresa, serviço ou Irmão"
            aria-label="Buscar nos Negócios"
            className="min-h-11 min-w-0 flex-1 rounded-full border border-[#d8c98f] bg-white px-4 text-[15px] text-[#0b1f3a]"
          />
          <button
            type="submit"
            className="inline-flex min-h-11 items-center rounded-full bg-[#0b1f3a] px-5 text-sm font-extrabold text-[#f3d98b]"
          >
            Buscar
          </button>
        </form>
        <p className="m-0 mt-3 flex flex-wrap gap-2">
          <Link
            href="/admin/novo/teste-irmao/negocios"
            aria-current={!params.segmento && params.desconto !== '1' ? 'page' : undefined}
            className={!params.segmento && params.desconto !== '1' ? linkAtivo : linkAcao}
          >
            Todos
          </Link>
          {segmentos.map((segmento) => (
            <Link
              key={segmento.value}
              href={`/admin/novo/teste-irmao/negocios?segmento=${encodeURIComponent(segmento.value)}`}
              aria-current={params.segmento === segmento.value ? 'page' : undefined}
              className={params.segmento === segmento.value ? linkAtivo : linkAcao}
            >
              {segmento.value}
            </Link>
          ))}
          <Link
            href="/admin/novo/teste-irmao/negocios?desconto=1"
            aria-current={params.desconto === '1' ? 'page' : undefined}
            className={params.desconto === '1' ? linkAtivo : linkAcao}
          >
            Benefício ao Irmão
          </Link>
        </p>
      </section>

      {!podeLer ? (
        <section className={card}>
          <p className={vazio}>Os Negócios não estão liberados para o seu acesso.</p>
        </section>
      ) : negocios.length === 0 ? (
        <section className={card}>
          <h2 className={titulo}>Diretório pronto para receber</h2>
          <p className={vazio}>
            Os negócios publicados e aprovados aparecerão aqui, com contato somente quando
            autorizado.
          </p>
          <p className="m-0 mt-4">
            <Link
              href="/admin/novo/teste-irmao/editar-perfil#trabalho-e-formacao"
              className={linkPrimario}
            >
              Cadastrar meu negócio
            </Link>
          </p>
        </section>
      ) : (
        <section className={card}>
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
            {negocios.map((negocio) => (
              <article key={negocio.businessId} className="min-w-0 rounded-2xl bg-[#f7f1df] p-4">
                <strong className="block text-[17px] leading-snug text-[#0b1f3a] [overflow-wrap:anywhere]">
                  {negocio.nomeEmpresa}
                </strong>
                {negocio.segmento ? (
                  <span className="mt-1 block text-sm font-bold text-[#8a6d12]">
                    {negocio.segmento}
                  </span>
                ) : null}
                {negocio.descricao ? <p className={texto}>{negocio.descricao}</p> : null}
                {negocio.ofereceDescontoIrmaos ? (
                  <p className="m-0 mt-2 text-sm font-extrabold text-[#8a6d12]">
                    Benefício ao Irmão
                    {negocio.descontoDescricao ? `: ${negocio.descontoDescricao}` : ''}
                  </p>
                ) : null}
                <Link
                  href={`/admin/novo/teste-irmao/comunidade/${negocio.responsavel.memberId}`}
                  className="mt-3 flex min-w-0 items-center gap-2 text-sm font-bold text-[#0b1f3a]"
                >
                  <FotoIrmao
                    fotoUrl={negocio.responsavel.fotoUrl}
                    nome={negocio.responsavel.nomeCompleto}
                    tamanho="pequena"
                  />
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    {negocio.responsavel.nomeCompleto}
                  </span>
                </Link>
                {negocio.telefoneComercial ||
                negocio.whatsappComercial ||
                negocio.emailComercial ? (
                  <p className={texto}>
                    {[negocio.telefoneComercial, negocio.whatsappComercial, negocio.emailComercial]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                ) : null}
              </article>
            ))}
          </div>
          <p className="m-0 mt-4">
            <Link
              href="/admin/novo/teste-irmao/editar-perfil#trabalho-e-formacao"
              className={linkPrimario}
            >
              Cadastrar meu negócio
            </Link>
          </p>
        </section>
      )}

      <section className={card}>
        <span className={selo}>Vínculo profissional</span>
        <h2 className={`${titulo} mt-3`}>Separado de empresa própria</h2>
        {member?.profissao || member?.empresa ? (
          <p className={texto}>
            <strong className="text-[#0b1f3a]">{member.nomeCompleto}</strong>
            {member.profissao ? ` · ${member.profissao}` : ''}
            {member.empresa ? ` · ${member.empresa}` : ''}
          </p>
        ) : (
          <p className={vazio}>
            Seu vínculo profissional ainda não está preenchido. Ele pode ser editado ou removido no
            Editar Perfil.
          </p>
        )}
        <p className={texto}>
          Cadastrar, editar, divulgar ou remover fica no mesmo caminho. Negócio de Irmão falecido
          permanece apenas como registro histórico, sem contato presumido.
        </p>
        <p className="m-0 mt-3">
          <Link href="/admin/novo/teste-irmao/editar-perfil" className={linkAcao}>
            Editar Perfil
          </Link>
        </p>
      </section>
    </div>
  );
}
