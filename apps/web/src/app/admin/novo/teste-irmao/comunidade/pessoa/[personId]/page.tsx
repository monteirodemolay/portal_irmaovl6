import Link from '@/components/link';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { findOwnMember } from '@/lib/membership/find-own-member';
import { lerParte, type ParteDoPerfil } from '@/lib/membership/partes-do-perfil';
import { PERFIL_IRMAO_PATH, hrefDaPessoa } from '@/lib/membership/portal-paths';
import { ElosCard } from '@/modules/family-legacy/components/elos-card';
import { PessoaForm } from '@/modules/family-legacy/components/pessoa-form';
import { carregarElos } from '@/modules/family-legacy/lib/carregar-elos';
import { carregarParamaconicasEditor } from '@/modules/family-legacy/lib/carregar-paramaconicas-editor';
import { carregarPessoa } from '@/modules/family-legacy/lib/carregar-pessoa';
import {
  CartoesParamaconicas,
  vinculosParamaconicos,
} from '@/modules/family-legacy/lib/vinculos-paramaconicos';
import { card, formatarDataCivil, linkAcaoClaro, safe, selo, vazio } from '../../../etapa2-ui';
import { FotoIrmao } from '../../../foto-irmao';
import { Canetinha, Parte, rotuloParte, type EdicaoDoPerfil } from '../../../perfil-edicao';
import { linkOuro } from '../../../perfil-irmao-view';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Família e Legado · Portal do Irmão · Verdadeira Luz nº 06' };

const PARTES: ParteDoPerfil[] = ['identificacao', 'paramaconicas'];

const iso = (d: Date | null) => (d ? new Date(d).toISOString().slice(0, 10) : '');

/**
 * Página de quem não é Irmão da Loja: cunhada, pais, filhos, maçons de outras
 * Lojas (Luís, 30/12/2026). Foto grande, família e paramaçônicas, tudo com
 * link, e a mesma canetinha do perfil do Irmão para quem pode editar.
 */
