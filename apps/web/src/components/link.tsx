import NextLink from 'next/link';
import type { ComponentProps } from 'react';

/**
 * Link do Portal sem pré-carregamento automático.
 *
 * O `next/link` pré-carrega sozinho cada link que aparece na tela. Como as
 * páginas do Portal são dinâmicas, cada pré-carregamento roda o servidor
 * (layout raiz, sessão, Firestore) mesmo sem clique, e isso gastava a cota
 * de CPU grátis da Vercel (aviso de 75% em 21/12/2026). Aqui o padrão vira
 * `prefetch={false}`: a página só é pedida no clique. Quem precisar do
 * pré-carregamento num link específico pode passar `prefetch` de novo.
 */
export default function Link({ prefetch = false, ...props }: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={prefetch} {...props} />;
}
