'use client';

import Link from '@/components/link';
import { useRef, useState, type ReactNode } from 'react';
import type {
  FiliacaoMaconicaDTO,
  PublicFamiliaLegadoDTO,
  PublicFamiliaLegadoItemDTO,
} from '@vl6/domain';
import { FotoIrmao } from './foto-irmao';

const PERFIL = '/admin/novo/teste-irmao/comunidade';
const ARVORE = '/admin/novo/teste-irmao/arvore';
const EDITAR = '/admin/novo/teste-irmao/editar-perfil';

const rotuloGrupo = 'm-0 text-xs font-extrabold tracking-[0.12em] text-[#8a6a1f]';
const linkOuro = 'font-extrabold text-[#8a6a1f] underline-offset-2 hover:underline';

type Item = PublicFamiliaLegadoItemDTO;

function ano(data: Date | string | null | undefined): number | null {
  if (!data) return null;
  const d = new Date(data);
  return Number.isNaN(d.getTime()) ? null : d.getUTCFullYear();
}

function anos(item: Item): string | null {
  const nasc = ano(item.dataNascimento);
  const falec = ano(item.dataFalecimento);
  if (nasc && falec) return `${nasc} a ${falec}`;
  if (falec) return `falecido(a) em ${falec}`;
  return null;
}

function Selos({ item, titularPrimeiroNome }: { item: Item; titularPrimeiroNome: string }) {
  const falecido = item.lifeStatus === 'deceased';
  return (
    <span className="mt-1 flex flex-wrap gap-1.5">
      {item.kind === 'member' ? (
        <span className="rounded-full bg-[#0b1f3a] px-2 py-0.5 text-[11px] font-extrabold text-white">
          Irmão da Loja
        </span>
      ) : null}
      {item.vinculoFraterno ? (
        <span className="rounded-full border border-[#c9a54a] px-2 py-0.5 text-[11px] font-extrabold text-[#8a6a1f]">
          {item.vinculoFraterno}
        </span>
      ) : null}
      {falecido ? (
        <span className="rounded-full bg-[#e6e3dc] px-2 py-0.5 text-[11px] font-extrabold text-[#43536b]">
          In Memoriam
        </span>
      ) : null}
      {item.confirmacao === 'confirmado' ? (
        <span className="rounded-full bg-[#e3efe6] px-2 py-0.5 text-[11px] font-extrabold text-[#1f5a33]">
          Confirmado pelos dois
        </span>
      ) : null}
      {item.confirmacao === 'informado' ? (
        <span className="rounded-full bg-[#f1ede3] px-2 py-0.5 text-[11px] font-extrabold text-[#43536b]">
          Informado por {item.informadoPor ?? titularPrimeiroNome}
        </span>
      ) : null}
    </span>
  );
}

function Pessoa({
  item,
  titularPrimeiroNome,
  abrir,
}: {
  item: Item;
  titularPrimeiroNome: string;
  abrir: (item: Item) => void;
}) {
  const falecido = item.lifeStatus === 'deceased';
  const periodo = anos(item);
  const conteudo = (
    <>
      <span
        className={`shrink-0 rounded-full border-[3px] ${
          falecido ? 'border-[#9aa1ab]' : item.isMacom ? 'border-[#c9a54a]' : 'border-[#e4dcc6]'
        }`}
      >
        <FotoIrmao fotoUrl={item.fotoUrl} nome={item.nomeCompleto} tamanho="grande" />
      </span>
      <span className="min-w-0 text-left">
        <strong className="block text-[15px] leading-tight text-[#0b1f3a] [overflow-wrap:anywhere]">
          {item.kind === 'member' ? 'Ir∴ ' : ''}
          {item.nomeCompleto}
        </strong>
        <span className="text-[13px] text-[#5b6472]">
          {item.parentesco}
          {periodo ? ` · ${periodo}` : ''}
        </span>
        <Selos item={item} titularPrimeiroNome={titularPrimeiroNome} />
      </span>
    </>
  );
  const classe = `flex min-h-11 w-full min-w-0 items-center gap-3 rounded-2xl border border-[#e4dcc6] p-3 no-underline hover:border-[#c9a54a] ${
    falecido ? 'bg-[#f8f6f1]' : 'bg-white'
  }`;
  return item.kind === 'member' ? (
    <Link
      href={`${PERFIL}/${item.id}`}
      className={classe}
      title={`Ver o perfil de ${item.nomeCompleto}`}
    >
      {conteudo}
    </Link>
  ) : (
    <button type="button" onClick={() => abrir(item)} className={classe}>
      {conteudo}
    </button>
  );
}

