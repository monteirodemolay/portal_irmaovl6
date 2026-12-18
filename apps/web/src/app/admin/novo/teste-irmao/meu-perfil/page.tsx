import type { ReactNode } from 'react';
import Link from 'next/link';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { getBoardPositionLabel } from '@vl6/shared';
import { requireSession } from '@/lib/auth/require-session';
import { findSpouseFamilyPerson } from '@/lib/family-legacy/find-spouse-family-person';
import { MEMBER_DEGREE_LABELS } from '@/lib/membership/member-degree-label';
import {
  grauFilosoficoValido,
  iconeGrau,
  iconeGrauSimbolico,
  nomeGrauFilosofico,
} from '@/lib/membership/graus-filosoficos';
import { FotoIrmao } from '../foto-irmao';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Meu perfil · Portal do Irmão · Verdadeira Luz nº 06' };

// Meu perfil (mock-up aprovado por Luís em 18/12/2026): cada informação
// aparece uma única vez, em grupos que abrem ao toque, com uma só porta de
// edição. Tudo vem do cadastro existente, pela mesma regra de privacidade
// do perfil visto pelos demais Irmãos.

const texto = 'm-0 mt-2 text-[15px] leading-relaxed text-[#43536b]';
const lista = 'm-0 mt-2 grid gap-1.5 pl-5 text-[15px] leading-relaxed text-[#43536b]';

function dataBr(data: Date | null | undefined): string | null {
  if (!data) return null;
  const d = data instanceof Date ? data : new Date(data);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Sao_Paulo',
  }).format(d);
}

async function safe<T>(load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch {
    return null;
  }
}

