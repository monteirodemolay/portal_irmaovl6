import Link from '@/components/link';
import { CascaAvulsa } from '@/modules/public-home/components/casca-avulsa';
import { getCurrentTenant } from '@/lib/tenant/get-current-tenant';

/**
 * Sem este arquivo, `notFound()` chamado a partir do layout raiz (quando o
 * host não resolve pra nenhum tenant — ex.: domínio customizado ainda não
 * verificado) renderizava em branco em produção, sem nenhuma mensagem.
 */
export default async function NotFound() {
  const current = await getCurrentTenant();

  const aviso = (
    <main className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="font-display text-3xl font-semibold">
        {current ? 'Página não encontrada' : 'Domínio não configurado'}
      </h1>
      <p className="text-muted max-w-md text-sm">
        {current
          ? 'A página que você procura não existe ou foi movida.'
          : 'Este domínio ainda não está vinculado a nenhuma Loja no Portal do Irmão.'}
      </p>
      <Link href="/" className="text-accent text-sm underline">
        Voltar ao início
      </Link>
    </main>
  );
  // Domínio sem Loja não tem Site: só o aviso.
  return current ? <CascaAvulsa>{aviso}</CascaAvulsa> : aviso;
}
