import type { News } from '@vl6/domain';
import { Card } from '@vl6/ui';
import Link from '@/components/layout/context-link';

/**
 * Palavra do Venerável na primeira tela, logo abaixo do hero com a Gestão
 * vigente. Recebe só palavras, já separadas das notícias: neste destaque
 * nunca aparece notícia, e a leitura e as palavras anteriores ficam na
 * página própria da Palavra. Só mostra texto real; sem publicação, mostra
 * o espaço editorial honesto, sem inventar palavra, título ou data.
 */
export function PalavraDoVeneravelCard({
  palavras,
  veneravelNome,
}: {
  palavras: News[];
  veneravelNome: string | null;
}) {
  const palavra = palavras[0] ?? null;

  return (
    <Card className="border-l-accent border-l-4 p-5 shadow-sm sm:p-6">
      <p className="vl6-eyebrow">Palavra do Venerável</p>
      <h2 className="font-display mt-1 text-2xl font-semibold leading-tight">
        {veneravelNome ? `${veneravelNome} · Venerável Mestre` : 'Venerável Mestre'}
      </h2>
      {palavra ? (
        <>
          <blockquote className="font-display text-foreground/80 mt-3 line-clamp-3 text-xl italic leading-snug">
            {palavra.subtitulo || palavra.titulo}
          </blockquote>
          <p className="text-muted mt-2 text-sm">{palavra.titulo}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href={`/palavra-do-veneravel/${palavra.slug}`}
              className="bg-primary inline-flex min-h-11 items-center rounded-full px-5 text-sm font-bold text-white shadow-sm"
            >
              Ler a palavra
            </Link>
            <Link
              href="/palavra-do-veneravel#anteriores"
              className="border-border bg-surface text-foreground inline-flex min-h-11 max-w-full items-center justify-center whitespace-normal break-words rounded-full border px-5 text-center text-sm font-bold"
            >
              Palavras anteriores
            </Link>
          </div>
        </>
      ) : (
        <>
          <p className="text-muted mt-2 text-sm leading-6">
            A palavra mais recente do Venerável aparece aqui, em destaque próprio, assim
            que for publicada pelo acesso do Venerável.
          </p>
          <div className="mt-4">
            <Link
              href="/palavra-do-veneravel"
              className="border-border bg-surface text-foreground inline-flex min-h-11 max-w-full items-center justify-center whitespace-normal break-words rounded-full border px-5 text-center text-sm font-bold"
            >
              Ver a Palavra do Venerável
            </Link>
          </div>
        </>
      )}
    </Card>
  );
}
