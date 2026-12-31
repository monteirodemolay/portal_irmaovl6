import Link from '@/components/link';
import { createServerContainer } from '@vl6/infra';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { AjudaBotao } from '@/modules/admin/components/ajuda-botao';
import { gestaoUi as ui } from '@/components/gestao-ui';
import {
  SeloEstante,
  nomesDosAutores,
} from '@/modules/member-publication/components/publication-card';
import { DecisaoSite } from '@/modules/member-publication/components/situacao-botoes';
import { opcoesDoFormulario } from '@/modules/member-publication/lib/opcoes-do-formulario';
import {
  NOVA_PUBLICACAO_PATH,
  carregarAutores,
  dataCurta,
  ordenarRecentes,
  situacaoParaAutor,
  toPublicationCard,
} from '@/modules/member-publication/lib/publication-view';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Publicações dos Irmãos · Gestão VL6' };

/**
 * Fila "Publicações para o site" e lista completa (prévia aprovada por Luís
 * em 21/12/2026). Aprovar: Venerável Mestre da Gestão vigente ou
 * Administração, um sim basta. Secretaria e Administração veem todas, lançam
 * em nome de um Irmão e tiram do ar pela tela da publicação.
 */
export default async function PublicacoesDosIrmaosGestaoPage({
  searchParams,
}: {
  searchParams: Promise<{ autor?: string }>;
}) {
  const session = await requirePagePermission('memberCentral:manage');
  const ctx = session.authContext;
  const params = await searchParams;
  const container = createServerContainer();
  const dados = await container.useCases.listMemberPublications.forManagement(ctx);
  const autores = await carregarAutores(
    container,
    dados.todas.length ? dados.todas : dados.pendentes,
  );
  const pendentes = ordenarRecentes(dados.pendentes.map((p) => toPublicationCard(p, autores)));
  const todas = ordenarRecentes(dados.todas.map((p) => toPublicationCard(p, autores)));
  const irmaos = dados.podeModerar
    ? (await opcoesDoFormulario(container, ctx.tenantId)).irmaos
    : [];

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className={ui.rotulo}>Comunicação</p>
          <h1 className={ui.titulo}>Publicações dos Irmãos</h1>
          <p className={`${ui.texto} mt-2 max-w-2xl`}>
            Artigos, peças e outras produções dos Irmãos. Só vai para o site o que o Venerável
            Mestre ou a Administração aprovar. Quem aprova ou devolve fica na Auditoria, e o autor
            recebe um aviso.
          </p>
        </div>
        <AjudaBotao titulo="Como funciona">
          O Irmão escolhe quem vê: site público, todos os Irmãos ou a partir de um grau. Pedido de
          site entra aqui e, até o sim, fica visível só para os Irmãos. Ao devolver, escreva o
          motivo: a publicação continua para os Irmãos. Se o autor mudar o texto depois de aprovada,
          ela volta para esta fila.
        </AjudaBotao>
      </header>

      <section className={ui.cartao}>
        <h2 className={ui.subtitulo}>Publicações para o site</h2>
        {!dados.podeAprovar ? (
          <p className={`${ui.texto} mt-2`}>
            Só o Venerável Mestre da Gestão vigente e a Administração aprovam. Você vê a fila para
            acompanhar.
          </p>
        ) : null}
        {pendentes.length === 0 ? (
          <p className={`${ui.texto} mt-3`}>Nenhum pedido aguardando.</p>
        ) : (
          <ul className="m-0 mt-4 grid list-none gap-4 p-0">
            {pendentes.map((c) => (
              <li
                key={c.id}
                className="grid min-w-0 gap-3 rounded-2xl border border-[#e7dfca] p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]"
              >
                <div className="flex min-w-0 flex-col gap-1.5">
                  <SeloEstante estante={c.estante} rotulo={c.estanteRotulo} />
                  <Link href={c.href} className="font-display text-[22px] font-bold text-[#0b1f3a]">
                    {c.titulo}
                  </Link>
                  <span className={ui.texto}>
                    {c.tipoRotulo} · {nomesDosAutores(c)} · {dataCurta(c.dataIso)}
                  </span>
                  {c.estante === 'maconico' ? (
                    <span className="text-sm font-bold text-[#2f6b3a]">
                      O autor confirmou: sem conteúdo ritualístico reservado
                    </span>
                  ) : null}
                </div>
                {dados.podeAprovar ? <DecisaoSite id={c.id} /> : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      {dados.podeModerar ? (
        <section className={ui.cartao}>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className={ui.subtitulo}>Lançar em nome de um Irmão</h2>
          </div>
          <form action={NOVA_PUBLICACAO_PATH} className="mt-3 flex flex-wrap items-end gap-3">
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm font-bold text-[#0b1f3a]">
              Irmão autor
              <select name="autor" defaultValue={params.autor ?? ''} required className={ui.campo}>
                <option value="" disabled>
                  Escolha o Irmão
                </option>
                {irmaos.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.rotulo}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className={ui.primario}>
              Abrir o formulário
            </button>
          </form>
          <p className={`${ui.texto} mt-2`}>Para trabalhos antigos ou de Irmãos que já partiram.</p>
        </section>
      ) : null}

      {dados.podeModerar ? (
        <section className={ui.cartao}>
          <h2 className={ui.subtitulo}>Todas as publicações</h2>
          {todas.length === 0 ? (
            <p className={`${ui.texto} mt-3`}>Ainda não há publicações.</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="vl6-tabela w-full min-w-[640px] border-collapse text-left text-[15px]">
                <thead>
                  <tr className="border-b border-[#e7dfca] text-sm text-[#5b6472]">
                    <th className="py-2 pr-3 font-bold">Título</th>
                    <th className="py-2 pr-3 font-bold">Autor</th>
                    <th className="py-2 pr-3 font-bold">Estante</th>
                    <th className="py-2 pr-3 font-bold">Situação</th>
                  </tr>
                </thead>
                <tbody>
                  {todas.map((c) => (
                    <tr key={c.id} className="border-b border-[#f1ead7] align-top">
                      <td data-rotulo="Título" className="py-2 pr-3">
                        <Link href={c.href} className="font-bold text-[#0b1f3a]">
                          {c.titulo}
                        </Link>
                      </td>
                      <td data-rotulo="Autor" className="py-2 pr-3 text-[#43536b]">
                        {nomesDosAutores(c)}
                      </td>
                      <td data-rotulo="Estante" className="py-2 pr-3 text-[#43536b]">
                        {c.estanteRotulo}
                      </td>
                      <td data-rotulo="Situação" className="py-2 pr-3 text-[#43536b]">
                        {situacaoParaAutor(c)} · {c.publico}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