export default async function PessoaPage({
  params,
  searchParams,
}: {
  params: Promise<{ personId: string }>;
  searchParams: Promise<{ editar?: string }>;
}) {
  const session = await requireSession();
  const ctx = session.authContext;
  const { personId } = await params;
  const container = createServerContainer();
  const eu = await findOwnMember(session);
  const pagina = await safe(() => carregarPessoa(container, ctx, personId, eu?.id ?? null));

  if (!pagina) {
    return (
      <section className={card}>
        <span className={selo}>Família e Legado</span>
        <p className={vazio}>Esta pessoa não está disponível para o seu acesso.</p>
        <p className="m-0 mt-3">
          <Link href={PERFIL_IRMAO_PATH} className={linkAcaoClaro}>
            Voltar à Comunidade
          </Link>
        </p>
      </section>
    );
  }

  const { pessoa, podeEditar, parentes } = pagina;
  const pedida = lerParte((await searchParams).editar);
  const aberta = podeEditar && pedida && PARTES.includes(pedida) ? pedida : null;
  const [paramaconicas, elos] = await Promise.all([
    vinculosParamaconicos(
      container,
      ctx,
      { kind: 'familyPerson', id: pessoa.id, conjugeDeMemberId: pagina.conjugeDe?.id ?? null },
      podeEditar,
    ),
    podeEditar
      ? safe(() =>
          carregarElos(container, ctx, {
            kind: 'familyPerson',
            id: pessoa.id,
            nome: pessoa.nomeCompleto,
            nascimento: pessoa.dataNascimento,
          }),
        )
      : null,
  ]);
  const editor =
    aberta === 'identificacao' ? (
      <PessoaForm
        dados={{
          id: pessoa.id,
          nomeCompleto: pessoa.nomeCompleto,
          fotoUrl: pessoa.fotoUrl,
          dataNascimento: iso(pessoa.dataNascimento),
          dataFalecimento: iso(pessoa.dataFalecimento),
          falecido: pessoa.lifeStatus === 'deceased',
          cidade: pessoa.cidade ?? '',
          sexo: pessoa.sexo ?? '',
          biografia: pessoa.biografia ?? '',
          menorDeIdade: pessoa.menorDeIdade,
          mostrar: ['members', 'archive'].includes(pessoa.visibility),
        }}
      />
    ) : aberta === 'paramaconicas' ? (
      await carregarParamaconicasEditor(container, ctx, 'familyPerson', pessoa.id)
    ) : null;
  const edicao: EdicaoDoPerfil | undefined = podeEditar
    ? {
        quem: pessoa.managedByMemberId === eu?.id ? 'proprio' : 'gestao',
        partes: PARTES,
        aberta,
        editor,
        dados: {},
      }
    : undefined;

  const falecido = pessoa.lifeStatus === 'deceased';
  const diretos = parentes.filter((p) => p.direto);
  const demais = parentes.filter((p) => !p.direto);
  const linha = [
    pessoa.dataFalecimento
      ? `${pessoa.dataNascimento ? new Date(pessoa.dataNascimento).getUTCFullYear() : '?'} a ${new Date(pessoa.dataFalecimento).getUTCFullYear()}`
      : podeEditar && pessoa.dataNascimento
        ? `Nascimento: ${formatarDataCivil(pessoa.dataNascimento)}`
        : null,
    pessoa.cidade,
  ].filter(Boolean);

  const lista = (titulo: string, itens: typeof parentes) =>
    itens.length > 0 ? (
      <div className="grid min-w-0 gap-2.5">
        <p className={rotuloParte}>{titulo}</p>
        <div className="grid min-w-0 gap-2.5 [grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))]">
          {itens.map((p) => (
            <Link
              key={p.key}
              href={p.href}
              className="flex min-h-11 min-w-0 items-center gap-3 rounded-2xl border border-[#e4dcc6] bg-white p-3 no-underline hover:border-[#c9a54a]"
            >
              <span
                className={`shrink-0 rounded-full border-[3px] ${p.falecido ? 'border-[#9aa1ab]' : p.kind === 'member' ? 'border-[#c9a54a]' : 'border-[#e4dcc6]'}`}
              >
                <FotoIrmao fotoUrl={p.fotoUrl} nome={p.nome} tamanho="grande" />
              </span>
              <span className="min-w-0 flex-1">
                <strong className="block text-[15px] leading-tight text-[#0b1f3a] [overflow-wrap:anywhere]">
                  {p.kind === 'member' ? 'Ir∴ ' : ''}
                  {p.nome}
                </strong>
                <span className="text-[13px] text-[#5b6472]">
                  {p.parentesco}
                  {p.falecido ? ' · In Memoriam' : ''}
                </span>
              </span>
              <span aria-hidden="true" className="text-2xl leading-none text-[#c9a54a]">
                ›
              </span>
            </Link>
          ))}
        </div>
      </div>
    ) : null;

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      <section className="min-w-0 overflow-hidden rounded-3xl border border-[#e4dcc6] bg-[#f8f4ea] !p-0 shadow-[0_18px_45px_rgba(11,31,58,0.10)]">
        <div className="flex items-start gap-3 bg-[#0b1f3a] px-5 pb-20 pt-4 md:px-8 md:pt-6">
          <p className="m-0 min-w-0 flex-1 text-[11px] font-extrabold tracking-[0.18em] text-[#f3d98b] md:text-xs">
            {falecido ? 'IN MEMORIAM · ' : ''}FAMÍLIA E LEGADO
          </p>
          <Link
            href={
              pagina.conjugeDe
                ? hrefDaPessoa('member', pagina.conjugeDe.id)
                : hrefDaPessoa('member', pessoa.managedByMemberId)
            }
            className="shrink-0 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white no-underline hover:bg-white/20"
          >
            Voltar ao Irmão
          </Link>
        </div>
        <div className="grid justify-items-center gap-3 px-4 pb-6 text-center">
          {pessoa.fotoUrl ? (
            <a
              href={pessoa.fotoUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Abrir a foto inteira"
              className="-mt-16 block"
            >
              <img
                src={pessoa.fotoUrl}
                alt={`Foto de ${pessoa.nomeCompleto}`}
                referrerPolicy="no-referrer"
                className="h-56 w-56 rounded-3xl border-4 border-[#f8f4ea] bg-white object-cover object-[50%_20%] shadow md:h-72 md:w-72"
              />
            </a>
          ) : (
            <div className="-mt-16">
              <FotoIrmao fotoUrl={null} nome={pessoa.nomeCompleto} tamanho="redonda" />
            </div>
          )}
          <div className="flex max-w-full items-center gap-3">
            <h1 className="font-display m-0 min-w-0 text-[30px] font-bold leading-tight text-[#0b1f3a] [overflow-wrap:anywhere] md:text-4xl">
              {pessoa.nomeCompleto}
            </h1>
            <Canetinha edicao={edicao} parte="identificacao" />
          </div>
          {pagina.conjugeDe ? (
            <p className="m-0 text-[15px] text-[#43536b]">
              {pessoa.sexo === 'masculino' ? 'Cônjuge do' : 'Cunhada, esposa do'}{' '}
              <Link href={hrefDaPessoa('member', pagina.conjugeDe.id)} className={linkOuro}>
                Ir∴ {pagina.conjugeDe.nome}
              </Link>
            </p>
          ) : null}
          {linha.length > 0 ? (
            <p className="m-0 text-sm text-[#5b6472]">{linha.join(' · ')}</p>
          ) : null}
          {pagina.perfilNoPortal ? (
            <Link
              href={pagina.perfilNoPortal.href}
              className="inline-flex min-h-11 items-center rounded-full bg-[#0b1f3a] px-5 text-sm font-extrabold text-white no-underline"
            >
              É Irmão da Loja: ver o perfil
            </Link>
          ) : null}
          {podeEditar && !pessoa.fotoUrl && aberta !== 'identificacao' ? (
            <Link
              href="?editar=identificacao"
              scroll={false}
              className="inline-flex min-h-11 items-center rounded-full border border-[#c9a54a] bg-white px-5 text-sm font-extrabold text-[#0b1f3a] no-underline"
            >
              Colocar foto
            </Link>
          ) : null}
          {podeEditar && !pagina.publica ? (
            <p className="m-0 rounded-full bg-[#f1ede3] px-3 py-1 text-[13px] font-bold text-[#43536b]">
              Só quem cadastrou e a Gestão veem esta página
            </p>
          ) : null}
        </div>
      </section>

      {aberta === 'identificacao' ? (
        <Parte edicao={edicao} parte="identificacao" titulo="Foto e dados" />
      ) : null}

      {pessoa.biografia && aberta !== 'identificacao' ? (
        <p className="m-0 whitespace-pre-line rounded-3xl border border-[#e4dcc6] bg-white p-5 text-[15px] leading-relaxed text-[#2a3a52]">
          {pessoa.biografia}
        </p>
      ) : null}

      <section className={`${card} grid gap-5`}>
        <h2 className="font-display m-0 text-2xl font-bold text-[#0b1f3a]">Família</h2>
        {parentes.length === 0 ? <p className={vazio}>Nenhum laço registrado.</p> : null}
        {lista('Ligação direta', diretos)}
        {lista('Outros parentes', demais)}
        {pagina.tambemEm.length > 0 ? (
          <div className="grid gap-1.5">
            <p className={rotuloParte}>Também aparece em outra família</p>
            {pagina.tambemEm.map((o) => (
              <p key={o.href} className="m-0 text-[15px]">
                <Link href={o.href} className={linkOuro}>
                  {o.nome}
                </Link>
                <span className="text-[#5b6472]"> · Legado do Ir∴ {o.familiaDe}</span>
              </p>
            ))}
          </div>
        ) : null}
      </section>

      {paramaconicas.length > 0 || podeEditar ? (
        <div className={card}>
          <Parte edicao={edicao} parte="paramaconicas" titulo="Maçonaria e paramaçônicas">
            {paramaconicas.length > 0 ? (
              <CartoesParamaconicas vinculos={paramaconicas} />
            ) : (
              <p className={vazio}>
                Nenhum vínculo registrado. Use a canetinha para acrescentar Capítulo, Bethel ou Loja
                e os cargos.
              </p>
            )}
          </Parte>
        </div>
      ) : null}

      {elos ? <ElosCard elos={elos} /> : null}

      <p className="m-0 text-[13px] text-[#687386]">
        {pagina.cadastradoPor ? `Cadastro feito por Ir∴ ${pagina.cadastradoPor}. ` : ''}Só Irmãos
        logados veem. Não aparece no site público.
      </p>
    </div>
  );
}
