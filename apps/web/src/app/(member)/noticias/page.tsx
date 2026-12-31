import { redirect } from 'next/navigation';

/**
 * A capa das notícias é Palavra e Notícias; a lista completa, com busca,
 * editoria, ano e ordem, é uma só: `/noticias/todas` (31/12/2026). O
 * redirecionamento fica aqui, e não no next.config, porque em
 * www.vl6.com.br este mesmo endereço é a página pública de notícias.
 */
export default async function NoticiasPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = new URLSearchParams();
  for (const [chave, valor] of Object.entries(await searchParams))
    if (typeof valor === 'string') query.set(chave, valor);
  redirect(`/noticias/todas${query.size > 0 ? `?${query}` : ''}`);
}
