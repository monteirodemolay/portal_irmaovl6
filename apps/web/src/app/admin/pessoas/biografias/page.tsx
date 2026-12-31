import Link from '@/components/link';
import { hasPermission, normalizeBiographyName, type HistoricalVenerableRow } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { gestaoUi } from '@/components/gestao-ui';
import { todosOsIrmaos } from '@/modules/membership/lib/todos-os-irmaos';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Biografias dos Ex-Veneráveis · Gestão VL6' };

const SITUACAO: Record<HistoricalVenerableRow['situacao'], string> = {
  tem_cadastro: 'Tem cadastro',
  sem_cadastro: 'Sem cadastro',
  parecido: 'Nome parecido',
};

/**
 * Biografias dos Ex-Veneráveis (aprovado por Luís em 20/12/2026): quem
 * teve Gestão, se a biografia está publicada, textos da família à espera
 * de aprovação e se cada um já tem cadastro no Portal (só leitura:
 * nome parecido é conferido por Luís, sem botão, pedido de 20/12/2026).
 * Tocar no nome abre a edição da biografia no perfil do Irmão.
 */
export default async function BiografiasPage() {
  const session = await requirePagePermission('member:update');
  const tenantId = session.authContext.tenantId;
  const c = createServerContainer();
  const podeLer = hasPermission(session.authContext, 'member:create');
  const [linhas, bios, envios, irmaos] = await Promise.all([
    podeLer
      ? c.useCases.listHistoricalVenerableMembers
          .execute(session.authContext)
          .then((r) => (r.ok ? r.value : []))
          .catch(() => [] as HistoricalVenerableRow[])
      : Promise.resolve([] as HistoricalVenerableRow[]),
    c.repositories.publicBiography.listByTenant(tenantId).catch(() => []),
    c.repositories.biographyFamilySubmission.listByTenant(tenantId).catch(() => []),
    todosOsIrmaos(tenantId).catch(() => []),
  ]);
  const idPorNome = new Map(irmaos.map((m) => [normalizeBiographyName(m.nomeCompleto), m.id]));
  const nomePorId = new Map(irmaos.map((m) => [m.id, m.nomeCompleto]));
  const bioPorMembro = new Map(bios.map((bio) => [bio.memberId, bio]));
  const aguardando = envios.filter((envio) => envio.situacao === 'enviado');
  const ordenadas = [...linhas].sort((a, b) =>
    (b.gestoes[0] ?? '').localeCompare(a.gestoes[0] ?? ''),
  );

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      <header>
        <p className={gestaoUi.rotulo}>Irmãos e Gestões</p>
        <h1 className={gestaoUi.titulo}>Biografias dos Ex-Veneráveis</h1>
        <p className={gestaoUi.texto}>
          Toque no nome do Irmão para escrever a biografia dele ou gerar o link da família. Os
          Mestres Instalados também podem escrever a própria, no Meu perfil.
        </p>
      </header>

      {aguardando.length > 0 ? (
        <section className={gestaoUi.cartao}>
          <h2 className={gestaoUi.subtitulo}>Textos da família para aprovar</h2>
          <ul className="m-0 mt-3 grid list-none gap-2 p-0">
            {aguardando.map((envio) => (
              <li key={envio.id}>
                <Link
                  href={`/admin/pessoas/irmaos/${envio.memberId}?editar=biografia`}
                  className={gestaoUi.link}
                >
                  <span className={gestaoUi.linkTitulo}>
                    {nomePorId.get(envio.memberId) ?? 'Irmão'}
                  </span>
                  <span className={gestaoUi.linkTexto}>
                    Enviado por {envio.autorNome}
                    {envio.parentesco ? `, ${envio.parentesco}` : ''}. Toque para aprovar ou
                    recusar.
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className={gestaoUi.cartao}>
        <h2 className={gestaoUi.subtitulo}>Ex-Veneráveis</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="vl6-tabela w-full min-w-[560px] text-left text-sm">
            <thead className="text-[#5b6472]">
              <tr>
                <th className="px-3 py-2 font-semibold">Irmão</th>
                <th className="px-3 py-2 font-semibold">Gestão</th>
                <th className="px-3 py-2 font-semibold">Cadastro</th>
                <th className="px-3 py-2 font-semibold">Biografia</th>
              </tr>
            </thead>
            <tbody>
              {ordenadas.map((linha) => {
                const id = idPorNome.get(normalizeBiographyName(linha.nomeCompleto));
                const bio = id ? bioPorMembro.get(id) : undefined;
                return (
                  <tr key={linha.nomeCompleto} className="border-t border-[#efe7d3]">
                    <td data-rotulo="Irmão" className="px-3 py-2 font-semibold text-[#0b1f3a]">
                      {id ? (
                        <Link
                          href={`/admin/pessoas/irmaos/${id}?editar=biografia`}
                          className="underline decoration-[#c9a24a]"
                        >
                          {linha.nomeCompleto}
                        </Link>
                      ) : (
                        linha.nomeCompleto
                      )}
                    </td>
                    <td data-rotulo="Gestão" className="px-3 py-2">
                      {linha.gestoes.join(', ')}
                    </td>
                    <td data-rotulo="Cadastro" className="px-3 py-2">
                      {SITUACAO[linha.situacao]}
                      {linha.parecidoCom ? ` (${linha.parecidoCom})` : ''}
                    </td>
                    <td data-rotulo="Biografia" className="px-3 py-2">
                      {bio
                        ? bio.situacaoPublicacao === 'publicado'
                          ? 'Publicada'
                          : 'Rascunho'
                        : 'Em construção'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
