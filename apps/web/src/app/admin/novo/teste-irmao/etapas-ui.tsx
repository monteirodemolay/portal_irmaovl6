import Link from '@/components/link';
import { abaAcao, abaAtiva, faixaAbas } from './etapa2-ui';

const ABAS = [
  { href: '/admin/novo/teste-irmao/biblioteca', rotulo: 'Biblioteca' },
  { href: '/admin/novo/teste-irmao/conhecimento', rotulo: 'Conhecimento' },
  { href: '/admin/novo/teste-irmao/memoria', rotulo: 'Memória da Loja' },
  { href: '/admin/novo/teste-irmao/publicacoes', rotulo: 'Publicações' },
  { href: '/admin/novo/teste-irmao/cartas', rotulo: 'Minhas cartas' },
] as const;

export function AbasEtapas({ ativa }: { ativa: string }) {
  return (
    <nav aria-label="Biblioteca, Conhecimento, Memória, Publicações e Cartas" className={faixaAbas}>
      {ABAS.map((aba) => (
        <Link
          key={aba.href}
          href={aba.href}
          aria-current={aba.href === ativa ? 'page' : undefined}
          className={aba.href === ativa ? abaAtiva : abaAcao}
        >
          {aba.rotulo}
        </Link>
      ))}
      <Link href="/admin/novo/teste-irmao" className={abaAcao}>
        Boas-vindas
      </Link>
    </nav>
  );
}

export function normalizar(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR');
}
