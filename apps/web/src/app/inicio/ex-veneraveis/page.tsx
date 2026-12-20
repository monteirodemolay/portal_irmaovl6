import type { Metadata } from 'next';
import { ExVeneraveisBody } from './ex-veneraveis-body';

export const metadata: Metadata = {
  title: 'Ex-Veneráveis · Verdadeira Luz nº 06',
  description:
    'Galeria de honra dos Veneráveis Mestres da Loja Maçônica Verdadeira Luz nº 06, de 1947 até hoje, com a biografia de cada um.',
  alternates: { canonical: 'https://www.vl6.com.br/ex-veneraveis' },
};

/**
 * Galeria de honra completa: todos os ex-Veneráveis cadastrados, da
 * Gestão mais recente à primeira (1947), interligados com o banco e a
 * nominata histórica. Foto só a já pública; sem foto, brasão da Loja.
 * Cada cartão abre o pop-up da biografia (20/12/2026).
 */
export default function PublicExVeneraveisPage() {
  return <ExVeneraveisBody />;
}
