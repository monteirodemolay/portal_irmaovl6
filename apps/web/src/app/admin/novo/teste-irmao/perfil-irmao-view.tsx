import { EmpregosDoPerfil, FormacoesDoPerfil } from './formacoes-do-perfil';
import Link from '@/components/link';
import type { ReactNode } from 'react';
import { isActiveActivity, type PublicMemberProfileDTO } from '@vl6/domain';
import { getBoardPositionLabel } from '@vl6/shared';
import type { BusinessSnapshot } from '@/lib/business/snapshot';
import { paginaDaEmpresa } from '@/lib/membership/curriculo-unico';
import { seloDoGrau } from '@/lib/membership/graus-filosoficos';
import { MEMBER_DEGREE_LABELS } from '@/lib/membership/member-degree-label';
import {
  tempoDeCasa,
  emComum,
  montarCaminho,
  montarVcard,
  totalDeCargos,
  type MarcoCaminho,
} from '@/lib/membership/perfil-publico';
import { BusinessNoPerfil } from '@/modules/business/components/business-no-perfil';
import { instagramHref, whatsappHref } from '@/modules/business/components/pieces';
import { FamiliaLegadoPainel } from './familia-legado-painel';
import { FotoIrmao } from './foto-irmao';
import { formatarDataCivil, vazio } from './etapa2-ui';
import { PerfilAbas } from './perfil-abas';
import { Canetinha, Parte, rotuloParte, type EdicaoDoPerfil } from './perfil-edicao';
import { ABA_DA_PARTE } from '@/lib/membership/partes-do-perfil';

