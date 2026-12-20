import Link from 'next/link';
import { hasPermission, normalizeBiographyName, type HistoricalVenerableRow } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { gestaoUi } from '@/modules/admin/components/gestao-ui';
import { todosOsIrmaos } from '@/modules/membership/lib/todos-os-irmaos';
import { CreateHistoricalVenerablesForm } from '@/modules/public-biography/components/create-historical-venerables-form';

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
 * de aprovação e o cadastro mínimo de quem ainda não tem cadastro.
 * Cada biografia se edita na ficha única do Irmão, seção 11.
 */
export default async function BiografiasPage() {
  const session = await requirePagePermission('member:update');
  const tenantId = session.authContext.tenantId;
  const c = createServerContainer();
  const podeCriar = hasPermission(session.authContext, 'member:create');
  const [linhas, bios, envios, irmaos] = await Promise.all([
    podeCriar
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
  const semCadastro = linhas.filter((linha) => linha.situacao === 'sem_cadastro');
  const ordenadas = [...linhas].sort((a, b) =>
    (b.gestoes[0] ?? '').localeCompare(a.gestoes[0] ?? ''),
  );

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      <header>
        <p className={gestaoUi.rotulo}>Irmãos e Gestões</p>
        <h1 className={gestaoUi.titulo}>Biografias dos Ex-Veneráveis</h1>
        <p className={gestaoUi.texto}>
          O pop-up de cada Ex-Venerável no site. A biografia de cada um se escreve na ficha única do
          Irmão, seção 11, que também gera o link da família. Os Mestres Instalados escrevem a
          própria no Editar perfil.
        </p>
      </header>

      {aguardando.length > 0 ? (
        <section className={gestaoUi.cartao}>
          <h2 className={gestaoUi.subtitulo}>Textos da família para aprovar</h2>
          <ul className="m-0 mt-3 grid list-none gap-2 p-0">
            {aguardando.map((envio) => (
              <li key={envio.id}>
                <Link href={`/admin/pessoas/irmaos/${envio.memberId}`} className={gestaoUi.link}>
                  <span className={gestaoUi.linkTitulo}>
                    {nomePorId.get(envio.memberId) ?? 'Irmão'}
                  </span>
                  <span className={gestaoUi.linkTexto}>
                    Enviado por {envio.autorNome}
                    {envio.parentesco ? `, ${envio.parentesco}` : ''}. Abra a ficha, seção 11, para
                    aprovar ou recusar.
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {podeCriar ? (
        <section className={gestaoUi.cartao}>
          <h2 className={gestaoUi.subtitulo}>Cadastro mínimo de quem teve Gestão</h2>
          <p className={gestaoUi.texto}>
            {semCadastro.length === 0
              ? 'Todos os Veneráveis da nominata já têm cadastro, ou têm um nome parecido para conferir na lista abaixo.'
              : `${semCadastro.length} ${semCadastro.length === 1 ? 'Venerável não tem' : 'Veneráveis não têm'} cadastro: ${semCadastro.map((linha) => linha.nomeCompleto).join(', ')}. O botão cria um cadastro só com o nome, para preencher depois. Nome parecido com um cadastro existente não é criado.`}
          </p>
          {semCadastro.length > 0 ? (
            <CreateHistoricalVenerablesForm total={semCadastro.length} />
          ) : null}
        </section>
      ) : null}

      <section className={gestaoUi.cartao}>
        <h2 className={gestaoUi.subtitulo}>Ex-Veneráveis</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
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
                    <td className="px-3 py-2 font-semibold text-[#0b1f3a]">
                      {id ? (
                        <Link
                          href={`/admin/pessoas/irmaos/${id}`}
                          className="underline decoration-[#c9a24a]"
                        >
                          {linha.nomeCompleto}
                        </Link>
                      ) : (
                        linha.nomeCompleto
                      )}
                    </td>
                    <td className="px-3 py-2">{linha.gestoes.join(', ')}</td>
                    <td className="px-3 py-2">
                      {SITUACAO[linha.situacao]}
                      {linha.parecidoCom ? ` (${linha.parecidoCom})` : ''}
                    </td>
                    <td className="px-3 py-2">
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
