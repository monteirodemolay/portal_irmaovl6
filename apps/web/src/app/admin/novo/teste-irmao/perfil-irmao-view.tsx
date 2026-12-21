import Link from 'next/link';
import type { ReactNode } from 'react';
import { isActiveActivity, type PublicMemberProfileDTO } from '@vl6/domain';
import { getBoardPositionLabel } from '@vl6/shared';
import type { BusinessSnapshot } from '@/lib/business/snapshot';
import { seloDoGrau } from '@/lib/membership/graus-filosoficos';
import { MEMBER_DEGREE_LABELS } from '@/lib/membership/member-degree-label';
import {
  anosDeLoja,
  emComum,
  montarCaminho,
  montarVcard,
  totalDeCargos,
  type MarcoCaminho,
} from '@/lib/membership/perfil-publico';
import { BusinessNoPerfil } from '@/modules/business/components/business-no-perfil';
import { instagramHref, whatsappHref } from '@/modules/business/components/pieces';
import { FotoIrmao } from './foto-irmao';
import { formatarDataCivil, vazio } from './etapa2-ui';
import { PerfilAbas } from './perfil-abas';

export const PERFIL_COMUNIDADE = '/admin/novo/teste-irmao/comunidade';
const EDITAR = '/admin/novo/teste-irmao/editar-perfil';

const CERIMONIA_TITULO: Record<'iniciacao' | 'elevacao' | 'exaltacao', string> = {
  iniciacao: 'Iniciados juntos',
  elevacao: 'Elevados juntos',
  exaltacao: 'Exaltados juntos',
};

function linkDoMarco(
  m: MarcoCaminho,
  eventos: Partial<Record<'iniciacao' | 'elevacao' | 'exaltacao', string>>,
): string | null {
  if (m.tipo === 'cerimonia') {
    const id = eventos[m.chave as 'iniciacao' | 'elevacao' | 'exaltacao'];
    return id ? `/acervo/eventos/${id}` : null;
  }
  if (m.tipo === 'cargo') {
    return m.gestaoId ? `/acervo/gestoes/${m.gestaoId}` : null;
  }
  return null;
}

