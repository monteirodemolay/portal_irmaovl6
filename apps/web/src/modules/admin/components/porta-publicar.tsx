import Link from '@/components/link';
import { hasPermission } from '@vl6/domain';
import type { CurrentSession } from '@/lib/auth/get-current-session';
import { isAdminPathAllowed } from '@/lib/auth/is-admin-tier';
import { podePublicarPalavraDoVeneravel } from '@/modules/content/lib/palavra-do-veneravel-access';
import { AjudaBotao } from './ajuda-botao';
import { gestaoUi as ui } from '@/components/gestao-ui';

interface Opcao {
  titulo: string;
  texto: string;
  ajuda: string;
  href: string;
  pode: boolean;
}

/**
 * Porta única para publicar (decisão de Luís, 19/12/2026): pergunta o que
 * a pessoa quer publicar e leva ao caminho curto de cada coisa. Nada é
 * gravado aqui; cada destino tem a própria prévia e confirmação.
 */
export async function PortaPublicar({ session }: { session: CurrentSession }) {
  const ctx = session.authContext;
  const pode = (p: Parameters<typeof hasPermission>[1]) => hasPermission(ctx, p);
  const palavra = await podePublicarPalavraDoVeneravel(ctx);
  const opcoes: Opcao[] = [
    {
      titulo: 'Agendar uma sessão ou evento',
      texto: 'Data, hora, local e tipo. Entra na agenda dos Irmãos.',
      ajuda:
        'Escolha o tipo (sessão, evento, curso...), a data e o local. Ao salvar, aparece na agenda do Portal. A divulgação pode ser feita depois, pela própria sessão.',
      href: '/admin/publicacoes/novo',
      pode: pode('event:create') && pode('event:read'),
    },
    {
      titulo: 'Contar como foi, com fotos',
      texto: 'Registro, fotos, prévia e publicar, em 4 passos.',
      ajuda:
        'Use depois que a sessão ou o evento aconteceu. Você escreve o relato uma vez e escolhe onde sai: notícia no Portal e no Site, aviso aos Irmãos e texto para o WhatsApp. Nada sai sem a confirmação final.',
      href: '/admin/novo/evento',
      pode: pode('event:create') && pode('news:create'),
    },
    {
      titulo: 'Aviso rápido aos Irmãos',
      texto: 'Recado curto, com prioridade e prazo.',
      ajuda:
        'Escreva o recado, escolha a prioridade e, se quiser, até quando vale. Use "Salvar e publicar" para os Irmãos verem.',
      href: '/admin/conteudo/avisos/novo',
      pode: pode('announcement:create'),
    },
    {
      titulo: 'Palavra do Venerável',
      texto: 'A palavra semanal, com formatação automática.',
      ajuda: 'Tema, texto e uma foto opcional. Publicar coloca no ar na hora.',
      href: '/palavra-do-veneravel/publicar',
      pode: palavra,
    },
    {
      titulo: 'Fotos e documentos para o Acervo',
      texto: 'Escolher a sessão, enviar, organizar e publicar.',
      ajuda:
        'Escolha a sessão ou evento, envie as fotos ou documentos, organize e publique no último passo.',
      href: '/admin/acervo/publicar',
      pode: pode('archiveItem:create'),
    },
    {
      titulo: 'Arte para as redes sociais',
      texto: 'Card pronto a partir do evento, com legenda.',
      ajuda: 'Escolha o modelo, confira os campos já preenchidos pelo evento e baixe a arte.',
      href: '/admin/comunicacao',
      pode: pode('communication:manage'),
    },
  ];
  const visiveis = opcoes.filter(
    (o) => o.pode && (o.href.startsWith('/palavra') || isAdminPathAllowed(session.role, o.href)),
  );

  return (
    <section className={ui.cartao} aria-labelledby="o-que-publicar">
      <h2 id="o-que-publicar" className={ui.subtitulo}>
        O que você quer publicar?
      </h2>
      <ul className="m-0 mt-4 grid list-none grid-cols-[minmax(0,1fr)] gap-3 p-0 sm:grid-cols-2">
        {visiveis.map((o) => (
          <li
            key={o.href}
            className="flex items-start justify-between gap-3 rounded-2xl border border-[#e7ddc4] bg-white p-4"
          >
            <Link href={o.href} className="min-w-0 flex-1">
              <span className={ui.linkTitulo}>{o.titulo}</span>
              <span className={ui.linkTexto}>{o.texto}</span>
            </Link>
            <AjudaBotao titulo={o.titulo}>{o.ajuda}</AjudaBotao>
          </li>
        ))}
      </ul>
      {pode('event:read') ? (
        <p className={`${ui.texto} mt-4`}>
          <Link href="/admin/publicacoes" className="font-semibold underline">
            Ver o que já foi publicado
          </Link>
        </p>
      ) : null}
    </section>
  );
}
