import Link from '@/components/link';
import { requireSession } from '@/lib/auth/require-session';
import { carregarComemoracoes, type FatoComMensagem } from '@/modules/celebracoes/carregar';
import { type GrupoFato } from '@/modules/celebracoes/fatos';
import { montarRoteiro } from '@/modules/celebracoes/roteiro';
import { carregarEventosDoRoteiro } from '@/modules/celebracoes/eventos-do-roteiro';
import {
  BotaoWhatsapp,
  EnvioFamiliar,
  MensagemChanceler,
  RoteiroChanceler,
} from '@/modules/celebracoes/componentes';
import {
  diaDaSemanaCurto,
  hojeCivil,
  rotuloMes,
  rotuloSemana,
  segundaDaSemana,
  somarDias,
  validarDataCivil,
} from '@/modules/celebracoes/semana';
import { FotoIrmao } from '../foto-irmao';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Fatos da semana · Portal do Irmão · Verdadeira Luz nº 06' };

// Tela exclusiva dos fatos da semana (mock-up aprovado por Luís em
// 19/12/2026): semana fechada de segunda a domingo, seções que não misturam
// o próprio Irmão com os outros, o que passou esmaecido, o que vem em
// seguida e, para Chanceler, Venerável, Secretário e Administrador, o
// Roteiro do Chanceler, a mensagem exclusiva e o envio pelo WhatsApp.

const BASE = '/admin/novo/teste-irmao/fatos-da-semana';
const perfilHref = (memberId: string) => `/admin/novo/teste-irmao/comunidade/${memberId}`;
const tag = 'm-0 text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#8a6d12]';

const SECOES: Array<{ grupo: GrupoFato; titulo: string; regra: string }> = [
  {
    grupo: 'irmaos',
    titulo: 'Aniversários dos Irmãos',
    regra: 'Nascimento. A idade aparece quando o cadastro tem o ano.',
  },
  {
    grupo: 'iniciacao',
    titulo: 'Aniversários de Iniciação',
    regra: 'Anos completos desde a Iniciação na Maçonaria.',
  },
  {
    grupo: 'familias',
    titulo: 'Famílias dos Irmãos',
    regra:
      'Esposas, filhos e demais familiares, sempre com o Irmão ligado. A sua família vem primeiro.',
  },
];

const COR_MOMENTO = { passou: '#b7b0a0', hoje: '#c9a227', vem: '#0b1f3a' } as const;

function dataCurta(civil: string): string {
  const [, mes, dia] = civil.split('-');
  return `${dia}/${mes}`;
}

function textoWhatsappIrmao(fato: FatoComMensagem): string {
  if (fato.kind === 'iniciacao') {
    const anos = fato.anos
      ? `pelos ${fato.anos} ${fato.anos === 1 ? 'ano' : 'anos'}`
      : 'pelo aniversário';
    return `Meu Irmão ${fato.nome.split(' ')[0]}, parabéns ${anos} de Iniciação na Maçonaria! Que a Luz recebida continue a guiar os seus passos. Tríplice e fraternal abraço.`;
  }
  return fato.mensagem ?? `Feliz aniversário, Ir. ${fato.nome.split(' ')[0]}!`;
}

/** Texto do envio no privado: a mensagem do dia e o convite para lê-la no Portal. */
function textoEnvioPrivado(fato: FatoComMensagem): string {
  const assinatura = fato.assinatura ? `\n\n${fato.assinatura}` : '';
  return `${textoWhatsappIrmao(fato)}${assinatura}\n\nHá uma mensagem da Loja esperando pelo senhor no Portal do Irmão: https://portal.vl6.com.br`;
}