/**
 * Aba "Família e Legado" do Perfil do Irmão (prévia aprovada por Luís em
 * 21/12/2026): grupos por geração, Parentes na Loja, Filiação maçônica e
 * pop-up padronizado para quem é de fora do Portal. Recebe só o que o caso
 * de uso já autorizou para quem está vendo.
 */
export function FamiliaLegadoPainel({
  memberId,
  titularNome,
  familia,
  filiacao,
  cunhada,
  simples,
  proprio,
}: {
  memberId: string;
  titularNome: string;
  familia: PublicFamiliaLegadoDTO | null;
  filiacao: FiliacaoMaconicaDTO | null;
  cunhada: { id: string | null; nome: string; fotoUrl: string | null } | null;
  /** Cônjuge e filhos do cadastro, quando ainda não há Legado. */
  simples: Array<{ nome: string; parentesco: string }>;
  proprio: boolean;
}) {
  const [aberta, setAberta] = useState<Item | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titularPrimeiroNome = titularNome.split(' ')[0] ?? titularNome;

  const todos = Object.values(familia ?? {})
    .flat()
    .filter((p, i, lista) => lista.findIndex((q) => q.key === p.key) === i)
    .filter((p) => !(cunhada?.id && p.kind === 'familyPerson' && p.id === cunhada.id));

  const ascendentes = (familia?.ascendentes ?? []).filter((p) => todos.includes(p));
  const proxima = (familia?.familia_proxima ?? []).filter((p) => todos.includes(p));
  const conjuges = proxima.filter((p) => /^(Cônjuge|Companheir)/i.test(p.parentesco));
  const irmaos = proxima.filter((p) => !conjuges.includes(p));
  const descendentes = (familia?.descendentes ?? []).filter((p) => todos.includes(p));
  const outros = [
    ...(familia?.familia_por_afinidade ?? []),
    ...(familia?.outros_vinculos ?? []),
  ].filter((p, i, lista) => todos.includes(p) && lista.findIndex((q) => q.key === p.key) === i);

  const parentesNaLoja = todos.filter((p) => p.kind === 'member');
  const geracoesMaconicas = new Set([0, ...todos.filter((p) => p.isMacom).map((p) => p.geracao)])
    .size;

  const abrir = (item: Item) => {
    setAberta(item);
    requestAnimationFrame(() => dialogRef.current?.showModal());
  };

  const temAlgo =
    todos.length > 0 ||
    simples.length > 0 ||
    !!cunhada ||
    (filiacao && filiacao.padrinhos.length + filiacao.afilhados.length > 0);

  if (!temAlgo) {
    return (
      <p className="m-0 text-[15px] text-[#5b6472]">
        {proprio ? (
          <>
            Nenhum familiar informado.{' '}
            <Link href={`${EDITAR}#legado-da-familia`} className={linkOuro}>
              Acrescentar parente
            </Link>
          </>
        ) : (
          'Nenhum familiar autorizado para exibição.'
        )}
      </p>
    );
  }

  const grupo = (titulo: string, itens: Item[], extra?: ReactNode) =>
    itens.length > 0 || extra ? (
      <div className="flex min-w-0 flex-col gap-2.5">
        <p className={rotuloGrupo}>{titulo}</p>
        {extra}
        {itens.map((p) => (
          <Pessoa key={p.key} item={p} titularPrimeiroNome={titularPrimeiroNome} abrir={abrir} />
        ))}
      </div>
    ) : null;

  const cartaoCunhada = cunhada ? (
    <div className="flex min-h-11 items-center gap-3 rounded-2xl border border-[#e4dcc6] bg-white p-3">
      <span className="shrink-0 rounded-full border-[3px] border-[#e4dcc6]">
        <FotoIrmao fotoUrl={cunhada.fotoUrl} nome={cunhada.nome} tamanho="grande" />
      </span>
      <span className="min-w-0">
        <strong className="block text-[15px] text-[#0b1f3a]">{cunhada.nome}</strong>
        <span className="text-[13px] text-[#5b6472]">Cunhada</span>
        {proprio && !cunhada.fotoUrl ? (
          <Link href={`${EDITAR}#familia`} className={`block text-xs ${linkOuro}`}>
            incluir foto
          </Link>
        ) : null}
      </span>
    </div>
  ) : null;

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 text-sm italic text-[#5b6472]">
          Fortalecendo Laços, Construindo o Futuro
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {geracoesMaconicas > 1 ? (
            <span className="rounded-2xl bg-[#f8f4ea] px-3 py-1.5 text-center">
              <strong className="font-display block text-2xl leading-none text-[#0b1f3a]">
                {geracoesMaconicas}
              </strong>
              <span className="text-xs text-[#5b6472]">gerações de maçons</span>
            </span>
          ) : null}
          {parentesNaLoja.length > 0 ? (
            <span className="rounded-2xl bg-[#f8f4ea] px-3 py-1.5 text-center">
              <strong className="font-display block text-2xl leading-none text-[#0b1f3a]">
                {parentesNaLoja.length}
              </strong>
              <span className="text-xs text-[#5b6472]">
                {parentesNaLoja.length === 1 ? 'parente na Loja' : 'parentes na Loja'}
              </span>
            </span>
          ) : null}
          {todos.length > 0 ? (
            <Link
              href={`${ARVORE}/${memberId}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#0b1f3a] px-4 text-sm font-extrabold text-white no-underline"
            >
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#c9a54a"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <circle cx="12" cy="5" r="2.5" />
                <circle cx="5" cy="19" r="2.5" />
                <circle cx="19" cy="19" r="2.5" />
                <path d="M12 7.5v5M5 16.5V14h14v2.5" />
              </svg>
              Ver a árvore
            </Link>
          ) : null}
        </div>
      </div>

      <div className="grid min-w-0 gap-5 [grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))]">
        {grupo('ASCENDENTES', ascendentes)}
        {grupo('CÔNJUGE', conjuges, cartaoCunhada)}
        {grupo('DESCENDENTES', descendentes)}
        {grupo('IRMÃOS', irmaos)}
        {grupo('OUTROS', outros)}
        {simples.length > 0 ? (
          <div className="flex min-w-0 flex-col gap-2.5">
            <p className={rotuloGrupo}>FAMÍLIA</p>
            {simples.map((p) => (
              <div
                key={`${p.parentesco}-${p.nome}`}
                className="flex items-center gap-3 rounded-2xl border border-[#e4dcc6] bg-white p-3"
              >
                <FotoIrmao fotoUrl={null} nome={p.nome} tamanho="grande" />
                <span>
                  <strong className="block text-[15px] text-[#0b1f3a]">{p.nome}</strong>
                  <span className="text-[13px] text-[#5b6472]">{p.parentesco}</span>
                </span>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {parentesNaLoja.length > 0 ||
      (filiacao && filiacao.padrinhos.length + filiacao.afilhados.length > 0) ? (
        <div className="grid min-w-0 gap-5 border-t border-[#e4dcc6] pt-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))]">
          {parentesNaLoja.length > 0 ? (
            <div className="flex min-w-0 flex-col gap-2.5">
              <p className={rotuloGrupo}>PARENTES NA LOJA</p>
              <div className="flex flex-wrap gap-2">
                {parentesNaLoja.map((p) => (
                  <Link
                    key={p.key}
                    href={`${PERFIL}/${p.id}`}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[#e4dcc6] bg-white px-3.5 text-sm text-[#0b1f3a] no-underline hover:border-[#c9a54a]"
                  >
                    <strong>{p.nomeCompleto.split(' ')[0]}</strong> {p.parentesco.toLowerCase()}
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
          {filiacao && filiacao.padrinhos.length + filiacao.afilhados.length > 0 ? (
            <div className="flex min-w-0 flex-col gap-2.5">
              <p className={rotuloGrupo}>FILIAÇÃO MAÇÔNICA</p>
              {[
                ...filiacao.padrinhos.map((p) => ({ ...p, papel: 'Padrinho' })),
                ...filiacao.afilhados.map((p) => ({ ...p, papel: 'Afilhado' })),
              ].map((p) => (
                <Link
                  key={`${p.papel}-${p.memberId}`}
                  href={`${PERFIL}/${p.memberId}`}
                  className="flex min-h-11 items-center gap-3 rounded-2xl border border-[#e4dcc6] bg-white p-3 no-underline hover:border-[#c9a54a]"
                >
                  <span className="shrink-0 rounded-full border-[3px] border-[#c9a54a]">
                    <FotoIrmao fotoUrl={p.fotoUrl} nome={p.nomeCompleto} tamanho="grande" />
                  </span>
                  <span className="min-w-0">
                    <strong className="block text-[15px] text-[#0b1f3a]">
                      Ir∴ {p.nomeCompleto}
                    </strong>
                    <span className="text-[13px] text-[#5b6472]">{p.papel}</span>
                    <span className="mt-1 flex flex-wrap gap-1.5">
                      {p.confirmacao === 'confirmado' ? (
                        <span className="rounded-full bg-[#e3efe6] px-2 py-0.5 text-[11px] font-extrabold text-[#1f5a33]">
                          Confirmado pelos dois
                        </span>
                      ) : (
                        <span className="rounded-full bg-[#f1ede3] px-2 py-0.5 text-[11px] font-extrabold text-[#43536b]">
                          Informado por {p.informadoPor ?? titularPrimeiroNome}
                        </span>
                      )}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      <p className="m-0 rounded-xl bg-[#f1ede3] px-3.5 py-2.5 text-[13px] text-[#43536b]">
        {proprio
          ? 'Os outros Irmãos veem só o que você autorizou em "Mostrar família aos Irmãos". Um laço com outro Irmão aparece com a marca "Informado por" até ele confirmar ou excluir.'
          : 'Pessoas marcadas como privadas e menores de idade não aparecem aqui. Um laço com outro Irmão aparece com a marca "Informado por" até ele confirmar ou excluir.'}
      </p>

      <dialog
        ref={dialogRef}
        aria-label={aberta?.nomeCompleto ?? 'Familiar'}
        onClose={() => setAberta(null)}
        className="w-[min(30rem,calc(100vw-24px))] overflow-hidden rounded-3xl border-0 p-0 shadow-[0_24px_60px_rgba(11,31,58,0.3)] backdrop:bg-[#0b1f3a]/55"
      >
        {aberta ? (
          <div>
            <div className="relative flex items-center gap-4 bg-[#0b1f3a] p-5 text-white">
              <span
                className={`shrink-0 rounded-full border-[3px] ${aberta.lifeStatus === 'deceased' ? 'border-[#9aa1ab]' : 'border-[#c9a54a]'}`}
              >
                <FotoIrmao fotoUrl={aberta.fotoUrl} nome={aberta.nomeCompleto} tamanho="grande" />
              </span>
              <div className="min-w-0 pr-10">
                <h3 className="font-display m-0 text-2xl font-bold leading-tight [overflow-wrap:anywhere]">
                  {aberta.nomeCompleto}
                </h3>
                <p className="m-0 mt-1 text-sm text-[#e9dcb8]">
                  {[anos(aberta), aberta.cidade].filter(Boolean).join(' · ') || aberta.parentesco}
                </p>
                {aberta.lifeStatus === 'deceased' ? (
                  <span className="mt-2 inline-block rounded-full bg-[#e6e3dc] px-2 py-0.5 text-[11px] font-extrabold text-[#43536b]">
                    In Memoriam
                  </span>
                ) : null}
              </div>
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => dialogRef.current?.close()}
                className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center text-white"
              >
                <svg
                  aria-hidden="true"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
            <div className="grid gap-4 p-5">
              <div>
                <p className={rotuloGrupo}>PARENTESCO</p>
                <p className="m-0 mt-1 text-[15px] text-[#0b1f3a]">
                  {aberta.parentesco} de {titularNome}
                </p>
              </div>
              {aberta.vinculoFraterno ? (
                <div>
                  <p className={rotuloGrupo}>VÍNCULO MAÇÔNICO</p>
                  <p className="m-0 mt-1 text-[15px] text-[#0b1f3a]">{aberta.vinculoFraterno}</p>
                </div>
              ) : null}
              <p className="m-0 text-xs text-[#5b6472]">
                Só Irmãos logados veem. Não aparece no site público.
              </p>
            </div>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
