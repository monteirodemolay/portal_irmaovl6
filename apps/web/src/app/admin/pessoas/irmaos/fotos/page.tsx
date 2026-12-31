import { requirePagePermission } from '@/lib/auth/require-permission';
import { FotosEmLote } from '@/modules/membership/components/fotos-em-lote';
import { todosOsIrmaos } from '@/modules/membership/lib/todos-os-irmaos';

export const dynamic = 'force-dynamic';

/**
 * Fotos dos perfis em lote (pedido de Luís, 31/12/2026): um arquivo com
 * várias fotos, cada uma com o nome do Irmão, conferidas lado a lado com o
 * cadastro e gravadas na foto do perfil, de onde Site e Portal já puxam.
 */
export default async function FotosDosPerfisPage() {
  const session = await requirePagePermission('member:update');
  const irmaos = (await todosOsIrmaos(session.authContext.tenantId))
    .map((irmao) => ({ id: irmao.id, nome: irmao.nomeCompleto, fotoUrl: irmao.fotoUrl ?? null }))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div>
        <h1 className="vl6-titulo-tela">Fotos dos perfis</h1>
        <p className="text-muted max-w-2xl">
          Escolha as fotos, ou um arquivo .zip com todas elas. O nome de cada arquivo deve ser o
          nome do Irmão. Nada é gravado antes de o Irmão conferir.
        </p>
      </div>
      <FotosEmLote irmaos={irmaos} />
    </div>
  );
}