function Grupo({
  id,
  titulo,
  resumo,
  aberto = false,
  children,
}: {
  id: string;
  titulo: string;
  resumo: string;
  aberto?: boolean;
  children: ReactNode;
}) {
  return (
    <details
      id={id}
      open={aberto}
      className="group min-w-0 scroll-mt-20 rounded-2xl border border-[#e7dfca] bg-white/90"
    >
      <summary className="flex min-h-[56px] cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <strong className="block text-[15px] text-[#0b1f3a]">{titulo}</strong>
          <span className="block truncate text-[13px] text-[#687386]">{resumo}</span>
        </span>
        <span aria-hidden="true" className="text-[#8a6d12] transition group-open:rotate-180">
          ⌄
        </span>
      </summary>
      <div className="min-w-0 px-4 pb-4">{children}</div>
    </details>
  );
}

export default async function MeuPerfilPage() {
  const session = await requireSession();
  const ctx = session.authContext;
  const tenantId = ctx.tenantId;
  const container = createServerContainer();

  const member =
    (await safe(() => container.repositories.member.findByUserId(tenantId, session.user.id))) ??
    (await safe(() => container.repositories.member.findByUserId(tenantId, ctx.uid)));

  if (!member) {
    return (
      <section className="rounded-3xl border border-[#e7dfca] bg-white/90 p-5">
        <h1 className="font-display m-0 text-2xl text-[#0b1f3a]">Meu perfil</h1>
        <p className={texto}>
          Seu acesso ainda não está vinculado a um cadastro de Irmão. Procure a Secretaria da
          Loja.
        </p>
      </section>
    );
  }

  const [profileResult, board, honors, titles, cunhada] = await Promise.all([
    hasPermission(ctx, 'memberDirectory:read')
      ? safe(() => container.useCases.getPublicMemberProfile.execute(ctx, member.id))
      : Promise.resolve(null),
    hasPermission(ctx, 'boardTerm:read')
      ? safe(() => container.useCases.getActiveBoard.execute(ctx))
      : Promise.resolve(null),
    safe(() => container.useCases.listHonors.execute(ctx, member.id)),
    safe(() => container.useCases.listMemberTitles.execute(ctx, member.id)),
    safe(() => findSpouseFamilyPerson(container, tenantId, member.id)),
  ]);

  const profile = profileResult?.ok ? profileResult.value : null;
  const nome = profile?.nomeCompleto ?? member.nomeCompleto;
  const grau = MEMBER_DEGREE_LABELS[member.grau];
  const grauFilosofico =
    member.grau === 'mestre' &&
    member.mostrarGrauFilosofico &&
    grauFilosoficoValido(member.grauFilosofico ?? null)
      ? member.grauFilosofico
      : null;
  const cargoAtual = board?.seats.find((seat) => seat.member.id === member.id) ?? null;
  const trajetoria = profile?.trajetoria ?? null;
  const familiaItens = (
    profile?.familia ? Object.values(profile.familia).flatMap((grupo) => grupo ?? []) : []
  ).filter((item) => !(cunhada && item.kind === 'familyPerson' && item.id === cunhada.id));
  const cunhadaNome = cunhada?.nomeCompleto ?? profile?.conjuge?.nome ?? member.conjugeNome ?? null;
  const cunhadaFoto = cunhada?.fotoUrl ?? null;
  const negocios = profile?.negocios ?? [];
  const contatos = [
    profile?.contatos?.whatsapp ? `WhatsApp: ${profile.contatos.whatsapp}` : null,
    profile?.contatos?.telefone ? `Telefone: ${profile.contatos.telefone}` : null,
    profile?.contatos?.email ? `E-mail: ${profile.contatos.email}` : null,
    profile?.redes?.instagram ? `Instagram: ${profile.redes.instagram}` : null,
    profile?.redes?.facebook ? `Facebook: ${profile.redes.facebook}` : null,
    profile?.redes?.linkedin ? `LinkedIn: ${profile.redes.linkedin}` : null,
  ].filter((linha): linha is string => Boolean(linha));
  const profissao = profile?.profissional?.profissao ?? member.profissao ?? null;
  const empresa = profile?.profissional?.empresa ?? member.empresa ?? null;
  const fotos = profile?.memoriaFotografica ?? [];
  // Aniversário do próprio Irmão, com o ano (pedido de Luís, 18/12/2026).
  // Na tela dos outros Irmãos a regra de autorização continua valendo.
  const MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  // Muitos cadastros vieram só com dia e mês (aniversarioDia/Mes): mostra
  // o que existe e pede o ano no Editar perfil.
  const soDiaMes =
    !member.dataNascimento && member.aniversarioDia && member.aniversarioMes
      ? `${member.aniversarioDia} de ${MESES[member.aniversarioMes - 1] ?? ''}`
      : null;
  const nascimento = dataBr(member.dataNascimento) ?? soDiaMes;
  const idade = (() => {
    if (!member.dataNascimento) return null;
    const n = new Date(member.dataNascimento);
    if (Number.isNaN(n.getTime())) return null;
    const hoje = new Date();
    let anos = hoje.getFullYear() - n.getFullYear();
    if (hoje.getMonth() < n.getMonth() || (hoje.getMonth() === n.getMonth() && hoje.getDate() < n.getDate())) anos -= 1;
    return anos >= 0 && anos < 130 ? anos : null;
  })();

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
      <section className="flex min-w-0 flex-col items-center gap-1.5 rounded-3xl border border-[#e7dfca] bg-white/90 px-4 py-6 text-center">
        <FotoIrmao fotoUrl={member.fotoUrl} nome={nome} tamanho="quadrada" ajuste={member.fotoAjuste ?? null} />
        <h1 className="font-display m-0 mt-2 text-[28px] font-bold leading-tight text-[#0b1f3a]">
          Ir. {nome}
        </h1>
        <div className="flex min-w-0 items-center justify-center gap-2 text-sm text-[#43536b]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={grauFilosofico ? iconeGrau(grauFilosofico) : iconeGrauSimbolico(member.grau)}
            alt=""
            referrerPolicy="no-referrer"
            className="h-8 w-8 shrink-0 object-contain"
          />
          <span>
            {grauFilosofico ? `${grauFilosofico}º · ${nomeGrauFilosofico(grauFilosofico)}` : grau}
            {' · Verdadeira Luz nº 06'}
          </span>
        </div>
        {nascimento ? (
          <p className="m-0 text-sm text-[#43536b]">
            Aniversário: {nascimento}
            {idade !== null ? ` · ${idade} anos` : ''}
            {soDiaMes ? (
              <>
                {' · '}
                <Link href="/admin/novo/teste-irmao/editar-perfil#dados-pessoais" className="font-bold text-[#0b1f3a] underline">
                  informar o ano
                </Link>
              </>
            ) : null}
          </p>
        ) : (
          <p className="m-0 text-sm text-[#687386]">
            Aniversário não informado.{' '}
            <Link href="/admin/novo/teste-irmao/editar-perfil#dados-pessoais" className="font-bold text-[#0b1f3a] underline">
              Informar
            </Link>
          </p>
        )}
        {cargoAtual ? (
          <span className="rounded-full bg-[#f3ead0] px-3 py-1 text-xs font-extrabold text-[#8a6d12]">
            {getBoardPositionLabel(cargoAtual.assignment.cargo)}
          </span>
        ) : null}
        <Link
          href="/admin/novo/teste-irmao/editar-perfil"
          className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-[#0b1f3a] px-5 font-extrabold text-white"
        >
          Editar perfil
        </Link>
      </section>

      <Grupo
        id="apresentacao"
        titulo="Apresentação"
        resumo="Quem sou e meus interesses"
        aberto
      >
        <p className={texto}>
          {profile?.apresentacao?.texto ?? 'Apresentação ainda não escrita. Escreva em Editar perfil.'}
        </p>
        {profile?.informacoesPessoais?.interesses ? (
          <p className={texto}>Interesses: {profile.informacoesPessoais.interesses}</p>
        ) : null}
      </Grupo>

      <Grupo id="caminho" titulo="Caminho na Loja" resumo="Iniciação, Elevação, Exaltação e cargos">
        <ul className={lista}>
          <li>Iniciação: {dataBr(trajetoria?.dataIniciacao ?? member.dataIniciacao) ?? 'não informada'}</li>
          <li>Elevação: {dataBr(trajetoria?.dataElevacao ?? member.dataElevacao) ?? 'não informada'}</li>
          <li>Exaltação: {dataBr(trajetoria?.dataExaltacao ?? member.dataExaltacao) ?? 'não informada'}</li>
          {trajetoria && trajetoria.cargos.length + trajetoria.comissoes.length > 0 ? (
            <li>
              {trajetoria.cargos.length} cargo(s) e {trajetoria.comissoes.length} comissão(ões) ao
              longo das Gestões
            </li>
          ) : null}
        </ul>
        {(profile?.irmaosGemeos ?? []).length > 0 ? (
          <p className={texto}>
            Irmãos Gêmeos:{' '}
            {(profile?.irmaosGemeos ?? [])
              .map(
                (grupo) =>
                  `${grupo.colegas.map((colega) => colega.nomeCompleto).join(', ')} · ${dataBr(grupo.data)}`,
              )
              .join('; ')}
          </p>
        ) : null}
      </Grupo>

      <Grupo id="honrarias" titulo="Honrarias e Galeria" resumo="Títulos, comendas e Galeria de Honra">
        {(honors ?? []).length === 0 && (titles ?? []).length === 0 ? (
          <p className={texto}>Nenhuma honraria registrada.</p>
        ) : (
          <ul className={lista}>
            {(honors ?? []).map((honor) => (
              <li key={honor.id}>
                {honor.nomeOficial}
                {honor.data ? ` · ${dataBr(honor.data)}` : ''}
              </li>
            ))}
            {(titles ?? []).map((title) => (
              <li key={title.id}>{title.tituloOutro ?? title.titulo}</li>
            ))}
          </ul>
        )}
        <Link
          href="/admin/novo/teste-irmao/galeria-de-honra"
          className="mt-3 inline-block text-sm font-extrabold text-[#8a6d12]"
        >
          Abrir a Galeria de Honra ›
        </Link>
      </Grupo>

      <Grupo id="familia" titulo="Família e legado" resumo="Cunhada, sobrinhos e legado">
        {familiaItens.length === 0 && !cunhadaNome && (profile?.filhos ?? []).length === 0 ? (
          <p className={texto}>Nenhum familiar informado. Informe em Editar perfil.</p>
        ) : (
          <ul className={lista}>
            {cunhadaNome ? (
              <li className="flex min-w-0 items-center gap-3">
                {cunhadaFoto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={cunhadaFoto}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-12 w-12 shrink-0 rounded-full border-2 border-[#c9a227] object-cover"
                  />
                ) : null}
                <span className="min-w-0">
                  Cunhada: {cunhadaNome}
                  {!cunhadaFoto ? (
                    <>
                      {' · '}
                      <Link href="/admin/novo/teste-irmao/editar-perfil#familia" className="font-extrabold text-[#8a6d12]">
                        incluir foto
                      </Link>
                    </>
                  ) : null}
                </span>
              </li>
            ) : null}
            {(profile?.filhos ?? []).map((filho) => (
              <li key={filho.nome}>Sobrinho(a): {filho.nome}</li>
            ))}
            {familiaItens.map((item) => (
              <li key={item.key}>
                {item.parentesco}: {item.nomeCompleto}
                {item.lifeStatus === 'deceased' ? ' · In Memoriam' : ''}
              </li>
            ))}
          </ul>
        )}
      </Grupo>

      <Grupo id="negocios" titulo="Trabalho e negócios" resumo="Profissão, empresa e serviços">
        {profissao || empresa ? (
          <p className={texto}>{[profissao, empresa].filter(Boolean).join(' · ')}</p>
        ) : null}
        {negocios.length === 0 ? (
          <p className={texto}>Nenhum negócio na vitrine de Negócios.</p>
        ) : (
          negocios.map((negocio) => (
            <div key={negocio.id} className="mt-3 rounded-2xl bg-[#f7f1df] p-3">
              <strong className="text-[#0b1f3a]">{negocio.nomeEmpresa}</strong>
              <p className={texto}>
                {[negocio.segmento, negocio.cargo, negocio.cidade].filter(Boolean).join(' · ')}
              </p>
            </div>
          ))
        )}
        <Link href="/admin/novo/teste-irmao/negocios" className="mt-3 inline-block text-sm font-extrabold text-[#8a6d12]">
          Abrir Negócios ›
        </Link>
      </Grupo>

      <Grupo id="memoria" titulo="Memória fotográfica" resumo="Fotos da Loja em que o Irmão aparece">
        <p className={texto}>
          {fotos.length > 0
            ? `${fotos.length} fotografia(s) do Acervo com o Irmão identificado.`
            : 'Nenhuma fotografia identificada no Acervo até o momento.'}
        </p>
      </Grupo>

      <Grupo id="contato" titulo="Contato e privacidade" resumo="Quem vê cada informação">
        {contatos.length > 0 ? (
          <ul className={lista}>
            {contatos.map((linha) => (
              <li key={linha}>{linha}</li>
            ))}
          </ul>
        ) : (
          <p className={texto}>Contato e redes não exibidos aos demais Irmãos.</p>
        )}
        <Link
          href="/admin/novo/teste-irmao/editar-perfil#privacidade-e-avisos"
          className="mt-3 inline-block text-sm font-extrabold text-[#8a6d12]"
        >
          Ajustar a privacidade ›
        </Link>
      </Grupo>
    </div>
  );
}