function LinhaFato({ fato, podeGerir }: { fato: FatoComMensagem; podeGerir: boolean }) {
  const ehIrmao = fato.kind === 'nascimento' || fato.kind === 'iniciacao';
  return (
    <li
      className={`flex min-w-0 items-center gap-2 py-2 ${fato.momento === 'passou' ? 'opacity-80' : ''} ${fato.momento === 'hoje' ? '-mx-2 rounded-xl bg-[#fbf6e6] px-2' : ''}`}
    >
      <span
        className="w-12 shrink-0 border-l-[3px] pl-1 text-center leading-none"
        style={{ borderColor: COR_MOMENTO[fato.momento] }}
      >
        <strong className="font-display block text-[24px] text-[#0b1f3a]">{fato.dia}</strong>
        <span className="text-[10px] font-extrabold text-[#8a6d12]">
          {diaDaSemanaCurto(fato.civil)}
        </span>
      </span>
      {ehIrmao ? (
        <Link
          href={perfilHref(fato.memberId)}
          aria-label={`Abrir perfil do Ir. ${fato.nome}`}
          className="hidden shrink-0 sm:block"
        >
          <FotoIrmao fotoUrl={fato.fotoUrl} nome={fato.nome} tamanho="pequena" />
        </Link>
      ) : null}
      <span className="min-w-0 flex-1">
        {ehIrmao ? (
          <Link
            href={perfilHref(fato.memberId)}
            className="block break-words text-[14.5px] font-extrabold leading-snug text-[#0b1f3a]"
          >
            Ir. {fato.nome}
          </Link>
        ) : (
          <strong className="block break-words text-[14.5px] leading-snug text-[#0b1f3a]">
            {fato.nome}
          </strong>
        )}
        <span className="block text-[12.5px] text-[#43536b]">
          {ehIrmao ? (
            fato.detalhe
          ) : (
            <>
              {fato.proprio ? (
                fato.detalhe
              ) : (
                <>
                  {fato.detalhe.split(' do Ir. ')[0]} do{' '}
                  <Link href={perfilHref(fato.memberId)} className="font-bold text-[#8a6d12]">
                    Ir. {fato.irmaoNome}
                  </Link>
                </>
              )}
            </>
          )}{' '}
          · {fato.quando}
        </span>
      </span>
      {podeGerir && fato.kind !== 'iniciacao' ? (
        <MensagemChanceler
          chave={fato.chave}
          ano={fato.ano}
          nome={fato.nome}
          dataTexto={dataCurta(fato.civil)}
          textoAtual={fato.mensagem ?? ''}
          assinaturaAtual={fato.assinatura}
          exclusiva={fato.mensagemExclusiva}
        />
      ) : null}
      {ehIrmao && (fato.whatsappVisivel || podeGerir) ? (
        <BotaoWhatsapp
          numero={fato.whatsappIrmao}
          texto={
            podeGerir && fato.kind === 'nascimento'
              ? textoEnvioPrivado(fato)
              : textoWhatsappIrmao(fato)
          }
          rotulo={`Parabenizar o Ir. ${fato.nome} pelo WhatsApp`}
        />
      ) : null}
      {!ehIrmao && podeGerir && fato.mensagem ? (
        <EnvioFamiliar
          memberId={fato.memberId}
          kind={fato.kind as 'conjuge' | 'filho'}
          filhoId={fato.filhoId}
          nome={fato.nome}
          detalhe={fato.detalhe}
          numeroAtual={fato.whatsappFamiliar}
          mensagem={fato.assinatura ? `${fato.mensagem}\n\n${fato.assinatura}` : fato.mensagem}
        />
      ) : null}
    </li>
  );
}

function resumo(fatos: FatoComMensagem[]): string {
  const n = fatos.filter((f) => f.kind === 'nascimento').length;
  const i = fatos.filter((f) => f.kind === 'iniciacao').length;
  const fam = fatos.filter((f) => f.kind === 'conjuge' || f.kind === 'filho').length;
  const partes = [
    n ? `${n} ${n === 1 ? 'aniversário' : 'aniversários'}` : null,
    i ? `${i} ${i === 1 ? 'Iniciação' : 'Iniciações'}` : null,
    fam ? `${fam} ${fam === 1 ? 'familiar' : 'familiares'}` : null,
  ].filter(Boolean);
  return partes.length ? partes.join(' · ') : 'Sem datas registradas';
}

