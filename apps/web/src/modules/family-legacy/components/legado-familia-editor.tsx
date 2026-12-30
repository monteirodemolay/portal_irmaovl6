'use client';

import Link from '@/components/link';
import { useActionState, useEffect, useRef, useState } from 'react';
import {
  buscarPessoasLegadoAction,
  confirmarLacoAction,
  excluirLacoAction,
  salvarParenteAction,
  type LegadoActionState,
  type PessoaEncontradaLegado,
} from '@/modules/family-legacy/actions/legado-actions';
import {
  LEGADO_QUEM_E,
  vinculoSoEntreIrmaos,
  type DirectLinkKind,
} from '@/modules/family-legacy/lib/family-display-groups';
import type { LegadoEditorDTO } from '@/modules/family-legacy/lib/load-legado-editor';

const card =
  'min-w-0 rounded-3xl border border-[#e7dfca] bg-white/90 p-5 shadow-[0_18px_45px_rgba(11,31,58,0.08)]';
const label = 'grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1 text-sm font-bold text-[#0b1f3a]';
const input =
  'min-h-11 w-full min-w-0 rounded-xl border border-[#d8cfb4] bg-white px-3 py-2 text-[15px] font-normal text-[#24344d]';
const btn = 'min-h-11 rounded-full bg-[#0b1f3a] px-5 py-2 text-sm font-extrabold text-[#f3d98b]';
const btnGhost =
  'min-h-11 rounded-full border border-[#c9a227] px-5 py-2 text-sm font-extrabold text-[#0b1f3a]';
const ajuda = 'm-0 text-[13px] text-[#687386]';
const linkAcao =
  'inline-flex min-h-11 items-center text-sm font-extrabold text-[#8a6d12] underline decoration-[#c9a227] decoration-2 underline-offset-4';

const VINCULOS = [
  { value: 'none', label: 'Não tem' },
  { value: 'unknown', label: 'Não sei informar' },
  { value: 'mason', label: 'Maçonaria' },
  { value: 'demolay', label: 'Ordem DeMolay' },
  { value: 'jobs_daughters', label: 'Filhas de Jó' },
  { value: 'eastern_star', label: 'Estrela do Oriente' },
  { value: 'rainbow_girls', label: 'Arco-Íris' },
  { value: 'female_fraternity', label: 'Fraternidade Feminina' },
  { value: 'paramasonic_other', label: 'Outra' },
];

const VAZIO: LegadoActionState = { error: null };

function Selo({ situacao }: { situacao: 'confirmado' | 'informado' | null }) {
  if (situacao === 'confirmado') {
    return (
      <span className="rounded-full bg-[#e3efe6] px-2 py-0.5 text-[11px] font-extrabold text-[#1f5a33]">
        Confirmado pelos dois
      </span>
    );
  }
  if (situacao === 'informado') {
    return (
      <span className="rounded-full bg-[#f1ede3] px-2 py-0.5 text-[11px] font-extrabold text-[#43536b]">
        Informado, aguardando o outro Irmão
      </span>
    );
  }
  return null;
}

/** Foto pequena na sugestão: ajuda a reconhecer a pessoa quando o nome é igual. */
function Miniatura({ pessoa }: { pessoa: PessoaEncontradaLegado }) {
  return pessoa.fotoUrl ? (
    <img
      src={pessoa.fotoUrl}
      alt=""
      referrerPolicy="no-referrer"
      className="h-11 w-11 shrink-0 rounded-full border-2 border-[#c9a227] object-cover"
    />
  ) : null;
}

function BotaoLaco({
  lacoId,
  acao,
  rotulo,
  pergunta,
  primario = false,
}: {
  lacoId: string;
  acao: (prev: LegadoActionState, fd: FormData) => Promise<LegadoActionState>;
  rotulo: string;
  pergunta?: string;
  primario?: boolean;
}) {
  const [estado, enviar, enviando] = useActionState(acao, VAZIO);
  return (
    <form
      action={enviar}
      onSubmit={(e) => {
        if (pergunta && !window.confirm(pergunta)) e.preventDefault();
      }}
      className="inline-flex items-center gap-2"
    >
      <input type="hidden" name="relationshipId" value={lacoId} />
      <button type="submit" disabled={enviando} className={primario ? btn : linkAcao}>
        {enviando ? 'Aguarde…' : rotulo}
      </button>
      {estado.error ? (
        <span className="text-xs font-bold text-[#9b2c2c]">{estado.error}</span>
      ) : null}
    </form>
  );
}

