import Link from '@/components/link';
import type { ReactNode } from 'react';
import { MEMORIA_BASE } from '@/modules/archive/lib/memoria-portas';
import { card, selo, texto, titulo } from '../etapa2-ui';

// Peças comuns das portas da Memória da Loja (fase 2, 21/12/2026), no
// mesmo visual do Portal novo: cartão branco, selo azul-marinho, ouro.

export function CabecalhoPorta({
  nome,
  descricao,
  children,
}: {
  nome: string;
  descricao: string;
  children?: ReactNode;
}) {
  return (
    <section className={card}>
      <p className="m-0 text-sm text-[#43536b]">
        <Link href={MEMORIA_BASE} className="font-extrabold text-[#8a6d12] hover:underline">
          Memória da Loja
        </Link>{' '}
        / {nome}
      </p>
      <span className={`${selo} mt-3`}>Memória da Loja</span>
      <h1 className={`${titulo} mt-3`}>{nome}</h1>
      <p className={texto}>{descricao}</p>
      {children}
    </section>
  );
}

export function TituloDoAno({ ano }: { ano: number | string }) {
  return (
    <h2 className="font-display m-0 border-b border-[#e7dfca] pb-2 text-2xl font-bold text-[#0b1f3a]">
      {ano}
    </h2>
  );
}

export function CapaOuMarca({ src, rotulo }: { src: string | null; rotulo: string }) {
  return src ? (
    <img src={src} alt="" loading="lazy" className="h-40 w-full rounded-2xl object-cover" />
  ) : (
    <div className="font-display flex h-40 items-end rounded-2xl bg-gradient-to-br from-[#0b1f3a] to-[#8a6d12] p-4 text-xl font-bold text-[#f7f1df]">
      {rotulo}
    </div>
  );
}
