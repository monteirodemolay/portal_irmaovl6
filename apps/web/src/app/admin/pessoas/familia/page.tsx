import type { Member } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { sugerirSexo } from '@/modules/membership/lib/sugerir-sexo';
import { FormularioSexoFilhos, type LinhaFilho } from './formulario';

export const metadata = { title: 'Filhos: filho ou filha · Gestão VL6' };

async function todosOsIrmaos(tenantId: string): Promise<Member[]> {
  const container = createServerContainer();
  const itens: Member[] = [];
  let cursor: string | undefined;
  for (let volta = 0; volta < 20; volta += 1) {
    const page = await container.repositories.member.search({ tenantId }, { cursor, limit: 100 });
    itens.push(...page.items);
    if (!page.hasMore || !page.nextCursor) break;
    cursor = page.nextCursor;
  }
  return itens;
}

export default async function SexoDosFilhosPage() {
  const session = await requirePagePermission('member:update');
  const irmaos = await todosOsIrmaos(session.authContext.tenantId);
  const linhas: LinhaFilho[] = [];
  for (const irmao of irmaos) {
    if (irmao.deletedAt) continue;
    for (const filho of irmao.filhos ?? []) {
      if (!filho.nome?.trim()) continue;
      const salvo = filho.sexo ?? null;
      const sugestao = salvo ? null : sugerirSexo(filho.nome);
      linhas.push({
        memberId: irmao.id,
        filhoId: filho.id,
        irmao: irmao.nomeCompleto,
        situacao: irmao.situacao,
        nome: filho.nome.trim(),
        salvo,
        sugestao,
      });
    }
  }
  linhas.sort(
    (a, b) =>
      Number(Boolean(a.salvo || a.sugestao)) - Number(Boolean(b.salvo || b.sugestao)) ||
      a.irmao.localeCompare(b.irmao, 'pt-BR'),
  );
  const duvidas = linhas.filter((l) => !l.salvo && !l.sugestao).length;
  const sugeridos = linhas.filter((l) => !l.salvo && l.sugestao).length;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header>
        <p className="text-accent text-xs font-semibold uppercase tracking-[0.18em]">
          Irmãos e famílias
        </p>
        <h1 className="font-display mt-1 text-3xl font-semibold">Filhos: filho ou filha</h1>
        <p className="text-muted mt-2 max-w-2xl text-sm leading-6">
          O Chanceler usa esta informação para escrever filho ou filha nos aniversários. Confira
          cada linha e salve. A sugestão vem do primeiro nome e só vale depois de salva.
        </p>
        <p className="mt-3 text-sm font-semibold">
          {linhas.length} filhos cadastrados · {sugeridos} com sugestão · {duvidas} sem como afirmar
        </p>
      </header>
      <FormularioSexoFilhos linhas={linhas} />
    </div>
  );
}
