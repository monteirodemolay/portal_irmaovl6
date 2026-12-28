import Link from '@/components/link';
import { createServerContainer } from '@vl6/infra';
import { Card, CardContent } from '@vl6/ui';
import { getCurrentTenant } from '@/lib/tenant/get-current-tenant';
import { ClaimAccountForm } from '@/modules/membership/components/claim-account-form';

/**
 * Fluxo público (sem login) pelo qual um Irmão já cadastrado — mas ainda
 * sem acesso, ex.: importado em massa de uma planilha — CRIA o próprio
 * acesso ao Portal na hora, em um passo só. Nunca listado em
 * `PROTECTED_PREFIXES` (middleware.ts): fica público de propósito, junto de
 * `/login`. Sem fila de aprovação do Administrador de propósito — ver
 * `ClaimMemberAccountUseCase`.
 */
export default async function ClaimAccountPage() {
  const current = await getCurrentTenant();

  if (!current) {
    return (
      <main className="bg-background flex min-h-[calc(100vh-76px)] items-center justify-center p-6">
        <Card className="max-w-md">
          <CardContent className="text-muted p-6 text-center text-sm">
            Não foi possível identificar sua Loja. Acesse pelo endereço do Portal enviado pela
            Secretaria.
          </CardContent>
        </Card>
      </main>
    );
  }

  const container = createServerContainer();
  const [unclaimedMembers, politicaPrivacidade, termosUso] = await Promise.all([
    container.repositories.member.findUnclaimedByTenant(current.tenant.id),
    container.repositories.legalDocumentVersion.findCurrent(
      current.tenant.id,
      'politica_privacidade',
    ),
    container.repositories.legalDocumentVersion.findCurrent(current.tenant.id, 'termos_uso'),
  ]);

  return (
    <main className="bg-background flex min-h-[calc(100vh-76px)] items-center justify-center p-6">
      <div className="border-accent/25 bg-surface/95 w-full max-w-lg rounded-[26px] border p-8 shadow-md sm:p-10">
        <h1 className="font-display text-center text-2xl font-medium">Criar meu acesso</h1>
        <p className="text-muted mb-8 mt-2 text-center text-sm">
          {current.tenant.nome} — escolha seu nome, confirme sua CIM e crie uma senha. Pronto, seu
          acesso já fica liberado.
        </p>

        <ClaimAccountForm
          unclaimedMembers={unclaimedMembers}
          politicaPrivacidadeVersao={politicaPrivacidade?.versao ?? null}
          termosUsoVersao={termosUso?.versao ?? null}
        />

        <div className="bg-border my-6 h-px" />
        <p className="text-center text-sm">
          <Link href="/login" className="text-accent font-medium hover:underline">
            Já tenho cadastro — entrar
          </Link>
        </p>
      </div>
    </main>
  );
}