export const PERFIL_COMUNIDADE = '/admin/novo/teste-irmao/comunidade';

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
    return id ? `/admin/novo/teste-irmao/memoria/fotos/${id}` : null;
  }
  if (m.tipo === 'cargo') {
    return m.gestaoId ? `/admin/novo/teste-irmao/memoria/gestoes/${m.gestaoId}` : null;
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
  /** Contato e privacidade, mostrados ao fim do Sobre. */
  privacidade: ReactNode;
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
  cunhada: cunhadaRecebida,
  vinculos,
  edicao,
  administraBusiness = false,
}: {
  perfil: PublicMemberProfileDTO;
  memberId: string;
  tenantId: string;
  snap: BusinessSnapshot | null;
  visitante: { id: string; dataIniciacao?: Date | null; profissao?: string | null } | null;
  proprio?: PerfilProprio;
  /** Cunhada com foto e link: para o próprio Irmão e a Gestão, mesmo se ainda privada. */
  cunhada?: { id: string | null; nome: string; fotoUrl: string | null } | null;
  /** Administração (`member:manage`): caminho para corrigir o VL6 Business dele. */
  administraBusiness?: boolean;
  /** Canetinhas e dados do cadastro, para o próprio Irmão e a Gestão. */
  edicao?: EdicaoDoPerfil;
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
  const anos = tempoDeCasa(
    perfil.trajetoria?.dataIniciacao ?? perfil.dataIniciacao,
    perfil.trajetoria?.origem,
    memoriam && perfil.dataFalecimento ? new Date(perfil.dataFalecimento) : agora,
  );
  const nCargos = totalDeCargos(cargos);
  const nBusiness = new Set(
    (snap?.activities ?? [])
      .filter((a) => a.memberId === memberId && isActiveActivity(a))
      .map((a) => a.pageId ?? a.id),
  ).size;
  const numeros = [
    anos,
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
      {
        rotulo: 'Ver como os Irmãos veem',
        href: `${PERFIL_COMUNIDADE}/${memberId}?ver=irmaos`,
        principal: true,
        externo: false,
        interno: true,
      },
      {
        rotulo: 'Quem vê meus dados',
        href: '?editar=privacidade',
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
  const cunhada = cunhadaRecebida ?? null;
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
  const origem = perfil.trajetoria?.origem ?? null;
  const historico = perfil.profissional?.historicoProfissional ?? [];
  const atividadesAtivas = (snap?.activities ?? []).filter(
    (a) => a.memberId === memberId && isActiveActivity(a),
  );
  const paginaEmpresa = paginaDaEmpresa(snap?.pages, empresa);
  /** Páginas já mostradas em "Onde trabalhou": não se repetem no bloco do Business. */
  const paginasMostradas = historico
    .filter((h) => h.atual)
    .map((h) => paginaDaEmpresa(snap?.pages, h.empresa, h.pageId)?.id)
    .filter((id): id is string => Boolean(id));
  /** Rótulos do cadastro que esta tela já mostra: não se repetem no quadro. */
  const mostrados = (pares: Array<[string, unknown]>) =>
    pares
      .filter(([, v]) => (Array.isArray(v) ? v.length > 0 : Boolean(v)))
      .map(([rotulo]) => rotulo);

  const linhasDasRedes = redes.map((r) => (
    <Linha key={r.rotulo} rotulo={r.rotulo}>
      {r.href ? (
        <a href={r.href} target="_blank" rel="noopener noreferrer" className={linkOuro}>
          {r.valor}
        </a>
      ) : (
        r.valor
      )}
    </Linha>
  ));
  const quadro = 'rounded-2xl border border-[#e4dcc6] bg-white px-4';
  const cidade = perfil.informacoesPessoais?.cidadeExibicao ?? null;
  const buscaNaComunidade = (termo: string) =>
    `${PERFIL_COMUNIDADE}?q=${encodeURIComponent(termo)}`;

  const sobre = (
    <div className="grid min-w-0 gap-5">
      {memoriam && perfil.mensagemHomenagem ? (
        <p className="m-0 text-[15px] italic leading-relaxed text-[#2a3a52]">
          {perfil.mensagemHomenagem}
        </p>
      ) : null}
      <Parte
        edicao={edicao}
        parte="apresentacao"
        jaMostrados={mostrados([
          ['Interesses', perfil.informacoesPessoais?.interesses],
          ['Lojas visitadas', perfil.informacoesMaconicas?.lojasVisitadas],
          ['Interesses maçônicos', perfil.informacoesMaconicas?.interessesMaconicos],
        ])}
      >
        {perfil.apresentacao?.texto ? (
          <p className="m-0 whitespace-pre-line text-[15px] leading-relaxed text-[#2a3a52]">
            {perfil.apresentacao.texto}
          </p>
        ) : edicao ? (
          <p className="m-0 text-[15px] text-[#5b6472]">
            {proprio
              ? 'Conte quem você é aos Irmãos. Toque na canetinha para escrever.'
              : 'Sem apresentação visível aos Irmãos.'}
          </p>
        ) : null}
      </Parte>
      <Parte
        edicao={edicao}
        parte="contatos"
        jaMostrados={proprio ? [] : redes.map((r) => r.rotulo)}
      >
        {!proprio && linhasDasRedes.length > 0 ? (
          <div className={quadro}>{linhasDasRedes}</div>
        ) : null}
        {proprio?.privacidade}
      </Parte>
      {perfil.loja ||
      cidade ||
      perfil.informacoesPessoais?.interesses ||
      perfil.informacoesMaconicas?.lojasVisitadas ||
      perfil.informacoesMaconicas?.interessesMaconicos ? (
        <div className="grid min-w-0 gap-3">
          <p className={rotuloParte}>Loja e cidade</p>
          <div className={quadro}>
            {perfil.loja ? (
              <Linha rotulo="Loja">
                <Link href="/inicio" className={linkOuro}>
                  {perfil.loja}
                </Link>
              </Linha>
            ) : null}
            {perfil.oriente ? <Linha rotulo="Oriente">{perfil.oriente}</Linha> : null}
            {perfil.potencia ? <Linha rotulo="Potência">{perfil.potencia}</Linha> : null}
            {origem ? (
              <Linha rotulo="Iniciou em">
                {[origem.loja, origem.oriente].filter(Boolean).join(' · ')}
              </Linha>
            ) : null}
            {cidade ? <Linha rotulo="Cidade">{cidade}</Linha> : null}
            {perfil.informacoesPessoais?.interesses ? (
              <Linha rotulo="Interesses">{perfil.informacoesPessoais.interesses}</Linha>
            ) : null}
            {perfil.informacoesMaconicas?.lojasVisitadas ? (
              <Linha rotulo="Lojas visitadas">{perfil.informacoesMaconicas.lojasVisitadas}</Linha>
            ) : null}
            {perfil.informacoesMaconicas?.interessesMaconicos ? (
              <Linha rotulo="Interesses maçônicos">
                {perfil.informacoesMaconicas.interessesMaconicos}
              </Linha>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );

  const temParamaconicas = Boolean(vinculos?.paramaconicas);
  const caminhoPainel = (
    <div className="grid min-w-0 gap-5">
      <Parte
        edicao={edicao}
        parte="maconaria"
        titulo="Linha do tempo na Ordem"
        jaMostrados={[
          ...caminho.map((c) => c.titulo),
          'Potência atual',
          // Já escrito no marco da Iniciação.
          ...(origem && caminho.some((c) => c.chave === 'iniciacao')
            ? [
                'Loja em que iniciou',
                'Oriente da Loja de iniciação',
                'Potência da Loja de iniciação',
              ]
            : []),
        ]}
      >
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
                : m.tipo === 'cerimonia' || m.tipo === 'ingresso'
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
      </Parte>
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
                <Link
                  href={`/admin/novo/teste-irmao/memoria/gestoes/${c.gestaoId}`}
                  className={linkOuro}
                >
                  {c.gestaoNome}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {temParamaconicas || edicao ? (
        <Parte edicao={edicao} parte="paramaconicas" titulo="Paramaçônicas e outras Lojas">
          {vinculos?.paramaconicas ?? (
            <p className="m-0 text-[15px] text-[#5b6472]">
              Nenhum vínculo registrado. Acrescente o Capítulo, o Bethel ou a Loja e os cargos.
            </p>
          )}
        </Parte>
      ) : null}
      {vinculos?.honrarias}
    </div>
  );

  const familiaPainel = (
    <Parte
      edicao={edicao}
      parte="familia"
      jaMostrados={cunhada || snap ? ['Cunhada'] : []}
      titulo={edicao ? 'Família' : 'Laços da família'}
    >
      <FamiliaLegadoPainel
        memberId={memberId}
        titularNome={perfil.nomeCompleto}
        familia={perfil.familia}
        filiacao={perfil.filiacaoMaconica ?? null}
        cunhada={cunhada}
        simples={familiaSimples}
        proprio={!!proprio}
        editavel={!!edicao?.partes.includes('familia')}
      />
    </Parte>
  );

  const trabalho = (
    <div className="grid min-w-0 gap-5">
      <Parte
        edicao={edicao}
        parte="trabalho"
        titulo="Profissão e formação"
        jaMostrados={mostrados([
          ['Profissão', profissao],
          ['Empresa', empresa],
          ['Área de atuação', perfil.profissional?.areaAtuacao],
          ['Especialização', perfil.profissional?.especializacao],
          ['Formação principal', perfil.profissional?.formacao],
          ['Resumo profissional', perfil.profissional?.resumoProfissional],
          ['Histórico profissional', historico],
          ['Formações', perfil.formacaoAcademica],
          ['Licenças e certificados', perfil.certificados],
          ['Competências', perfil.competencias],
          ['Serviços', perfil.servicos],
          ['Instituições e associações', perfil.afiliacoes],
        ])}
      >
        {profissao ||
        empresa ||
        perfil.profissional?.areaAtuacao ||
        perfil.profissional?.formacao ? (
          <div className={quadro}>
            {profissao ? (
              <Linha rotulo="Profissão">
                <Link
                  href={buscaNaComunidade(profissao)}
                  className={linkOuro}
                  title="Ver os Irmãos com esta profissão"
                >
                  {profissao}
                </Link>
              </Linha>
            ) : null}
            {empresa ? (
              <Linha rotulo="Empresa">
                {paginaEmpresa ? (
                  <Link href={`/business/${paginaEmpresa.id}`} className={linkOuro}>
                    {empresa}
                  </Link>
                ) : (
                  empresa
                )}
              </Linha>
            ) : null}
            {perfil.profissional?.areaAtuacao ? (
              <Linha rotulo="Área">{perfil.profissional.areaAtuacao}</Linha>
            ) : null}
            {perfil.profissional?.especializacao ? (
              <Linha rotulo="Especialização">{perfil.profissional.especializacao}</Linha>
            ) : null}
            {perfil.profissional?.formacao ? (
              <Linha rotulo="Formação principal">{perfil.profissional.formacao}</Linha>
            ) : null}
          </div>
        ) : null}
        {perfil.profissional?.resumoProfissional ? (
          <p className="m-0 text-[15px] leading-relaxed text-[#2a3a52]">
            {perfil.profissional.resumoProfissional}
          </p>
        ) : null}
        <EmpregosDoPerfil
          empregos={historico}
          paginas={snap?.pages ?? []}
          atividades={atividadesAtivas}
        />
        <FormacoesDoPerfil
          formacoes={perfil.formacaoAcademica ?? []}
          certificados={perfil.certificados ?? []}
        />
        {[...(perfil.competencias ?? []), ...(perfil.servicos ?? [])].length > 0 ? (
          <div>
            <p className="m-0 text-xs font-extrabold tracking-[0.12em] text-[#8a6a1f]">
              COMPETÊNCIAS E SERVIÇOS
            </p>
            <ul className="m-0 mt-2 flex list-none flex-wrap gap-2 p-0">
              {[...new Set([...(perfil.competencias ?? []), ...(perfil.servicos ?? [])])].map(
                (c) => (
                  <li
                    key={c}
                    className="rounded-full border border-[#e4dcc6] bg-white px-3 py-1 text-[13px] font-bold text-[#0b1f3a]"
                  >
                    {c}
                  </li>
                ),
              )}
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
      </Parte>
      {proprio ? (
        <BusinessNoPerfil
          tenantId={tenantId}
          memberId={memberId}
          proprio
          viewerMemberId={memberId}
          paginasMostradas={paginasMostradas}
        />
      ) : (
        <BusinessNoPerfil
          tenantId={tenantId}
          memberId={memberId}
          proprio={false}
          administra={administraBusiness}
          paginasMostradas={paginasMostradas}
        />
      )}
    </div>
  );

  // Aba do cadastro: só para o próprio Irmão e a Gestão. Traz o que não
  // aparece em nenhuma outra aba, para não repetir informação.
  const cadastro = edicao ? (
    <div className="grid min-w-0 items-start gap-5 md:[grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))]">
      {(['pessoais', 'endereco', 'privacidade', 'administracao', 'biografia'] as const).map((p) =>
        edicao.dados[p] || edicao.extras?.[p] || edicao.partes.includes(p) ? (
          <Parte key={p} edicao={edicao} parte={p}>
            {edicao.extras?.[p]}
          </Parte>
        ) : null,
      )}
    </div>
  ) : null;
  const identificando = edicao?.aberta === 'identificacao';

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      <section className="min-w-0 overflow-hidden rounded-3xl border border-[#e4dcc6] bg-[#f8f4ea] !p-0 shadow-[0_18px_45px_rgba(11,31,58,0.10)]">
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
          {/* Só a foto sobe sobre a capa; o nome fica sempre abaixo dela, no
              claro (revisão de 23/12/2026: no computador o nome sumia atrás
              da capa azul). */}
          <div className="flex min-w-0 flex-col gap-4 md:flex-row md:items-start md:gap-6">
            <div className="relative -mt-14 w-fit shrink-0 md:-mt-20">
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
            <div className="min-w-0 flex-1 md:pt-5">
              <div className="flex min-w-0 items-start justify-between gap-3">
                <h1 className="font-display m-0 min-w-0 text-[30px] font-bold leading-tight text-[#0b1f3a] [overflow-wrap:anywhere] md:text-4xl">
                  Ir∴ {perfil.nomeCompleto}
                </h1>
                <Canetinha edicao={edicao} parte="identificacao" />
              </div>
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

      {identificando ? (
        <Parte edicao={edicao} parte="identificacao" titulo="Foto, nome e situação" />
      ) : null}

      <PerfilAbas
        inicial={edicao?.aberta && !identificando ? ABA_DA_PARTE[edicao.aberta] : undefined}
        paineis={[
          { id: 'sobre', rotulo: 'Sobre', conteudo: sobre },
          { id: 'caminho', rotulo: 'Caminho', conteudo: caminhoPainel },
          {
            id: 'familia',
            rotulo: 'Família',
            titulo: 'Família e Legado',
            conteudo: familiaPainel,
            largo: true,
          },
          { id: 'trabalho', rotulo: 'Trabalho', conteudo: trabalho, largo: true },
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
          ...(cadastro
            ? [
                {
                  id: 'cadastro',
                  rotulo: 'Cadastro',
                  titulo: proprio ? 'Meus dados' : 'Cadastro, só para a Gestão',
                  conteudo: cadastro,
                  largo: true,
                },
              ]
            : []),
        ]}
      />
    </div>
  );
}