export function Linha({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-3 border-b border-[#f0e8d4] py-3 text-sm last:border-b-0">
      <span className="text-[#5b6472]">{rotulo}</span>
      <span className="min-w-0 text-right font-bold text-[#0b1f3a] [overflow-wrap:anywhere]">
        {children}
      </span>
    </div>
  );
}

const botao =
  'flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-2xl border border-[#e4dcc6] bg-white px-2 text-center text-xs font-bold text-[#0b1f3a] no-underline hover:border-[#c9a54a] md:min-h-12 md:flex-row md:gap-2 md:text-sm';
const botaoPrincipal =
  'flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-2xl bg-[#0b1f3a] px-2 text-center text-xs font-bold text-white no-underline hover:bg-[#13294a] md:min-h-12 md:flex-row md:gap-2 md:text-sm';
export const linkOuro = 'font-extrabold text-[#8a6a1f] underline-offset-2 hover:underline';

type Acao = {
  rotulo: string;
  href: string;
  principal: boolean;
  externo: boolean;
  download?: string;
  interno?: boolean;
};

/** Partes que só o próprio Irmão vê no "Meu perfil". */
export interface PerfilProprio {
  /** Linha do aniversário, com ano e idade, já montada pela página. */
  aniversario: ReactNode;
  /** Honrarias e títulos, mostrados ao fim do Caminho. */
  honrarias: ReactNode;
  /** Contato e privacidade, mostrados ao fim do Sobre. */
  privacidade: ReactNode;
  /** Memória fotográfica, mostrada ao fim do Sobre. */
  memoria: ReactNode;
  /** Cunhada vinda de Família e Legado, com foto, mesmo se ainda privada. */
  cunhada: { id: string | null; nome: string; fotoUrl: string | null } | null;
}

/** Vínculos lidos pela página (perfil-vinculos.tsx), iguais nas duas telas. */
export interface PerfilVinculos {
  honrarias: ReactNode;
  paramaconicas: ReactNode;
  memoria: ReactNode;
  publicacoes: ReactNode;
  nPublicacoes: number;
  nFotos: number;
  biografiaHref: string | null;
}

/**
 * Perfil do Irmão no desenho aprovado em 18/12/2026 (capa, foto redonda com
 * selo do grau, botões, números, abas no celular). Serve ao perfil visto por
 * outro Irmão e ao "Meu perfil", para que as duas telas sejam iguais. O caso
 * de uso já entrega só o autorizado. Todo vínculo é clicável: familiar
 * maçom, Irmãos de cerimônia, cerimônias, Gestões e empresas.
 */
export function PerfilIrmaoView({
  perfil,
  memberId,
  tenantId,
  snap,
  visitante,
  proprio,
  vinculos,
}: {
  perfil: PublicMemberProfileDTO;
  memberId: string;
  tenantId: string;
  snap: BusinessSnapshot | null;
  visitante: { id: string; dataIniciacao?: Date | null; profissao?: string | null } | null;
  proprio?: PerfilProprio;
  /** Fotos, Constelação, Palavras, publicações, honrarias (21/12/2026). */
  vinculos?: PerfilVinculos;
}) {
  const memoriam = perfil.situacao === 'falecido';
  const agora = new Date();
  const cargos = perfil.trajetoria?.cargos ?? [];
  const cargoAtual = memoriam ? null : (cargos.find((c) => !c.dataFim) ?? null);
  const profissao = perfil.profissional?.profissao ?? null;
  const empresa = perfil.profissional?.empresa ?? null;
  const grauSelo = seloDoGrau(perfil.grau, perfil.grauFilosofico);

  // Números em destaque: só os que existem.
  const anos = anosDeLoja(
    perfil.trajetoria?.dataIniciacao ?? perfil.dataIniciacao,
    memoriam && perfil.dataFalecimento ? new Date(perfil.dataFalecimento) : agora,
  );
  const nCargos = totalDeCargos(cargos);
  const nBusiness = new Set(
    (snap?.activities ?? [])
      .filter((a) => a.memberId === memberId && isActiveActivity(a))
      .map((a) => a.pageId ?? a.id),
  ).size;
  const numeros = [
    anos !== null ? { valor: anos, rotulo: anos === 1 ? 'ano de Loja' : 'anos de Loja' } : null,
    nCargos > 0
      ? { valor: nCargos, rotulo: nCargos === 1 ? 'cargo exercido' : 'cargos exercidos' }
      : null,
    nBusiness > 0 ? { valor: nBusiness, rotulo: 'no VL6 Business' } : null,
    vinculos && vinculos.nPublicacoes > 0
      ? {
          valor: vinculos.nPublicacoes,
          rotulo: vinculos.nPublicacoes === 1 ? 'publicação' : 'publicações',
        }
      : null,
  ].filter((n): n is { valor: number; rotulo: string } => n !== null);

  const comum = proprio
    ? []
    : emComum(
        visitante
          ? {
              memberId: visitante.id,
              dataIniciacao: visitante.dataIniciacao ?? null,
              profissao: visitante.profissao ?? null,
            }
          : null,
        {
          memberId,
          dataIniciacao: perfil.trajetoria?.dataIniciacao ?? perfil.dataIniciacao,
          profissao,
          irmaosGemeos: perfil.irmaosGemeos,
        },
      );

  // Botões: no "Meu perfil", a porta de edição; para os outros, contato
  // só com o que o Irmão autorizou.
  let acoes: Acao[];
  if (proprio) {
    acoes = [
      { rotulo: 'Editar perfil', href: EDITAR, principal: true, externo: false, interno: true },
      {
        rotulo: 'Ver como os Irmãos veem',
        href: `${PERFIL_COMUNIDADE}/${memberId}`,
        principal: false,
        externo: false,
        interno: true,
      },
      {
        rotulo: 'Privacidade',
        href: `${EDITAR}#privacidade`,
        principal: false,
        externo: false,
        interno: true,
      },
    ];
  } else {
    const tel = memoriam ? null : (perfil.contatos?.telefone ?? null);
    const zap = memoriam ? null : (perfil.contatos?.whatsapp ?? perfil.redes?.whatsapp ?? null);
    const email = memoriam ? null : (perfil.contatos?.email ?? null);
    const vcard = memoriam
      ? null
      : montarVcard({
          nome: perfil.nomeCompleto,
          telefone: tel,
          whatsapp: zap,
          email,
          profissao,
          empresa,
        });
    const zapHref = whatsappHref(zap);
    acoes = [
      zapHref ? { rotulo: 'WhatsApp', href: zapHref, principal: true, externo: true } : null,
      tel
        ? {
            rotulo: 'Ligar',
            href: `tel:${tel.replace(/[^\d+]/g, '')}`,
            principal: !zapHref,
            externo: false,
          }
        : null,
      email
        ? { rotulo: 'E-mail', href: `mailto:${email}`, principal: false, externo: false }
        : null,
      vcard
        ? {
            rotulo: 'Salvar contato',
            href: `data:text/vcard;charset=utf-8,${encodeURIComponent(vcard)}`,
            principal: false,
            externo: false,
            download: `${perfil.nomeCompleto}.vcf`,
          }
        : null,
    ].filter((a): a is Acao => a !== null);
  }

  // Linha do tempo e vínculos clicáveis.
  const caminho = montarCaminho(
    perfil.trajetoria,
    perfil.dataIniciacao,
    memoriam ? perfil.dataFalecimento : null,
  );
  const eventos = perfil.trajetoria?.ceremonyEventIds ?? {};

  // Família: no "Meu perfil" a cunhada vem primeiro, com foto, mesmo que
  // ainda não esteja liberada aos demais.
  const cunhada = proprio?.cunhada ?? null;
  const familia = Object.values(perfil.familia ?? {})
    .flat()
    .filter((p, i, todos) => todos.findIndex((q) => q.key === p.key) === i)
    .filter((p) => !(cunhada?.id && p.kind === 'familyPerson' && p.id === cunhada.id));
  const familiaSimples =
    familia.length === 0
      ? [
          ...(!cunhada && perfil.conjuge?.nome
            ? [{ nome: perfil.conjuge.nome, parentesco: 'Cunhada' }]
            : []),
          ...perfil.filhos.map((f) => ({ nome: f.nome, parentesco: 'Filho(a)' })),
        ]
      : [];

  const redes = memoriam
    ? []
    : ([
        perfil.redes?.instagram
          ? {
              rotulo: 'Instagram',
              valor: perfil.redes.instagram,
              href: instagramHref(perfil.redes.instagram),
            }
          : null,
        perfil.redes?.facebook
          ? { rotulo: 'Facebook', valor: 'Abrir perfil', href: perfil.redes.facebook }
          : null,
        perfil.redes?.linkedin
          ? { rotulo: 'LinkedIn', valor: 'Abrir perfil', href: perfil.redes.linkedin }
          : null,
        perfil.redes?.lattes
          ? { rotulo: 'Currículo Lattes', valor: 'Abrir', href: perfil.redes.lattes }
          : null,
        perfil.redes?.site ? { rotulo: 'Site', valor: 'Abrir', href: perfil.redes.site } : null,
      ].filter(Boolean) as Array<{ rotulo: string; valor: string; href: string | null }>);

  const comissoes = perfil.trajetoria?.comissoes ?? [];

  const sobre = (
    <div className="grid gap-4">
      {memoriam && perfil.mensagemHomenagem ? (
        <p className="m-0 text-[15px] italic leading-relaxed text-[#2a3a52]">
          {perfil.mensagemHomenagem}
        </p>
      ) : null}
      {perfil.apresentacao?.texto ? (
        <p className="m-0 whitespace-pre-line text-[15px] leading-relaxed text-[#2a3a52]">
          {perfil.apresentacao.texto}
        </p>
      ) : proprio ? (
        <p className={vazio}>
          Apresentação ainda não escrita.{' '}
          <Link href={`${EDITAR}#dados-pessoais`} className={linkOuro}>
            Escrever agora
          </Link>
        </p>
      ) : null}
      <div className="rounded-2xl border border-[#e4dcc6] bg-white px-4 md:border-0 md:px-0">
        {perfil.loja ? (
          <Linha rotulo="Loja">
            <Link href="/inicio" className={linkOuro}>
              {perfil.loja}
            </Link>
          </Linha>
        ) : null}
        {perfil.oriente ? <Linha rotulo="Oriente">{perfil.oriente}</Linha> : null}
        {perfil.potencia ? <Linha rotulo="Potência">{perfil.potencia}</Linha> : null}
        {perfil.informacoesPessoais?.cidadeExibicao ? (
          <Linha rotulo="Cidade">{perfil.informacoesPessoais.cidadeExibicao}</Linha>
        ) : null}
        {perfil.informacoesPessoais?.interesses ? (
          <Linha rotulo="Interesses">{perfil.informacoesPessoais.interesses}</Linha>
        ) : null}
        {redes.map((r) => (
          <Linha key={r.rotulo} rotulo={r.rotulo}>
            {r.href ? (
              <a href={r.href} target="_blank" rel="noopener noreferrer" className={linkOuro}>
                {r.valor}
              </a>
            ) : (
              r.valor
            )}
          </Linha>
        ))}
      </div>
      {proprio?.memoria}
      {proprio?.privacidade}
    </div>
  );

  const caminhoPainel = (
    <div className="grid gap-5">
      {caminho.length === 0 ? (
        <p className={vazio}>A trajetória aparece assim que as datas forem registradas.</p>
      ) : (
        <ol className="relative m-0 list-none p-0 pl-7">
          <span
            aria-hidden="true"
            className="absolute bottom-2 left-[9px] top-2 w-0.5 bg-[#e4dcc6]"
          />
          {caminho.map((m) => {
            const href = linkDoMarco(m, eventos);
            const cor = m.atual
              ? 'bg-[#c9a54a]'
              : m.tipo === 'cerimonia'
                ? 'bg-[#8a6a1f]'
                : m.tipo === 'memoria'
                  ? 'bg-[#5b6472]'
                  : 'bg-[#0b1f3a]';
            return (
              <li key={m.chave} className="relative pb-4 last:pb-0">
                <span
                  aria-hidden="true"
                  className={`absolute -left-[25px] top-0.5 h-4 w-4 rounded-full border-[3px] border-[#f8f4ea] md:border-white ${cor}`}
                />
                <span className="block text-xs font-extrabold text-[#8a6a1f]">
                  {m.quando}
                  {m.atual ? ' · atual' : ''}
                </span>
                {href ? (
                  <Link
                    href={href}
                    className="block text-[15px] font-extrabold text-[#0b1f3a] hover:underline"
                  >
                    {m.titulo}
                  </Link>
                ) : (
                  <strong className="block text-[15px] text-[#0b1f3a]">{m.titulo}</strong>
                )}
                <span className="block text-[13px] text-[#5b6472]">{m.detalhe}</span>
              </li>
            );
          })}
        </ol>
      )}
      {perfil.irmaosGemeos.length > 0 ? (
        <div className="grid gap-3">
          {perfil.irmaosGemeos.map((g) => (
            <div key={`${g.tipo}-${new Date(g.data).getTime()}`}>
              <p className="m-0 text-xs font-extrabold uppercase tracking-[0.12em] text-[#8a6a1f]">
                {CERIMONIA_TITULO[g.tipo]} · {formatarDataCivil(g.data)}
              </p>
              <ul className="m-0 mt-2 flex list-none flex-wrap gap-2 p-0">
                {g.colegas.map((c) => (
                  <li key={c.memberId}>
                    <Link
                      href={`${PERFIL_COMUNIDADE}/${c.memberId}`}
                      className="flex min-h-11 items-center gap-2 rounded-full border border-[#e4dcc6] bg-white py-1 pl-1 pr-3 text-sm font-bold text-[#0b1f3a] no-underline hover:border-[#c9a54a]"
                    >
                      <FotoIrmao fotoUrl={c.fotoUrl} nome={c.nomeCompleto} tamanho="pequena" />
                      {c.nomeCompleto}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : null}
      {comissoes.length > 0 ? (
        <div>
          <p className="m-0 text-xs font-extrabold tracking-[0.12em] text-[#8a6a1f]">COMISSÕES</p>
          <ul className="m-0 mt-2 grid gap-1.5 pl-5 text-[15px] leading-relaxed text-[#43536b]">
            {comissoes.map((c) => (
              <li key={`${c.nome}-${c.gestaoId}`}>
                {c.nome} ·{' '}
                <Link href={`/acervo/gestoes/${c.gestaoId}`} className={linkOuro}>
                  {c.gestaoNome}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {vinculos?.paramaconicas}
      {proprio ? proprio.honrarias : vinculos?.honrarias}
    </div>
  );

  const semFamilia = familia.length === 0 && familiaSimples.length === 0 && !cunhada;
  const familiaPainel = semFamilia ? (
    <p className={vazio}>
      {proprio ? (
        <>
          Nenhum familiar informado.{' '}
          <Link href={`${EDITAR}#familia`} className={linkOuro}>
            Informar
          </Link>
        </>
      ) : (
        'Nenhum familiar autorizado para exibição.'
      )}
    </p>
  ) : (
    <ul className="m-0 flex list-none flex-wrap gap-4 p-0">
      {cunhada ? (
        <li className="flex w-24 flex-col items-center gap-1.5 text-center">
          <span className="rounded-full border-[3px] border-[#e4dcc6]">
            <FotoIrmao fotoUrl={cunhada.fotoUrl} nome={cunhada.nome} tamanho="grande" />
          </span>
          <strong className="text-sm leading-tight text-[#0b1f3a]">
            {cunhada.nome.split(' ')[0]}
          </strong>
          <span className="-mt-1 text-xs text-[#5b6472]">Cunhada</span>
          {!cunhada.fotoUrl ? (
            <Link href={`${EDITAR}#familia`} className={`text-xs ${linkOuro}`}>
              incluir foto
            </Link>
          ) : null}
        </li>
      ) : null}
      {familia.map((p) => {
        const falecido = p.lifeStatus === 'deceased';
        const conteudo = (
          <>
            <span
              className={`rounded-full border-[3px] ${p.isMacom ? 'border-[#c9a54a]' : 'border-[#e4dcc6]'}`}
            >
              <FotoIrmao fotoUrl={p.fotoUrl} nome={p.nomeCompleto} tamanho="grande" />
            </span>
            <strong className="text-sm leading-tight text-[#0b1f3a]">
              {p.nomeCompleto.split(' ')[0]}
            </strong>
            <span className="-mt-1 text-xs text-[#5b6472]">
              {p.parentesco}
              {falecido ? ' · Oriente Eterno' : ''}
            </span>
          </>
        );
        return (
          <li key={p.key} className="w-24 text-center">
            {p.kind === 'member' ? (
              <Link
                href={`${PERFIL_COMUNIDADE}/${p.id}`}
                title={`Ver o perfil de ${p.nomeCompleto}`}
                className="flex flex-col items-center gap-1.5 no-underline hover:opacity-90"
              >
                {conteudo}
              </Link>
            ) : (
              <div className="flex flex-col items-center gap-1.5" title={p.nomeCompleto}>
                {conteudo}
              </div>
            )}
          </li>
        );
      })}
      {familiaSimples.map((p) => (
        <li
          key={`${p.parentesco}-${p.nome}`}
          className="flex w-24 flex-col items-center gap-1.5 text-center"
        >
          <span className="rounded-full border-[3px] border-[#e4dcc6]">
            <FotoIrmao fotoUrl={null} nome={p.nome} tamanho="grande" />
          </span>
          <strong className="text-sm leading-tight text-[#0b1f3a]">{p.nome.split(' ')[0]}</strong>
          <span className="-mt-1 text-xs text-[#5b6472]">{p.parentesco}</span>
        </li>
      ))}
    </ul>
  );

  const trabalho = (
    <div className="grid gap-4">
      {profissao || perfil.profissional?.formacao || perfil.profissional?.resumoProfissional ? (
        <div className="rounded-2xl border border-[#e4dcc6] bg-white px-4 md:border-0 md:px-0">
          {profissao ? <Linha rotulo="Profissão">{profissao}</Linha> : null}
          {empresa ? <Linha rotulo="Empresa">{empresa}</Linha> : null}
          {perfil.profissional?.areaAtuacao ? (
            <Linha rotulo="Área">{perfil.profissional.areaAtuacao}</Linha>
          ) : null}
          {perfil.profissional?.formacao ? (
            <Linha rotulo="Formação">{perfil.profissional.formacao}</Linha>
          ) : null}
        </div>
      ) : null}
      {perfil.profissional?.resumoProfissional ? (
        <p className="m-0 text-[15px] leading-relaxed text-[#2a3a52]">
          {perfil.profissional.resumoProfissional}
        </p>
      ) : null}
      {(perfil.formacaoAcademica ?? []).length > 0 ? (
        <div>
          <p className="m-0 text-xs font-extrabold tracking-[0.12em] text-[#8a6a1f]">FORMAÇÃO</p>
          <ul className="m-0 mt-2 grid gap-1.5 pl-5 text-[15px] leading-relaxed text-[#43536b]">
            {(perfil.formacaoAcademica ?? []).map((f) => (
              <li key={f.id}>
                {[f.curso, f.instituicao].filter(Boolean).join(', ')}
                {f.atual ? ' · em curso' : ''}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {[...(perfil.competencias ?? []), ...(perfil.servicos ?? [])].length > 0 ? (
        <div>
          <p className="m-0 text-xs font-extrabold tracking-[0.12em] text-[#8a6a1f]">
            COMPETÊNCIAS E SERVIÇOS
          </p>
          <ul className="m-0 mt-2 flex list-none flex-wrap gap-2 p-0">
            {[...new Set([...(perfil.competencias ?? []), ...(perfil.servicos ?? [])])].map((c) => (
              <li
                key={c}
                className="rounded-full border border-[#e4dcc6] bg-white px-3 py-1 text-[13px] font-bold text-[#0b1f3a]"
              >
                {c}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {(perfil.afiliacoes ?? []).length > 0 ? (
        <div>
          <p className="m-0 text-xs font-extrabold tracking-[0.12em] text-[#8a6a1f]">
            INSTITUIÇÕES E ASSOCIAÇÕES
          </p>
          <ul className="m-0 mt-2 grid gap-1.5 pl-5 text-[15px] leading-relaxed text-[#43536b]">
            {(perfil.afiliacoes ?? []).map((a) => (
              <li key={a.id}>
                {a.nomeInstituicao}
                {a.papel ? ` · ${a.papel}` : ''}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {proprio ? (
        <BusinessNoPerfil
          tenantId={tenantId}
          memberId={memberId}
          proprio
          viewerMemberId={memberId}
        />
      ) : (
        <BusinessNoPerfil tenantId={tenantId} memberId={memberId} proprio={false} />
      )}
    </div>
  );

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      <section className="min-w-0 overflow-hidden rounded-3xl border border-[#e4dcc6] bg-[#f8f4ea] shadow-[0_18px_45px_rgba(11,31,58,0.10)]">
        <div className="relative h-36 overflow-hidden bg-[#0b1f3a] md:h-52">
          <svg
            aria-hidden="true"
            viewBox="0 0 400 200"
            preserveAspectRatio="xMaxYMid slice"
            className="absolute inset-0 h-full w-full"
          >
            <g fill="none" stroke="#c9a54a" strokeOpacity="0.32" strokeWidth="1.2">
              <path d="M270 200 L330 30 L390 200" />
              <path d="M286 155 L374 155" />
              <circle cx="330" cy="30" r="6" />
            </g>
          </svg>
          {/* Texto e botão lado a lado, no fluxo: o botão nunca cobre o texto. */}
          <div className="relative flex items-start gap-3 px-5 pt-4 md:px-8 md:pt-6">
            <p className="m-0 min-w-0 flex-1 text-[11px] font-extrabold tracking-[0.18em] text-[#f3d98b] md:text-xs">
              {memoriam ? 'IN MEMORIAM · ' : ''}
              {proprio ? 'MEU PERFIL · ' : ''}LOJA VERDADEIRA LUZ Nº 6
            </p>
            <Link
              href={PERFIL_COMUNIDADE}
              className="-mt-1 shrink-0 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white no-underline hover:bg-white/20"
            >
              Comunidade
            </Link>
          </div>
        </div>

        <div className="px-4 pb-5 md:px-8 md:pb-7">
          <div className="-mt-14 flex min-w-0 flex-col gap-4 md:-mt-20 md:flex-row md:items-end md:gap-6">
            <div className="relative w-fit shrink-0">
              <FotoIrmao fotoUrl={perfil.fotoUrl} nome={perfil.nomeCompleto} tamanho="redonda" />
              <span
                title={grauSelo.nome}
                className="absolute bottom-1 right-0 flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-[#f8f4ea] bg-[#fffdf7] p-1 shadow md:h-12 md:w-12 md:border-white"
              >
                <img
                  src={grauSelo.icone}
                  alt={`Grau: ${grauSelo.nome}`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain"
                />
              </span>
            </div>
            <div className="min-w-0 flex-1 md:pb-1">
              <h1 className="font-display m-0 text-[30px] font-bold leading-tight text-[#0b1f3a] [overflow-wrap:anywhere] md:text-4xl">
                Ir. {perfil.nomeCompleto}
              </h1>
              <p className="m-0 mt-1 text-sm font-extrabold text-[#8a6a1f] md:text-[15px]">
                {[
                  perfil.grauFilosofico ? grauSelo.nome : MEMBER_DEGREE_LABELS[perfil.grau],
                  cargoAtual ? getBoardPositionLabel(cargoAtual.cargo) : null,
                  cargoAtual?.gestaoNome,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              {profissao ? (
                <p className="m-0 mt-1 text-sm text-[#43536b] md:text-[15px]">
                  {profissao}
                  {empresa ? ` · ${empresa}` : ''}
                </p>
              ) : null}
              {proprio?.aniversario}
            </div>
          </div>

          {acoes.length > 0 ? (
            <div
              className="mt-4 grid gap-2 md:max-w-xl"
              style={{ gridTemplateColumns: `repeat(${acoes.length}, minmax(0, 1fr))` }}
            >
              {acoes.map((a) =>
                a.interno ? (
                  <Link
                    key={a.rotulo}
                    href={a.href}
                    className={a.principal ? botaoPrincipal : botao}
                  >
                    {a.rotulo}
                  </Link>
                ) : (
                  <a
                    key={a.rotulo}
                    href={a.href}
                    download={a.download}
                    target={a.externo ? '_blank' : undefined}
                    rel={a.externo ? 'noopener noreferrer' : undefined}
                    className={a.principal ? botaoPrincipal : botao}
                  >
                    {a.rotulo}
                  </a>
                ),
              )}
            </div>
          ) : null}

          {vinculos?.biografiaHref ? (
            <p className="m-0 mt-3">
              <Link href={vinculos.biografiaHref} className={linkOuro}>
                Biografia no site ›
              </Link>
            </p>
          ) : null}

          {numeros.length > 0 ? (
            <div
              className="mt-4 grid rounded-2xl border border-[#e4dcc6] bg-white md:max-w-xl"
              style={{ gridTemplateColumns: `repeat(${numeros.length}, minmax(0, 1fr))` }}
            >
              {numeros.map((n, i) => (
                <div
                  key={n.rotulo}
                  className={`px-1 py-3 text-center ${i > 0 ? 'border-l border-[#eee5cf]' : ''}`}
                >
                  <div className="font-display text-[30px] font-bold leading-none text-[#0b1f3a]">
                    {n.valor}
                  </div>
                  <div className="mt-1 text-xs text-[#5b6472]">{n.rotulo}</div>
                </div>
              ))}
            </div>
          ) : null}

          {comum.length > 0 ? (
            <div className="mt-4">
              <p className="m-0 text-xs font-extrabold tracking-[0.12em] text-[#8a6a1f]">
                EM COMUM COM VOCÊ
              </p>
              <ul className="m-0 mt-2 flex list-none flex-wrap gap-2 p-0">
                {comum.map((c, i) => (
                  <li
                    key={c}
                    className={`rounded-full px-3 py-2 text-[13px] font-bold ${
                      i === 0
                        ? 'bg-[#0b1f3a] text-[#f3d98b]'
                        : 'border border-[#e4dcc6] bg-white text-[#0b1f3a]'
                    }`}
                  >
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </section>

      <PerfilAbas
        paineis={[
          { id: 'sobre', rotulo: 'Sobre', conteudo: sobre },
          { id: 'caminho', rotulo: 'Caminho', conteudo: caminhoPainel },
          { id: 'familia', rotulo: 'Família', conteudo: familiaPainel },
          { id: 'trabalho', rotulo: 'Trabalho', conteudo: trabalho },
          ...(vinculos
            ? [
                { id: 'memoria', rotulo: 'Memória', conteudo: vinculos.memoria, largo: true },
                {
                  id: 'publicacoes',
                  rotulo: 'Publicações',
                  conteudo: vinculos.publicacoes,
                  largo: true,
                },
              ]
            : []),
        ]}
      />
    </div>
  );
}
