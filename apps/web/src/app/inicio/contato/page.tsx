import type { Metadata } from 'next';
import { CONTATO } from '@/modules/public-home/lib/institutional-content';
import { PublicPageTitle, PublicShell } from '@/modules/public-home/components/public-shell';

export const metadata: Metadata = { title: 'Contato · Portal VL6' };

/**
 * Contato com os dados do vl6.com.br/contact-5. Sem formulário: o
 * formulário do Wix gravava mensagens no próprio Wix; aqui o contato é por
 * e-mail e telefone, sem coletar dado pessoal novo no Portal.
 */
export default function PublicContatoPage() {
  return (
    <PublicShell>
      <PublicPageTitle>Fale Conosco</PublicPageTitle>
      <div className="mx-auto mt-10 max-w-2xl border border-[#e8c9a0] bg-[#fef6ed] p-5 text-[15px] leading-relaxed">
        <p className="font-bold uppercase tracking-wide">Atenção!</p>
        <p className="mt-1">{CONTATO.aviso}</p>
      </div>
      <dl className="mx-auto mt-10 grid max-w-2xl grid-cols-1 gap-8 text-center sm:grid-cols-3">
        <div>
          <dt className="text-sm font-bold uppercase tracking-[0.16em] text-[#8a6d1f]">Endereço</dt>
          <dd className="mt-2">{CONTATO.endereco}</dd>
        </div>
        <div>
          <dt className="text-sm font-bold uppercase tracking-[0.16em] text-[#8a6d1f]">Contato</dt>
          <dd className="mt-2 flex flex-col gap-1">
            <a href={CONTATO.telefoneHref} className="hover:underline">
              {CONTATO.telefone}
            </a>
            <a href={`mailto:${CONTATO.email}`} className="hover:underline">
              {CONTATO.email}
            </a>
          </dd>
        </div>
        <div>
          <dt className="text-sm font-bold uppercase tracking-[0.16em] text-[#8a6d1f]">Reuniões</dt>
          <dd className="mt-2">{CONTATO.reunioes}</dd>
        </div>
      </dl>
    </PublicShell>
  );
}
