import type { News } from '@vl6/domain';
import { Card } from '@vl6/ui';
import Link from '@/components/layout/context-link';

/**
 * Palavra do Venerável na primeira tela, logo abaixo do hero com a
 * Gestão vigente — como no mockup aprovado por Luís. Só mostra texto
 * real: a publicação mais recente cuja categoria ou título indica a
 * Palavra do Venerável. Sem publicação, mostra o espaço editorial
 * honesto, sem inventar palavra, título ou data.
 */
export function PalavraDoVeneravelCard({
  news,
  veneravelNome,
}: {
  news: News[];
  veneravelNome: string | null;
}) {
  const palavra = news.find((item) => {
    const texto = `${item.categoria} ${item.titulo}`.toLocaleLowerCase('pt-BR');
    return texto.includes('palavra do vener') || texto.includes('palavra-do-vener');
  });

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
              href={`/noticias/${palavra.slug}`}
              className="bg-primary inline-flex min-h-11 items-center rounded-full px-5 text-sm font-bold text-white shadow-sm"
            >
              Ler a palavra
            </Link>
            <Link
              href="/noticias"
              className="border-border bg-surface inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-bold"
            >
              Palavras anteriores
            </Link>
          </div>
        </>
      ) : (
        <>
          <p className="text-muted mt-2 text-sm leading-6">
            A palavra mais recente do Venerável aparece aqui, curta na primeira tela, assim que for
            publicada nas Notícias da Loja.
          </p>
          <div className="mt-4">
            <Link
              href="/noticias"
              className="border-border bg-surface inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-bold"
            >
              Ver Notícias da Loja
            </Link>
          </div>
        </>
      )}
    </Card>
  );
}