export default async function FatosDaSemanaPage({
  searchParams,
}: {
  searchParams: Promise<{ semana?: string; visao?: string }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const hoje = hojeCivil();
  const semanaAtual = segundaDaSemana(hoje);
  const segunda = segundaDaSemana(validarDataCivil(params.semana) ?? hoje);
  const visaoMes = params.visao === 'mes';

  // Uma só leitura: da semana anterior até 3 semanas à frente (ou 6 no mês).
  const inicio = somarDias(segunda, -7);
  const semanas = visaoMes ? 7 : 5;
  const dados = await carregarComemoracoes(
    session.authContext,
    session.user.id,
    inicio,
    semanas * 7,
  );

  const naSemana = (seg: string) =>
    dados.fatos.filter((f) => f.civil >= seg && f.civil <= somarDias(seg, 6));
  const fatosSemana = naSemana(segunda);
  const proprios = fatosSemana.filter((f) => f.grupo === 'proprio');
  const rotulo = rotuloSemana(segunda);
  const ehAtual = segunda === semanaAtual;
  const eventosRoteiro = dados.podeGerir
    ? await carregarEventosDoRoteiro(session.authContext, segunda)
    : [];

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      <header className="min-w-0 rounded-2xl bg-[#0b1f3a] p-4 text-white sm:p-5">
        <Link href="/admin/novo/teste-irmao" className="text-[13px] font-extrabold text-[#c9a227]">
          ‹ Início
        </Link>
        <h1 className="font-display m-0 mt-2 text-[30px] font-bold leading-tight">
          Fatos da semana
        </h1>
        <p className="m-0 mt-0.5 text-[13px] text-[#d9d2bd]">
          Nascimentos e Iniciações da Loja, de segunda a domingo
        </p>
        <nav aria-label="Escolher a semana" className="mt-3.5 flex items-center gap-2">
          <Link
            href={`${BASE}?semana=${somarDias(segunda, -7)}`}
            aria-label="Semana anterior"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#c9a227]/50 text-xl text-[#c9a227]"
          >
            ‹
          </Link>
          <div className="min-w-0 flex-1 rounded-xl bg-white/10 px-2 py-1.5 text-center">
            <strong className="block text-[15px]">{rotulo}</strong>
            <span className="text-[11px] font-extrabold tracking-[0.06em] text-[#c9a227]">
              {ehAtual ? 'ESTA SEMANA' : segunda < semanaAtual ? 'SEMANA PASSADA' : 'PRÓXIMA'}
            </span>
          </div>
          <Link
            href={`${BASE}?semana=${somarDias(segunda, 7)}`}
            aria-label="Próxima semana"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#c9a227]/50 text-xl text-[#c9a227]"
          >
            ›
          </Link>
        </nav>
        {!ehAtual ? (
          <Link
            href={BASE}
            className="mt-2 inline-block text-[12.5px] font-extrabold text-[#c9a227]"
          >
            Voltar para esta semana
          </Link>
        ) : null}
        {dados.podeGerir ? (
          <div className="mt-3">
            <RoteiroChanceler
              texto={montarRoteiro(fatosSemana, rotulo, eventosRoteiro, segunda)}
              rotuloSemana={rotulo}
            />
            <p className="m-0 mt-1.5 text-[11px] text-[#b9b19a]">
              Visível para o Chanceler, o Venerável, o Secretário e o Administrador
            </p>
          </div>
        ) : null}
      </header>

      <div className="flex flex-wrap gap-x-4 gap-y-1 px-1 text-[11.5px] text-[#43536b]">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#b7b0a0]" />
          Já passou
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#c9a227]" />
          Hoje
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#0b1f3a]" />
          Vem aí
        </span>
      </div>

      {visaoMes ? (
        <section className="min-w-0 rounded-2xl border border-[#e7dfca] bg-white/90 p-4">
          <p className={tag}>A partir de {rotuloMes(segunda)}, semana a semana</p>
          {Array.from({ length: 6 }, (_, i) => somarDias(segunda, i * 7)).map((seg) => {
            const lista = naSemana(seg).filter((f) => !(f.proprio && f.grupo === 'proprio'));
            return (
              <div key={seg} className="mt-3 border-t border-[#eee6d0] pt-2">
                <Link
                  href={`${BASE}?semana=${seg}`}
                  className="text-[14px] font-extrabold text-[#0b1f3a]"
                >
                  {rotuloSemana(seg)} ›
                </Link>
                {lista.length ? (
                  <ul className="m-0 list-none p-0">
                    {lista.map((f) => (
                      <LinhaFato
                        key={`${f.chave}-${f.civil}`}
                        fato={f}
                        podeGerir={dados.podeGerir}
                      />
                    ))}
                  </ul>
                ) : (
                  <p className="m-0 mt-1 text-[13px] text-[#687386]">Sem datas registradas.</p>
                )}
              </div>
            );
          })}
        </section>
      ) : (
        <>
          {proprios.length > 0 ? (
            <section className="min-w-0 rounded-2xl border-2 border-[#c9a227] bg-[#fff8e2] p-4">
              <p className={tag}>Para o senhor</p>
              <p className="m-0 mt-0.5 text-[12px] text-[#5b6676]">
                Só as suas datas. Ficam sempre no topo, separadas das demais.
              </p>
              <ul className="m-0 mt-1 list-none p-0">
                {proprios.map((f) => (
                  <li key={f.chave} className="flex min-w-0 items-center gap-3 py-2">
                    <span className="w-12 shrink-0 text-center leading-none">
                      <strong className="font-display block text-[26px] text-[#0b1f3a]">
                        {f.dia}
                      </strong>
                      <span className="text-[10px] font-extrabold text-[#8a6d12]">
                        {diaDaSemanaCurto(f.civil)}
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <strong className="block text-[15px] text-[#0b1f3a]">
                        {f.kind === 'iniciacao'
                          ? f.anos
                            ? `${f.anos} ${f.anos === 1 ? 'ano' : 'anos'} de Iniciação na Maçonaria`
                            : 'Aniversário de Iniciação na Maçonaria'
                          : f.anos
                            ? `Seu aniversário, ${f.anos} anos`
                            : 'Seu aniversário'}
                      </strong>
                      <span className="text-[12.5px] text-[#43536b]">
                        {dataCurta(f.civil)} · {f.quando}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {SECOES.map((secao) => {
            const lista = fatosSemana.filter((f) => f.grupo === secao.grupo);
            return (
              <section
                key={secao.grupo}
                className="min-w-0 rounded-2xl border border-[#e7dfca] bg-white/90 p-4"
              >
                <p className={tag}>{secao.titulo}</p>
                <p className="m-0 mt-0.5 text-[12px] text-[#5b6676]">{secao.regra}</p>
                {lista.length ? (
                  <ul className="m-0 mt-1 list-none p-0">
                    {lista.map((f) => (
                      <LinhaFato
                        key={`${f.chave}-${f.civil}`}
                        fato={f}
                        podeGerir={dados.podeGerir}
                      />
                    ))}
                  </ul>
                ) : (
                  <p className="m-0 mt-2 text-[13.5px] text-[#687386]">
                    Nenhuma data nesta semana.
                  </p>
                )}
              </section>
            );
          })}
        </>
      )}

      <section className="min-w-0 rounded-2xl border border-dashed border-[#cfc4a4] p-4">
        <p className={tag}>O que passou e o que vem</p>
        {[somarDias(segunda, 7), somarDias(segunda, 14), somarDias(segunda, -7)].map((seg) => (
          <Link
            key={seg}
            href={`${BASE}?semana=${seg}`}
            className="flex min-h-11 items-center justify-between border-b border-[#eee6d0] py-1.5 text-[14px] text-[#0b1f3a] last:border-b-0"
          >
            <span>
              <strong>{rotuloSemana(seg)}</strong>
              {seg < segunda ? <span className="text-[#687386]"> (semana anterior)</span> : null}
              <br />
              <span className="text-[12px] text-[#5b6676]">
                {resumo(naSemana(seg).filter((f) => f.grupo !== 'proprio'))}
              </span>
            </span>
            <span aria-hidden="true" className="text-[#8a6d12]">
              ›
            </span>
          </Link>
        ))}
        <Link
          href={visaoMes ? `${BASE}?semana=${segunda}` : `${BASE}?semana=${segunda}&visao=mes`}
          className="mt-3 flex min-h-11 items-center justify-center rounded-xl border border-[#d8c98f] text-[13.5px] font-extrabold text-[#0b1f3a]"
        >
          {visaoMes ? 'Voltar para a semana' : 'Ver o mês inteiro, semana a semana'}
        </Link>
      </section>
    </div>
  );
}
