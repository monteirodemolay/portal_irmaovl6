import type { Metadata } from 'next';
import { createServerContainer } from '@vl6/infra';
import { PublicPageHeader, PublicShell } from '@/modules/public-home/components/public-shell';
import { submitFamilyFormAction } from '@/modules/public-biography/actions/public-biography-actions';
import { FamilyMemoryForm } from './family-memory-form';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Memória de um Irmão · Verdadeira Luz nº 06',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

/**
 * Formulário da família, aberto pelo link individual que a Loja manda
 * pelo WhatsApp (resposta 6 de Luís, 20/12/2026). Sem conta e sem login;
 * o texto só aparece no site depois de aprovado.
 */
export default async function FamilyMemoryPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const c = createServerContainer();
  const form = await c.useCases.getBiographyFamilyForm.execute(token).catch(() => null);
  const view = form?.ok ? form.value : null;

  return (
    <PublicShell>
      <PublicPageHeader
        crumb="Ex-Veneráveis › Memória"
        eyebrow="Memória da Loja"
        titulo={view ? `Memória de ${view.memberNome}` : 'Link não encontrado'}
        resumo={
          view
            ? 'A Loja Verdadeira Luz nº 06 guarda a história dos seus Ex-Veneráveis. Escreva sobre ele com calma. O texto passa pela Loja antes de aparecer no site.'
            : 'Este link não existe ou foi digitado pela metade. Peça um novo à Loja.'
        }
      />
      <section className="vl6-sec" style={{ paddingTop: 40 }}>
        <div className="vl6-wrap" style={{ maxWidth: 760 }}>
          {view && view.aberto ? (
            <FamilyMemoryForm
              action={submitFamilyFormAction.bind(null, token)}
              valores={{
                autorNome: view.autorNome ?? '',
                parentesco: view.parentesco ?? '',
                texto: view.texto ?? '',
                frase: view.frase ?? '',
                nomesFamiliares: view.nomesFamiliares ?? '',
                mostrarNomes: view.mostrarNomes,
              }}
              jaEnviado={view.situacao === 'enviado'}
            />
          ) : view ? (
            <p className="vl6-lead">
              {view.situacao === 'aprovado'
                ? 'Este texto já foi aprovado e está no site. Obrigado por guardar esta memória.'
                : 'Este link não aceita mais envios. Se quiser escrever ou corrigir, peça um novo link à Loja.'}
            </p>
          ) : null}
        </div>
      </section>
    </PublicShell>
  );
}