/**
 * Legado da família no Editar perfil (prévia aprovada por Luís em
 * 21/12/2026): lista da rede com a situação de cada laço, laços que outros
 * Irmãos informaram, e "Acrescentar parente" com segunda confirmação.
 */
export function LegadoFamiliaEditor({
  legado,
  secretaria,
}: {
  legado: LegadoEditorDTO;
  /**
   * Gestão acrescentando parente no perfil de outro Irmão (30/12/2026). A
   * lista e a exclusão ficam no LegadoSecretariaCard, logo acima.
   */
  secretaria?: { memberId: string; nome: string };
}) {
  const [aberto, setAberto] = useState(false);
  const [quem, setQuem] = useState<DirectLinkKind>('pai');
  const [deQuem, setDeQuem] = useState(legado.ancoras[0]?.value ?? '');
  const [ehIrmao, setEhIrmao] = useState(false);
  const [busca, setBusca] = useState('');
  const [encontrados, setEncontrados] = useState<PessoaEncontradaLegado[]>([]);
  const [escolhido, setEscolhido] = useState<PessoaEncontradaLegado | null>(null);
  const [descartouSugestao, setDescartouSugestao] = useState(false);
  const [vinculo, setVinculo] = useState('unknown');
  const [falecido, setFalecido] = useState(false);
  const [revisao, setRevisao] = useState(false);
  const [estado, salvar, salvando] = useActionState(salvarParenteAction, VAZIO);
  const formRef = useRef<HTMLFormElement>(null);

  const soEntreIrmaos = vinculoSoEntreIrmaos(quem);
  const modoIrmao = ehIrmao || soEntreIrmaos;
  const opcao = LEGADO_QUEM_E.find((o) => o.value === quem);

  useEffect(() => {
    if (estado.ok) {
      formRef.current?.reset();
      setAberto(false);
      setRevisao(false);
      setEscolhido(null);
      setBusca('');
      setEncontrados([]);
    }
  }, [estado]);

  useEffect(() => {
    const termo = busca.trim();
    if (termo.length < 3) {
      setEncontrados([]);
      return;
    }
    const t = setTimeout(() => {
      buscarPessoasLegadoAction(termo)
        .then(setEncontrados)
        .catch(() => setEncontrados([]));
    }, 350);
    return () => clearTimeout(t);
  }, [busca]);

  const irmaosEncontrados = encontrados.filter((p) => p.kind === 'member');
  const parecidos = encontrados.filter((p) => p.kind === 'familyPerson');
  const ancoraRotulo = legado.ancoras.find((a) => a.value === deQuem)?.label ?? 'Meu';
  const nomeDaPessoa = escolhido?.nomeCompleto ?? busca.trim();
  const fraseRevisao = (() => {
    const quemE = (opcao?.label ?? 'parente').toLowerCase();
    const nome = nomeDaPessoa || 'essa pessoa';
    if (ancoraRotulo === 'Meu' && secretaria) {
      return `Você está registrando que ${nome} é ${quemE} do Ir∴ ${secretaria.nome}.`;
    }
    if (ancoraRotulo === 'Meu') {
      const pronome = opcao?.sexo === 'feminino' ? 'sua' : 'seu';
      return `Você está dizendo que ${nome} é ${pronome} ${quemE}.`;
    }
    return `Você está dizendo que ${nome} é ${quemE} ${ancoraRotulo.replace(/^De /, 'de ')}.`;
  })();

  return (
    <section id="legado-da-familia" className={`${card} scroll-mt-20`}>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-display m-0 text-2xl font-bold text-[#0b1f3a]">Legado da família</h2>
      </div>
      <p className={`${ajuda} mt-1`}>
        Pais, avós, irmãos, sogros, padrinho e afilhados. O Portal calcula sozinho avô, neto, tio,
        primo, sogro, genro e cunhado.
      </p>

      {!secretaria && legado.recebidos.length > 0 ? (
        <div className="mt-4 grid gap-2 rounded-2xl border border-[#c9a227] bg-[#fbf8f1] p-4">
          <p className="m-0 text-sm font-extrabold text-[#0b1f3a]">
            Laços que outros Irmãos informaram
          </p>
          {legado.recebidos.map((r) => (
            <div key={r.lacoId} className="grid gap-2">
              <p className="m-0 text-[15px] text-[#24344d]">
                <strong>{r.quemCadastrou}</strong> registrou você como{' '}
                <strong>{r.comoVoceAparece}</strong> dele.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <BotaoLaco
                  lacoId={r.lacoId}
                  acao={confirmarLacoAction}
                  rotulo="Confirmar"
                  primario
                />
                <BotaoLaco
                  lacoId={r.lacoId}
                  acao={excluirLacoAction}
                  rotulo="Excluir laço"
                  pergunta="Excluir este laço? Ele some dos dois perfis e só a Secretaria pode refazer."
                />
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {secretaria ? null : (
        <ul className="m-0 mt-4 grid list-none gap-0 p-0">
          {legado.linhas.length === 0 ? (
            <li className={ajuda}>Nenhum parente no Legado ainda.</li>
          ) : null}
          {legado.linhas.map((l) => (
            <li
              key={l.key}
              className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-[#eee6d3] py-2"
            >
              <span className="min-w-0 text-[15px] text-[#24344d] [overflow-wrap:anywhere]">
                <Link
                  href={l.href}
                  className="font-extrabold text-[#0b1f3a] underline-offset-2 hover:underline"
                >
                  {l.ehIrmao ? 'Ir∴ ' : ''}
                  {l.nome}
                </Link>{' '}
                <span className="text-[#687386]">· {l.rotulo.toLowerCase()}</span>
              </span>
              <span className="flex flex-wrap items-center gap-2">
                <Selo situacao={l.situacao} />
                {l.lacoId ? (
                  <BotaoLaco
                    lacoId={l.lacoId}
                    acao={excluirLacoAction}
                    rotulo="Excluir"
                    pergunta={`Excluir o laço com ${l.nome}?`}
                  />
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      )}
      {!secretaria && legado.excluidosPeloOutro.length > 0 ? (
        <p className={`${ajuda} mt-2`}>
          {legado.excluidosPeloOutro.map((e) => `${e.nome} (${e.rotulo})`).join(', ')}{' '}
          {legado.excluidosPeloOutro.length > 1 ? 'excluíram os laços' : 'excluiu o laço'} que você
          cadastrou. Só a Secretaria pode refazer.
        </p>
      ) : null}

      {!aberto ? (
        <button type="button" className={`${btn} mt-4`} onClick={() => setAberto(true)}>
          Acrescentar parente
        </button>
      ) : (
        <form
          ref={formRef}
          action={salvar}
          className="mt-4 grid min-w-0 gap-4 rounded-2xl border border-[#e7dfca] bg-[#fbf8f1] p-4"
        >
          {secretaria ? (
            <input type="hidden" name="alvoMemberId" value={secretaria.memberId} />
          ) : null}
          <h3 className="m-0 text-base font-extrabold text-[#0b1f3a]">Acrescentar parente</h3>
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:[grid-template-columns:repeat(2,minmax(0,1fr))]">
            <label className={label}>
              Quem é essa pessoa?
              <select
                name="linkKind"
                value={quem}
                onChange={(e) => {
                  setQuem(e.target.value as DirectLinkKind);
                  setRevisao(false);
                }}
                className={input}
              >
                {LEGADO_QUEM_E.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            {soEntreIrmaos ? (
              <input type="hidden" name="anchorRef" value={legado.ancoras[0]?.value ?? ''} />
            ) : (
              <label className={label}>
                De quem?
                <select
                  name="anchorRef"
                  value={deQuem}
                  onChange={(e) => setDeQuem(e.target.value)}
                  className={input}
                >
                  {legado.ancoras.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label === 'Meu' && secretaria
                        ? `Do Ir∴ ${secretaria.nome.split(' ')[0]}`
                        : a.label}
                    </option>
                  ))}
                </select>
                <span className="text-xs font-normal text-[#687386]">
                  Pai do seu pai aparece no perfil como avô paterno.
                </span>
              </label>
            )}
            {quem === 'outro' ? (
              <label className={`${label} sm:col-span-2`}>
                Qual é o parentesco?
                <input name="declaredLabel" placeholder="Ex.: tio-avô" className={input} />
              </label>
            ) : null}
          </div>

          {!soEntreIrmaos ? (
            <fieldset className="m-0 grid gap-2 border-0 p-0">
              <legend className="mb-2 text-sm font-bold text-[#0b1f3a]">
                Essa pessoa é Irmão da Loja?
              </legend>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={!ehIrmao}
                  className={!ehIrmao ? btn : btnGhost}
                  onClick={() => {
                    setEhIrmao(false);
                    setEscolhido(null);
                  }}
                >
                  Não, é de fora do Portal
                </button>
                <button
                  type="button"
                  aria-pressed={ehIrmao}
                  className={ehIrmao ? btn : btnGhost}
                  onClick={() => {
                    setEhIrmao(true);
                    setEscolhido(null);
                  }}
                >
                  Sim, é Irmão da Loja
                </button>
              </div>
            </fieldset>
          ) : null}

          {modoIrmao ? (
            <div className="grid gap-2">
              <label className={label}>
                Buscar o Irmão pelo nome
                <input
                  value={busca}
                  onChange={(e) => {
                    setBusca(e.target.value);
                    setEscolhido(null);
                  }}
                  className={input}
                  autoComplete="off"
                />
              </label>
              {irmaosEncontrados.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setEscolhido(p)}
                  className={`flex min-h-11 items-center gap-3 rounded-2xl border bg-white px-3 py-2 text-left ${
                    escolhido?.id === p.id
                      ? 'border-[#0b1f3a] ring-2 ring-[#c9a227]'
                      : 'border-[#e7dfca]'
                  }`}
                >
                  <span className="min-w-0">
                    <strong className="block text-[15px] text-[#0b1f3a]">
                      Ir∴ {p.nomeCompleto}
                    </strong>
                    <span className="text-[13px] text-[#687386]">{p.detalhe}</span>
                  </span>
                </button>
              ))}
              {escolhido ? (
                <input type="hidden" name="existingRef" value={`member|${escolhido.id}`} />
              ) : null}
              <p className={ajuda}>
                O laço já aparece no perfil como "Informado por você". O outro Irmão recebe um aviso
                no sino e pode confirmar ou excluir quando quiser.
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              <label className={label}>
                Nome completo
                <input
                  name="nomeCompleto"
                  value={busca}
                  onChange={(e) => {
                    setBusca(e.target.value);
                    setEscolhido(null);
                    setDescartouSugestao(false);
                  }}
                  required={!escolhido}
                  className={input}
                  autoComplete="off"
                />
              </label>
              {irmaosEncontrados.length > 0 && !descartouSugestao && !escolhido ? (
                <div className="grid gap-2 rounded-2xl border border-[#c9a227] bg-white p-3">
                  {irmaosEncontrados.slice(0, 3).map((p) => (
                    <div key={p.id} className="flex flex-wrap items-center gap-2">
                      <Miniatura pessoa={p} />
                      <p className="m-0 min-w-0 flex-1 text-sm text-[#24344d]">
                        <strong>Há um Irmão da Loja com esse nome: {p.nomeCompleto}</strong>
                        {p.detalhe ? `, ${p.detalhe}` : ''}.
                      </p>
                      <button
                        type="button"
                        className={btn}
                        onClick={() => {
                          setEhIrmao(true);
                          setEscolhido(p);
                        }}
                      >
                        É este Irmão
                      </button>
                    </div>
                  ))}
                  <p className={ajuda}>
                    Nome igual não quer dizer a mesma pessoa. Se for homônimo, siga o cadastro.
                  </p>
                </div>
              ) : null}
              {parecidos.length > 0 && !descartouSugestao && !escolhido ? (
                <div className="grid gap-2 rounded-2xl border border-[#c9a227] bg-white p-3">
                  {parecidos.slice(0, 3).map((p) => (
                    <div key={p.id} className="grid gap-2">
                      <div className="flex items-center gap-2">
                        <Miniatura pessoa={p} />
                        <p className="m-0 min-w-0 text-sm text-[#24344d]">
                          <strong>Já existe {p.nomeCompleto}</strong>
                          {p.detalhe ? `, ${p.detalhe}` : ''}.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button type="button" className={btn} onClick={() => setEscolhido(p)}>
                          É a mesma pessoa
                        </button>
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    className={btnGhost}
                    onClick={() => setDescartouSugestao(true)}
                  >
                    Não, é outra pessoa
                  </button>
                </div>
              ) : null}
              {escolhido ? (
                <>
                  <input type="hidden" name="existingRef" value={`familyPerson|${escolhido.id}`} />
                  <p className="m-0 rounded-2xl bg-white p-3 text-sm text-[#24344d]">
                    Vai ligar a <strong>{escolhido.nomeCompleto}</strong>, que já está no Legado. Os
                    laços se juntam e o Portal mostra os parentescos em comum.{' '}
                    <button type="button" className={linkAcao} onClick={() => setEscolhido(null)}>
                      Desfazer
                    </button>
                  </p>
                </>
              ) : (
                <>
                  <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:[grid-template-columns:repeat(2,minmax(0,1fr))]">
                    {opcao?.sexo ? null : (
                      <label className={label}>
                        Sexo
                        <select name="sexo" defaultValue="" className={input}>
                          <option value="">Não informado</option>
                          <option value="masculino">Masculino</option>
                          <option value="feminino">Feminino</option>
                        </select>
                      </label>
                    )}
                    <label className={label}>
                      Nascimento
                      <input name="dataNascimento" type="date" className={input} />
                    </label>
                    <label className="flex min-h-11 items-center gap-2 text-sm font-bold text-[#0b1f3a]">
                      <input
                        type="checkbox"
                        checked={falecido}
                        onChange={(e) => setFalecido(e.target.checked)}
                        className="h-5 w-5"
                      />
                      Já faleceu
                    </label>
                    {falecido ? (
                      <label className={label}>
                        Falecimento
                        <input name="dataFalecimento" type="date" required className={input} />
                      </label>
                    ) : null}
                    <label className={label}>
                      Cidade
                      <input name="cidade" placeholder="Ex.: Jataí, GO" className={input} />
                    </label>
                    <label className={label}>
                      Foto, opcional
                      <input
                        name="foto"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className={input}
                      />
                    </label>
                  </div>
                  <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:[grid-template-columns:repeat(2,minmax(0,1fr))]">
                    <label className={label}>
                      Vínculo maçônico ou paramaçônico
                      <select
                        name="vinculoFraterno"
                        value={vinculo}
                        onChange={(e) => setVinculo(e.target.value)}
                        className={input}
                      >
                        {VINCULOS.map((v) => (
                          <option key={v.value} value={v.value}>
                            {v.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    {vinculo !== 'none' && vinculo !== 'unknown' ? (
                      <>
                        <label className={label}>
                          {vinculo === 'mason' ? 'Loja' : 'Capítulo ou unidade'}
                          <input name="unidadeNome" className={input} />
                        </label>
                        <label className={label}>
                          Número
                          <input name="unidadeNumero" className={input} />
                        </label>
                        {vinculo === 'mason' ? (
                          <>
                            <label className={label}>
                              Potência
                              <input name="potencia" placeholder="Ex.: GLEG" className={input} />
                            </label>
                            <label className={label}>
                              Grau
                              <select name="grau" defaultValue="" className={input}>
                                <option value="">Não sei</option>
                                <option value="Aprendiz">Aprendiz</option>
                                <option value="Companheiro">Companheiro</option>
                                <option value="Mestre">Mestre</option>
                              </select>
                            </label>
                          </>
                        ) : null}
                      </>
                    ) : null}
                  </div>
                </>
              )}
            </div>
          )}

          <label className={label}>
            Quem vê
            <select name="visibilidade" defaultValue="members" className={input}>
              <option value="members">Segue minha escolha de mostrar a família aos Irmãos</option>
              <option value="private">Só eu e a Administração</option>
            </select>
            <span className="text-xs font-normal text-[#687386]">
              Menores de idade ficam sempre só para você e a Administração.
            </span>
          </label>
          <p className={ajuda}>
            Ao salvar, você declara que tem autorização para registrar os dados desse familiar.
          </p>

          {revisao ? (
            <div
              role="alertdialog"
              aria-label="Confirme o laço"
              className="grid gap-3 rounded-2xl border-2 border-[#0b1f3a] bg-white p-4"
            >
              <p className="m-0 text-xs font-extrabold tracking-[0.12em] text-[#8a6d12]">
                SEGUNDA CONFIRMAÇÃO
              </p>
              <p className="m-0 text-base leading-snug text-[#0b1f3a]">{fraseRevisao}</p>
              <ul className="m-0 grid gap-1 pl-5 text-sm text-[#43536b]">
                <li>O laço aparece no seu perfil assim que você confirmar.</li>
                <li>
                  {modoIrmao
                    ? 'O outro Irmão recebe um aviso no sino e pode confirmar ou excluir o laço quando quiser.'
                    : 'Se essa pessoa estiver viva e pedir, a Secretaria pode excluir o laço.'}
                </li>
                <li>Você pode excluir esse laço quando quiser, na parte Família do perfil.</li>
              </ul>
              <div className="flex flex-wrap gap-2">
                <button type="submit" disabled={salvando} className={btn}>
                  {salvando ? 'Salvando…' : 'Confirmo'}
                </button>
                <button type="button" className={btnGhost} onClick={() => setRevisao(false)}>
                  Voltar e corrigir
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={btn}
                disabled={modoIrmao ? !escolhido : !escolhido && busca.trim().length < 3}
                onClick={() => setRevisao(true)}
              >
                Revisar e salvar
              </button>
              <button
                type="button"
                className={btnGhost}
                onClick={() => {
                  setAberto(false);
                  setRevisao(false);
                }}
              >
                Cancelar
              </button>
            </div>
          )}
          {estado.error ? (
            <p className="m-0 text-sm font-bold text-[#9b2c2c]">{estado.error}</p>
          ) : null}
        </form>
      )}
    </section>
  );
}
